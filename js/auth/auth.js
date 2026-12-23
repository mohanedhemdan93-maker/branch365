/* ============================================================
   نظام المستخدمين والصلاحيات (Auth)
   - تسجيل الدخول، الجلسة، إخفاء كل عنصر مش مسموح بيه، حماية التنقل.
   - وضعين (بيتحدد من js/config/sync-config.js):
       محلي  : SYNC.url فاضي  ← اليوزرات على الجهاز + ملف users-data.js
       مزامنة: SYNC.url مكتوب ← اليوزرات على سيرفر Google Apps Script، وأي تعديل بيظهر على كل الأجهزة
   - إدارة اليوزرات (إضافة/تعديل/حذف) في js/auth/admin-panel.js
   ملحوظة أمان: الصلاحيات بتتطبق داخل المتصفح (Front-end)، فهي بتمنع الاستخدام العادي مش الاختراق المتعمد.
   ============================================================ */
const Auth=(()=>{
  const LS_USERS='b360_users_v1',LS_SESS='b360_session_v1',LS_TRY='b360_tries_v1',SESSION_DAYS=30,MAX_TRIES=5,LOCK_MS=30000,POLL_MS=120000;
  const URL_=(typeof SYNC!=='undefined'&&SYNC.url)||'';
  const remote=!!URL_;
  const $=(s,r=document)=>r.querySelector(s);
  const clone=o=>JSON.parse(JSON.stringify(o));
  const esc2=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  let me=null,token=null,defaultPw=false,observer=null,raf=0,DB=null,pollT=null;

  /* ---------- الوضع المحلي: المستخدمين = الأحدث (ملف الموقع أو المحفوظ على الجهاز) ---------- */
  const seed=()=>window.B360_USERS_DATA||{rev:0,users:[]};
  function loadLocal(){
    let loc=null;try{loc=JSON.parse(localStorage.getItem(LS_USERS))}catch(e){}
    const sd=seed();DB=(loc&&Array.isArray(loc.users)&&loc.rev>sd.rev)?loc:clone(sd);
    if(!DB.users.some(u=>u.admin))DB.users.unshift(clone(sd.users.find(u=>u.admin)||{}));
  }
  const persistLocal=()=>{DB.rev=Date.now();try{localStorage.setItem(LS_USERS,JSON.stringify(DB))}catch(e){}};
  if(!remote)loadLocal();
  const findLocal=name=>DB.users.find(u=>u.u===String(name||'').trim().toLowerCase());
  const pubOf=r=>({u:r.u,n:r.n,admin:!!r.admin,active:r.active!==false,role:r.role||'',perms:r.perms||[],links:r.links||[]});

  /* ---------- الاتصال بالسيرفر ---------- */
  async function api(action,body){
    const r=await fetch(URL_,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action},body||{})),redirect:'follow'});
    return JSON.parse(await r.text());
  }

  /* نداء أوامر السيرفر الخاصة بالصفحات (مثل تقييمات المديرين) بنفس جلسة المستخدم */
  async function call(action,body){
    if(!remote)return{ok:false,code:'local',msg:'الميزة دي محتاجة تفعيل المزامنة (Apps Script) علشان البيانات تتشارك بين المستخدمين.'};
    try{
      const r=await api(action,Object.assign({token},body||{}));
      if(r&&r.code==='auth'){toast('انتهت الجلسة — سجّل دخول تاني');setTimeout(logout,1500)}
      return r;
    }catch(e){return{ok:false,code:'net',msg:'تعذر الاتصال بالسيرفر. تأكد من الإنترنت وحاول تاني.'}}
  }

  /* ---------- الصلاحيات ---------- */
  const isAdmin=()=>!!(me&&me.admin);
  const can=k=>isAdmin()||!!(me&&(me.perms||[]).includes(k));
  const allItems=()=>PERM_GROUPS.flatMap(g=>g.items.map(i=>({...i,group:g.id})));

  function headText(e){const h=e.querySelector(':scope > h2, :scope > summary');return h?h.textContent:''}
  function elementsOf(item){
    const out=[];
    item.s.forEach(sel=>{
      if(typeof sel==='string'){document.querySelectorAll(sel).forEach(e=>out.push(e));return}
      let els=[...document.querySelectorAll(sel.q)];
      if(sel.has)els=els.filter(e=>headText(e).includes(sel.has));
      if(sel.nth!=null)els=els[sel.nth]?[els[sel.nth]]:[];
      if(sel.up)els=els.map(e=>e.closest(sel.up)).filter(Boolean);
      els.forEach(e=>out.push(e));
    });
    return out;
  }
  function apply(){
    if(!me)return;
    const admin=isAdmin();
    document.querySelectorAll('[data-admin-only]').forEach(e=>e.classList.toggle('perm-off',!admin));   /* الإعدادات: للمطوّر فقط */
    PERM_GROUPS.forEach(g=>g.items.forEach(it=>{
      const ok=admin||can(it.k);
      elementsOf(it).forEach(e=>e.classList.toggle('perm-off',!ok));
    }));
    /* لو التبويب النشط اتخفى، افتح أول تبويب متاح */
    [['#nv','.on'],['#bkTabs','[aria-selected="true"]'],['#tg_navb','[aria-selected="true"]']].forEach(([c,act])=>{
      const box=$(c);if(!box)return;const a=box.querySelector('button'+act);
      if(a&&a.classList.contains('perm-off')){const n=[...box.querySelectorAll('button')].find(b=>!b.classList.contains('perm-off'));if(n)n.click()}});
  }
  const schedule=()=>{if(raf)return;raf=setTimeout(()=>{raf=0;apply()},300)};
  function startObserver(){
    if(observer)return;
    observer=new MutationObserver(schedule);
    observer.observe(document.querySelector('.wrap'),{childList:true,subtree:true});
  }

  /* ---------- حماية التنقل (حتى لو الزر ظهر بأي طريقة) ---------- */
  const ROUTE={Manager:'page.Manager','Regional Managers':'page.RegionalManagers',rm:'page.RegionalManagers',visits:'rm.visits',mgr:'page.ManagersEvaluation',mgrEval:'mgr.eval','Managers evaluation':'page.ManagersEvaluation',Bank:'page.Bank',cc:'page.cc',Store:'page.Store',store:'page.Store',Target:'page.Target',Cashier:'page.Cashier',short:'store.short',gh:'store.gh',rk:'store.rk',last:'store.last',rt:'store.rt'};
  const OPEN={sh:'store.short',gh:'store.gh',rk:'store.rk',ls:'store.last',rt:'store.rt'};
  document.addEventListener('click',e=>{
    if(!me||isAdmin())return;
    const b=e.target.closest&&e.target.closest('[data-p],[data-open]');if(!b)return;
    if(b.dataset.p==='settings'){e.preventDefault();e.stopImmediatePropagation();return}   /* الإعدادات للمطوّر فقط */
    const key=b.dataset.open?OPEN[b.dataset.open]:ROUTE[b.dataset.p];
    if(key&&!can(key)){e.preventDefault();e.stopImmediatePropagation();toast('الصفحة دي مش ضمن صلاحياتك')}
  },true);

  function toast(msg){
    let t=$('#b360-toast');if(!t){t=document.createElement('div');t.id='b360-toast';document.body.appendChild(t)}
    t.textContent=msg;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),2600);
  }

  /* ---------- الدخول / الخروج ---------- */
  const tries=()=>{try{return JSON.parse(localStorage.getItem(LS_TRY))||{n:0,t:0}}catch(e){return{n:0,t:0}}};
  const saveSession=(rec,remember)=>{
    const s=JSON.stringify(rec);
    try{localStorage.removeItem(LS_SESS);sessionStorage.removeItem(LS_SESS);(remember?localStorage:sessionStorage).setItem(LS_SESS,s)}catch(e){}
  };
  const readSession=()=>{try{return JSON.parse(sessionStorage.getItem(LS_SESS)||localStorage.getItem(LS_SESS))}catch(e){return null}};

  async function login(name,pw,remember){
    const u0=String(name||'').trim().toLowerCase();
    if(remote){
      let r,salt=null;const sk='b360_salt_'+u0;
      try{salt=localStorage.getItem(sk)}catch(e){}
      try{
        const attempt=s=>api('login',{u:u0,h:hashPassword(String(pw),s),remember:!!remember});
        if(salt){r=await attempt(salt);if(!r.ok){const f=await api('salt',{u:u0});if(f.s&&f.s!==salt){salt=f.s;r=await attempt(salt)}}}
        else{const f=await api('salt',{u:u0});salt=f.s;r=await attempt(salt)}
      }catch(e){return{ok:false,msg:'تعذر الاتصال بالسيرفر. تأكد من الإنترنت وحاول تاني.'}}
      if(r&&r.ok){try{localStorage.setItem(sk,salt)}catch(e){}}
      if(!r.ok)return{ok:false,msg:r.msg||'تعذر تسجيل الدخول'};
      token=r.token;defaultPw=!!r.defaultPw;
      saveSession({u:r.user.u,token,t:Date.now(),user:r.user},remember);
      enter(r.user);return{ok:true};
    }
    /* محلي */
    const t=tries(),now=Date.now();
    if(t.n>=MAX_TRIES&&now-t.t<LOCK_MS)return{ok:false,msg:'محاولات كتير غلط. استنى '+Math.ceil((LOCK_MS-(now-t.t))/1000)+' ثانية وحاول تاني.'};
    const u=findLocal(u0);
    const good=u&&u.active!==false&&hashPassword(String(pw),u.s)===u.h;
    if(!good){const n=(t.n>=MAX_TRIES?0:t.n)+1;try{localStorage.setItem(LS_TRY,JSON.stringify({n,t:now}))}catch(e){}
      return{ok:false,msg:u&&u.active===false?'الحساب ده موقوف. كلّم المطور.':'اسم المستخدم أو كلمة المرور غلط'}}
    try{localStorage.removeItem(LS_TRY)}catch(e){}
    saveSession({u:u.u,t:now},remember);
    enter(pubOf(u));return{ok:true};
  }
  function logout(){
    const s=readSession();
    try{localStorage.removeItem(LS_SESS);sessionStorage.removeItem(LS_SESS)}catch(e){}
    if(remote&&s&&s.token){try{api('logout',{token:s.token}).catch(()=>{})}catch(e){}}
    setTimeout(()=>location.reload(),remote?150:0);
  }
  async function restore(){
    const r=readSession();if(!r)return false;
    if(!remote){
      const u=findLocal(r.u);if(!u||u.active===false||Date.now()-r.t>SESSION_DAYS*864e5)return false;
      enter(pubOf(u));return true;
    }
    if(!r.token)return false;
    token=r.token;
    if(r.user){enter(r.user);refresh();return true}   /* فتح فوري: التحقق من السيرفر بيتم في الخلفية */
    try{
      const x=await api('me',{token});
      if(!x.ok){token=null;return false}
      defaultPw=!!x.defaultPw;saveSession(Object.assign(r,{user:x.user}),!!localStorage.getItem(LS_SESS));enter(x.user);return true;
    }catch(e){
      /* السيرفر مش متاح: كمّل بآخر نسخة محفوظة من صلاحياتك */
      if(r.user){enter(r.user);toast('مفيش اتصال بالسيرفر — شغّال بآخر صلاحيات محفوظة');return true}
      token=null;return false;
    }
  }
  function enter(u){
    me=u;document.body.classList.remove('auth-locked');document.body.dataset.user=u.u;
    ['#b360-login','#b360-splash'].forEach(s=>{const x=$(s);if(x)x.remove()});
    renderCustomLinks();chip();apply();if(!isAdmin())startObserver();startPolling();
    setTimeout(()=>{if(typeof Branches!=='undefined')Branches.load()},0);   /* بعد ما Auth يخلّص تعريفه (غير كده بيحصل خطأ TDZ) */
  }
  function renderCustomLinks(){
    const nav=document.getElementById('homeLinks');if(!nav)return;
    nav.querySelectorAll('a[data-custom]').forEach(a=>a.remove());
    (me.links||[]).filter(l=>l.l&&l.u).forEach(l=>{const a=makeShortcut(l.l,l.u);a.dataset.custom='1';nav.appendChild(a)});
  }

  /* ---------- تحديث الصلاحيات تلقائيًا (مزامنة) ---------- */
  async function refresh(){
    if(!remote||!token||!me)return;
    try{
      const x=await api('me',{token});
      if(!x.ok){if(x.code==='auth'){toast('انتهت الجلسة أو اتعدّل حسابك — سجّل دخول تاني');setTimeout(logout,1200)}return}
      defaultPw=!!x.defaultPw;
      if(JSON.stringify(x.user)!==JSON.stringify(me)){
        me=x.user;const s=readSession();if(s){s.user=me;saveSession(s,!!localStorage.getItem(LS_SESS))}
        renderCustomLinks();chip();apply();toast('تم تحديث صلاحياتك');
      }
    }catch(e){}
  }
  function startPolling(){
    if(!remote||pollT)return;
    pollT=setInterval(refresh,POLL_MS);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  }

  /* ---------- واجهة: شريط المستخدم + شاشة الدخول ---------- */
  function chip(){
    let c=$('#b360-chip');if(c)c.remove();
    c=document.createElement('div');c.id='b360-chip';
    const nm=String(me.n||me.u),role=me.admin?'حساب المطوّر':(({head:'رئيس القطاع',regional:'مدير إقليمي',area:'مدير منطقة',branch:'مدير فرع'})[me.role]||'@'+me.u);
    const gear='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
    const out='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>';
    const pin='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
    c.innerHTML='<span class="av" aria-hidden="true">'+esc2(nm.trim().charAt(0).toUpperCase()||'?')+'</span><span class="meta"><b class="nm">'+esc2(nm)+'</b><small>'+esc2(role)+'</small></span><span class="sep"></span>'
      +'<button type="button" id="b360-br" title="مرجع أسماء الفروع">'+pin+'<span>الفروع</span></button>'
      +(me.admin?'<button type="button" id="b360-adm" title="الإعدادات">'+gear+'<span>الإعدادات</span></button>':'')
      +'<button type="button" id="b360-out" class="out" title="تسجيل الخروج">'+out+'<span>خروج</span></button>';
    const pf=$('#portal .pf');if(pf&&pf.parentNode)pf.parentNode.insertBefore(c,pf);else document.body.appendChild(c);   /* الشريط فوق «Contact us» في الرئيسية */
    fab();
    $('#b360-out').onclick=logout;
    $('#b360-br').onclick=()=>{if(typeof Branches!=='undefined')Branches.openRef()};
    const a=$('#b360-adm');if(a)a.onclick=()=>{const t=$('#portal .pb[data-p="settings"]');if(t)t.click()};
  }
  /* زرار الفروع العايم: بيظهر في الصفحات الداخلية بس (في الرئيسية الزرار موجود في الشريط) */
  function fab(){
    if($('#b360-fab'))return;
    const b=document.createElement('button');b.id='b360-fab';b.type='button';b.title='مرجع الفروع';b.setAttribute('aria-label','مرجع الفروع');
    b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
    b.onclick=()=>{if(typeof Branches!=='undefined')Branches.openRef()};document.body.appendChild(b);
  }
  function loginScreen(){
    const sp=$('#b360-splash');if(sp)sp.remove();
    const d=document.createElement('div');d.id='b360-login';
    d.innerHTML='<form class="lg-card" autocomplete="off"><img src="assets/logo.jpg" alt="" class="lg-logo"><div class="lg-bn"><span>BRANCH</span><i></i><b>360</b></div>'
      +'<div class="lg-sub">تسجيل الدخول</div>'
      +'<label>اسم المستخدم<input id="lgU" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" dir="ltr" required></label>'
      +'<label>كلمة المرور<span class="pw"><input id="lgP" type="password" autocomplete="current-password" dir="ltr" required><button type="button" id="lgEye" aria-label="إظهار/إخفاء">👁</button></span></label>'
      +'<label class="rm"><input id="lgR" type="checkbox" checked> تذكرني على هذا الجهاز</label>'
      +'<div class="lg-err" id="lgE" role="alert"></div><button class="lg-go" type="submit">دخول</button></form>';
    document.body.appendChild(d);
    $('#lgEye').onclick=()=>{const p=$('#lgP');p.type=p.type=='password'?'text':'password'};
    d.querySelector('form').onsubmit=async ev=>{ev.preventDefault();
      const go=d.querySelector('.lg-go');go.disabled=true;go.textContent='جاري التحقق...';
      await new Promise(r=>setTimeout(r,20));
      const r=await login($('#lgU').value,$('#lgP').value,$('#lgR').checked);
      if(!r.ok){const e=$('#lgE');if(e){e.textContent=r.msg;$('#lgP').value='';$('#lgP').focus()}}
      const g=d.querySelector('.lg-go');if(g){g.disabled=false;g.textContent='دخول'}};
    setTimeout(()=>{const u=$('#lgU');if(u)u.focus()},50);
    if(remote){try{api('salt',{u:'-'}).catch(()=>{})}catch(e){}}   /* تسخين السيرفر علشان الدخول يبقى أسرع */
  }
  function splash(){
    const d=document.createElement('div');d.id='b360-splash';d.innerHTML='<div class="sp-box"><div class="sp-dot"></div>جاري التحقق من الحساب...</div>';document.body.appendChild(d);
  }

  /* ---------- إدارة المستخدمين (بيستخدمها admin-panel.js) ---------- */
  async function listUsers(){
    if(!isAdmin())throw new Error('للمطور فقط');
    if(remote){const r=await api('list',{token});if(!r.ok)throw new Error(r.msg||'تعذر تحميل المستخدمين');return r.users}
    return DB.users.map(pubOf);
  }
  function checkUser(u,password,isNew){
    const name=String(u.u||'').trim().toLowerCase();
    if(!/^[a-z0-9._-]{3,32}$/.test(name))throw new Error('اسم المستخدم: حروف إنجليزي/أرقام/._- من 3 لـ 32 حرف');
    if(isNew&&!password)throw new Error('اكتب كلمة مرور لليوزر الجديد');
    if(password&&String(password).length<6)throw new Error('كلمة المرور لازم تكون 6 حروف/أرقام على الأقل');
    return name;
  }
  const newSalt=()=>'s'+Math.random().toString(36).slice(2,12)+Date.now().toString(36);
  async function upsert(u,password){
    if(!isAdmin())throw new Error('للمطور فقط');
    if(remote){
      const exists=(await listUsers()).some(x=>x.u===String(u.u||'').trim().toLowerCase());
      const name=checkUser(u,password,!exists);
      const body={token,user:{u:name,n:u.n,active:u.active!==false,role:u.role||'',perms:u.perms||[],links:u.links||[]}};
      if(password){body.s=newSalt();body.h=hashPassword(String(password),body.s)}
      const r=await api('save',body);
      if(!r.ok)throw new Error(r.msg||'تعذر الحفظ');
      if(me&&me.u===r.user.u){me=r.user;defaultPw=!!r.defaultPw;renderCustomLinks();chip();apply()}
      return r.user;
    }
    const name=checkUser(u,password,!findLocal(u.u));
    let rec=findLocal(name);
    if(!rec){rec={u:name,s:'',h:'',admin:false,active:true,perms:[],links:[]};DB.users.push(rec)}
    if(password){rec.s=newSalt();rec.h=hashPassword(String(password),rec.s)}
    rec.n=String(u.n||name).trim()||name;
    if(!rec.admin){rec.active=u.active!==false;rec.perms=[...new Set(u.perms||[])];rec.role=u.role||''}
    rec.links=(u.links||[]).map(l=>({l:String(l.l||'').trim(),u:String(l.u||'').trim()})).filter(l=>l.l&&/^https?:\/\//i.test(l.u));
    persistLocal();
    if(me&&me.u===rec.u){me=pubOf(rec);renderCustomLinks();chip();apply()}
    return pubOf(rec);
  }
  async function remove(name){
    if(!isAdmin())throw new Error('للمطور فقط');
    if(remote){const r=await api('delete',{token,u:name});if(!r.ok)throw new Error(r.msg||'تعذر الحذف');return}
    const u=findLocal(name);if(!u)return;if(u.admin)throw new Error('مينفعش تحذف حساب المطور');
    DB.users=DB.users.filter(x=>x!==u);persistLocal();
  }
  /* تصدير/استيراد: للوضع المحلي فقط */
  function exportText(){return '/* بيانات المستخدمين — اتصدّرت '+new Date().toISOString().slice(0,16).replace('T',' ')+' */\nwindow.B360_USERS_DATA='+JSON.stringify({rev:Date.now(),users:DB.users},null,1)+';\n'}
  function importText(txt){
    if(!isAdmin())throw new Error('للمطور فقط');
    const a=txt.indexOf('{'),b=txt.lastIndexOf('}');if(a<0||b<a)throw new Error('الملف مش بصيغة صحيحة');
    const d=JSON.parse(txt.slice(a,b+1));
    if(!d||!Array.isArray(d.users)||!d.users.some(u=>u.admin))throw new Error('الملف لازم يحتوي حساب المطور');
    DB={rev:Date.now(),users:d.users};persistLocal();me=pubOf(findLocal(me.u)||me);
  }
  const usingDefaultAdminPassword=()=>{
    if(remote)return !!(defaultPw&&isAdmin());
    const a=DB.users.find(u=>u.admin);return !!a&&hashPassword('admin0000',a.s)===a.h;
  };

  /* ---------- تشغيل ---------- */
  async function boot(){
    if(remote&&readSession())splash();
    if(!(await restore()))loginScreen();
  }
  boot();
  return{can,isAdmin,me:()=>me,call,mode:remote?'remote':'local',login,logout,listUsers,upsert,remove,exportText,importText,toast,apply,allItems,usingDefaultAdminPassword,refresh};
})();
