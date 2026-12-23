/* ============================================================
   Branch 360 — سيرفر المستخدمين (Google Apps Script)
   بيخزّن اليوزرات والجلسات، وبيتحقق من تسجيل الدخول على السيرفر.
   كلمات المرور بتوصل هنا مشفّرة (hash) مش نصًا، ومفيش أي يوزر بيشوف بيانات غيره
   (الأدمن بس هو اللي بيشوف القايمة وبيعدّل).
   التركيب: README.md ← قسم "المزامنة التلقائية".
   ============================================================ */

/* حساب المطوّر الأول (بيتحط تلقائيًا أول مرة بس) */
const INITIAL_ADMIN = {u:'admin', n:'المطور', s:'b360-dev-7f3a91c2', h:'44abbec188f7068c775eca43aacd10b6b4d1971c8911a32443e89279324bc8ea', admin:true, active:true, perms:[], links:[]};

const SESSION_LONG_MS  = 30 * 24 * 3600 * 1000;   // "تذكرني"
const SESSION_SHORT_MS = 12 * 3600 * 1000;
const MAX_TRIES = 5, LOCK_SECONDS = 300;

const PROPS = () => PropertiesService.getScriptProperties();

function doGet() { return out_({ok:true, service:'branch360-auth'}); }

function doPost(e) {
  let res;
  try {
    const req = JSON.parse(e.postData.contents);
    init_();
    res = route_(req);
  } catch (err) {
    res = {ok:false, msg:'طلب غير صالح'};
  }
  return out_(res);
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- تهيئة ---------- */
function init_() {
  const p = PROPS();
  if (!p.getProperty('u:admin')) p.setProperty('u:admin', JSON.stringify(INITIAL_ADMIN));
  if (!p.getProperty('secret')) p.setProperty('secret', Utilities.getUuid() + Utilities.getUuid());
}

/* ---------- أدوات ---------- */
const getUser_ = u => { const r = PROPS().getProperty('u:' + u); return r ? JSON.parse(r) : null; };
const putUser_ = rec => PROPS().setProperty('u:' + rec.u, JSON.stringify(rec));
const ROLES_ = {head:'رئيس القطاع', regional:'مدير إقليمي', area:'مدير منطقة', branch:'مدير فرع'};
const pub_ = r => ({u:r.u, n:r.n, admin:!!r.admin, active:r.active !== false, role:r.role || '', perms:r.perms || [], links:r.links || []});
const isHex_ = (s, min, max) => typeof s === 'string' && new RegExp('^[0-9a-zA-Z]{' + min + ',' + max + '}$').test(s);
const normU_ = u => String(u || '').trim().toLowerCase();

function same_(a, b) {            // مقارنة بدون تسريب التوقيت
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
function fakeSalt_(u) {           // نفس الرد لليوزر غير الموجود (علشان محدش يعرف مين موجود)
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'salt:' + u + ':' + PROPS().getProperty('secret'));
  return 's' + Utilities.base64EncodeWebSafe(raw).replace(/[^A-Za-z0-9]/g, '').slice(0, 20);
}

/* ---------- الجلسات ---------- */
function newSession_(u, remember) {
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  PROPS().setProperty('sess:' + token, JSON.stringify({u:u, exp:Date.now() + (remember ? SESSION_LONG_MS : SESSION_SHORT_MS)}));
  cleanup_();
  return token;
}
function cleanup_() {
  const p = PROPS(), keys = p.getKeys().filter(k => k.indexOf('sess:') === 0);
  if (keys.length < 200) return;
  const now = Date.now();
  keys.forEach(k => { try { if (JSON.parse(p.getProperty(k)).exp < now) p.deleteProperty(k); } catch (e) { p.deleteProperty(k); } });
}
function auth_(token) {
  if (!isHex_(token, 20, 80)) return null;
  const raw = PROPS().getProperty('sess:' + token);
  if (!raw) return null;
  const s = JSON.parse(raw);
  if (s.exp < Date.now()) { PROPS().deleteProperty('sess:' + token); return null; }
  const rec = getUser_(s.u);
  return rec && rec.active !== false ? rec : null;
}
const defaultPw_ = rec => !!rec.admin && rec.h === INITIAL_ADMIN.h;

/* ---------- الأوامر ---------- */
function route_(q) {
  switch (q.action) {
    case 'salt': {
      const u = normU_(q.u), rec = getUser_(u);
      return {ok:true, s: rec ? rec.s : fakeSalt_(u)};
    }
    case 'login': {
      const u = normU_(q.u), cache = CacheService.getScriptCache(), key = 'try:' + u;
      const n = +(cache.get(key) || 0);
      if (n >= MAX_TRIES) return {ok:false, msg:'محاولات كتير غلط. استنى 5 دقايق وحاول تاني.'};
      const rec = getUser_(u);
      if (!rec || !isHex_(q.h, 64, 64) || !same_(rec.h, q.h)) {
        cache.put(key, String(n + 1), LOCK_SECONDS);
        return {ok:false, msg:'اسم المستخدم أو كلمة المرور غلط'};
      }
      if (rec.active === false) return {ok:false, msg:'الحساب ده موقوف. كلّم المطور.'};
      cache.remove(key);
      return {ok:true, token:newSession_(u, !!q.remember), user:pub_(rec), defaultPw:defaultPw_(rec)};
    }
    case 'me': {
      const rec = auth_(q.token);
      return rec ? {ok:true, user:pub_(rec), defaultPw:defaultPw_(rec)} : {ok:false, code:'auth', msg:'انتهت الجلسة'};
    }
    case 'logout': {
      if (isHex_(q.token, 20, 80)) PROPS().deleteProperty('sess:' + q.token);
      return {ok:true};
    }
    case 'list': {
      const me = auth_(q.token);
      if (!me || !me.admin) return {ok:false, code:'auth', msg:'للمطور فقط'};
      const p = PROPS();
      return {ok:true, users:p.getKeys().filter(k => k.indexOf('u:') === 0).map(k => pub_(JSON.parse(p.getProperty(k))))};
    }
    case 'save':   return withLock_(() => save_(q));
    case 'delete': return withLock_(() => del_(q));
    case 'ev_load':       return evLoad_(q);
    case 'ev_get':        return evGet_(q);
    case 'ev_save':       return withLock_(() => evSave_(q));
    case 'person_save':   return withLock_(() => personSave_(q));
    case 'person_promote':return withLock_(() => personPromote_(q));
    case 'person_setkind':return withLock_(() => personSetKind_(q));
    case 'br_get':       return brGet_(q);
    case 'br_save':      return withLock_(() => brSave_(q));
    case 'vis_list':      return visList_(q);
    case 'vis_get':       return visGet_(q);
    case 'vis_save':      return withLock_(() => visSave_(q));
    case 'vis_comment':   return withLock_(() => visComment_(q));
    case 'vis_delete':    return withLock_(() => visDelete_(q));
  }
  return {ok:false, msg:'أمر غير معروف'};
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function save_(q) {
  const me = auth_(q.token);
  if (!me || !me.admin) return {ok:false, code:'auth', msg:'للمطور فقط'};
  const x = q.user || {}, u = normU_(x.u);
  if (!/^[a-z0-9._-]{3,32}$/.test(u)) return {ok:false, msg:'اسم المستخدم: حروف إنجليزي/أرقام/._- من 3 لـ 32 حرف'};
  let rec = getUser_(u);
  const isNew = !rec;
  const hasPw = q.h != null || q.s != null;
  if (hasPw && !(isHex_(q.h, 64, 64) && isHex_(q.s, 8, 64))) return {ok:false, msg:'كلمة المرور غير صالحة'};
  if (isNew && !hasPw) return {ok:false, msg:'اكتب كلمة مرور لليوزر الجديد'};
  if (isNew) rec = {u:u, s:'', h:'', admin:false, active:true, perms:[], links:[]};
  if (hasPw) { rec.s = q.s; rec.h = q.h; }
  rec.n = String(x.n || u).trim().slice(0, 60) || u;
  if (!rec.admin) {
    rec.active = x.active !== false;
    rec.perms = (Array.isArray(x.perms) ? x.perms : []).filter(k => typeof k === 'string' && /^[A-Za-z0-9._-]{1,60}$/.test(k)).slice(0, 400);
    rec.role = ROLES_[x.role] ? x.role : '';
  }
  rec.links = (Array.isArray(x.links) ? x.links : []).map(l => ({l:String(l.l || '').trim().slice(0, 60), u:String(l.u || '').trim().slice(0, 500)}))
    .filter(l => l.l && /^https?:\/\//i.test(l.u)).slice(0, 30);
  putUser_(rec);
  return {ok:true, user:pub_(rec), defaultPw:defaultPw_(rec)};
}

function del_(q) {
  const me = auth_(q.token);
  if (!me || !me.admin) return {ok:false, code:'auth', msg:'للمطور فقط'};
  const u = normU_(q.u), rec = getUser_(u);
  if (!rec) return {ok:true};
  if (rec.admin) return {ok:false, msg:'مينفعش تحذف حساب المطور'};
  PROPS().deleteProperty('u:' + u);
  return {ok:true};
}


/* ============================================================
   تقييمات المديرين والمشرفين
   - البيانات في ملف JSON على Google Drive (branch360-evals.json) بيتعمل أول مرة لوحده.
   - رئيس القطاع (أو المطوّر) يشوف ويعدّل كل حاجة؛ المدير الإقليمي/مدير المنطقة يشوف ويقيّم المنسوبين ليه بس.
   - دورة التقييم: مسودة ← مُرسل لرئيس القطاع ← معتمد (أو مرتجع للتعديل).
   ============================================================ */
const EVAL_FILE = 'branch360-evals.json';
const KINDS_ = {manager:'مدير', supervisor:'مشرف'};
const isHead_ = r => !!r && (r.admin || r.role === 'head');
const canEval_ = r => !!r && (isHead_(r) || r.role === 'regional' || r.role === 'area');
const isBranch_ = r => !!r && !r.admin && r.role === 'branch';   // مدير فرع: بيشوف تقييمه المعتمد هو بس (قراءة فقط)
const monthOk_ = m => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(m || ''));
const str_ = (v, n) => String(v == null ? '' : v).trim().slice(0, n);

function dataLoad_() {
  const p = PROPS(), id = p.getProperty('evalFileId');
  let f = null;
  if (id) { try { f = DriveApp.getFileById(id); } catch (e) { f = null; } }
  if (!f) {
    f = DriveApp.createFile(EVAL_FILE, JSON.stringify({rev:1, people:{}, evals:{}}), MimeType.PLAIN_TEXT);
    p.setProperty('evalFileId', f.getId());
  }
  let d;
  try { d = JSON.parse(f.getBlob().getDataAsString()); } catch (e) { d = {rev:1}; }
  d.people = d.people || {}; d.evals = d.evals || {};
  return {f:f, d:d};
}
function dataSave_(h) { h.d.rev = (h.d.rev || 0) + 1; h.f.setContent(JSON.stringify(h.d)); }

function evalUsers_() {
  const p = PROPS();
  return p.getKeys().filter(k => k.indexOf('u:') === 0).map(k => JSON.parse(p.getProperty(k)))
    .filter(r => r.active !== false && ROLES_[r.role] && r.role !== 'branch').map(r => ({u:r.u, n:r.n, role:r.role}));
}
function branchUsers_() {
  const p = PROPS();
  return p.getKeys().filter(k => k.indexOf('u:') === 0).map(k => JSON.parse(p.getProperty(k)))
    .filter(r => r.active !== false && r.role === 'branch').map(r => ({u:r.u, n:r.n}));
}
const canSee_ = (me, p) => isHead_(me) || p.evaluator === me.u;

function total_(e) {
  let sc = 0, mx = 0;
  (e.items || []).forEach(i => { mx += i.max; const v = e.scores && e.scores[i.id]; if (typeof v === 'number') sc += v; });
  return mx ? Math.round(sc / mx * 1000) / 10 : 0;
}
function filled_(e) { return (e.items || []).every(i => e.scores && typeof e.scores[i.id] === 'number'); }
function lastEdit_(e) { const h = e.headEdits || []; return h.length ? h[h.length - 1].at : 0; }
function summary_(e) {
  return {pid:e.pid, month:e.month, kind:e.kind, status:e.status, total:total_(e), by:e.by,
          edited:(e.headEdits || []).length > 0, unseen:(e.headEdits || []).length > 0 && lastEdit_(e) > (e.seenAt || 0)};
}
function evCtx_(q) {
  const me = auth_(q.token);
  if (!me) return {err:{ok:false, code:'auth', msg:'انتهت الجلسة'}};
  if (!canEval_(me) && !isBranch_(me)) return {err:{ok:false, code:'role', msg:'مفيش صلاحية لتقييمات المديرين لحسابك (محتاج دور: رئيس القطاع / مدير إقليمي / مدير منطقة / مدير فرع)'}};
  return {me:me};
}

function evLoad_(q) {
  const c = evCtx_(q); if (c.err) return c.err;
  const me = c.me, h = dataLoad_();
  if (isBranch_(me)) {   // مدير فرع: تقييماته المعتمدة فقط
    const mine = Object.keys(h.d.people).map(k => h.d.people[k]).filter(p => p.user === me.u && p.active !== false);
    const ids = {}; mine.forEach(p => ids[p.id] = 1);
    return {ok:true, me:{u:me.u, n:me.n, role:'branch', head:false, own:true},
            people:mine.map(p => ({id:p.id, name:p.name, kind:p.kind, place:p.place || ''})),
            evals:Object.keys(h.d.evals).map(k => h.d.evals[k]).filter(e => ids[e.pid] && e.status === 'approved')
                  .map(e => ({pid:e.pid, month:e.month, kind:e.kind, status:'approved', total:total_(e)})),
            evaluators:[], branchUsers:[], rev:h.d.rev};
  }
  const people = Object.keys(h.d.people).map(k => h.d.people[k]).filter(p => canSee_(me, p) && (isHead_(me) || p.active !== false));
  const ids = {}; people.forEach(p => ids[p.id] = 1);
  const evals = Object.keys(h.d.evals).map(k => h.d.evals[k]).filter(e => ids[e.pid]).map(summary_);
  return {ok:true, me:{u:me.u, n:me.n, role:me.role || '', head:isHead_(me)}, people:people, evals:evals,
          evaluators:isHead_(me) ? evalUsers_() : [], branchUsers:isHead_(me) ? branchUsers_() : [], rev:h.d.rev};
}

function evGet_(q) {
  const c = evCtx_(q); if (c.err) return c.err;
  const me = c.me;
  if (!monthOk_(q.month)) return {ok:false, msg:'شهر غير صالح'};
  const h = dataLoad_(), p = h.d.people[q.pid];
  if (isBranch_(me)) {   // مدير فرع: تقييمه المعتمد فقط، من غير تعديلات أو سجل
    if (!p || p.user !== me.u || p.active === false) return {ok:false, msg:'غير مسموح'};
    const e0 = h.d.evals[p.id + '|' + q.month];
    if (!e0 || e0.status !== 'approved') return {ok:true, person:{id:p.id, name:p.name, kind:p.kind, place:p.place || ''}, eval:null};
    return {ok:true, person:{id:p.id, name:p.name, kind:p.kind, place:p.place || ''},
            eval:{pid:e0.pid, month:e0.month, kind:e0.kind, items:e0.items, scores:e0.scores, note:e0.note || '', status:'approved', total:total_(e0), approvedAt:e0.approvedAt}};
  }
  if (!p || !canSee_(me, p)) return {ok:false, msg:'غير مسموح'};
  const key = p.id + '|' + q.month, e = h.d.evals[key] || null;
  if (e && !isHead_(me) && (e.headEdits || []).length && lastEdit_(e) > (e.seenAt || 0)) {
    withLock_(() => { const h2 = dataLoad_(), e2 = h2.d.evals[key]; if (e2) { e2.seenAt = Date.now(); dataSave_(h2); } return 1; });
  }
  return {ok:true, person:p, eval:e ? Object.assign({}, e, {total:total_(e)}) : null};
}

function cleanItems_(items) {
  if (!Array.isArray(items) || !items.length || items.length > 60) return null;
  const out = [], seen = {};
  for (let i = 0; i < items.length; i++) {
    const it = items[i] || {}, id = String(it.id || ''), mx = +it.max;
    if (!/^[A-Za-z0-9_]{1,24}$/.test(id) || seen[id] || !(mx > 0 && mx <= 1000)) return null;
    seen[id] = 1; out.push({id:id, l:str_(it.l, 100), max:mx});
  }
  return out;
}
function cleanScores_(items, sc) {
  const out = {};
  sc = sc || {};
  for (let i = 0; i < items.length; i++) {
    const v = sc[items[i].id];
    if (v === null || v === undefined || v === '') continue;
    const n = +v;
    if (!isFinite(n) || n < 0 || n > items[i].max) return null;
    out[items[i].id] = Math.round(n * 100) / 100;
  }
  return out;
}
function diff_(e, newScores, newNote) {
  const ch = [];
  e.items.forEach(i => {
    const a = e.scores[i.id], b = newScores[i.id];
    if (a !== b) ch.push({id:i.id, l:i.l, from:a === undefined ? null : a, to:b === undefined ? null : b});
  });
  if ((e.note || '') !== (newNote || '')) ch.push({id:'_note', l:'الملاحظات', from:e.note || '', to:newNote || ''});
  return ch;
}
function log_(e, me, act, note) {
  e.log = e.log || [];
  e.log.push({at:Date.now(), by:me.u, act:act, note:note || ''});
  if (e.log.length > 100) e.log = e.log.slice(-100);
}

function evSave_(q) {
  const c = evCtx_(q); if (c.err) return c.err;
  const me = c.me, head = isHead_(me);
  if (isBranch_(me)) return {ok:false, msg:'مدير الفرع بيشوف تقييمه بس'};
  if (!monthOk_(q.month)) return {ok:false, msg:'شهر غير صالح'};
  const h = dataLoad_(), p = h.d.people[q.pid];
  if (!p || !canSee_(me, p)) return {ok:false, msg:'غير مسموح'};
  if (p.active === false && !head) return {ok:false, msg:'الشخص ده موقوف'};
  const key = p.id + '|' + q.month;
  let e = h.d.evals[key] || null;
  let act = String(q.act || 'save');
  const now = Date.now(), existed = !!e;
  const noteIn = q.note === undefined ? null : str_(q.note, 1500);

  if (act === 'return') {
    if (!head) return {ok:false, msg:'لرئيس القطاع فقط'};
    if (!e || (e.status !== 'submitted' && e.status !== 'approved')) return {ok:false, msg:'مفيش تقييم مُرسل لإرجاعه'};
    e.status = 'returned'; e.returnNote = str_(q.returnNote, 500); e.updatedAt = now;
    log_(e, me, 'return', e.returnNote);
    dataSave_(h); return {ok:true, eval:Object.assign({}, e, {total:total_(e)})};
  }

  /* إنشاء/تحديث البنود والدرجات */
  let items;
  if (!e) {
    items = cleanItems_(q.items);
    if (!items) return {ok:false, msg:'بنود التقييم غير صالحة'};
    e = {pid:p.id, month:q.month, kind:p.kind, items:items, scores:{}, note:'', status:'draft', by:me.u, createdBy:me.u, createdAt:now, headEdits:[], log:[]};
  }
  const ownerEditable = !head && (e.status === 'draft' || e.status === 'returned');
  if (!head && !ownerEditable) return {ok:false, msg:'التقييم اتبعت لرئيس القطاع وبانتظار مراجعته، لا يمكن تعديله'};
  if (!head && p.evaluator !== me.u) return {ok:false, msg:'غير مسموح'};
  if (ownerEditable && q.items) { const it2 = cleanItems_(q.items); if (it2) { e.items = it2; } }
  const sc = q.scores === undefined ? e.scores : cleanScores_(e.items, q.scores);
  if (!sc) return {ok:false, msg:'درجة خارج المسموح لأحد البنود'};
  const note = noteIn === null ? (e.note || '') : noteIn;

  if (act === 'submit' && head && existed && e.createdBy !== me.u) act = 'approve';   // رئيس القطاع بيعتمد مش بيرسل
  if (head && existed && e.createdBy !== me.u) {
    const ch = diff_(e, sc, note);
    if (ch.length) e.headEdits.push({at:now, by:me.u, n:me.n, note:str_(q.editNote, 500), changes:ch});
  }
  e.scores = sc; e.note = note; e.updatedAt = now;
  if (!head) e.by = me.u;

  if (act === 'submit') {
    if (!filled_(e)) return {ok:false, msg:'لازم تدخل درجة كل البنود قبل الإرسال'};
    if (head && e.createdBy === me.u) { e.status = 'approved'; e.approvedAt = now; e.approvedBy = me.u; }
    else { e.status = 'submitted'; e.submittedAt = now; }
    e.returnNote = '';
    log_(e, me, 'submit', '');
  } else if (act === 'approve') {
    if (!head) return {ok:false, msg:'لرئيس القطاع فقط'};
    if (!filled_(e)) return {ok:false, msg:'لازم كل البنود تتدخل قبل الاعتماد'};
    e.status = 'approved'; e.approvedAt = now; e.approvedBy = me.u; e.returnNote = '';
    log_(e, me, 'approve', '');
  } else {
    log_(e, me, head ? 'edit' : 'save', '');
  }
  h.d.evals[key] = e;
  dataSave_(h);
  return {ok:true, eval:Object.assign({}, e, {total:total_(e)})};
}

function personSave_(q) {
  const me = auth_(q.token);
  if (!me) return {ok:false, code:'auth', msg:'انتهت الجلسة'};
  if (!isHead_(me)) return {ok:false, msg:'لرئيس القطاع فقط'};
  const x = q.person || {}, name = str_(x.name, 60);
  if (name.length < 2) return {ok:false, msg:'اكتب اسم الشخص'};
  const ev = evalUsers_().find(u => u.u === String(x.evaluator || ''));
  if (!ev) return {ok:false, msg:'اختار المقيِّم (مدير إقليمي أو مدير منطقة له حساب)'};
  const bu = x.user === undefined ? null : String(x.user || '');
  if (bu) { const br = getUser_(bu); if (!br || br.role !== 'branch') return {ok:false, msg:'حساب مدير الفرع لازم يكون يوزر بدور «مدير فرع»'}; }
  const h = dataLoad_(), now = Date.now();
  let p = x.id ? h.d.people[x.id] : null;
  if (x.id && !p) return {ok:false, msg:'الشخص غير موجود'};
  if (!p) {
    if (!KINDS_[x.kind]) return {ok:false, msg:'اختار النوع: مدير أو مشرف'};
    const id = 'p' + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
    p = {id:id, name:name, kind:x.kind, place:'', evaluator:ev.u, active:true, createdAt:now, moves:[], promos:[]};
    h.d.people[id] = p;
  } else if (p.evaluator !== ev.u) {
    p.moves = p.moves || [];
    p.moves.push({at:now, from:p.evaluator, to:ev.u, by:me.u, note:str_(x.moveNote, 200)});
    p.evaluator = ev.u;
  }
  p.name = name; p.place = str_(x.place, 60);
  if (bu !== null) p.user = bu;
  if (x.active === false) p.active = false; else if (x.active === true) p.active = true;
  dataSave_(h);
  return {ok:true, person:p};
}

function personPromote_(q) {
  const me = auth_(q.token);
  if (!me) return {ok:false, code:'auth', msg:'انتهت الجلسة'};
  if (!isHead_(me)) return {ok:false, msg:'لرئيس القطاع فقط'};
  const h = dataLoad_(), p = h.d.people[q.pid];
  if (!p) return {ok:false, msg:'الشخص غير موجود'};
  if (p.kind !== 'supervisor') return {ok:false, msg:'الترقية للمشرفين فقط'};
  p.promos = p.promos || [];
  p.promos.push({at:Date.now(), from:'supervisor', to:'manager', by:me.u});
  p.kind = 'manager';
  dataSave_(h);
  return {ok:true, person:p};
}

/* تغيير نوع الشخص: مشرف ⇄ مدير (رئيس القطاع فقط). التقييمات القديمة بتحتفظ بنوعها، والجديدة بتستخدم بنود النوع الجديد. */
function personSetKind_(q) {
  const me = auth_(q.token);
  if (!me) return {ok:false, code:'auth', msg:'انتهت الجلسة'};
  if (!isHead_(me)) return {ok:false, msg:'لرئيس القطاع فقط'};
  if (!KINDS_[q.kind]) return {ok:false, msg:'نوع غير صالح'};
  const h = dataLoad_(), p = h.d.people[q.pid];
  if (!p) return {ok:false, msg:'الشخص غير موجود'};
  if (p.kind === q.kind) return {ok:false, msg:'هو بالفعل ' + KINDS_[q.kind]};
  p.promos = p.promos || [];
  p.promos.push({at:Date.now(), from:p.kind, to:q.kind, by:me.u});
  p.kind = q.kind;
  dataSave_(h);
  return {ok:true, person:p};
}


/* ============================================================
   زيارات الفروع (Regional Managers › Visits)
   - المدير الإقليمي / مدير المنطقة / رئيس القطاع بيسجّل تقرير زيارة لفرع. التقرير بيظهر لرئيس القطاع فور حفظه، وهو بيعلّق عليه.
   - كل مسجّل بيشوف تقارير نفسه وتعليقات رئيس القطاع عليها؛ رئيس القطاع بيشوف الكل.
   - البيانات في ملف JSON لكل سنة على Drive (branch360-visits-YYYY.json) علشان الملفات تفضل صغيرة وسريعة.
   - حقول التقرير بتتحدد من js/config/visit-template.js، وكل تقرير بيحفظ نسخة منها.
   ============================================================ */
const VIS_TYPES_ = {text:1, textarea:1, number:1, date:1, select:1, yesno:1};
const dateOk_ = d => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(String(d || ''));
const visYear_ = id => { const m = /^v(\d{4})_[0-9a-f]{10}$/.exec(String(id || '')); return m ? m[1] : null; };

function visFile_(year, create) {
  const p = PROPS(), key = 'visFile:' + year, id = p.getProperty(key);
  let f = null;
  if (id) { try { f = DriveApp.getFileById(id); } catch (e) { f = null; } }
  if (!f) {
    if (!create) return null;
    f = DriveApp.createFile('branch360-visits-' + year + '.json', JSON.stringify({rev:1, items:{}}), MimeType.PLAIN_TEXT);
    p.setProperty(key, f.getId());
  }
  return f;
}
function visLoad_(year, create) {
  const f = visFile_(year, create);
  if (!f) return null;
  let d;
  try { d = JSON.parse(f.getBlob().getDataAsString()); } catch (e) { d = {rev:1}; }
  d.items = d.items || {};
  return {f:f, d:d};
}
function visStore_(h) { h.d.rev = (h.d.rev || 0) + 1; h.f.setContent(JSON.stringify(h.d)); }
function visCtx_(q) {
  const me = auth_(q.token);
  if (!me) return {err:{ok:false, code:'auth', msg:'انتهت الجلسة'}};
  if (!canEval_(me)) return {err:{ok:false, code:'role', msg:'تسجيل الزيارات لرئيس القطاع والمدير الإقليمي ومدير المنطقة فقط'}};
  return {me:me};
}
const visLastComment_ = v => (v.comments || []).reduce((m, c) => Math.max(m, c.at), 0);
function visUnseen_(me, v) {
  if (v.by === me.u) return visLastComment_(v) > (v.authorSeenAt || 0);          // المسجّل: تعليق جديد
  return isHead_(me) && (v.headSeenAt || 0) < v.updatedAt;                        // رئيس القطاع: تقرير جديد/معدّل
}
function visSummary_(me, v) {
  const first = (v.fields || []).map(f => v.data && v.data[f.id]).find(x => x) || '';
  return {id:v.id, branch:v.branch, date:v.date, by:v.by, byName:v.byName, createdAt:v.createdAt, updatedAt:v.updatedAt,
          comments:(v.comments || []).length, preview:String(first).slice(0, 140), unseen:visUnseen_(me, v)};
}
function visVisible_(me, v) { return isHead_(me) || v.by === me.u; }

function visList_(q) {
  const c = visCtx_(q); if (c.err) return c.err;
  const me = c.me, year = /^\d{4}$/.test(String(q.year || '')) ? String(q.year) : String(new Date().getFullYear());
  const h = visLoad_(year, false);
  const items = h ? Object.keys(h.d.items).map(k => h.d.items[k]).filter(v => visVisible_(me, v)).map(v => visSummary_(me, v)) : [];
  items.sort((a, b) => (b.date > a.date) - (b.date < a.date) || b.createdAt - a.createdAt);
  return {ok:true, me:{u:me.u, n:me.n, role:me.role || '', head:isHead_(me)}, year:year, items:items};
}

function visGet_(q) {
  const c = visCtx_(q); if (c.err) return c.err;
  const me = c.me, year = visYear_(q.id);
  if (!year) return {ok:false, msg:'تقرير غير صالح'};
  const h = visLoad_(year, false), v = h && h.d.items[q.id];
  if (!v || !visVisible_(me, v)) return {ok:false, msg:'غير مسموح أو غير موجود'};
  if (visUnseen_(me, v)) {
    withLock_(() => {
      const h2 = visLoad_(year, false), v2 = h2 && h2.d.items[q.id];
      if (v2) {
        if (v2.by === me.u) v2.authorSeenAt = Date.now(); else v2.headSeenAt = Date.now();
        visStore_(h2);
      }
      return 1;
    });
  }
  return {ok:true, visit:v};
}

function cleanFields_(fields) {
  if (!Array.isArray(fields) || fields.length > 40) return null;
  const out = [], seen = {};
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i] || {}, id = String(f.id || '');
    if (!/^[A-Za-z0-9_]{1,24}$/.test(id) || seen[id] || !VIS_TYPES_[f.type]) return null;
    seen[id] = 1;
    const o = {id:id, l:str_(f.l, 100), type:f.type};
    if (f.type === 'select') {
      if (!Array.isArray(f.options) || !f.options.length || f.options.length > 20) return null;
      o.options = f.options.map(x => str_(x, 60)).filter(x => x);
    }
    out.push(o);
  }
  return out;
}

function visSave_(q) {
  const c = visCtx_(q); if (c.err) return c.err;
  const me = c.me, now = Date.now();
  const branch = str_(q.branch, 80);
  if (branch.length < 2) return {ok:false, msg:'اكتب اسم الفرع'};
  if (!dateOk_(q.date)) return {ok:false, msg:'تاريخ الزيارة غير صالح'};
  const fields = cleanFields_(q.fields);
  if (!fields) return {ok:false, msg:'حقول التقرير غير صالحة'};
  const data = {}, src = q.data || {};
  for (let i = 0; i < fields.length; i++) {
    const val = src[fields[i].id];
    if (val === undefined || val === null || val === '') continue;
    data[fields[i].id] = str_(val, 3000);
  }
  let v, h, year;
  if (q.id) {
    year = visYear_(q.id);
    if (!year) return {ok:false, msg:'تقرير غير صالح'};
    h = visLoad_(year, false); v = h && h.d.items[q.id];
    if (!v) return {ok:false, msg:'التقرير غير موجود'};
    if (v.by !== me.u) return {ok:false, msg:'التعديل لصاحب التقرير فقط'};
  } else {
    year = String(new Date(now).getFullYear());
    h = visLoad_(year, true);
    v = {id:'v' + year + '_' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), by:me.u, byName:me.n, createdAt:now, comments:[], headSeenAt:0, authorSeenAt:now};
    h.d.items[v.id] = v;
  }
  v.branch = branch; v.date = q.date; v.fields = fields; v.data = data;
  v.updatedAt = Math.max(now, (v.headSeenAt || 0) + 1);   // دايمًا أحدث من آخر مرة رئيس القطاع فتحه
  if (isHead_(me) && v.by === me.u) v.headSeenAt = now;
  visStore_(h);
  return {ok:true, visit:v};
}

function visComment_(q) {
  const c = visCtx_(q); if (c.err) return c.err;
  const me = c.me;
  if (!isHead_(me)) return {ok:false, msg:'التعليق لرئيس القطاع فقط'};
  const text = str_(q.text, 1500);
  if (!text) return {ok:false, msg:'اكتب التعليق'};
  const year = visYear_(q.id);
  if (!year) return {ok:false, msg:'تقرير غير صالح'};
  const h = visLoad_(year, false), v = h && h.d.items[q.id];
  if (!v) return {ok:false, msg:'التقرير غير موجود'};
  v.comments = v.comments || [];
  v.comments.push({at:Math.max(Date.now(), (v.authorSeenAt || 0) + 1), by:me.u, n:me.n, text:text});
  if (v.comments.length > 100) v.comments = v.comments.slice(-100);
  if (v.by !== me.u) v.headSeenAt = Date.now(); else v.authorSeenAt = Date.now();
  visStore_(h);
  return {ok:true, visit:v};
}

function visDelete_(q) {
  const c = visCtx_(q); if (c.err) return c.err;
  const me = c.me, year = visYear_(q.id);
  if (!year) return {ok:false, msg:'تقرير غير صالح'};
  const h = visLoad_(year, false), v = h && h.d.items[q.id];
  if (!v) return {ok:true};
  if (!isHead_(me) && !(v.by === me.u && !(v.comments || []).length)) return {ok:false, msg:'مينفعش تحذف تقرير عليه تعليقات'};
  delete h.d.items[q.id];
  visStore_(h);
  return {ok:true};
}


/* ============================================================
   مرجع الفروع — كارت تعريفي لكل فرع (الإعدادات › الفروع)
   - الكارت: الاسم عربي + إنجليزي، المحافظة، نوع الفرع (بنك فقط / بنك ودليفري)، وخدمات التمريض الثلاث.
   - أي مستخدم داخل بيقدر يقرا القايمة (زرار «الفروع» + اقتراحات في النماذج)، والتعديل للمطوّر فقط.
   - متخزنة في Script Properties على أجزاء صغيرة (الحد 9KB للقيمة الواحدة).
   - القايمة القديمة (أسماء فقط) بتتحوّل تلقائيًا لكروت.
   ============================================================ */
const BR_CHUNK = 2500, BR_MAX = 300, BR_TYPES_ = {bank:1, bankdel:1};
function brNorm_(x) {
  const o = (x && typeof x === 'object') ? x : {ar:x};
  const ar = String(o.ar == null ? '' : o.ar).replace(/\s+/g, ' ').trim().slice(0, 80);
  if (ar.length < 2) return null;
  return {ar:ar, en:str_(o.en, 80), gov:str_(o.gov, 40), type:BR_TYPES_[o.type] ? o.type : '',
          nIn:!!o.nIn, nRep:!!o.nRep, nNurse:!!o.nNurse};
}
function brLoad_() {
  const p = PROPS(), n = +(p.getProperty('br:n') || 0);
  let s = '';
  for (let i = 0; i < n; i++) s += p.getProperty('br:' + i) || '';
  if (!s) return [];
  if (s.charAt(0) === '[') { try { return JSON.parse(s).map(brNorm_).filter(Boolean); } catch (e) { return []; } }
  return s.split('\n').map(brNorm_).filter(Boolean);     // صيغة قديمة: اسم في كل سطر
}
function brStore_(arr) {
  const p = PROPS(), old = +(p.getProperty('br:n') || 0), s = JSON.stringify(arr), chunks = [];
  for (let i = 0; i < s.length; i += BR_CHUNK) chunks.push(s.slice(i, i + BR_CHUNK));
  chunks.forEach((c, i) => p.setProperty('br:' + i, c));
  for (let i = chunks.length; i < old; i++) p.deleteProperty('br:' + i);
  p.setProperty('br:n', String(chunks.length));
  p.setProperty('br:rev', String(Date.now()));
}
function brGet_(q) {
  const me = auth_(q.token);
  if (!me) return {ok:false, code:'auth', msg:'انتهت الجلسة'};
  return {ok:true, branches:brLoad_(), rev:+(PROPS().getProperty('br:rev') || 0)};
}
function brSave_(q) {
  const me = auth_(q.token);
  if (!me) return {ok:false, code:'auth', msg:'انتهت الجلسة'};
  if (!me.admin) return {ok:false, msg:'تعديل الفروع للمطوّر فقط'};
  if (!Array.isArray(q.list)) return {ok:false, msg:'قايمة غير صالحة'};
  const seen = {}, out = [];
  for (let i = 0; i < q.list.length; i++) {
    const b = brNorm_(q.list[i]);
    if (!b) continue;
    const k = b.ar.toLowerCase();
    if (seen[k]) continue;
    seen[k] = 1; out.push(b);
  }
  if (out.length > BR_MAX) return {ok:false, msg:'الحد الأقصى ' + BR_MAX + ' فرع'};
  brStore_(out);
  return {ok:true, branches:out, rev:+PROPS().getProperty('br:rev')};
}
