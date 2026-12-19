/* ============================================================
   لوحة المستخدمين (للمطور فقط): إضافة / تعديل / حذف يوزرات
   + تحديد صلاحيات كل يوزر بالتفصيل (الصفحات، التبويبات، الأقسام، الأزرار، اختصارات المواقع)
   ============================================================ */
const AdminPanel=(()=>{
  const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const $=(s,r=document)=>r.querySelector(s);
  let root=null,editing=null,LIST=[]; /* editing = {isNew, user} ; LIST = آخر قايمة مستخدمين اتحمّلت */
  const KIND={page:'صفحة',tab:'تبويب',section:'قسم',action:'زر/أداة'};
  const ROLE={'':'—',head:'رئيس القطاع',regional:'مدير إقليمي',area:'مدير منطقة',branch:'مدير فرع'};

  function open(){
    if(!Auth.isAdmin())return;
    close();root=document.createElement('div');root.id='b360-admin';
    root.innerHTML='<div class="ad-card"><div class="ad-top"><h2>إدارة المستخدمين والصلاحيات</h2><button type="button" class="ad-x" data-a="close" aria-label="إغلاق">✕</button></div><div class="ad-body"></div></div>';
    document.body.appendChild(root);
    root.addEventListener('click',onClick);root.addEventListener('change',onChange);root.addEventListener('input',onInput);
    showList();
  }
  function close(){if(root){root.remove();root=null}editing=null}
  const body=()=>$('.ad-body',root);

  /* ---------- قائمة المستخدمين ---------- */
  async function showList(msg){
    editing=null;
    body().innerHTML='<p class="ad-note">جاري تحميل المستخدمين...</p>';
    try{LIST=await Auth.listUsers()}catch(e){if(root)body().innerHTML='<div class="ad-warn">'+esc(e.message)+'</div>';return}
    if(!root)return;
    const us=LIST,all=Auth.allItems().length,remote=Auth.mode==='remote';
    body().innerHTML=
      (Auth.usingDefaultAdminPassword()?'<div class="ad-warn">⚠ كلمة مرور المطور لسه الافتراضية. اضغط "تعديل" على admin وغيّرها.</div>':'')
      +(msg?'<div class="ad-ok">'+esc(msg)+'</div>':'')
      +'<div class="ad-bar"><button type="button" class="ad-b pr" data-a="new">＋ مستخدم جديد</button>'+(remote?'':'<button type="button" class="ad-b" data-a="export">⬇ تصدير ملف المستخدمين</button><label class="ad-b">⬆ استيراد<input type="file" accept=".js,.json,.txt" hidden data-a="import"></label>')+'</div>'
      +(remote?'<p class="ad-note">✅ المزامنة التلقائية شغالة: أي تعديل هنا بيظهر على كل الأجهزة (الجهاز المفتوح بيتحدّث خلال دقيقتين أو أول ما يرجع للتبويب).</p>'
        :'<p class="ad-note">اليوزرات بتتحفظ على الجهاز ده. علشان تشتغل على كل الأجهزة: اضغط <b>تصدير</b> ← استبدل <code>js/auth/users-data.js</code> بالملف المصدَّر ← ارفع الموقع، أو فعّل المزامنة التلقائية (README).</p>')
      +'<div class="ad-scr"><table class="ad-t"><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>الحالة</th><th>الدور</th><th>الصلاحيات</th><th>اختصارات خاصة</th><th></th></tr></thead><tbody>'
      +us.map(u=>'<tr><td>'+esc(u.n||u.u)+(u.admin?' <span class="tag dev">مطوّر</span>':'')+'</td><td dir="ltr">'+esc(u.u)+'</td><td>'+(u.admin?'<span class="tag on">نشط</span>':(u.active!==false?'<span class="tag on">نشط</span>':'<span class="tag off">موقوف</span>'))+'</td><td>'+esc(ROLE[u.role||'']||'—')+'</td><td>'+(u.admin?'كل الصلاحيات':(u.perms||[]).length+' من '+all)+'</td><td>'+((u.links||[]).length||'—')+'</td><td class="ad-act"><button type="button" class="ad-b sm" data-a="edit" data-u="'+esc(u.u)+'">تعديل</button>'+(u.admin?'':'<button type="button" class="ad-b sm dn" data-a="del" data-u="'+esc(u.u)+'">حذف</button>')+'</td></tr>').join('')
      +'</tbody></table></div>';
  }

  /* ---------- شجرة الصلاحيات ---------- */
  function groupHtml(g,perms,admin){
    const kids=PERM_GROUPS.filter(x=>x.parent===g.id);
    const gateItem=g.gate?g.items.find(i=>i.k===g.gate):null;
    const items=g.items.filter(i=>i!==gateItem);
    const gateOn=gateItem?perms.has(gateItem.k):true;
    return '<section class="pg" data-g="'+g.id+'"'+(g.parent?' data-parent="'+g.parent+'"':'')+'>'
      +'<header class="pg-h">'+(gateItem?'<label class="gate"><input type="checkbox" data-k="'+esc(gateItem.k)+'" data-gate="1"'+(gateOn?' checked':'')+'> <b>'+esc(g.title)+'</b></label>':'<b>'+esc(g.title)+'</b>')
      +'<span class="pg-tools"><button type="button" data-a="all">الكل</button><button type="button" data-a="none">لا شيء</button></span></header>'
      +'<div class="pg-items">'+items.map(i=>'<label class="pi" data-text="'+esc(i.t)+'"><input type="checkbox" data-k="'+esc(i.k)+'"'+(perms.has(i.k)?' checked':'')+'> <span>'+esc(i.t)+'</span> <i class="kd '+i.kind+'">'+KIND[i.kind]+'</i></label>').join('')+'</div>'
      +kids.map(k=>groupHtml(k,perms)).join('')+'</section>';
  }
  const treeHtml=perms=>PERM_GROUPS.filter(g=>!g.parent).map(g=>groupHtml(g,perms)).join('');

  /* ---------- نموذج المستخدم ---------- */
  function showEditor(u,isNew){
    editing={isNew,user:u};
    const perms=new Set(u.perms||[]);
    body().innerHTML=
     '<form class="ad-form" autocomplete="off"><div class="ad-grid">'
     +'<label>الاسم الظاهر<input name="n" value="'+esc(u.n||'')+'" placeholder="مثال: أحمد - مدير منطقة"></label>'
     +'<label>اسم المستخدم (إنجليزي)<input name="u" dir="ltr" value="'+esc(u.u||'')+'"'+(isNew?'':' readonly')+' placeholder="ahmed"></label>'
     +'<label>كلمة المرور'+(isNew?'':' (سيبها فاضية لو مش عايز تغيّرها)')+'<span class="pw"><input name="p" type="text" dir="ltr" autocomplete="new-password" placeholder="6 أحرف أو أكثر"><button type="button" data-a="gen">توليد</button></span></label>'
     +(u.admin?'':'<label>الدور في تقييمات المديرين<select name="role">'+Object.keys(ROLE).map(k=>'<option value="'+k+'"'+((u.role||'')===k?' selected':'')+'>'+(k?ROLE[k]:'بدون دور')+'</option>').join('')+'</select></label>')
     +(u.admin?'':'<label class="ad-sw"><input type="checkbox" name="active"'+(u.active!==false?' checked':'')+'> الحساب نشط</label>')
     +'</div>'
     +(u.admin?'<div class="ad-note">حساب المطوّر عنده كل الصلاحيات دايمًا (مينفعش تتقيّد). تقدر تغيّر الاسم وكلمة المرور بس.</div>'
       :'<h3>الصلاحيات</h3><div class="ad-bar"><input type="search" class="ad-q" placeholder="ابحث عن صلاحية..."><button type="button" class="ad-b sm" data-a="allperm">تحديد الكل</button><button type="button" class="ad-b sm" data-a="noperm">إلغاء الكل</button></div><div class="ad-tree">'+treeHtml(perms)+'</div>')
     +'<h3>اختصارات مواقع خاصة بهذا المستخدم</h3><p class="ad-note">بتظهر في الصفحة الرئيسية لهذا اليوزر فقط (رابط يبدأ بـ https://).</p><div id="adLinks">'
     +(u.links||[]).map(linkRow).join('')+'</div><button type="button" class="ad-b sm" data-a="addlink">＋ إضافة اختصار</button>'
     +'<div class="ad-err" id="adErr" role="alert"></div>'
     +'<div class="ad-bar end"><button type="button" class="ad-b" data-a="cancel">رجوع</button><button type="submit" class="ad-b pr">حفظ</button></div></form>';
    body().querySelector('form').onsubmit=save;
  }
  const linkRow=l=>'<div class="ad-lr"><input placeholder="اسم الاختصار" value="'+esc(l.l||'')+'" data-f="l"><input placeholder="https://..." dir="ltr" value="'+esc(l.u||'')+'" data-f="u"><button type="button" class="ad-b sm dn" data-a="rmlink" aria-label="حذف">✕</button></div>';

  /* تأكيد الاعتماديات: أي صلاحية تحتاج دخول الصفحة (gate) + gate الأب */
  function closure(keys){
    const set=new Set(keys),byKey={};
    PERM_GROUPS.forEach(g=>g.items.forEach(i=>byKey[i.k]=g));
    const ensure=g=>{if(!g)return;if(g.gate)set.add(g.gate);if(g.parent)ensure(PERM_GROUPS.find(x=>x.id===g.parent))};
    [...set].forEach(k=>ensure(byKey[k]));
    PERM_GROUPS.forEach(g=>{if(g.parent&&g.gate&&set.has(g.gate))ensure(g)});
    return [...set];
  }
  async function save(ev){
    ev.preventDefault();
    const f=ev.target,err=$('#adErr');err.textContent='';
    const sb=f.querySelector('button[type=submit]');sb.disabled=true;
    try{
      const u=editing.user;
      const perms=u.admin?[]:closure([...f.querySelectorAll('.ad-tree input[data-k]:checked')].map(i=>i.dataset.k));
      const links=[...f.querySelectorAll('.ad-lr')].map(r=>({l:r.querySelector('[data-f=l]').value,u:r.querySelector('[data-f=u]').value}));
      if(links.some(l=>(l.l||l.u)&&!(l.l.trim()&&/^https?:\/\//i.test(l.u.trim()))))throw new Error('كل اختصار محتاج اسم ورابط يبدأ بـ https://');
      const E=f.elements;
      await Auth.upsert({u:E.u.value,n:E.n.value,active:E.active?E.active.checked:true,role:E.role?E.role.value:'',perms,links},E.p.value.trim());
      await showList(Auth.mode==='remote'?'تم حفظ المستخدم ومزامنته على كل الأجهزة.':'تم حفظ المستخدم. لا تنسى "تصدير ملف المستخدمين" لو عايزه يشتغل على أجهزة تانية.');
    }catch(e){const x=$('#adErr');if(x){x.textContent=e.message;sb.disabled=false}}
  }

  /* ---------- الأحداث ---------- */
  function onClick(e){
    const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(e.target===root){close();return}
    if(a=='close')close();
    else if(a=='new')showEditor({u:'',n:'',active:true,perms:[],links:[]},true);
    else if(a=='edit'){const u=LIST.find(x=>x.u===b.dataset.u);if(u)showEditor(u,false)}
    else if(a=='del'){if(confirm('حذف المستخدم "'+b.dataset.u+'" نهائيًا؟'))Auth.remove(b.dataset.u).then(()=>showList('تم حذف المستخدم')).catch(x=>alert(x.message))}
    else if(a=='cancel')showList();
    else if(a=='export'){const blob=new Blob([Auth.exportText()],{type:'text/javascript'}),l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download='users-data.js';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(l.href),2000)}
    else if(a=='gen'){const p=b.parentNode.querySelector('input');p.value=Array.from(crypto.getRandomValues(new Uint8Array(9)),x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join('')}
    else if(a=='addlink')$('#adLinks').insertAdjacentHTML('beforeend',linkRow({}));
    else if(a=='rmlink')b.closest('.ad-lr').remove();
    else if(a=='allperm'||a=='noperm')body().querySelectorAll('.ad-tree input[data-k]').forEach(i=>i.checked=a=='allperm');
    else if(a=='all'||a=='none'){const g=b.closest('.pg');g.querySelectorAll('input[data-k]').forEach(i=>i.checked=a=='all');if(a=='all')ensureUp(g)}
  }
  function ensureUp(g){let p=g;while(p){const gate=p.querySelector(':scope > .pg-h input[data-gate]');if(gate)gate.checked=true;p=p.dataset.parent?body().querySelector('.pg[data-g="'+p.dataset.parent+'"]'):null}}
  function onChange(e){
    const t=e.target;
    if(t.dataset&&t.dataset.a=='import'&&t.files[0]){
      const fr=new FileReader();fr.onload=()=>{try{Auth.importText(fr.result);showList('تم استيراد المستخدمين')}catch(x){alert(x.message)}};fr.readAsText(t.files[0]);t.value='';return}
    if(!t.matches||!t.matches('.ad-tree input[data-k]'))return;
    const g=t.closest('.pg');
    if(t.dataset.gate){g.querySelectorAll('input[data-k]').forEach(i=>{if(i!==t)i.checked=t.checked});if(t.checked)ensureUp(g)}
    else if(t.checked)ensureUp(g);
  }
  function onInput(e){
    if(!e.target.classList.contains('ad-q'))return;
    const q=e.target.value.trim();
    body().querySelectorAll('.pi').forEach(l=>l.hidden=!!q&&!l.dataset.text.includes(q));
  }
  return{open,close};
})();
