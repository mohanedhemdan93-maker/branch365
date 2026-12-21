/* ===== Managers evaluation › تقييمات المديرين =====
   - رئيس القطاع: يضيف المدير/المشرف، ينقله لمقيِّم تاني، يرقّي المشرف لمدير، يراجع التقييمات ويعتمدها أو يعدّلها أو يرجّعها.
   - المدير الإقليمي / مدير المنطقة: يقيّم المنسوبين ليه كل شهر ويرسل التقييم لرئيس القطاع، ويشوف تعديلاته.
   - البيانات على السيرفر (Apps Script) علشان تتشارك بين المستخدمين. بنود التقييم: js/config/eval-templates.js */
(function(){'use strict';
const el=id=>document.getElementById(id);
const MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const mLabel=m=>{const a=m.split('-');return MONTHS[+a[1]-1]+' '+a[0]};
const nowM=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const STAT={none:'لم يُقيَّم',draft:'مسودة',returned:'مُرتجع للتعديل',submitted:'بانتظار المراجعة',approved:'معتمد'};
const KIND={manager:'مدير',supervisor:'مشرف'};
const ROLE={head:'رئيس القطاع',regional:'مدير إقليمي',area:'مدير منطقة',branch:'مدير فرع'};
const dt=t=>new Date(t).toLocaleString('ar-EG',{dateStyle:'short',timeStyle:'short'});
const pct=v=>(+v).toLocaleString('en',{maximumFractionDigits:1})+'%';
const num=v=>(+v).toLocaleString('en',{maximumFractionDigits:2});
let S={me:null,people:[],evals:[],evaluators:[],branchUsers:[],ownMonth:'',month:nowM(),pid:null,cur:null,wasUnseen:false,busy:false,filter:{kind:'',ev:'',st:'',q:''},err:''};

const box=()=>el('meBox');
const chip=st=>'<span class="me-chip '+st+'">'+STAT[st]+'</span>';
const evName=u=>{const x=S.evaluators.find(e=>e.u===u);return x?x.n:(S.me&&S.me.u===u?S.me.n:u)};
const person=id=>S.people.find(p=>p.id===id);
function evMap(){const m={};S.evals.forEach(e=>{(m[e.pid]=m[e.pid]||{})[e.month]=e});return m}
function monthsFor(pid){
  const set=new Set([nowM(),S.month]);const d=new Date();
  for(let i=0;i<24;i++){set.add(new Date(d.getFullYear(),d.getMonth()-i,1).toISOString().slice(0,7).replace(/^(\d{4})-(\d{2}).*/,'$1-$2'))}
  S.evals.filter(e=>e.pid===pid).forEach(e=>set.add(e.month));
  return [...set].sort().reverse();
}
const tplItems=kind=>JSON.parse(JSON.stringify((EVAL_TEMPLATES[kind]||EVAL_TEMPLATES.manager).items));
const setSum=e=>{const i=S.evals.findIndex(x=>x.pid===e.pid&&x.month===e.month);const r={pid:e.pid,month:e.month,kind:e.kind,status:e.status,total:e.total,by:e.by,edited:(e.headEdits||[]).length>0,unseen:false};if(i>=0)S.evals[i]=r;else S.evals.push(r)};
const toast=m=>{if(typeof Auth!=='undefined')Auth.toast(m)};

/* ---------- تحميل ---------- */
async function open(){
  const b=box();
  if(typeof Auth==='undefined'||Auth.mode!=='remote'){b.innerHTML='<div class="box"><h2>المزامنة غير مفعّلة</h2><p class="note">تقييمات المديرين بتحتاج سيرفر المزامنة (Google Apps Script) علشان البيانات تتشارك بين رئيس القطاع والمديرين. فعّلها حسب الخطوات في README (قسم المزامنة التلقائية)، وبعدين اعمل لكل مدير يوزر بدوره من لوحة المستخدمين.</p></div>';return}
  b.innerHTML='<p class="note">جاري التحميل...</p>';
  const r=await Auth.call('ev_load');
  if(!r.ok){b.innerHTML='<div class="box"><h2>تعذّر فتح الصفحة</h2><p class="note">'+esc(r.msg||'خطأ')+'</p><button class="bk" id="meRetry" type="button">إعادة المحاولة</button></div>';const rb=el('meRetry');if(rb)rb.onclick=open;return}
  S.me=r.me;S.people=r.people;S.evals=r.evals;S.evaluators=r.evaluators||[];S.branchUsers=r.branchUsers||[];S.pid=null;S.cur=null;
  render();
}
function render(){if(S.me&&S.me.own)return renderOwn();S.pid?renderPerson():renderList()}

/* ---------- مدير فرع: تقييمه المعتمد فقط (قراءة) ---------- */
function renderOwn(){
  const ps=S.people;
  el('meSt').textContent=S.me.n+' — مدير فرع';
  if(!ps.length){box().innerHTML='<div class="box"><h2>تقييمي</h2><p class="note">مفيش حساب تقييم مربوط بيوزرك لسه. كلّم رئيس القطاع علشان يربط حسابك.</p></div>';return}
  if(!S.pid||!person(S.pid))S.pid=ps[0].id;
  const p=person(S.pid),hist=S.evals.filter(x=>x.pid===p.id).sort((a,b)=>b.month.localeCompare(a.month));
  if(!hist.some(h=>h.month===S.ownMonth))S.ownMonth=hist[0]?hist[0].month:'';
  box().innerHTML='<div class="me-ph"><div class="me-pt"><h2>تقييمي — '+esc(p.name)+' <span class="me-kind k-'+p.kind+'">'+KIND[p.kind]+'</span></h2><div class="note">'+(p.place?esc(p.place)+' · ':'')+'بتظهر هنا التقييمات المعتمدة من رئيس القطاع فقط.</div></div>'
   +(ps.length>1?'<select id="meOwnP">'+ps.map(x=>'<option value="'+x.id+'"'+(x.id===p.id?' selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select>':'')+'</div>'
   +(hist.length?'<div class="box me-fm"><div class="me-fh"><h2>تقييم شهر</h2><select id="meOwnM">'+hist.map(h=>'<option value="'+h.month+'"'+(h.month===S.ownMonth?' selected':'')+'>'+mLabel(h.month)+'</option>').join('')+'</select>'+chip('approved')+'<b class="me-tot" id="meOwnT"></b></div><div id="meOwn"><p class="note">جاري التحميل...</p></div></div>'
     +'<div class="box"><h2>الشهور السابقة</h2><div class="scr"><table class="me-t"><thead><tr><th>الشهر</th><th>النسبة</th><th></th></tr></thead><tbody>'+hist.map(h=>'<tr><td>'+mLabel(h.month)+'</td><td><b>'+pct(h.total)+'</b></td><td><button class="bk" type="button" data-a="om" data-m="'+h.month+'">فتح</button></td></tr>').join('')+'</tbody></table></div></div>'
    :'<div class="box"><p class="note">لسه مفيش تقييم معتمد ليك.</p></div>');
  if(S.ownMonth)loadOwn();
}
async function loadOwn(){
  const m=S.ownMonth,r=await Auth.call('ev_get',{pid:S.pid,month:m});
  if(m!==S.ownMonth)return;const c=el('meOwn');if(!c)return;
  if(!r.ok||!r.eval){c.innerHTML='<p class="note">'+esc(r.msg||'مفيش تقييم معتمد لهذا الشهر.')+'</p>';return}
  el('meOwnT').textContent=pct(r.eval.total);
  c.innerHTML='<div class="me-items">'+r.eval.items.map(i=>{const v=r.eval.scores[i.id];return '<div class="me-it"><span>'+esc(i.l)+'</span><span class="me-in"><b>'+(v==null?'—':num(v))+'</b> <small>/ '+num(i.max)+'</small></span></div>'}).join('')+'</div>'
   +(r.eval.note?'<div class="me-nt">ملاحظات<div class="note" style="white-space:pre-wrap">'+esc(r.eval.note)+'</div></div>':'');
}

/* ---------- قايمة الأشخاص ---------- */
function renderList(){
  const m=S.month,EM=evMap(),f=S.filter,head=S.me.head;
  const stOf=p=>((EM[p.id]||{})[m]||{status:'none'}).status;
  const act=S.people.filter(p=>p.active!==false);
  const cnt={none:0,draft:0,returned:0,submitted:0,approved:0};act.forEach(p=>cnt[stOf(p)]++);
  const pendAll=S.evals.filter(e=>e.status==='submitted').length;
  let list=S.people.filter(p=>(!f.kind||p.kind===f.kind)&&(!f.ev||p.evaluator===f.ev)&&(!f.st||stOf(p)===f.st)&&(!f.q||(p.name+' '+(p.place||'')).includes(f.q)));
  list.sort((a,b)=>(a.active===false)-(b.active===false)||a.name.localeCompare(b.name,'ar'));
  const months=monthsFor('');
  box().innerHTML=
   '<div class="me-bar">'
   +'<div class="me-month"><button type="button" class="bk" data-a="pm" aria-label="الشهر السابق">›</button><select id="meMonth">'+months.map(x=>'<option value="'+x+'"'+(x===m?' selected':'')+'>'+mLabel(x)+'</option>').join('')+'</select><button type="button" class="bk" data-a="nm" aria-label="الشهر التالي">‹</button></div>'
   +'<div class="me-stats">'+['approved','submitted','returned','draft','none'].map(k=>'<button type="button" class="me-st '+k+(f.st===k?' on':'')+'" data-a="fst" data-v="'+k+'"><b>'+cnt[k]+'</b>'+STAT[k]+'</button>').join('')+'</div>'
   +'<div class="me-tools"><input type="search" id="meQ" placeholder="بحث بالاسم أو المكان" value="'+esc(f.q)+'">'
   +'<select id="meKind"><option value="">مدير ومشرف</option><option value="manager"'+(f.kind=='manager'?' selected':'')+'>المديرين</option><option value="supervisor"'+(f.kind=='supervisor'?' selected':'')+'>المشرفين</option></select>'
   +(head?'<select id="meEv"><option value="">كل المقيِّمين</option>'+S.evaluators.map(x=>'<option value="'+esc(x.u)+'"'+(f.ev===x.u?' selected':'')+'>'+esc(x.n)+' ('+ROLE[x.role]+')</option>').join('')+'</select>':'')
   +'<button type="button" class="bk" data-a="refresh">تحديث ↻</button>'
   +(head?'<button type="button" class="bk me-add" data-a="add">＋ إضافة مدير / مشرف</button>':'')
   +'</div></div>'
   +(head&&pendAll?'<div class="me-alert">🔔 في '+pendAll+' تقييم بانتظار مراجعتك (في كل الشهور).</div>':'')
   +(f.st||f.kind||f.ev||f.q?'<div class="note me-fl">عرض '+list.length+' من '+S.people.length+' — <a href="#" data-a="clr">إلغاء الفلاتر</a></div>':'')
   +(list.length?'<div class="me-grid">'+list.map(p=>{const e=(EM[p.id]||{})[m],st=e?e.status:'none';
      return '<button type="button" class="me-card'+(p.active===false?' off':'')+'" data-pid="'+p.id+'"><div class="me-nm">'+esc(p.name)+' <span class="me-kind k-'+p.kind+'">'+KIND[p.kind]+'</span>'+(p.active===false?' <span class="me-kind off">موقوف</span>':'')+'</div>'
        +'<div class="me-pl">'+(p.place?esc(p.place)+' · ':'')+'المقيِّم: '+esc(evName(p.evaluator))+'</div>'
        +'<div class="me-sl">'+chip(st)+(e&&e.status!=='none'?' <b class="me-tot">'+pct(e.total)+'</b>':'')+(e&&e.unseen?' <span class="me-new">✎ تعديلات رئيس القطاع</span>':(e&&e.edited?' <span class="me-ed">✎ معدّل</span>':''))+'</div></button>'}).join('')+'</div>'
     :'<div class="box"><p class="note">'+(S.people.length?'مفيش نتايج بالفلاتر الحالية.':(head?'لسه مفيش مديرين ولا مشرفين. اضغط «إضافة مدير / مشرف» وابدأ.':'لسه مفيش أحد منسوب ليك للتقييم. رئيس القطاع هو اللي بيضيف وينسب.'))+'</p></div>');
  const h1=document.querySelector('#mgrEval .sbar h1');el('meSt').textContent=S.me.n+' — '+(S.me.head?'رئيس القطاع':ROLE[S.me.role]||'');
}

/* ---------- صفحة شخص ---------- */
async function openPerson(pid){S.pid=pid;S.cur=null;renderPerson();await loadEval()}
async function loadEval(){
  const p=person(S.pid);if(!p)return;
  const sum=S.evals.find(e=>e.pid===p.id&&e.month===S.month);S.wasUnseen=!!(sum&&sum.unseen);
  const r=await Auth.call('ev_get',{pid:p.id,month:S.month});
  if(!r.ok){toast(r.msg||'تعذر تحميل التقييم');return}
  S.cur=r.eval;if(sum)sum.unseen=false;renderPerson();
}
function editable(p,e){
  if(S.me.head)return true;
  return p.evaluator===S.me.u&&(!e||e.status==='draft'||e.status==='returned');
}
function renderPerson(){
  const p=person(S.pid);if(!p){S.pid=null;return renderList()}
  const head=S.me.head,e=S.cur,months=monthsFor(p.id),EM=evMap()[p.id]||{};
  const items=e?e.items:tplItems(p.kind),ed=editable(p,e),mine=head&&(!e||e.createdBy===S.me.u);
  const st=e?e.status:'none';
  const hist=S.evals.filter(x=>x.pid===p.id).sort((a,b)=>b.month.localeCompare(a.month));
  box().innerHTML=
   '<div class="me-ph"><button class="bk" type="button" data-a="back">⮌ القايمة</button>'
   +'<div class="me-pt"><h2>'+esc(p.name)+' <span class="me-kind k-'+p.kind+'">'+KIND[p.kind]+'</span>'+(p.active===false?' <span class="me-kind off">موقوف</span>':'')+'</h2>'
   +'<div class="note">'+(p.place?esc(p.place)+' · ':'')+'المقيِّم: <b>'+esc(evName(p.evaluator))+'</b>'
   +(p.user?' · حساب مدير الفرع: '+esc((S.branchUsers.find(b=>b.u===p.user)||{n:p.user}).n):'')+((p.moves||[]).length?' · اتنقل '+p.moves.length+' مرة':'')+((p.promos||[]).length?' · اتغيّر نوعه '+p.promos.length+' مرة':'')+'</div></div>'
   +(head?'<div class="me-pa"><button class="bk" type="button" data-a="editp">✎ تعديل / نقل لمقيِّم آخر</button>'+(p.kind==='supervisor'?'<button class="bk" type="button" data-a="promote">⬆ ترقية لمدير</button>':'<button class="bk" type="button" data-a="demote">⬇ تحويل لمشرف</button>')+'</div>':'')
   +'</div>'
   +'<div class="box me-fm"><div class="me-fh"><h2>تقييم شهر</h2><select id="meMonth2">'+months.map(x=>{const s=(EM[x]||{}).status;return '<option value="'+x+'"'+(x===S.month?' selected':'')+'>'+mLabel(x)+(s?' — '+STAT[s]:'')+'</option>'}).join('')+'</select>'
   +chip(st)+'<b class="me-tot" id="meTot">'+(e?pct(e.total):'')+'</b></div>'
   +(S.wasUnseen&&e&&(e.headEdits||[]).length&&!head?'<div class="me-alert">✎ رئيس القطاع عدّل على هذا التقييم، التفاصيل في «تعديلات رئيس القطاع» تحت.</div>':'')
   +(st==='returned'&&e.returnNote?'<div class="me-alert warn">↩ رئيس القطاع رجّع التقييم للتعديل: '+esc(e.returnNote)+'</div>':'')
   +(!S.cur&&!ed?'<p class="note">مفيش تقييم لهذا الشهر.</p>':
     '<div class="me-items">'+items.map(i=>{const v=e&&e.scores?e.scores[i.id]:undefined;
       return '<label class="me-it"><span>'+esc(i.l)+'</span><span class="me-in"><input type="number" inputmode="decimal" step="0.5" min="0" max="'+i.max+'" data-it="'+i.id+'" data-max="'+i.max+'" value="'+(v==null?'':v)+'"'+(ed?'':' disabled')+'> <small>/ '+num(i.max)+'</small></span></label>'}).join('')+'</div>'
     +'<label class="me-nt">ملاحظات<textarea id="meNote" rows="3" maxlength="1500"'+(ed?'':' disabled')+'>'+esc(e?e.note||'':'')+'</textarea></label>'
     +(head&&!mine?'<label class="me-nt">سبب تعديلك (بيظهر للمقيِّم)<input type="text" id="meEditNote" maxlength="500" placeholder="اختياري"></label>':'')
     +'<div class="ad-err" id="meErr" role="alert"></div><div class="me-btns">'+buttons(p,e,ed,mine)+'</div>'
     +(!ed?'<p class="note">'+(st==='submitted'?'التقييم اتبعت لرئيس القطاع وبانتظار مراجعته.':st==='approved'?'التقييم معتمد.':'ليس لديك صلاحية تعديل هذا التقييم.')+'</p>':''))
   +'</div>'
   +editsHtml(e)
   +'<div class="box"><h2>الشهور السابقة</h2>'+(hist.length?'<div class="scr"><table class="me-t"><thead><tr><th>الشهر</th><th>النوع</th><th>النسبة</th><th>الحالة</th><th></th></tr></thead><tbody>'
      +hist.map(h=>'<tr data-m="'+h.month+'"><td>'+mLabel(h.month)+'</td><td>'+KIND[h.kind]+'</td><td><b>'+pct(h.total)+'</b></td><td>'+chip(h.status)+(h.edited?' <span class="me-ed">✎ معدّل</span>':'')+'</td><td><button class="bk" type="button" data-a="gm" data-m="'+h.month+'">فتح</button></td></tr>').join('')
      +'</tbody></table></div>':'<p class="note">لسه مفيش تقييمات سابقة.</p>')+'</div>'
   +(e&&(e.log||[]).length?'<details class="box"><summary><b>سجل الحركة</b></summary><ul class="me-log">'+e.log.slice().reverse().map(l=>'<li>'+dt(l.at)+' — '+esc(({save:'حفظ',submit:'إرسال',approve:'اعتماد',edit:'تعديل رئيس القطاع','return':'إرجاع للتعديل'})[l.act]||l.act)+' — '+esc(l.by)+(l.note?' ('+esc(l.note)+')':'')+'</li>').join('')+'</ul></details>':'');
  calcTotal();
}
function buttons(p,e,ed,mine){
  const head=S.me.head;if(!ed)return '';
  if(!head)return '<button class="bk" data-a="save" type="button">حفظ كمسودة</button><button class="bk me-go" data-a="submit" type="button">إرسال لرئيس القطاع</button>';
  if(mine)return '<button class="bk" data-a="save" type="button">حفظ مسودة</button><button class="bk me-go" data-a="submit" type="button">حفظ واعتماد</button>';
  return '<button class="bk" data-a="save" type="button">حفظ تعديلاتي</button><button class="bk me-go" data-a="approve" type="button">اعتماد</button>'+((e&&(e.status==='submitted'||e.status==='approved'))?'<button class="bk me-ret" data-a="return" type="button">إرجاع للمقيِّم</button>':'');
}
function editsHtml(e){
  const h=e&&e.headEdits||[];if(!h.length)return '';
  return '<div class="box me-eds"><h2>تعديلات رئيس القطاع</h2>'+h.slice().reverse().map(x=>'<div class="me-ed1"><div class="note">'+dt(x.at)+' — '+esc(x.n||x.by)+(x.note?' — «'+esc(x.note)+'»':'')+'</div><ul>'+x.changes.map(c=>'<li><b>'+esc(c.l)+'</b>: '+(c.id==='_note'?'<del>'+esc(c.from||'—')+'</del> ← '+esc(c.to||'—'):'<del>'+(c.from==null?'—':num(c.from))+'</del> ← <b>'+(c.to==null?'—':num(c.to))+'</b>')+'</li>').join('')+'</ul></div>').join('')+'</div>';
}
function collect(){
  const sc={};let bad='';
  box().querySelectorAll('[data-it]').forEach(i=>{if(i.value==='')return;const v=+i.value,mx=+i.dataset.max;if(!isFinite(v)||v<0||v>mx)bad='الدرجة لازم تكون بين 0 و '+num(mx);else sc[i.dataset.it]=v});
  return {scores:sc,note:(el('meNote')||{value:''}).value,bad};
}
function calcTotal(){
  const t=el('meTot');if(!t)return;
  let s=0,m=0,any=false;box().querySelectorAll('[data-it]').forEach(i=>{m+=+i.dataset.max;if(i.value!==''){s+=+i.value;any=true}});
  t.textContent=any&&m?pct(s/m*100):'';
}

/* ---------- حفظ / إرسال / اعتماد / إرجاع ---------- */
async function doSave(act){
  if(S.busy)return;const p=person(S.pid),c=collect(),err=el('meErr');
  if(c.bad){err.textContent=c.bad;return}
  const body={pid:p.id,month:S.month,act,scores:c.scores,note:c.note};
  if(!S.cur)body.items=tplItems(p.kind);
  const en=el('meEditNote');if(en)body.editNote=en.value;
  if(act==='approve'&&!confirm('اعتماد تقييم '+p.name+' عن شهر '+mLabel(S.month)+'؟'))return;
  if(act==='submit'&&!S.me.head&&!confirm('إرسال التقييم لرئيس القطاع؟ مش هتقدر تعدّله بعد الإرسال إلا لو رجّعه لك.'))return;
  busy(true);const r=await Auth.call('ev_save',body);busy(false);
  if(!r.ok){err.textContent=r.msg||'تعذر الحفظ';return}
  S.cur=r.eval;setSum(r.eval);S.wasUnseen=false;
  toast(act==='save'?'تم الحفظ':act==='return'?'تم الإرجاع':act==='approve'?'تم الاعتماد':(S.me.head?'تم الحفظ والاعتماد':'تم الإرسال لرئيس القطاع'));renderPerson();
}
async function doReturn(){
  if(S.busy)return;const note=prompt('سبب الإرجاع للمقيِّم (بيظهر له):','');if(note===null)return;
  busy(true);const r=await Auth.call('ev_save',{pid:S.pid,month:S.month,act:'return',returnNote:note});busy(false);
  if(!r.ok){el('meErr').textContent=r.msg||'تعذر الإرجاع';return}
  S.cur=r.eval;setSum(r.eval);toast('تم الإرجاع للمقيِّم');renderPerson();
}
function busy(b){S.busy=b;box().querySelectorAll('.me-btns button').forEach(x=>x.disabled=b)}

/* ---------- نافذة إضافة / تعديل / نقل ---------- */
function personDialog(p){
  const isNew=!p,old=p&&p.evaluator;
  const d=document.createElement('div');d.id='meModal';
  d.innerHTML='<form class="ad-card me-dlg" autocomplete="off"><div class="ad-top"><h2>'+(isNew?'إضافة مدير / مشرف':'تعديل بيانات '+esc(p.name))+'</h2><button type="button" class="ad-x" data-x="1" aria-label="إغلاق">✕</button></div><div class="ad-body"><div class="ad-grid">'
   +'<label>الاسم<input name="name" value="'+esc(p?p.name:'')+'" maxlength="60" required></label>'
   +(isNew?'<label>النوع<select name="kind"><option value="manager">مدير</option><option value="supervisor">مشرف</option></select></label>':'')
   +'<label>المكان / الفرع (اختياري)<input name="place" list="meBr" value="'+esc(p?p.place||'':'')+'" maxlength="60" autocomplete="off"><datalist id="meBr">'+((typeof Branches!=='undefined')?Branches.names():[]).map(b=>'<option value="'+esc(b)+'">').join('')+'</datalist></label>'
   +'<label>المقيِّم (يقيّمه كل شهر)<select name="evaluator">'+(S.evaluators.length?'':'<option value="">— مفيش مقيِّمين —</option>')+S.evaluators.map(x=>'<option value="'+esc(x.u)+'"'+(p&&p.evaluator===x.u?' selected':'')+'>'+esc(x.n)+' ('+ROLE[x.role]+')</option>').join('')+'</select></label>'
   +'<label>حساب مدير الفرع (علشان يشوف تقييمه هو بس)<select name="user"><option value="">— بدون —</option>'+S.branchUsers.map(x=>'<option value="'+esc(x.u)+'"'+(p&&p.user===x.u?' selected':'')+'>'+esc(x.n)+'</option>').join('')+'</select></label>'
   +'<label id="meMvN" hidden>ملاحظة النقل (اختياري)<input name="moveNote" maxlength="200"></label>'
   +(isNew?'':'<label class="ad-sw"><input type="checkbox" name="active"'+(p.active!==false?' checked':'')+'> نشط (الإيقاف بيخفيه عن المقيِّم ويفضل تاريخه)</label>')
   +'</div>'+(S.evaluators.length?'':'<p class="note">لازم تعمل يوزر بدور «مدير إقليمي» أو «مدير منطقة» الأول من لوحة المستخدمين.</p>')
   +'<div class="ad-err" id="mdErr" role="alert"></div><div class="ad-bar end"><button type="button" class="ad-b" data-x="1">إلغاء</button><button type="submit" class="ad-b pr">حفظ</button></div></div></form>';
  document.body.appendChild(d);
  const f=d.querySelector('form'),E=f.elements;
  E.evaluator.onchange=()=>{el('meMvN').hidden=isNew||E.evaluator.value===old};
  d.addEventListener('click',ev=>{if(ev.target===d||ev.target.dataset.x)d.remove()});
  f.onsubmit=async ev=>{ev.preventDefault();
    const x={id:p?p.id:undefined,name:E.name.value,place:E.place.value,evaluator:E.evaluator.value,moveNote:E.moveNote.value,user:E.user.value};
    if(isNew)x.kind=E.kind.value;else x.active=E.active.checked;
    const r=await Auth.call('person_save',{person:x});
    if(!r.ok){el('mdErr').textContent=r.msg||'تعذر الحفظ';return}
    d.remove();toast(isNew?'تمت الإضافة':'تم الحفظ');
    const keep=S.pid;await reload();if(keep&&person(keep))openPerson(keep)};
}
async function reload(){
  const r=await Auth.call('ev_load');if(!r.ok){toast(r.msg||'تعذر التحديث');return}
  S.me=r.me;S.people=r.people;S.evals=r.evals;S.evaluators=r.evaluators||[];S.branchUsers=r.branchUsers||[];S.pid=null;S.cur=null;render();
}

/* ---------- الأحداث ---------- */
function shiftMonth(d){const ms=monthsFor('').slice().reverse(),i=ms.indexOf(S.month)+d;if(i>=0&&i<ms.length){S.month=ms[i];S.pid?loadEval():renderList()}}
box().addEventListener('click',e=>{
  const c=e.target.closest('[data-pid]');if(c){openPerson(c.dataset.pid);return}
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='pm')shiftMonth(-1);else if(a==='nm')shiftMonth(1);
  else if(a==='fst'){S.filter.st=S.filter.st===b.dataset.v?'':b.dataset.v;renderList()}
  else if(a==='clr'){e.preventDefault();S.filter={kind:'',ev:'',st:'',q:''};renderList()}
  else if(a==='refresh')reload();
  else if(a==='add')personDialog(null);
  else if(a==='back'){S.pid=null;S.cur=null;renderList()}
  else if(a==='editp')personDialog(person(S.pid));
  else if(a==='promote'||a==='demote'){const p=person(S.pid),to=a==='promote'?'manager':'supervisor';if(confirm((a==='promote'?'ترقية ':'تحويل ')+p.name+' من '+KIND[p.kind]+' إلى '+KIND[to]+'؟\nالتقييمات الجديدة هتستخدم بنود '+KIND[to]+'، والتقييمات السابقة تفضل كما هي.'))Auth.call('person_setkind',{pid:p.id,kind:to}).then(async r=>{if(!r.ok){toast(r.msg||'تعذر التغيير');return}toast('تم تغيير النوع إلى '+KIND[to]);const k=S.pid;await reload();openPerson(k)})}
  else if(a==='gm'){S.month=b.dataset.m;loadEval()}
  else if(a==='om'){S.ownMonth=b.dataset.m;renderOwn()}
  else if(a==='save')doSave('save');else if(a==='submit')doSave('submit');else if(a==='approve')doSave('approve');else if(a==='return')doReturn();
});
box().addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='meMonth'){S.month=t.value;renderList()}
  else if(t.id==='meMonth2'){S.month=t.value;loadEval()}
  else if(t.id==='meOwnM'){S.ownMonth=t.value;renderOwn()}
  else if(t.id==='meOwnP'){S.pid=t.value;S.ownMonth='';renderOwn()}
  else if(t.id==='meKind'){S.filter.kind=t.value;renderList()}
  else if(t.id==='meEv'){S.filter.ev=t.value;renderList()}
});
box().addEventListener('input',e=>{
  if(e.target.id==='meQ'){S.filter.q=e.target.value.trim();const p=e.target.selectionStart;renderList();const q=el('meQ');if(q){q.focus();q.setSelectionRange(p,p)}}
  else if(e.target.matches&&e.target.matches('[data-it]'))calcTotal();
});
window.addEventListener('b360:mgrEval',open);
if(typeof mkPin=='function')mkPin(document.querySelector('#mgrEval .sbar h1'),
 'طريقة العمل:\n• رئيس القطاع بيضيف المدير أو المشرف ويحدد المقيِّم (مدير إقليمي أو مدير منطقة له يوزر)، ويقدر يربط المدير بحسابه علشان يشوف تقييمه المعتمد فقط.\n• كل شهر المقيِّم بيدخل درجات البنود ويحفظ مسودة، وبعدين «يرسل لرئيس القطاع».\n• رئيس القطاع بيراجع: يعتمد، أو يعدّل الدرجات (والتعديل بيظهر للمقيِّم قبل وبعد)، أو يرجّع التقييم للمقيِّم للتعديل.\n• رئيس القطاع يقدر ينقل الشخص لمقيِّم تاني (تاريخه بيفضل معاه) ويغيّر نوعه من مشرف لمدير أو العكس (البنود الجديدة بتبقى بنود النوع الجديد).\n• نسبة التقييم = مجموع الدرجات ÷ مجموع الدرجات العظمى. بنود التقييم من js/config/eval-templates.js.');
})();
