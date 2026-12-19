/* ===== Cashier: تقفيل الخزائن (زيادة / عجز) ===== */
(function(){'use strict';
const el=id=>document.getElementById(id);
const KEY='cs_data_v1';
let DB={tr:{},perm:5,min:0};
try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x&&x.tr)DB=Object.assign(DB,x)}catch(e){}
Object.values(DB.tr).forEach(t=>{t.notes=t.notes||{};Object.keys(t.notes).forEach(k=>{const p=k.split('|');if(p.length==3){const nk=p[2]+'|'+p[0];if(!(nk in t.notes))t.notes[nk]=t.notes[k];delete t.notes[k]}})});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){msg('تعذّر الحفظ على الجهاز (المساحة ممتلئة؟)',1)}};
const msg=(t,bad)=>{const m=el('csMsg');m.innerHTML=t;m.style.color=bad?'#c0392b':''};
const norm=s=>String(s).normalize('NFKC').replace(/[\u0640\u064B-\u065F]/g,'').replace(/[\u06CC\u0649]/g,'\u064A').replace(/\s+/g,' ').trim();
const num=s=>{const t=String(s).replace(/,/g,'');return /^-?\d+(\.\d+)?$/.test(t)?parseFloat(t):NaN};
const f2=v=>(+v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const sum=a=>a.reduce((x,y)=>x+y,0);
const TY={cash:'نقدي',credit:'آجل',cheque:'شيك',card:'بطاقة'};

/* ---------- قراءة تقرير PDF ---------- */
async function parsePdf(file){
 if(typeof pdfjsLib=='undefined')throw new Error('مكتبة قراءة PDF لم تُحمَّل (تأكد من الاتصال بالإنترنت ثم أعد فتح الصفحة)');
 try{pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'}catch(e){}
 const doc=await pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
 let treasury='',period=[],footer=null;const shifts={};let cur=null;
 for(let pn=1;pn<=doc.numPages;pn++){
  const tc=await (await doc.getPage(pn)).getTextContent();
  const it=tc.items.filter(i=>i.str.trim()).map(i=>({s:norm(i.str),x:i.transform[4],y:i.transform[5]})).sort((a,b)=>b.y-a.y||a.x-b.x);
  const rows=[];it.forEach(i=>{const r=rows[rows.length-1];if(r&&Math.abs(r.y-i.y)<=3)r.it.push(i);else rows.push({y:i.y,it:[i]})});
  rows.forEach(r=>{r.it.sort((a,b)=>a.x-b.x);const txt=r.it.map(i=>i.s).join(' ');
   if(/Printed|Page \d+ of/i.test(txt))return;
   if(!treasury&&/المستخدم/.test(txt)){const v=r.it.filter(i=>!/المستخدم|البائع/.test(i.s)).map(i=>i.s).join(' ').replace(/([A-Za-z]+)(\d)/,'$1 $2').trim();if(v)treasury=v}
   const d=txt.match(/(\d{4})\/(\d{2})\/(\d{2})/),t=txt.match(/\b(\d{2}:\d{2})\b/);
   const nums=r.it.filter(i=>!isNaN(num(i.s)));
   if(d&&!t&&!nums.length&&period.length<2){period.push(d[0])}
   if(/[اإ]جمالي/.test(txt.replace(/\s/g,''))&&nums.length>=2){const xs=nums.slice().sort((a,b)=>b.x-a.x);footer={diff:num(xs[0].s),net:num(xs[xs.length-1].s)};return}
   if(d&&t&&!nums.length&&!/خلال/.test(txt)){
    const user=r.it.filter(i=>!/\d{4}\/\d{2}\/\d{2}|^\d{2}:\d{2}$/.test(i.s)).map(i=>i.s).join(' ').trim()||'—';
    const key=user+'|'+t[1]+'|'+d[0];cur=shifts[key]||(shifts[key]={user,time:t[1],date:d[0],rows:{}});return}
   const ty=/نقدي/.test(txt)?'cash':/[اآ]جل/.test(txt)?'credit':/شيك/.test(txt)?'cheque':/بطاق|بطاف/.test(txt)?'card':null;
   if(ty&&cur){const v=nums.map(i=>num(i.s));if(v.length>=9)cur.rows[ty]={required:v[8],delivered:v[7],diff:v[6]}}})}
 if(!treasury)throw new Error('الملف '+file.name+': ما لقيتش اسم الخزينة (المستخدم / البائع) في أعلى التقرير');
 const list=Object.values(shifts).filter(s=>Object.keys(s.rows).length);
 if(!list.length)throw new Error('الملف '+file.name+': مش شكل تقرير تقفيل الإيرادات والمدفوعات (ما لقيتش ورديات)');
 const dates=list.map(s=>s.date).sort();
 return {name:treasury,shifts:list,footer,from:period[0]||dates[0],to:period[1]||dates[dates.length-1],file:file.name}}

async function loadFiles(files){
 const out=[];msg('جاري قراءة التقارير ...');
 for(const f of [...files]){
  try{const r=await parsePdf(f);
   const t=DB.tr[r.name]||(DB.tr[r.name]={shifts:{},cashier:'',withdraw:'',notes:{},files:[]});
   const nd=new Set(r.shifts.map(s=>s.date));Object.keys(t.shifts).forEach(k=>{if(nd.has(t.shifts[k].date))delete t.shifts[k]});
   r.shifts.forEach(s=>{t.shifts[s.user+'|'+s.time+'|'+s.date]=s});
   t.from=[t.from,r.from].filter(Boolean).sort()[0];t.to=[t.to,r.to].filter(Boolean).sort().pop();
   if(!t.files.includes(r.file))t.files.push(r.file);
   const sd=sum(r.shifts.map(s=>sum(Object.values(s.rows).map(x=>x.diff))));
   const ok=r.footer&&Math.abs(sd-r.footer.diff)<0.05;
   out.push('✓ <bdi>'+esc(r.file)+'</bdi> — <bdi>'+esc(r.name)+'</bdi>: '+r.shifts.length+' وردية، الإجمالي '+f2(sd)+(r.footer?(ok?' (مطابق لإجمالي التقرير)':' <b style="color:#c0392b">⚠ إجمالي التقرير '+f2(r.footer.diff)+' مختلف</b>'):''))}
  catch(e){out.push('<span style="color:#c0392b">⚠ '+esc(e.message)+'</span>')}}
 save();msg(out.join('<br>'));draw()}

/* ---------- الحسابات ---------- */
function getNote(t,r){if(r.nk in t.notes)return t.notes[r.nk];if(r.sd==1){const ks=Object.keys(t.notes).filter(k=>k.startsWith(r.date+'|'));if(ks.length==1)return t.notes[ks[0]]}return ''}
function calc(t){
 const k=DB.perm/10000;
 const rows=Object.values(t.shifts).map(s=>{const R=s.rows,total=sum(Object.values(R).map(x=>x.diff)),cash=R.cash?R.cash.required:0,allowed=cash*k,net=total<0?Math.max(0,-total-allowed):0;
  return {key:s.user+'|'+s.time+'|'+s.date,nk:s.date+'|'+s.user,date:s.date,time:s.time,user:s.user,cash,total,allowed,net}}).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 const cnt={};rows.forEach(r=>cnt[r.date]=(cnt[r.date]||0)+1);rows.forEach(r=>r.sd=cnt[r.date]);
 const tot=sum(rows.map(r=>r.total)),cash=sum(rows.map(r=>r.cash)),allowed=cash*k,net=tot<0?Math.max(0,-tot-allowed):0;
 const show=rows.filter(r=>r.net>0&&r.net>=DB.min);
 return {rows,show,tot,cash,allowed,net}}

/* ---------- العرض ---------- */
function card(name){
 const t=DB.tr[name],c=calc(t),e=esc(name),sg=v=>v<0?'bad':v>0?'ok':'';
 return '<div class="box csb" data-t="'+e+'"><h2>خزينة '+e+'</h2>'+
 '<div class="afr csf"><label>اسم الخزينة<input readonly value="'+e+'"></label><label>الكاشير المسؤول<input data-f="cashier" value="'+esc(t.cashier)+'" placeholder="اسم الكاشير"></label><label>رقم المسحوبات<input data-f="withdraw" value="'+esc(t.withdraw)+'" placeholder="رقم المسحوبات"></label></div>'+
 '<div class="kp"><div><b class="'+sg(c.tot)+'">'+f2(c.tot)+'</b><span>إجمالي ناتج الخزينة (زيادة / عجز) — '+c.rows.length+' وردية</span></div>'+
 '<div><b>'+f2(c.cash)+'</b><span>إجمالي النقدي</span></div>'+
 '<div><b>'+f2(c.allowed)+'</b><span>العجز المسموح ('+DB.perm+' / 10,000 من النقدي)</span></div>'+
 '<div><b class="'+(c.net>0?'bad':'ok')+'">'+(c.net>0?f2(c.net):'لا يوجد')+'</b><span>'+(c.tot<0?'صافي عجز الخزينة بعد الخصم':'الخزينة زيادة، لا يوجد عجز')+'</span></div></div>'+
 '<h3>الأيام اللي فيها صافي عجز ('+c.show.length+')</h3>'+
 '<div class="scr"><table><thead><tr><th>التاريخ</th><th>الوردية</th><th>النقدي</th><th>إجمالي الزيادة / العجز</th><th>المسموح</th><th>صافي العجز</th><th>ملاحظات المدير</th></tr></thead><tbody>'+
 (c.show.map(r=>'<tr><td>'+r.date+'</td><td>'+esc(r.user)+' <small>'+r.time+'</small></td><td>'+f2(r.cash)+'</td><td class="cw">'+f2(r.total)+'</td><td>'+f2(r.allowed)+'</td><td class="cw">'+f2(r.net)+'</td><td><input class="nt" data-n="'+esc(r.nk)+'" data-d="'+esc(r.date)+'" data-sd="'+r.sd+'" value="'+esc(getNote(t,r))+'" placeholder="اكتب ملاحظتك"></td></tr>').join('')||'<tr><td colspan="7">لا توجد أيام فيها صافي عجز'+(DB.min?' أكبر من '+f2(DB.min):'')+'</td></tr>')+
 (c.show.length?'<tr class="t"><td colspan="5">الإجمالي</td><td>'+f2(sum(c.show.map(r=>r.net)))+'</td><td></td></tr>':'')+
 '</tbody></table></div>'+
 '<div class="tools" style="margin-top:10px"><button class="bk" data-x type="button">تصدير Excel لهذه الخزينة</button><button class="bk" data-del type="button" style="background:#777">حذف الخزينة</button></div></div>'}

function draw(){
 const names=Object.keys(DB.tr);
 el('csOut').innerHTML=names.map(card).join('')||'<p class="note">ارفع تقارير تقفيل الإيرادات والمدفوعات (PDF) لكل خزينة، ويمكن رفع أكتر من تقرير مرة واحدة.</p>';
 el('csLs').innerHTML=names.map(n=>'<span class="chip"><bdi>'+esc(n)+'</bdi> — '+Object.keys(DB.tr[n].shifts).length+' وردية<small> <bdi>'+esc(DB.tr[n].from||'')+' → '+esc(DB.tr[n].to||'')+'</bdi></small></span>').join('');
 el('csSt').textContent=names.length?names.length+' خزينة محفوظة على هذا الجهاز':'';
 el('csPerm').value=DB.perm;el('csMin').value=DB.min;document.querySelectorAll('#csOut .csb').forEach(b=>{if(window.tbSort)window.tbSort(b,'cs:'+b.dataset.t+':')})}

/* ---------- Excel ---------- */
const sname=(n,used)=>{let s=n.replace(/[\\\/\?\*\[\]:]/g,'-').slice(0,28)||'خزينة';while(used.has(s))s+='_';used.add(s);return s};
function exportXls(only){
 const names=only?[only]:Object.keys(DB.tr);if(!names.length)return;
 const wb=XLSX.utils.book_new(),used=new Set(),sumRows=[];
 names.forEach(n=>{const t=DB.tr[n],c=calc(t);
  sumRows.push([n,t.cashier,t.withdraw,+c.tot.toFixed(2),+c.cash.toFixed(2),+c.allowed.toFixed(2),+c.net.toFixed(2),c.show.length]);
  const rows=[['اسم الخزينة',n],['الكاشير المسؤول',t.cashier],['رقم المسحوبات',t.withdraw],['الفترة',(t.from||'')+' → '+(t.to||'')],['العجز المسموح',DB.perm+' / 10,000 من النقدي'],['إجمالي ناتج الخزينة',+c.tot.toFixed(2)],['صافي عجز الخزينة بعد الخصم',+c.net.toFixed(2)],[],
   ['التاريخ','المستخدم','وقت الوردية','النقدي','إجمالي الزيادة / العجز','المسموح','صافي العجز','ملاحظات المدير']]
   .concat(c.show.map(r=>[r.date,r.user,r.time,+r.cash.toFixed(2),+r.total.toFixed(2),+r.allowed.toFixed(2),+r.net.toFixed(2),getNote(t,r)]));
  if(c.show.length)rows.push(['الإجمالي','','','','','',+sum(c.show.map(r=>r.net)).toFixed(2),'']);
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),sname(n,used))});
 if(!only)XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['الخزينة','الكاشير المسؤول','رقم المسحوبات','إجمالي الزيادة / العجز','إجمالي النقدي','العجز المسموح','صافي عجز الخزينة','عدد أيام العجز']].concat(sumRows)),'ملخص');
 XLSX.writeFile(wb,only?'خزينة_'+only.replace(/[^\w\u0600-\u06FF]+/g,'_')+'.xlsx':'تقفيل_الخزائن.xlsx')}

/* ---------- ربط ---------- */
const dz=el('csDz'),fi=el('csFi');
['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('on')}));
['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('on')}));
dz.addEventListener('drop',e=>loadFiles(e.dataTransfer.files));
fi.onchange=async e=>{await loadFiles(e.target.files);e.target.value=''};
el('csOut').addEventListener('input',e=>{const b=e.target.closest('.csb');if(!b)return;const t=DB.tr[b.dataset.t];if(!t)return;
 if(e.target.dataset.f)t[e.target.dataset.f]=e.target.value;else if(e.target.dataset.n){const nk=e.target.dataset.n;t.notes[nk]=e.target.value;if(e.target.dataset.sd==1)Object.keys(t.notes).forEach(k=>{if(k!=nk&&k.startsWith(e.target.dataset.d+'|'))delete t.notes[k]})}save()});
el('csOut').addEventListener('click',e=>{const b=e.target.closest('.csb');if(!b)return;const n=b.dataset.t;
 if(e.target.closest('[data-x]'))exportXls(n);
 else if(e.target.closest('[data-del]')&&confirm('حذف بيانات خزينة '+n+' من هذا الجهاز؟')){delete DB.tr[n];save();draw()}});
el('csPerm').onchange=()=>{DB.perm=Math.max(0,parseFloat(el('csPerm').value)||0);save();draw()};
el('csMin').onchange=()=>{DB.min=Math.max(0,parseFloat(el('csMin').value)||0);save();draw()};
el('csX').onclick=()=>exportXls();
el('csClr').onclick=()=>{if(confirm('مسح كل بيانات الخزائن المحفوظة على هذا الجهاز؟')){DB.tr={};save();msg('');draw()}};
mkPin(el('csUp').querySelector('h2'),'ارفع تقرير «تقفيل الإيرادات والمدفوعات» (PDF) من السيستم لكل خزينة. ممكن ترفع أكتر من تقرير مرة واحدة (للفرع أكتر من كاشير). التقارير بتتحفظ على الجهاز اللي شغّال عليه الموقع، ولو رفعت تقرير لنفس الخزينة تاني بيتدمج معاه من غير تكرار.');
mkPin(el('csSet').querySelector('h2'),'ناتج كل وردية = مجموع الزيادة / العجز في (نقدي + آجل + شيك + بطاقة).\nالعجز المسموح = نسبة من قيمة النقدي المطلوب فقط (الافتراضي 5 من كل 10,000).\nلو الوردية عجز: صافي العجز = العجز - المسموح (ولو طلع صفر أو أقل متظهرش).\nالحد الأدنى: بتظهر بس الأيام اللي صافي عجزها أكبر من أو يساوي الرقم ده.');
el('csUp').dataset.ready=1;

draw();
})();
