/* ===== Regional Managers › Visits (زيارات الفروع) =====
   - المدير الإقليمي / مدير المنطقة / رئيس القطاع بيسجّل تقرير زيارة لفرع. التقرير بيظهر لرئيس القطاع فور حفظه.
   - رئيس القطاع بيعلّق على التقرير، والمسجّل بيشوف التعليقات (علامة «تعليق جديد» لحد ما يفتحها).
   - حقول التقرير: js/config/visit-template.js  |  البيانات على السيرفر (Apps Script) */
(function(){'use strict';
const el=id=>document.getElementById(id),box=()=>el('visBox');
const dt=t=>new Date(t).toLocaleString('ar-EG',{dateStyle:'short',timeStyle:'short'});
const dd=d=>{const a=String(d).split('-');return a.length==3?a[2]+'/'+a[1]+'/'+a[0]:d};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const toast=m=>{if(typeof Auth!=='undefined')Auth.toast(m)};
const ROLE={head:'رئيس القطاع',regional:'مدير إقليمي',area:'مدير منطقة'};
let S={me:null,year:String(new Date().getFullYear()),items:[],cur:null,filter:{q:'',by:''},mode:'list'};

/* ---------- تحميل ---------- */
async function open(){
  const b=box();
  if(typeof Auth==='undefined'||Auth.mode!=='remote'){b.innerHTML='<div class="box"><h2>المزامنة غير مفعّلة</h2><p class="note">تسجيل الزيارات بيحتاج سيرفر المزامنة (Google Apps Script) علشان التقارير توصل لرئيس القطاع. فعّلها حسب README (قسم المزامنة التلقائية).</p></div>';return}
  S.mode='list';S.cur=null;await load();
}
async function load(){
  const b=box();b.innerHTML='<p class="note">جاري التحميل...</p>';
  const r=await Auth.call('vis_list',{year:S.year});
  if(!r.ok){b.innerHTML='<div class="box"><h2>تعذّر فتح الصفحة</h2><p class="note">'+esc(r.msg||'خطأ')+'</p><button class="bk" id="vsRetry" type="button">إعادة المحاولة</button></div>';const x=el('vsRetry');if(x)x.onclick=load;return}
  S.me=r.me;S.items=r.items;S.year=r.year;el('visSt').textContent=S.me.n+' — '+(S.me.head?'رئيس القطاع':ROLE[S.me.role]||'');
  renderList();
}
const upsert=v=>{const i=S.items.findIndex(x=>x.id===v.id);const first=(v.fields||[]).map(f=>v.data&&v.data[f.id]).find(x=>x)||'';
  const r={id:v.id,branch:v.branch,date:v.date,by:v.by,byName:v.byName,createdAt:v.createdAt,updatedAt:v.updatedAt,comments:(v.comments||[]).length,preview:String(first).slice(0,140),unseen:false};
  if(i>=0)S.items[i]=r;else S.items.unshift(r)};

/* ---------- القايمة ---------- */
function renderList(){
  S.mode='list';const f=S.filter,head=S.me.head;
  const years=[0,1,2].map(i=>String(new Date().getFullYear()-i));
  const authors=[...new Map(S.items.map(i=>[i.by,i.byName||i.by]))];
  const list=S.items.filter(i=>(!f.q||(i.branch+' '+i.preview+' '+(i.byName||'')).includes(f.q))&&(!f.by||i.by===f.by));
  const nw=S.items.filter(i=>i.unseen).length;
  box().innerHTML='<div class="me-bar"><div class="me-tools"><select id="vsYear">'+years.map(y=>'<option value="'+y+'"'+(y===S.year?' selected':'')+'>'+y+'</option>').join('')+'</select>'
   +'<input type="search" id="vsQ" placeholder="بحث بالفرع أو الملاحظات" value="'+esc(f.q)+'">'
   +(head&&authors.length>1?'<select id="vsBy"><option value="">كل المسجّلين</option>'+authors.map(a=>'<option value="'+esc(a[0])+'"'+(f.by===a[0]?' selected':'')+'>'+esc(a[1])+'</option>').join('')+'</select>':'')
   +'<button type="button" class="bk" data-a="refresh">تحديث ↻</button><button type="button" class="bk me-add" id="visNew" data-a="new">＋ تسجيل زيارة</button></div></div>'
   +(nw?'<div class="me-alert">🔔 '+(head?nw+' تقرير جديد أو معدّل لم تراجعه.':nw+' تقرير عليه تعليق جديد من رئيس القطاع.')+'</div>':'')
   +(list.length?'<div class="me-grid">'+list.map(i=>'<button type="button" class="me-card" data-id="'+i.id+'"><div class="me-nm">'+esc(i.branch)+'</div><div class="me-pl">'+dd(i.date)+(head||i.by!==S.me.u?' · '+esc(i.byName||i.by):'')+'</div>'+(i.preview?'<div class="vs-pre">'+esc(i.preview)+'</div>':'')
      +'<div class="me-sl">'+(i.comments?'<span class="me-chip submitted">💬 '+i.comments+' تعليق</span>':'')+(i.unseen?' <span class="me-new">'+(head?'جديد':'تعليق جديد')+'</span>':'')+'</div></button>').join('')+'</div>'
     :'<div class="box"><p class="note">'+(S.items.length?'مفيش نتايج بالبحث الحالي.':'لسه مفيش زيارات مسجّلة في '+S.year+'. اضغط «تسجيل زيارة» وابدأ.')+'</p></div>');
}

/* ---------- تفاصيل تقرير ---------- */
async function openVisit(id){
  const r=await Auth.call('vis_get',{id});
  if(!r.ok){toast(r.msg||'تعذر فتح التقرير');return}
  S.cur=r.visit;const s=S.items.find(x=>x.id===id);if(s)s.unseen=false;renderDetail();
}
function renderDetail(){
  S.mode='detail';const v=S.cur,head=S.me.head,mine=v.by===S.me.u,hasCm=(v.comments||[]).length>0;
  box().innerHTML='<div class="me-ph"><button class="bk" type="button" data-a="back">⮌ القايمة</button><div class="me-pt"><h2>'+esc(v.branch)+'</h2><div class="note">زيارة '+dd(v.date)+' · سجّلها <b>'+esc(v.byName||v.by)+'</b> · '+dt(v.createdAt)+(v.updatedAt>v.createdAt+1000?' · آخر تعديل '+dt(v.updatedAt):'')+'</div></div>'
   +'<div class="me-pa">'+(mine?'<button class="bk" type="button" data-a="edit">✎ تعديل</button>':'')+((head||(mine&&!hasCm))?'<button class="bk" type="button" data-a="del">🗑 حذف</button>':'')+'</div></div>'
   +'<div class="box"><h2>تفاصيل الزيارة</h2><div class="vs-rd">'+((v.fields||[]).length?v.fields.map(f=>'<div><b>'+esc(f.l)+'</b><div class="vs-v">'+(v.data&&v.data[f.id]?esc(v.data[f.id]):'<span class="note">—</span>')+'</div></div>').join(''):'<p class="note">لا توجد تفاصيل.</p>')+'</div></div>'
   +'<div class="box"><h2>تعليقات رئيس القطاع</h2>'
   +(hasCm?v.comments.map(c=>'<div class="vs-cm"><div class="note">'+esc(c.n||c.by)+' · '+dt(c.at)+'</div><div class="vs-v">'+esc(c.text)+'</div></div>').join(''):'<p class="note">'+(head?'لسه مفيش تعليقات. اكتب تعليقك تحت.':'لسه مفيش تعليقات من رئيس القطاع.')+'</p>')
   +(head?'<div class="vs-add"><textarea id="vsCm" rows="3" maxlength="1500" placeholder="اكتب تعليقك على التقرير..."></textarea><div class="ad-err" id="vsErr" role="alert"></div><div class="me-btns"><button class="bk me-go" type="button" data-a="comment">إضافة تعليق</button></div></div>':'')
   +'</div>';
}

/* ---------- نموذج تسجيل / تعديل ---------- */
function fieldInput(f,val){
  const v=val==null?'':String(val),n='data-f="'+f.id+'"';
  if(f.type==='textarea')return '<textarea '+n+' rows="4" maxlength="3000">'+esc(v)+'</textarea>';
  if(f.type==='select')return '<select '+n+'><option value="">—</option>'+f.options.map(o=>'<option'+(o===v?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select>';
  if(f.type==='yesno')return '<select '+n+'><option value="">—</option>'+['نعم','لا'].map(o=>'<option'+(o===v?' selected':'')+'>'+o+'</option>').join('')+'</select>';
  return '<input '+n+' type="'+(f.type==='number'?'number':f.type==='date'?'date':'text')+'" value="'+esc(v)+'" maxlength="3000"'+(f.type==='number'?' step="any" inputmode="decimal"':'')+'>';
}
function renderForm(v){
  S.mode='form';
  const fields=v?v.fields:JSON.parse(JSON.stringify(VISIT_FIELDS)),branches=[...new Set([...(typeof Branches!=='undefined'?Branches.names():[]),...S.items.map(i=>i.branch)])];
  box().innerHTML='<div class="me-ph"><button class="bk" type="button" data-a="'+(v?'cancelEdit':'back')+'">⮌ رجوع</button><div class="me-pt"><h2>'+(v?'تعديل تقرير الزيارة':'تسجيل زيارة جديدة')+'</h2></div></div>'
   +'<div class="box vs-form"><div class="vs-2"><label>الفرع <span class="vs-req">*</span><input id="vsBranch" list="vsBr" value="'+esc(v?v.branch:'')+'" maxlength="80" autocomplete="off"><datalist id="vsBr">'+branches.map(b=>'<option value="'+esc(b)+'">').join('')+'</datalist></label>'
   +'<label>تاريخ الزيارة <span class="vs-req">*</span><input id="vsDate" type="date" value="'+esc(v?v.date:today())+'"></label></div>'
   +fields.map(f=>'<label>'+esc(f.l)+(f.req?' <span class="vs-req">*</span>':'')+fieldInput(f,v&&v.data?v.data[f.id]:'')+'</label>').join('')
   +'<div class="ad-err" id="vsErr" role="alert"></div><div class="me-btns"><button class="bk me-go" type="button" data-a="save">حفظ التقرير</button><button class="bk" type="button" data-a="'+(v?'cancelEdit':'back')+'">إلغاء</button></div>'
   +'<p class="note">بعد الحفظ بيظهر التقرير لرئيس القطاع ويقدر يعلّق عليه.</p></div>';
  S._fields=fields;
}
async function doSave(){
  const err=el('vsErr'),branch=el('vsBranch').value.trim(),date=el('vsDate').value,data={},fields=S._fields;
  if(branch.length<2){err.textContent='اكتب اسم الفرع';return}
  if(!date){err.textContent='اختار تاريخ الزيارة';return}
  for(const f of fields){const x=box().querySelector('[data-f="'+f.id+'"]'),val=x?x.value.trim():'';if(f.req&&!val){err.textContent='«'+f.l+'» مطلوب';return}if(val)data[f.id]=val}
  const btn=box().querySelector('[data-a=save]');btn.disabled=true;
  const r=await Auth.call('vis_save',{id:S.cur?S.cur.id:undefined,branch,date,fields,data});
  btn.disabled=false;
  if(!r.ok){err.textContent=r.msg||'تعذر الحفظ';return}
  S.cur=r.visit;upsert(r.visit);toast('تم حفظ التقرير وظهر لرئيس القطاع');renderDetail();
}
async function doComment(){
  const t=el('vsCm').value.trim(),err=el('vsErr');if(!t){err.textContent='اكتب التعليق';return}
  const r=await Auth.call('vis_comment',{id:S.cur.id,text:t});
  if(!r.ok){err.textContent=r.msg||'تعذر الإضافة';return}
  S.cur=r.visit;upsert(r.visit);toast('تمت إضافة التعليق');renderDetail();
}
async function doDelete(){
  if(!confirm('حذف تقرير زيارة «'+S.cur.branch+'» نهائيًا؟'))return;
  const r=await Auth.call('vis_delete',{id:S.cur.id});
  if(!r.ok){toast(r.msg||'تعذر الحذف');return}
  S.items=S.items.filter(x=>x.id!==S.cur.id);S.cur=null;toast('تم الحذف');renderList();
}

/* ---------- الأحداث ---------- */
box().addEventListener('click',e=>{
  const c=e.target.closest('[data-id]');if(c){openVisit(c.dataset.id);return}
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='new'){S.cur=null;renderForm(null)}
  else if(a==='back'){S.cur=null;renderList()}
  else if(a==='refresh')load();
  else if(a==='edit')renderForm(S.cur);
  else if(a==='cancelEdit')renderDetail();
  else if(a==='save')doSave();
  else if(a==='comment')doComment();
  else if(a==='del')doDelete();
});
box().addEventListener('change',e=>{
  if(e.target.id==='vsYear'){S.year=e.target.value;load()}
  else if(e.target.id==='vsBy'){S.filter.by=e.target.value;renderList()}
});
box().addEventListener('input',e=>{
  if(e.target.id==='vsQ'){S.filter.q=e.target.value.trim();const p=e.target.selectionStart;renderList();const q=el('vsQ');if(q){q.focus();q.setSelectionRange(p,p)}}
});
window.addEventListener('b360:visits',open);
if(typeof mkPin=='function')mkPin(document.querySelector('#visits .sbar h1'),
 'طريقة العمل:\n• المدير الإقليمي أو مدير المنطقة بيسجّل تقرير زيارة لفرع (الفرع + التاريخ + تفاصيل الزيارة).\n• التقرير بيظهر لرئيس القطاع فور الحفظ بعلامة «جديد»، وهو بيراجعه ويعلّق عليه.\n• اللي سجّل التقرير بيشوف تعليقات رئيس القطاع (علامة «تعليق جديد» لحد ما يفتح التقرير)، وممكن يعدّل تقريره.\n• التقرير اللي عليه تعليقات مينفعش صاحبه يحذفه، ورئيس القطاع بس اللي يقدر.\n• حقول التقرير بتتغيّر من js/config/visit-template.js.');
})();
