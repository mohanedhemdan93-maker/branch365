/* ===== Bank: مقابلات الزملاء + عدد العمليات ===== */
(function(){'use strict';
const el=id=>document.getElementById(id);
const sum=a=>a.reduce((x,y)=>x+y,0),avg=a=>a.length?sum(a)/a.length:0;
const f2=v=>(+v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),f0=v=>(+v).toLocaleString('en-US',{maximumFractionDigits:0}),p1=v=>(+v).toFixed(1)+'%';
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const TS=(r,k)=>{if(window.tbSort)window.tbSort(r,k)};
const heat=v=>v>=90?'hg':v>=70?'hy':'hr';
const sname=(n,used)=>{let s=String(n).replace(/[\\\/\?\*\[\]:]/g,'-').slice(0,28)||'ورقة';while(used.has(s))s+='_';used.add(s);return s};

/* ---------- التبويبات ---------- */
el('bkTabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;
 el('bkTabs').querySelectorAll('button').forEach(x=>x.setAttribute('aria-selected',x==b));
 el('bkIv').hidden=b.dataset.tab!='iv';el('bkOp').hidden=b.dataset.tab!='op'});

/* =====================  مقابلات الزملاء  ===================== */
const IT=['بداية المقابلة','فتح العلب','مراجعة الشاشة','عرض الاكسبير','مراجعة الروشتة','ختم الروشتة','حساب الجرعات','خدمة الدليفري','وقت المقابلة','CU.SA','الإبلاغ بالعروض','أسئلة بدون داعي','نهاية المقابلة','التسليم بالريسيت','التعاطف اللفظي','تلبية الاحتياجات كاملة'];
const IK='bk_iv_v1';let IV={list:[],br:'',date:'',extra:true};
try{const x=JSON.parse(localStorage.getItem(IK)||'null');if(x&&x.list)IV=Object.assign(IV,x)}catch(e){}
let migN=0;IV.list.forEach(x=>{if(x.rw==null&&x.rb==null&&x.overall!=null&&!isNaN(x.overall)){const v=x.overall/(x.max||100)*100;x.rw=v;x.rb=v;x.mig=1;migN++}});
const ivSave=()=>{try{localStorage.setItem(IK,JSON.stringify(IV))}catch(e){el('ivMsg').textContent='تعذّر الحفظ على الجهاز'}};
if(migN)ivSave();
let cur=IT.map(()=>1),editId=null;
const norm=s=>String(s||'').replace(/\s+/g,' ').trim();

function drawItems(){
 el('ivItems').innerHTML=IT.map((t,i)=>'<div class="itm"><span>'+(i+1)+'. '+esc(t)+'</span><div class="sgm"><button type="button" data-i="'+i+'" data-v="1" class="'+(cur[i]?'on ok':'')+'">صح</button><button type="button" data-i="'+i+'" data-v="0" class="'+(!cur[i]?'on bd':'')+'">غلط</button></div></div>').join('')}
el('ivItems').addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(!b)return;cur[+b.dataset.i]=+b.dataset.v;drawItems()});
el('ivAll1').onclick=()=>{cur=IT.map(()=>1);drawItems()};
function lists(){
 const brs=[...new Set(IV.list.map(x=>x.branch).filter(Boolean))].sort(),nms=[...new Set(IV.list.map(x=>x.name))].sort();
 el('ivBrL').innerHTML=brs.map(b=>'<option value="'+esc(b)+'">').join('');el('ivNmL').innerHTML=nms.map(b=>'<option value="'+esc(b)+'">').join('');return brs}
function resetForm(){cur=IT.map(()=>1);editId=null;el('ivSer').value='';el('ivNm').value='';el('ivNote').value='';el('ivRw').value='';el('ivRb').value='';el('ivAdd').textContent='إضافة المقابلة';el('ivCancel').hidden=true;el('bkFh').firstChild.textContent='إضافة مقابلة';drawItems()}
el('ivCancel').onclick=()=>{resetForm();el('ivMsg').textContent=''};
el('ivAdd').onclick=()=>{
 const ser=norm(el('ivSer').value),nm=norm(el('ivNm').value),br=norm(el('ivBr').value),dt=el('ivDate').value||today(),m=el('ivMsg');m.style.color='#c0392b';
 if(!ser){m.textContent='اكتب مسلسل الأوردر';return}if(!nm){m.textContent='اكتب اسم الزميل';return}
 const rw=parseFloat(el('ivRw').value),rb=parseFloat(el('ivRb').value);
 if(isNaN(rw)){m.textContent='اكتب التقييم بدون بونص (من 100)';return}
 if(isNaN(rb)){m.textContent='اكتب التقييم بالبونص (من 100)';return}
 if(rw<0||rw>100){m.textContent='التقييم بدون بونص لازم يكون بين 0 و 100';return}
 if(rb<0||rb>110){m.textContent='التقييم بالبونص لازم يكون بين 0 و 110';return}
 if(rb<rw&&!confirm('التقييم بالبونص ('+rb+') أقل من التقييم بدون بونص ('+rw+'). تكمل؟'))return;
 if(IV.list.some(x=>x.id!=editId&&x.serial==ser&&x.name==nm&&x.branch==br)&&!confirm('فيه مقابلة بنفس المسلسل ونفس الزميل. تضيفها برضه؟'))return;
 const rec={id:editId||Date.now()+'_'+Math.random().toString(36).slice(2,6),date:dt,branch:br,serial:ser,name:nm,rw,rb,items:cur.slice(),note:norm(el('ivNote').value)};
 if(editId){IV.list=IV.list.map(x=>x.id==editId?rec:x)}else IV.list.push(rec);
 IV.br=br;IV.date=dt;ivSave();m.style.color='';m.textContent=(editId?'تم حفظ التعديل':'تمت إضافة المقابلة')+' — بدون بونص '+rw+' / بالبونص '+rb;resetForm();ivDraw()};

function pctOf(x){return sum(x.items)/IT.length*100}
const avgN=a=>{a=a.filter(v=>v!=null&&!isNaN(v));return a.length?avg(a):null}
const pv=v=>v==null?'—':p1(v)
const cls=v=>v==null?'':v>=90?'ok':v<70?'bad':''
function filt(){const b=el('rpBr').value,f=el('rpFrom').value,t=el('rpTo').value;return IV.list.filter(x=>(!b||x.branch==b)&&(!f||x.date>=f)&&(!t||x.date<=t))}
/* أعلى مقابلة بالبونص للزميل، ولو الخاصية شغّالة بتتحسب كمقابلة زيادة بنفس تقييمها */
function bestOf(a){let best=null;a.forEach(x=>{if(x.rb==null)return;if(!best||x.rb>best.rb||(x.rb==best.rb&&(x.rw||0)>(best.rw||0)))best=x});return best}
function report(L){
 if(!L.length)return null;
 const items=IT.map((_,i)=>avg(L.map(x=>x.items[i]))*100),by={};L.forEach(x=>(by[x.name]=by[x.name]||[]).push(x));
 const cols=Object.entries(by).map(([name,a])=>{const best=bestOf(a),ex=IV.extra&&best?best:null,
   rwL=a.map(x=>x.rw).concat(ex?[ex.rw]:[]),rbL=a.map(x=>x.rb).concat(ex?[ex.rb]:[]);
  return {name,n:a.length,list:a,best,ex:!!ex,rwL,rbL,rw:avgN(rwL),rb:avgN(rbL),q:avg(a.map(pctOf)),items:IT.map((_,i)=>avg(a.map(x=>x.items[i]))*100)}}).sort((a,b)=>(b.rb==null?-1:b.rb)-(a.rb==null?-1:a.rb));
 return {n:L.length,nx:cols.filter(c=>c.ex).length,rw:avgN([].concat(...cols.map(c=>c.rwL))),rb:avgN([].concat(...cols.map(c=>c.rbL))),q:avg(L.map(pctOf)),items,cols}}
function ivDraw(){
 const brs=lists(),sel=el('rpBr'),keep=sel.value;
 sel.innerHTML='<option value="">كل الفروع</option>'+brs.map(b=>'<option'+(b==keep?' selected':'')+'>'+esc(b)+'</option>').join('');
 el('rpExtra').checked=IV.extra!==false;
 const L=filt(),R=report(L),out=el('rpOut');
 el('bkSt').textContent=IV.list.length?IV.list.length+' مقابلة محفوظة على هذا الجهاز':'';
 const mg=IV.list.filter(x=>x.mig).length,mgn=mg?'<p class="sum cw">⚠ فيه '+mg+' مقابلة قديمة كان ليها تقييم واحد، اتنسخ للتقييمين (بدون بونص وبالبونص). عدّلها من «المقابلات المسجلة» لو محتاج تغيّر.</p>':'';
 if(!R){out.innerHTML=mgn+'<p class="note">لسه مفيش مقابلات'+(IV.list.length?' في الاختيار ده':'')+'. أضف مقابلة من النموذج اللي فوق.</p>'}
 else{
  const worst=R.items.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0])[0];
  out.innerHTML=mgn+'<div class="kp"><div><b>'+R.n+'</b><span>عدد المقابلات'+(R.nx?' (+'+R.nx+' مقابلة إضافية محسوبة)':'')+'</span></div><div><b class="'+cls(R.rw)+'">'+pv(R.rw)+'</b><span>متوسط الفرع بدون بونص</span></div><div><b class="'+cls(R.rb)+'">'+pv(R.rb)+'</b><span>متوسط الفرع بالبونص</span></div><div><b>'+p1(R.q)+'</b><span>متوسط جودة البنود الأساسية</span></div><div><b>'+R.cols.length+'</b><span>عدد الزملاء</span></div><div><b class="bad">'+esc(IT[worst[1]])+'</b><span>أضعف بند في الفرع ('+p1(worst[0])+')</span></div></div>'+
  '<h3>متوسط كل بند أساسي للفرع</h3><div class="scr"><table><thead><tr><th>البند</th><th>متوسط الفرع</th><th style="min-width:200px">الأداء</th></tr></thead><tbody>'+
   IT.map((t,i)=>'<tr><td>'+esc(t)+'</td><td class="'+heat(R.items[i])+'">'+p1(R.items[i])+'</td><td data-v="'+R.items[i].toFixed(1)+'"><div class="trk"><div class="fil '+(R.items[i]<70?'b':'')+'" style="width:'+R.items[i].toFixed(1)+'%"></div></div></td></tr>').join('')+'</tbody></table></div>'+
  '<h3>تقييم الزملاء وجودة كل بند عند كل زميل</h3><div class="scr"><table><thead><tr><th>الزميل</th><th>المقابلات</th><th>أعلى تقييم بالبونص</th><th>متوسط بدون بونص</th><th>متوسط بالبونص</th><th>جودة البنود</th>'+IT.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+
   R.cols.map(c=>'<tr><td>'+esc(c.name)+'</td><td data-v="'+c.n+'">'+c.n+(c.ex?' <small>(+1)</small>':'')+'</td><td>'+(c.best?c.best.rb:'—')+'</td><td class="'+(c.rw==null?'':heat(c.rw))+'">'+pv(c.rw)+'</td><td class="'+(c.rb==null?'':heat(c.rb))+'"><b>'+pv(c.rb)+'</b></td><td class="'+heat(c.q)+'">'+p1(c.q)+'</td>'+c.items.map(v=>'<td class="'+heat(v)+'">'+f0(v)+'%</td>').join('')+'</tr>').join('')+
   '<tr class="t"><td>متوسط الفرع</td><td>'+R.n+(R.nx?' <small>(+'+R.nx+')</small>':'')+'</td><td></td><td>'+pv(R.rw)+'</td><td>'+pv(R.rb)+'</td><td>'+p1(R.q)+'</td>'+R.items.map(v=>'<td>'+f0(v)+'%</td>').join('')+'</tr></tbody></table></div>'+
  '<h3>تقرير زميل</h3><div class="tools"><label>الزميل: <select id="rpOne"><option value="">— اختر —</option>'+R.cols.map(c=>'<option>'+esc(c.name)+'</option>').join('')+'</select></label></div><div id="rpOneOut"></div>';
  el('rpOne').onchange=()=>{const c=R.cols.find(x=>x.name==el('rpOne').value),o=el('rpOneOut');if(!c){o.innerHTML='';return}
   const dv=c.rb!=null&&R.rb!=null?c.rb-R.rb:null;
   o.innerHTML='<div class="kp"><div><b>'+c.n+'</b><span>عدد المقابلات'+(c.ex?' (+1 مقابلة إضافية)':'')+'</span></div><div><b>'+(c.best?c.best.rb:'—')+'</b><span>أعلى تقييم بالبونص</span></div><div><b class="'+cls(c.rw)+'">'+pv(c.rw)+'</b><span>متوسط بدون بونص</span></div><div><b class="'+cls(c.rb)+'">'+pv(c.rb)+'</b><span>متوسط بالبونص</span></div><div><b>'+pv(R.rb)+'</b><span>متوسط الفرع بالبونص</span></div><div><b class="'+(dv==null?'':dv>=0?'ok':'bad')+'">'+(dv==null?'—':'<bdi dir="ltr">'+(dv>=0?'+':'')+dv.toFixed(1)+'%</bdi>')+'</b><span>الفرق عن متوسط الفرع</span></div><div><b>'+p1(c.q)+'</b><span>جودة البنود الأساسية</span></div></div>'+
    '<h3>مقابلات '+esc(c.name)+'</h3><div class="scr"><table><thead><tr><th>التاريخ</th><th>المسلسل</th><th>بدون بونص</th><th>بالبونص</th><th>ملاحظة</th></tr></thead><tbody>'+
     c.list.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.serial)+'</td><td class="'+heat(x.rw)+'">'+pv(x.rw)+'</td><td class="'+heat(x.rb)+'"><b>'+pv(x.rb)+'</b></td><td>'+(x===c.best?'★ الأعلى بالبونص':'')+'</td></tr>').join('')+
     (c.ex?'<tr class="t"><td colspan="2">مقابلة إضافية (مماثلة لأعلى مقابلة)</td><td>'+pv(c.best.rw)+'</td><td>'+pv(c.best.rb)+'</td><td>محسوبة في المتوسط</td></tr>':'')+'</tbody></table></div>'+
    '<h3>جودة البنود</h3><div class="scr"><table><thead><tr><th>البند</th><th>الزميل</th><th>متوسط الفرع</th><th>الفرق</th></tr></thead><tbody>'+IT.map((t,i)=>{const d=c.items[i]-R.items[i];return '<tr><td>'+esc(t)+'</td><td class="'+heat(c.items[i])+'">'+p1(c.items[i])+'</td><td>'+p1(R.items[i])+'</td><td class="'+(d<0?'bad':'ok')+'"><bdi dir="ltr">'+(d>0?'+':'')+d.toFixed(1)+'%</bdi></td></tr>'}).join('')+'</tbody></table></div>';TS(el('rpOneOut'),'iv1:')}}
 /* قائمة المقابلات */
 const rows=IV.list.slice().sort((a,b)=>(b.date+b.id).localeCompare(a.date+a.id));
 el('ivList').innerHTML='<table><thead><tr><th>التاريخ</th><th>الفرع</th><th>المسلسل</th><th>الزميل</th><th>بدون بونص</th><th>بالبونص</th><th>جودة البنود</th><th>البنود الغلط</th><th>ملاحظات</th><th></th></tr></thead><tbody>'+
  (rows.map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.branch)+'</td><td>'+esc(x.serial)+'</td><td>'+esc(x.name)+(x.mig?' <small>(قديمة)</small>':'')+'</td><td class="'+(x.rw==null?'':heat(x.rw))+'">'+pv(x.rw)+'</td><td class="'+(x.rb==null?'':heat(x.rb))+'"><b>'+pv(x.rb)+'</b></td><td class="'+heat(pctOf(x))+'">'+p1(pctOf(x))+'</td><td style="white-space:normal;min-width:200px">'+(x.items.map((v,i)=>v?'':esc(IT[i])).filter(Boolean).join('، ')||'—')+'</td><td>'+esc(x.note)+'</td><td style="white-space:nowrap"><button class="bk" data-e="'+x.id+'" type="button" style="padding:2px 10px">تعديل</button> <button class="bk" data-d="'+x.id+'" type="button" style="padding:2px 10px;background:#777">حذف</button></td></tr>').join('')||'<tr><td colspan="10">لا توجد مقابلات</td></tr>')+'</tbody></table>';TS(el('rpOut'),'iv:');TS(el('ivList'),'ivl:')}
el('ivList').addEventListener('click',e=>{const d=e.target.closest('[data-d]'),ed=e.target.closest('[data-e]');
 if(d&&confirm('حذف المقابلة دي؟')){IV.list=IV.list.filter(x=>x.id!=d.dataset.d);ivSave();ivDraw()}
 if(ed){const x=IV.list.find(y=>y.id==ed.dataset.e);if(!x)return;editId=x.id;el('ivDate').value=x.date;el('ivBr').value=x.branch;el('ivSer').value=x.serial;el('ivNm').value=x.name;el('ivNote').value=x.note||'';el('ivRw').value=x.rw==null?'':+(+x.rw).toFixed(2);el('ivRb').value=x.rb==null?'':+(+x.rb).toFixed(2);cur=x.items.slice();
  el('ivAdd').textContent='حفظ التعديل';el('ivCancel').hidden=false;drawItems();el('bkFm').scrollIntoView({behavior:'smooth'})}});
['rpBr','rpFrom','rpTo'].forEach(id=>el(id).onchange=ivDraw);
el('rpExtra').onchange=()=>{IV.extra=el('rpExtra').checked;ivSave();ivDraw()};
el('ivX').onclick=()=>{const L=filt(),R=report(L);if(!L.length)return;const wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['التاريخ','الفرع','المسلسل','الزميل','التقييم بدون بونص','التقييم بالبونص','جودة البنود %'].concat(IT).concat(['ملاحظات'])].concat(L.map(x=>[x.date,x.branch,x.serial,x.name,x.rw==null?'':+(+x.rw).toFixed(1),x.rb==null?'':+(+x.rb).toFixed(1),+pctOf(x).toFixed(1)].concat(x.items.map(v=>v?'صح':'غلط')).concat([x.note])))),'المقابلات');
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['الزميل','عدد المقابلات','مقابلة إضافية','أعلى تقييم بالبونص','متوسط بدون بونص','متوسط بالبونص','جودة البنود %'].concat(IT)].concat(R.cols.map(c=>[c.name,c.n,c.ex?'نعم':'لا',c.best?c.best.rb:'',c.rw==null?'':+c.rw.toFixed(1),c.rb==null?'':+c.rb.toFixed(1),+c.q.toFixed(1)].concat(c.items.map(v=>+v.toFixed(1))))).concat([['متوسط الفرع',R.n,R.nx?R.nx+' زميل':'لا','',R.rw==null?'':+R.rw.toFixed(1),R.rb==null?'':+R.rb.toFixed(1),+R.q.toFixed(1)].concat(R.items.map(v=>+v.toFixed(1)))])),'تقرير الزملاء');
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['البند','متوسط الفرع %']].concat(IT.map((t,i)=>[t,+R.items[i].toFixed(1)]))),'بنود الفرع');
 XLSX.writeFile(wb,'مقابلات_الزملاء.xlsx')};

/* =====================  عدد العمليات  ===================== */
const OK='bk_op_v2';let OP={files:{}};
try{const x=JSON.parse(localStorage.getItem(OK)||'null');if(x&&x.files)OP=x}catch(e){}
const opSave=()=>{try{localStorage.setItem(OK,JSON.stringify(OP))}catch(e){el('opMsg').textContent='⚠ تعذّر حفظ الملف على الجهاز (المساحة ممتلئة). التحليل شغّال لكن مش هيتحفظ.'}};
const N=s=>String(s==null?'':s).replace(/[\u0640\u064B-\u065F]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,'').toLowerCase();
const ent=s=>s.replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
const rowsOf=t=>t.split(/<TR[^>]*>/i).slice(1).map(tr=>{const c=[],re=/<T[DH]([^>]*)>([\s\S]*?)(?=<T[DH]|<\/TR>|$)/gi;let m;while((m=re.exec(tr)))c.push(ent(m[2].replace(/<[^>]*>/g,'')).replace(/\s+/g,' ').trim());return c});
const dec=buf=>{let t=new TextDecoder('utf-8').decode(buf);if((t.match(/\uFFFD/g)||[]).length>20)t=new TextDecoder('windows-1256').decode(buf);return t};
const CAT=c=>/^عروض/.test(c)?'عروض':c=='Walk-In Customer'?'عميل عادي (Walk-In)':c=='Home Delivery Customer'?'دليفري':/مسحوبات زملاء/.test(c)?'مسحوبات زملاء':'أخرى';
const CATS=['عميل عادي (Walk-In)','دليفري','مسحوبات زملاء','عروض','أخرى'];
function parseOp(t,fn){
 const R=rowsOf(t);let from='',to='',br='',type='',hi=-1;
 for(let i=0;i<R.length;i++){const ne=R[i].filter(x=>x),n=ne.map(N);
  if(hi<0&&n.includes('البائع')&&n.includes('رقمالمستند')){hi=i;break}
  let k;
  if((k=n.indexOf('خلالالفترهمن'))>=0){const d=ne.find(x=>/\d{4}\/\d{2}\/\d{2}/.test(x));if(d)from=d.match(/\d{4}\/\d{2}\/\d{2}/)[0]}
  if(n.includes('مخزن'))br=ne[ne.length-1];
  if((k=n.indexOf('الي'))>=0&&!to){const d=ne.find(x=>/\d{4}\/\d{2}\/\d{2}/.test(x));if(d)to=d.match(/\d{4}\/\d{2}\/\d{2}/)[0]}
  if((k=n.indexOf('نوعالحركه'))>=0)type=ne[k-1]||''}
 if(hi<0)throw new Error('الملف '+fn+' مش شكل سجل الحركة التفصيلي (ما لقيتش عمودي البائع ورقم المستند)');
 const h=R[hi].map(N),ix={cu:h.indexOf('العميل'),doc:h.indexOf('رقمالمستند'),sel:h.indexOf('البائع'),dt:h.findIndex(x=>/التاريخ/.test(x))};
 const rows=[];
 for(let i=hi+1;i<R.length;i++){const r=R[i];
  if(!/^\d+$/.test(r[ix.doc]||'')||!r[ix.sel])continue;
  const m=(r[ix.dt]||'').match(/(\d{1,2}):\d{2}:\d{2}\s*(am|pm)\s*(\d{4}\/\d{2}\/\d{2})/i);let hr=-1,date='';
  if(m){hr=(+m[1])%12+(m[2].toLowerCase()=='pm'?12:0);date=m[3]}
  rows.push([r[ix.sel],r[ix.cu]||'—',date,hr])}
 if(!rows.length)throw new Error('الملف '+fn+': ما لقيتش عمليات');
 const dates=rows.map(r=>r[2]).filter(Boolean).sort();
 return {fn,branch:br||'—',from:from||dates[0]||'',to:to||dates[dates.length-1]||'',type,rows}}
async function opLoad(files){
 const m=el('opMsg'),out=[];m.style.color='';m.textContent='جاري قراءة الملفات ...';
 for(const f of [...files]){try{const o=parseOp(dec(await f.arrayBuffer()),f.name);
   const key=o.branch+'|'+o.from+'|'+o.to;OP.files[key]={branch:o.branch,from:o.from,to:o.to,type:o.type,fn:o.fn,rows:o.rows};
   out.push('✓ <bdi>'+esc(o.fn)+'</bdi> — <bdi>'+esc(o.branch)+'</bdi>: '+o.rows.length.toLocaleString()+' عملية')}
  catch(e){out.push('<span style="color:#c0392b">⚠ '+esc(e.message)+'</span>')}}
 opSave();m.innerHTML=out.join('<br>');opDraw()}
let CH1=null,CH2=null;
function opDraw(){
 const keys=Object.keys(OP.files),brs=[...new Set(keys.map(k=>OP.files[k].branch))],sel=el('opBr'),keep=sel.value;
 sel.innerHTML='<option value="">كل الفروع</option>'+brs.map(b=>'<option'+(b==keep?' selected':'')+'>'+esc(b)+'</option>').join('');
 el('opLs').innerHTML=keys.map(k=>{const f=OP.files[k];return '<span class="chip"><bdi>'+esc(f.branch)+'</bdi> — '+f.rows.length.toLocaleString()+' عملية<small> <bdi>'+esc(f.from)+' → '+esc(f.to)+'</bdi></small> <button type="button" data-k="'+esc(k)+'" title="حذف">×</button></span>'}).join('');
 const b=sel.value,rows=[].concat(...keys.filter(k=>!b||OP.files[k].branch==b).map(k=>OP.files[k].rows));
 const out=el('opOut');
 if(!rows.length){out.innerHTML='<p class="note">ارفع ملف «سجل الحركة التفصيلي» (مبيعات لعميل) من السيستم، ويمكن رفع أكتر من ملف.</p>';return}
 const S={};rows.forEach(r=>{const s=S[r[0]]||(S[r[0]]={n:0,c:{}});s.n++;const c=CAT(r[1]);s.c[c]=(s.c[c]||0)+1});
 const sellers=Object.entries(S).map(([name,s])=>Object.assign({name},s)).sort((a,b)=>b.n-a.n),N0=rows.length,top=sellers[0];
 const CU={};rows.forEach(r=>CU[r[1]]=(CU[r[1]]||0)+1);const cu=Object.entries(CU).sort((a,b)=>b[1]-a[1]);
 const CC={};rows.forEach(r=>{const c=CAT(r[1]);CC[c]=(CC[c]||0)+1});
 const HR=Array(24).fill(0);rows.forEach(r=>{if(r[3]>=0)HR[r[3]]++});
 const peak=HR.indexOf(Math.max(...HR));
 const D={};rows.forEach(r=>{if(r[2])D[r[2]]=(D[r[2]]||0)+1});
 out.innerHTML='<div class="kp"><div><b>'+f0(N0)+'</b><span>إجمالي العمليات</span></div><div><b>'+sellers.length+'</b><span>عدد البائعين</span></div><div><b>'+esc(top.name)+'</b><span>الأعلى عمليات ('+top.n+' عملية)</span></div><div><b>'+peak+':00</b><span>ساعة الذروة ('+HR[peak]+' عملية)</span></div></div>'+
 '<div class="box"><h2 id="opH1">عدد العمليات لكل بائع</h2><div class="scr"><table><thead><tr><th>البائع</th><th>عدد العمليات</th><th>نسبته</th><th style="min-width:160px">الحجم</th></tr></thead><tbody>'+
  sellers.map(s=>'<tr><td>'+esc(s.name)+'</td><td><b>'+s.n+'</b></td><td>'+p1(s.n/N0*100)+'</td><td data-v="'+s.n+'"><div class="trk"><div class="fil" style="width:'+(s.n/top.n*100).toFixed(1)+'%"></div></div></td></tr>').join('')+
  '<tr class="t"><td>الإجمالي</td><td>'+f0(N0)+'</td><td>100%</td><td></td></tr></tbody></table></div></div>'+
 '<div class="box"><h2 id="opH2">نسبة كل نوع عميل (من عمود العميل)</h2><div class="opg"><div class="scr"><table><thead><tr><th>نوع العميل</th><th>عدد العمليات</th><th>النسبة</th></tr></thead><tbody>'+
  cu.map(([k,v])=>'<tr><td>'+esc(k)+'</td><td>'+v+'</td><td>'+p1(v/N0*100)+'</td></tr>').join('')+'</tbody></table></div><div class="chc"><div class="chw"><canvas id="opC1"></canvas></div></div></div>'+
  '<h3>أنواع العملاء لكل بائع</h3><div class="scr"><table><thead><tr><th>البائع</th>'+CATS.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+
  sellers.map(s=>'<tr><td>'+esc(s.name)+'</td>'+CATS.map(c=>{const v=s.c[c]||0;return '<td data-v="'+(v/s.n*100).toFixed(2)+'">'+(v?p1(v/s.n*100)+' <small>'+v+'</small>':'—')+'</td>'}).join('')+'</tr>').join('')+
  '<tr class="t"><td>الإجمالي</td>'+CATS.map(c=>'<td>'+p1((CC[c]||0)/N0*100)+' <small>'+(CC[c]||0)+'</small></td>').join('')+'</tr></tbody></table></div></div>'+
 '<div class="box"><h2 id="opH3">العمليات حسب الساعة واليوم</h2><div class="opg"><div class="chc"><div class="chw"><canvas id="opC2"></canvas></div></div><div class="scr"><table><thead><tr><th>اليوم</th><th>العمليات</th></tr></thead><tbody>'+
  Object.keys(D).sort().map(d=>'<tr><td>'+d+'</td><td>'+D[d]+'</td></tr>').join('')+'</tbody></table></div></div></div>';
 mkPin(el('opH1'),'عدد العمليات = عدد الفواتير اللي باعها كل بائع. النسبة = حصة البائع من إجمالي عمليات الفرع.');
 mkPin(el('opH2'),'النسب محسوبة من عمود «العميل» في الملف. تجميع «عروض» بيضم كل أنواع العروض (عروض MAJESTIC / NOUVIQUE ...). و«أخرى» أي نوع عميل مش من الأنواع المعروفة.');
 mkPin(el('opH3'),'الساعة من عمود التاريخ / الوقت (بنظام 24 ساعة). ده بيوضح أوقات الذروة في الفرع.');
 if(typeof Chart!='undefined'){
  const tc=getComputedStyle(document.body).color;[CH1,CH2].forEach(c=>{try{c&&c.destroy()}catch(e){}});
  CH1=new Chart(el('opC1'),{type:'doughnut',data:{labels:CATS.filter(c=>CC[c]).map(c=>c+': '+CC[c]+' ('+(CC[c]/N0*100).toFixed(1)+'%)'),datasets:[{data:CATS.filter(c=>CC[c]).map(c=>CC[c]),backgroundColor:['#8d0020','#007a3d','#f0a030','#3b82c4','#9aa0a6'],borderWidth:0}]},options:{responsive:true,maintainAspectRatio:false,cutout:'55%',plugins:{legend:{position:'bottom',labels:{color:tc}}}}});
  CH2=new Chart(el('opC2'),{type:'bar',data:{labels:HR.map((_,i)=>i+':00'),datasets:[{label:'عدد العمليات',data:HR,backgroundColor:'#8d0020',borderRadius:4}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{color:tc}},y:{ticks:{color:tc},beginAtZero:true}}}})}
 TS(out,'op:')}
el('opLs').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){delete OP.files[b.dataset.k];opSave();opDraw()}});
el('opBr').onchange=opDraw;
el('opClr').onclick=()=>{if(confirm('مسح ملفات العمليات المحفوظة على هذا الجهاز؟')){OP.files={};opSave();el('opMsg').textContent='';opDraw()}};
el('opX').onclick=()=>{const b=el('opBr').value,keys=Object.keys(OP.files).filter(k=>!b||OP.files[k].branch==b),rows=[].concat(...keys.map(k=>OP.files[k].rows));if(!rows.length)return;
 const S={};rows.forEach(r=>{const s=S[r[0]]||(S[r[0]]={n:0,c:{}});s.n++;const c=CAT(r[1]);s.c[c]=(s.c[c]||0)+1});
 const wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['البائع','عدد العمليات','النسبة من الإجمالي %'].concat(CATS.map(c=>c+' %'))].concat(Object.entries(S).sort((a,b)=>b[1].n-a[1].n).map(([n,s])=>[n,s.n,+(s.n/rows.length*100).toFixed(1)].concat(CATS.map(c=>+((s.c[c]||0)/s.n*100).toFixed(1)))))),'البائعين');
 const CC={};rows.forEach(r=>CC[r[1]]=(CC[r[1]]||0)+1);
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['نوع العميل','عدد العمليات','النسبة %']].concat(Object.entries(CC).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,v,+(v/rows.length*100).toFixed(1)]))),'أنواع العملاء');
 XLSX.writeFile(wb,'عدد_العمليات.xlsx')};
const dz=el('opDz'),fi=el('opFi');
['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('on')}));
['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('on')}));
dz.addEventListener('drop',e=>opLoad(e.dataTransfer.files));fi.onchange=async e=>{await opLoad(e.target.files);e.target.value=''};

/* ---------- تهيئة ---------- */
el('ivDate').value=IV.date||today();el('ivBr').value=IV.br||'';
mkPin(el('bkFh'),'لكل مقابلة تقييمين: بدون بونص (من 100) وبالبونص (ممكن توصل لـ 110). وحدد كل بند صح أو غلط (البنود كلها صح من البداية، غيّر الغلط بس). جودة البنود = عدد البنود الصح ÷ 16. لو البند «أسئلة بدون داعي» صح معناه ما سألش أسئلة زيادة.');
mkPin(el('bkRh'),'متوسط الفرع والزملاء بيتحسب للتقييمين (بدون بونص وبالبونص). خاصية «المقابلة الإضافية»: بتتضاف لكل زميل مقابلة زيادة تقييمها مماثل لأعلى مقابلة جابها بالبونص (بتتحسب في المتوسطات بس، مش في جودة البنود)، وتقدر توقفها من المربع. الألوان: أخضر 90% فأكثر، أصفر من 70% لـ 90%، أحمر أقل من 70%.');
drawItems();ivDraw();opDraw();

})();
