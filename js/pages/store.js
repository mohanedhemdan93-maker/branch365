/* ===== Store: التقارير بنظام التشغيلات + التصنيف ===== */
(function(){'use strict';
const el=id=>document.getElementById(id);
const N=s=>String(s==null?'':s).replace(/[\u0640\u064B-\u065F]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,'').toLowerCase();
const K=s=>N(s).replace(/^صيدليه/,'');
const num=s=>{const n=parseFloat(String(s).replace(/,/g,''));return isNaN(n)?0:n};
const ent=s=>s.replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
const rowsOf=t=>t.split(/<TR[^>]*>/i).slice(1).map(tr=>{const c=[],re=/<T[DH]([^>]*)>([\s\S]*?)(?=<T[DH]|<\/TR>|$)/gi;let m;while((m=re.exec(tr)))c.push(ent(m[2].replace(/<[^>]*>/g,'')).replace(/\s+/g,' ').trim());return c});
const dec=buf=>{let t=new TextDecoder('utf-8').decode(buf);if((t.match(/\uFFFD/g)||[]).length>20)t=new TextDecoder('windows-1256').decode(buf);return t};
const dayOf=s=>{const m=String(s||'').match(/(\d{4})\/(\d{1,2})\/(\d{1,2})/);return m?Date.UTC(+m[1],m[2]-1,+m[3])/864e5:null};
const dfmt=d=>{const x=new Date(d*864e5);return String(x.getUTCDate()).padStart(2,'0')+'/'+String(x.getUTCMonth()+1).padStart(2,'0')+'/'+x.getUTCFullYear()};
const TAG=/C#|B#|NA#/i,tagOf=n=>{const m=String(n).match(TAG);return m?m[0].toUpperCase():''};
const GTAG=/#g(?![A-Za-z])/i;   /* وسم «الجدول»: أي صنف اسمه فيه #g */
/* آخر قطعة: فلتر الأنواع (ممكن أكتر من اختيار مع بعض). الفاضي = كل الأصناف.
   g = الغوالي (سعر الوحدة أكبر من حد «طلبية الغوالي») | n = النواقص (C# أو B# أو NA#) | j = الجدول (#g) | c = العادية (غير دول) */
const LSK=new Set();
const LSK_LBL={g:'الغوالي',n:'النواقص',j:'الجدول (#g)',c:'العادية'};
const ghT=()=>{const v=+(el('ghPrice')||{}).value;return v>0?v:500};
const isGh=g=>g.price>ghT();
const lsOk=g=>!LSK.size||(LSK.has('g')&&isGh(g))||(LSK.has('n')&&g.tagged)||(LSK.has('j')&&g.gtag)||(LSK.has('c')&&!isGh(g)&&!g.tagged&&!g.gtag);
const lsTitle=()=>LSK.size?' — '+['g','n','j','c'].filter(k=>LSK.has(k)).map(k=>LSK_LBL[k]).join(' + '):'';
const kindTxt=g=>{const a=[];if(isGh(g))a.push('غالي');if(g.tagged)a.push('نقص'+(g.tag?' '+g.tag:''));if(g.gtag)a.push('جدول #g');return a.join(' + ')||'عادي'};
const f2=v=>(+(+v).toFixed(2)).toLocaleString(),n0=v=>v==null?'—':v.toLocaleString(),p1=v=>v==null?'—':v.toFixed(1)+'%';
const COL={ok:'#2e9d57',mid:'#f0a030',bad:'#d64545',unk:'#9aa0a6'};
const NOCLS='غير مصنف',EPS=0.01,sum=a=>a.reduce((x,y)=>x+y,0);
let ST={allf:[],salf:[],map:{},rej:{}},DATA=[],CH={};
try{ST.map=JSON.parse(localStorage.getItem('stMap')||'{}')}catch(e){}

/* ---------- محرك التشغيلات (من كود تحليل التشغيلات) ---------- */
/* (نسخة حرفية من RunsEngine: التعرف على التشغيلة والاسم الأساسي للصنف) */
var RUN_TAG = /ت\s*\.\s*([قج])\s*\.?\s*(\d{1,2}(?!\d))?/;
  var NOISE = /ت\s*\.\s*[قج]\s*\.?\s*(?:\d{1,2}(?!\d))?|#[^#\s]{1,8}#|ح\s*\.\s*[اأإ]|(?:^|\s)ح\s+[اأإ](?=\s|$)/g;
  var MITHL = /مثيل[\s\d,\/\-&.،;:+]*/g;   // "مثيل" = بديل/شبيه (منتج تاني) مش تشغيلة، بنشيله بأكواده

  // "ت.ق" / "ت.ج" / "ت.ج2" ... أو "" لو الاسم مفيهوش علامة تشغيلة
  function runTag(name) {
    var m = RUN_TAG.exec(name);
    return m ? 'ت.' + m[1] + (m[2] || '') : '';
  }
  function runRank(tag) { // ترتيب: ت.ق ثم ت.ج ثم ت.ج1 ثم ت.ج2 ...
    var m = /ت\.([قج])(\d*)/.exec(tag);
    if (!m) return -1;
    return m[1] === 'ق' ? 0 : (parseInt(m[2] || '1', 10));
  }

  // الاسم الأساسي للصنف بعد شيل علامات التشغيلة والأكواد والتاجات
  function baseKey(name) {
    var n = String(name).toUpperCase();
    n = n.replace(/\([^)]*[\u0600-\u06FF][^)]*\)/g, ' ');   // ملاحظات عربي بين أقواس زي (يصرف علبة للعميل)
    var m = /ت\s*\.\s*[قج]|#[^#\s]{1,8}#|ح\s*\.\s*[اأإ]|(?:^|\s)ح\s+[اأإ](?=\s|$)|مثيل/.exec(n);
    if (m) {
      var head = n.slice(0, m.index), tail = n.slice(m.index);
      tail = tail.replace(MITHL, ' ').replace(/\d{4,}/g, ' ').replace(NOISE, ' ');
      n = head + ' ' + tail;
    }
    n = n.replace(MITHL, ' ').replace(NOISE, ' ');
    n = n.replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
    return n.replace(/[^0-9A-Z\u0600-\u06FF]/g, '');
  }

  
/* ---------- قراءة الملفات والتعرف على نوعها ---------- */
function parseAny(t,fn){
 const R=rowsOf(t);
 const hs=R.findIndex(r=>{const a=r.map(N);return a.includes('كودالصنف')&&a.includes('الكميه')});
 if(hs>=0)return parseSales(R,hs,fn);
 const ha=R.findIndex(r=>{const a=r.map(N);return a.includes('اسمالصنف')&&a.includes('الكود')&&a.includes('المخزن')});
 if(ha>=0)return parseAll(R,ha,fn);
 throw new Error('الملف '+fn+' مش شكل ملف ALL ولا ملف بيع (ما لقيتش أعمدة الأصناف)')}
function parseAll(R,hi,fn){
 const h=R[hi].map(N),ix={code:h.indexOf('الكود'),name:h.indexOf('اسمالصنف'),store:h.indexOf('المخزن'),bal:h.indexOf('الرصيد'),av:h.indexOf('الرصيدالمتاح'),sell:h.indexOf('سعرالبيع'),buy:h.indexOf('سعرالشراء')};
 if(ix.bal<0)throw new Error('الملف '+fn+' ناقص عمود الرصيد');
 const st={};
 for(let i=hi+1;i<R.length;i++){const r=R[i];if(r.length<=Math.max(ix.code,ix.name,ix.store,ix.bal))continue;
  const code=r[ix.code],store=r[ix.store];if(!/^\d+$/.test(code)||!store||N(store).startsWith('اجمالي'))continue;
  (st[store]=st[store]||{})[code]={code,name:r[ix.name],bal:num(r[ix.bal]),av:ix.av>=0?num(r[ix.av]):num(r[ix.bal]),sell:ix.sell>=0?num(r[ix.sell]):0,buy:ix.buy>=0?num(r[ix.buy]):0}}
 if(!Object.keys(st).length)throw new Error('الملف '+fn+': ما لقيتش أصناف');
 return {type:'all',fn,st}}
function parseSales(R,hs,fn){
 const a=R[hs].map(N),hd={code:a.indexOf('كودالصنف'),q:a.indexOf('الكميه'),name:a.indexOf('الصنف'),price:a.indexOf('سعرالوحده')};
 let from=null,to=null,br='',type='';const map={};
 for(let i=0;i<R.length;i++){const r=R[i];
  if(i<hs){const ne=r.filter(x=>x),n=ne.map(N);let k;
   if((k=n.indexOf('خلالالفترهمن'))>0)from=dayOf(ne[k-1]);
   if((k=n.indexOf('الي'))>0&&to==null)to=dayOf(ne[k-1]);
   if((k=n.indexOf('فرع'))>0&&!br)br=ne[k-1];
   if((k=n.indexOf('نوعالحركه'))>0&&!type)type=ne[k-1]}
  else if(i>hs&&r.length>hd.code&&/^\d+$/.test(r[hd.code])){const c=r[hd.code],o=map[c]||(map[c]={q:0,price:0,name:r[hd.name]||''});o.q+=num(r[hd.q]);if(hd.price>=0)o.price=Math.max(o.price,num(r[hd.price]))}}
 if(from==null||to==null||!br)throw new Error('الملف '+fn+': ما لقيتش تاريخ الفترة أو اسم الفرع في أعلى التقرير');
 return {type:'sales',fn,br,key:K(br.split('-')[0]),from,to,days:to-from+1,mtype:type,map}}
async function loadFiles(files){
 const msg=el('stMsg');msg.style.color='';msg.textContent='جاري قراءة الملفات ...';const bad=[];
 for(const f of [...files]){try{const o=parseAny(dec(await f.arrayBuffer()),f.name);
   if(o.type=='all'){ST.allf=ST.allf.filter(x=>x.fn!=o.fn);ST.allf.push(o)}else{ST.salf=ST.salf.filter(x=>x.fn!=o.fn);ST.salf.push(o)}}
  catch(e){bad.push(e.message)}}
 msg.textContent='';if(bad.length){msg.style.color='#c0392b';msg.textContent='⚠ '+bad.join(' | ')}
 refresh()}

/* ---------- تصنيفات الأصناف (Google Apps Script / ملف) ---------- */
const CK='st_cls_v1',CLS_DEF='https://script.google.com/macros/s/AKfycby--eRolspqGgQeX6o-QLDxDG93D6uLsA1PXZhFmbIMBFXj-uonl0eqc_nmJ7aidRyX/exec?light=1';let CLS={map:{},at:0,url:''};
try{const x=JSON.parse(localStorage.getItem(CK)||'null');if(x&&x.map)CLS=Object.assign(CLS,x)}catch(e){}
if(!CLS.url)CLS.url=CLS_DEF;
const withLight=u=>/[?&](light|refresh)=/.test(u)?u:u+(u.includes('?')?'&':'?')+'light=1';
const cMsg=(t,bad)=>{const m=el('stClsMsg');m.textContent=t;m.style.color=bad?'#c0392b':''};
function clsSave(){try{localStorage.setItem(CK,JSON.stringify(CLS))}catch(e){cMsg('تعذّر حفظ التصنيفات على الجهاز',1)}}
function parseCls(j){
 const m={},add=(c,k)=>{c=String(c==null?'':c).trim();k=String(k==null?'':k).trim();if(/^\d+$/.test(c)&&k)m[c]=k};
 const pick=(o,names)=>{for(const n of names){if(o[n]!=null)return o[n]}return null};
 const light=o=>{if(!o||typeof o!='object'||Array.isArray(o))return false;const ks=Object.keys(o);if(!ks.length||ks.some(k=>/^\d+$/.test(k))||!ks.every(k=>typeof o[k]=='string'||Array.isArray(o[k])))return false;ks.forEach(k=>(Array.isArray(o[k])?o[k]:String(o[k]).split(',')).forEach(c=>add(c,k)));return true};
 const walk=x=>{
  if(Array.isArray(x))x.forEach(r=>{if(Array.isArray(r))add(r[0],r[1]);else if(r&&typeof r=='object')add(pick(r,['code','Code','CODE','الكود','كود','id']),pick(r,['class','Class','cls','classification','category','التصنيف','تصنيف']))});
  else if(x&&typeof x=='object'){
   const inner=pick(x,['rows','data','items','map','classes','result']);
   if(inner!=null&&typeof inner=='object'){if(!light(inner))walk(inner)}
   else if(!light(x))Object.entries(x).forEach(([c,k])=>{if(typeof k=='string'||typeof k=='number')add(c,k)})}};
 walk(j);return m}
function setCls(m,src){
 const n=Object.keys(m).length;if(!n)throw new Error('ما لقيتش أكواد وتصنيفات في '+src);
 CLS.map=m;CLS.at=Date.now();clsSave();clsStatus();refresh()}
function clsStatus(){
 const n=Object.keys(CLS.map).length;
 el('stClsSt').textContent=n?'— '+n.toLocaleString()+' كود مصنّف، آخر تحديث '+new Date(CLS.at).toLocaleString('ar-EG',{dateStyle:'short',timeStyle:'short'}):'— لم يتم تحميل تصنيفات بعد';
 el('stClsUrl').value=CLS.url||''}
async function fetchCls(silent){
 if(!CLS.url)return;
 try{if(!silent)cMsg('جاري تحميل التصنيفات ...');
  const u0=withLight(CLS.url),r=await fetch(u0+(u0.includes('?')?'&':'?')+'_='+Date.now());const t=await r.text();let j;
  try{j=JSON.parse(t)}catch(e){throw new Error('الرد مش JSON (كود '+r.status+'): '+t.replace(/<[^>]*>/g,' ').slice(0,100))}
  if(j&&j.ok===false)throw new Error(j.error||'السكريبت رجّع خطأ');
  setCls(parseCls(j),'الرد');cMsg('تم تحديث التصنيفات ✓')}
 catch(e){cMsg('⚠ '+e.message+(silent?' (التحديث التلقائي) — لسه شغّال بآخر تصنيفات محفوظة':'')+' — اضغط «حفظ وتحديث الآن» لإعادة المحاولة',1)}}
async function clsFile(file){
 try{const wb=XLSX.read(new Uint8Array(await file.arrayBuffer()),{type:'array'});
  const sn=wb.SheetNames.find(s=>N(s)=='home')||wb.SheetNames[0],rows=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:''});
  const m={};rows.forEach(r=>{const c=String(r[1]).trim(),k=String(r[3]).trim();if(/^\d+$/.test(c)&&k)m[c]=k});
  setCls(m,'الملف');cMsg('تم تحميل التصنيفات من الملف ✓ (العمود B = الكود، D = التصنيف)')}
 catch(e){cMsg('⚠ '+e.message,1)}}

/* ---------- بناء البيانات: تجميع تشغيلات الصنف الواحد ---------- */
function build(){
 const basis=el('stBal').value;DATA=[];
 const stores={};ST.allf.forEach(o=>Object.entries(o.st).forEach(([s,m])=>{stores[s]=Object.assign(stores[s]||{},m)}));
 const usedSales=new Set();
 Object.entries(stores).forEach(([store,items])=>{
  const sf=ST.salf.filter(x=>x.key==K(store)||ST.map[x.key]===store);sf.forEach(x=>usedSales.add(x.fn));
  let from=null,to=null;const sales={};
  sf.forEach(x=>{from=from==null?x.from:Math.min(from,x.from);to=to==null?x.to:Math.max(to,x.to);
   Object.entries(x.map).forEach(([c,v])=>{const o=sales[c]||(sales[c]={q:0,price:0,name:v.name});o.q+=v.q;o.price=Math.max(o.price,v.price)})});
  const G={},byCode={};
  Object.values(items).forEach(i=>{const k=baseKey(i.name)||('#'+i.code),g=G[k]||(G[k]={key:k,members:[],q:0,price:0,known:true,scodes:[],sname:''});g.members.push(i);byCode[i.code]=g});
  Object.entries(sales).forEach(([c,v])=>{const k=baseKey(v.name)||('#'+c);let g=byCode[c]||G[k];
   if(!g)g=G[k]={key:k,members:[],q:0,price:0,known:false,scodes:[],sname:v.name};
   g.q+=v.q;g.price=Math.max(g.price,v.price);g.scodes.push(c);if(TAG.test(v.name))g.stag=true;if(GTAG.test(v.name))g.sg=true});
  const groups=Object.values(G).map(g=>{
   g.members.sort((a,b)=>runRank(runTag(a.name))-runRank(runTag(b.name)));
   const bal=m=>Math.max(0,basis=='av'?m.av:m.bal);
   g.runs=g.members.map(m=>({tag:runTag(m.name),code:m.code,bal:bal(m)}));
   g.bal=sum(g.runs.map(r=>r.bal));
   g.buyVal=sum(g.members.map(m=>bal(m)*m.buy));g.sellVal=sum(g.members.map(m=>bal(m)*m.sell));
   g.main=g.members.length?g.members.slice().sort((a,b)=>bal(b)-bal(a))[0]:null;
   g.name=g.main?g.main.name:g.sname;g.code=g.main?g.main.code:g.scodes[0];
   g.tagged=g.members.some(m=>TAG.test(m.name))||!!g.stag;
   g.gtag=g.members.some(m=>GTAG.test(m.name))||!!g.sg;
   g.tag=tagOf(g.name);
   const codes=g.members.map(m=>m.code).concat(g.scodes);const c=codes.find(x=>CLS.map[x]);g.cls=c?CLS.map[c]:NOCLS;
   g.runsTxt=g.members.length>1?g.runs.map(r=>(r.tag||r.code)+': '+f2(r.bal)).join(' | '):'';
   g.nruns=g.members.length;
   return g});
  DATA.push({store,groups,sf,from,to,days:sf.length?to-from+1:0,has:sf.length>0})});
 return {unStores:DATA.filter(d=>!d.has).map(d=>d.store),unSales:ST.salf.filter(x=>!usedSales.has(x.fn))}}

/* ---------- تأكيد أن اسمين لفرع واحد ---------- */
const toks=s=>String(s).split(/[\s\-_/]+/).map(N).filter(x=>x.length>=3&&!['صيدليه','فرع','مخزن'].includes(x));
function suggest(un){
 const out=[];
 un.unStores.forEach(s=>un.unSales.forEach(f=>{
  if(ST.rej[s+'|'+f.key])return;const a=toks(s),b=toks(f.br);
  const common=a.some(x=>b.some(y=>x==y||x.includes(y)||y.includes(x)));
  const only=un.unStores.length==1&&un.unSales.length==1;
  if(common||only)out.push({s,f,only:!common})}));
 return out}
function drawMatch(un){
 const sg=suggest(un),box=el('stMatch'),notes=[];
 un.unStores.forEach(s=>{if(!sg.some(x=>x.s==s))notes.push('فرع «'+s+'» في ملف ALL: مفيش ملف بيع متطابق مع اسمه')});
 un.unSales.forEach(f=>{if(!sg.some(x=>x.f.fn==f.fn))notes.push('ملف البيع «'+f.fn+'» (فرع '+f.br+'): مالقيتش له فرع بنفس الاسم في ملف ALL')});
 const saved=Object.entries(ST.map).filter(([k,v])=>ST.salf.some(x=>x.key==k)&&DATA.some(d=>d.store===v));
 box.innerHTML=saved.map(([k,v])=>'<div class="note">🔗 تم ربط «'+esc(ST.salf.find(x=>x.key==k).br)+'» (البيع) بـ «'+esc(v)+'» (ALL) <button class="bk" data-un="'+esc(k)+'" type="button" style="background:#777;padding:2px 10px">إلغاء الربط</button></div>').join('')+sg.map((x,i)=>'<div class="sum cw">هل «<b>'+esc(x.s)+'</b>» (من ملف ALL) و«<b>'+esc(x.f.br)+'</b>» (من ملف البيع «'+esc(x.f.fn)+'») هما نفس الفرع؟'+(x.only?' <span class="note">(الفرع الوحيد غير المتطابق في الاتنين)</span>':'')+' <button class="bk" data-yes="'+i+'" type="button">موافق</button> <button class="bk" data-no="'+i+'" type="button" style="background:#777">لا</button></div>').join('')+notes.map(n=>'<p class="sum cw">⚠ '+esc(n)+'</p>').join('');
 box.querySelectorAll('[data-un]').forEach(b=>b.onclick=()=>{delete ST.map[b.dataset.un];try{localStorage.setItem('stMap',JSON.stringify(ST.map))}catch(e){}refresh()});
 box.querySelectorAll('[data-yes]').forEach(b=>b.onclick=()=>{const x=sg[b.dataset.yes];ST.map[x.f.key]=x.s;try{localStorage.setItem('stMap',JSON.stringify(ST.map))}catch(e){}refresh()});
 box.querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>{const x=sg[b.dataset.no];ST.rej[x.s+'|'+x.f.key]=1;refresh()})}

/* ---------- أدوات العرض ---------- */
function charts(id,defs){
 const host=el(id);Object.keys(CH).filter(k=>k.startsWith(id)).forEach(k=>{try{CH[k].destroy()}catch(e){}delete CH[k]});
 host.innerHTML=defs.map((d,i)=>'<div class="chc" style="--ac:'+d.color+'"><h3>'+d.title+'</h3><div class="chw"><canvas id="'+id+i+'"></canvas></div><div class="chp" style="color:'+d.color+'">'+d.big+'</div><div class="note">'+d.cap+'</div></div>').join('');
 if(typeof Chart=='undefined')return;
 const tc=getComputedStyle(document.body).color;
 defs.forEach((d,i)=>{const tot=d.values.reduce((a,b)=>a+b,0)||1;
  CH[id+i]=new Chart(el(id+i),{type:'doughnut',data:{labels:d.labels.map((l,j)=>l+': '+(d.fmt?d.fmt(d.values[j]):d.values[j].toLocaleString())+' ('+(d.values[j]/tot*100).toFixed(0)+'%)'),datasets:[{data:d.values,backgroundColor:d.colors,borderWidth:0}]},options:{responsive:true,maintainAspectRatio:false,cutout:id.charAt(0)=='h'?'72%':'62%',spacing:id.charAt(0)=='h'?2:0,borderRadius:id.charAt(0)=='h'?4:0,plugins:{legend:{position:'bottom',labels:{color:tc,font:{size:id.charAt(0)=='h'?9:12},boxWidth:id.charAt(0)=='h'?8:40,padding:id.charAt(0)=='h'?4:10}}}}})})}
const selHtml=(id,list,cur)=>'<label>الفرع: <select id="'+id+'"><option value="">كل الفروع</option>'+list.map(x=>'<option'+(x==cur?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>';
const NM={k:'name',t:'الصنف',c:'nm',f:v=>esc(v)},BR={k:'br',t:'الفرع',f:v=>esc(v)},CL={k:'cls',t:'التصنيف',f:v=>esc(v)},RN={k:'runsTxt',t:'التشغيلات (الرصيد)',c:'nm',f:v=>esc(v)};
function xls(sheets,fname){const wb=XLSX.utils.book_new();sheets.forEach(([n,h,r])=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([h].concat(r)),n));XLSX.writeFile(wb,fname)}
const sel={};
/* جداول التفاصيل مقسّمة حسب التصنيف */
function clsSections(hostId,cols,rows,sk,lim){
 const host=el(hostId),by={};rows.forEach(r=>(by[r.cls]=by[r.cls]||[]).push(r));
 const keys=Object.keys(by).sort((a,b)=>by[b].length-by[a].length||a.localeCompare(b,'ar'));
 if(!keys.length){host.innerHTML='<p class="note">لا توجد أصناف</p>';return}
 host.innerHTML=keys.map((k,i)=>'<details class="cl"><summary><b>'+esc(k)+'</b> <small>('+by[k].length.toLocaleString()+' صنف)</small></summary><div class="scr" id="'+hostId+i+'"></div>'+(lim&&by[k].length>lim?'<p class="note">عرض أعلى '+lim+' من '+by[k].length+' — باقي الأصناف في صفحة التقرير.</p>':'')+'</details>').join('');
 keys.forEach((k,i)=>tbl(el(hostId+i),cols,by[k].slice().sort((a,b)=>b[sk]-a[sk]).slice(0,lim||1e9),sk))}
/* قالب التقرير المشترك (للصفحة ولنسخة الصفحة الرئيسية) */
function render(P,out,lim,c){
 const K=P+c.key,bx=lim?'sub':'box';
 if(lim){ /* نسخة صفحة المخزن: الرسومات البيانية فقط */
  out.innerHTML='<div class="sub"><div class="tools">'+selHtml(K+'Br',c.RES.map(r=>r.br),sel[K])+'<span class="note" id="'+K+'Cnt"></span><button class="bk" data-open="'+c.key+'" type="button">عرض التقرير كامل والتصدير ⮌</button></div><div class="chg" id="'+K+'Ch"></div></div>';
  const sl=el(K+'Br'),fill=()=>{sel[K]=sl.value;const b=sl.value,rr=c.RES.filter(r=>!b||r.br==b);
   el(K+'Cnt').textContent=c.ROWS.filter(x=>!b||x.br==b).length.toLocaleString()+' '+c.unit;charts(K+'Ch',c.charts(rr))};
  sl.onchange=fill;fill();return}
 out.innerHTML='<div class="'+bx+'"><h2>مستوى الأداء</h2><div class="tools">'+selHtml(K+'Br',c.RES.map(r=>r.br),sel[K])+'<span class="note" id="'+K+'Cnt"></span></div><div class="chg" id="'+K+'Ch"></div></div>'+
 '<details class="tbd '+bx+'"><summary><b>ملخص الفروع</b></summary><div class="scr" id="'+K+'T1"></div></details>'+
 '<details class="tbd '+bx+'"><summary><b>ملخص حسب التصنيف</b></summary><div class="scr" id="'+K+'TC"></div></details>'+
 '<div class="'+bx+'"><h2>'+c.listTitle+'</h2><div class="tools">'+(lim?'<button class="bk" data-open="'+c.key+'" type="button">عرض التقرير كامل والتصدير ⮌</button>':'<button class="bk" id="'+K+'X" type="button">تصدير Excel</button>')+'</div><div id="'+K+'L"></div></div>';
 if(typeof mkPin=='function'){const hs=out.querySelectorAll('.box h2');if(hs[0])mkPin(hs[0],STORE_TIPS.perf);if(hs[1])mkPin(hs[1],STORE_TIPS.lists)}
 tbl(el(K+'T1'),c.cols1,c.RES,c.sk1);
 const sl=el(K+'Br'),fill=()=>{sel[K]=sl.value;const b=sl.value,rr=c.RES.filter(r=>!b||r.br==b),rows=c.ROWS.filter(x=>!b||x.br==b);
  el(K+'Cnt').textContent=rows.length.toLocaleString()+' '+c.unit;
  charts(K+'Ch',c.charts(rr));
  const A={};c.AGG.filter(a=>!b||a.br==b).forEach(a=>{const o=A[a.cls]||(A[a.cls]={cls:a.cls,tot:0,bad:0});o.tot+=a.tot;o.bad+=a.bad});
  tbl(el(K+'TC'),[CL,{k:'tot',t:c.totLabel,f:n0},{k:'bad',t:c.badLabel,f:n0},{k:'pct',t:c.pctLabel,f:p1}],Object.values(A).map(o=>Object.assign(o,{pct:o.tot?o.bad/o.tot*100:null})),'bad');
  clsSections(K+'L',c.cols,rows,c.sk,lim)};
 sl.onchange=fill;fill();
 if(!lim)el(K+'X').onclick=()=>c.xl(sl.value)}
const NODATA='<p class="note">ارفع ملف ALL وملف البيع من صفحة المخزن أولًا.</p>';
const mkAgg=(d,g,tot,bad)=>({br:d.store,cls:g.cls,tot,bad});

/* ---------- طلبية النواقص ---------- */
function pgShort(P,out,lim){
 if(!DATA.length){out.innerHTML=NODATA;return}
 const cover=Math.max(1,num(el('shDays').value)||2),minq=Math.max(0,num(el('shMin').value));
 const RES=[],ROWS=[],AGG=[];
 DATA.forEach(d=>{
  const tagged=d.groups.filter(g=>g.known&&g.tagged),imp=d.has?tagged.filter(g=>g.q>minq):[];
  let enough=0,part=0,none=0,low=0;
  imp.forEach(g=>{const rate=g.q/d.days,need=rate*cover,b=g.bal,isLow=b<need-1e-9;
   if(b<=EPS)none++;else if(isLow)part++;else enough++;
   AGG.push(mkAgg(d,g,1,isLow?1:0));
   if(isLow){low++;ROWS.push({br:d.store,code:g.code,name:g.name,cls:g.cls,runsTxt:g.runsTxt,tag:g.tag,bal:g.bal,qty:g.q,rate,need,def:need-g.bal,sug:Math.ceil(need-g.bal-1e-6)})}});
  RES.push({br:d.store,days:d.days,tagged:tagged.length,tavail:tagged.filter(g=>g.bal>EPS).length,imp:imp.length,ok:enough+part,miss:none,enough,part,none,pct:imp.length?(enough+part)/imp.length*100:null,low,has:d.has})});
 render(P,out,lim,{key:'sh',RES,ROWS,AGG,listTitle:'أصناف رصيدها (بكل تشغيلاتها) أقل من مبيعات '+cover+' يوم',unit:'صنف تحت التغطية',
  cols1:[BR,{k:'tagged',t:'النواقص المسجلة',f:n0},{k:'imp',t:'الهامة (لها مبيعات)',f:n0},{k:'ok',t:'المتوفرة منها',f:n0},{k:'miss',t:'غير المتوفرة',f:n0},{k:'pct',t:'نسبة توفر الهامة',f:p1},{k:'low',t:'تحت تغطية '+cover+' يوم',f:n0},{k:'days',t:'أيام المبيعات',f:n0}],sk1:'pct',
  totLabel:'النواقص الهامة',badLabel:'تحت التغطية',pctLabel:'نسبتها',sk:'def',
  cols:[BR,{k:'code',t:'الكود'},NM,RN,{k:'tag',t:'الوسم'},{k:'bal',t:'الرصيد (كل التشغيلات)',f:f2},{k:'qty',t:'مبيعات الفترة (كل التشغيلات)',f:f2},{k:'rate',t:'معدل البيع اليومي',f:f2},{k:'need',t:'احتياج '+cover+' يوم',f:f2},{k:'def',t:'العجز',f:f2},{k:'sug',t:'المقترح للطلب',f:n0}],
  charts:rr=>{const S=k=>rr.reduce((a,r)=>a+r[k],0),imp=S('imp'),en=S('enough'),pa=S('part'),no=S('none'),tg=S('tagged'),ta=S('tavail');return[
   {title:'حالة النواقص الهامة ('+imp.toLocaleString()+')',labels:['رصيدها كافي','متوفرة لكن أقل من التغطية','غير متوفرة'],values:[en,pa,no],colors:[COL.ok,COL.mid,COL.bad],big:imp?((en+pa)/imp*100).toFixed(1)+'%':'—',cap:'نسبة توفر النواقص الهامة',color:COL.ok},
   {title:'توفر كل النواقص المسجلة ('+tg.toLocaleString()+')',labels:['متوفرة','غير متوفرة'],values:[ta,tg-ta],colors:[COL.ok,COL.bad],big:tg?(ta/tg*100).toFixed(1)+'%':'—',cap:'نسبة توفر كل النواقص',color:COL.ok}]},
  xl:b=>xls([['طلبية النواقص',['الفرع','الكود','الصنف','التصنيف','التشغيلات','الوسم','الرصيد','مبيعات الفترة','معدل البيع اليومي','احتياج '+cover+' يوم','العجز','المقترح للطلب'],ROWS.filter(x=>!b||x.br==b).sort((x,y)=>y.def-x.def).map(r=>[r.br,r.code,r.name,r.cls,r.runsTxt,r.tag,r.bal,r.qty,+r.rate.toFixed(3),+r.need.toFixed(3),+r.def.toFixed(3),r.sug])],['نسب التوفر',['الفرع','النواقص المسجلة','الهامة','المتوفرة منها','غير المتوفرة','نسبة توفر الهامة %','تحت التغطية','أيام المبيعات'],RES.map(r=>[r.br,r.tagged,r.imp,r.ok,r.miss,r.pct==null?'':+r.pct.toFixed(1),r.low,r.days])]],'طلبية_النواقص.xlsx')})}

/* ---------- طلبية الغوالي ---------- */
function pgGh(P,out,lim){
 if(!DATA.length){out.innerHTML=NODATA;return}
 const thr=num(el('ghPrice').value),lim1=num(el('ghLim').value);
 const RES=[],ROWS=[],UNK=[],AGG=[];
 DATA.forEach(d=>{let ok=0,sh=0,un=0;
  if(d.has)d.groups.forEach(g=>{if(!(g.q>0)||!(g.price>thr))return;
   if(!g.known){un++;UNK.push({br:d.store,code:g.code,name:g.name,cls:g.cls,price:g.price,qty:g.q,val:g.q*g.price});return}
   const low=g.bal<lim1;AGG.push(mkAgg(d,g,1,low?1:0));
   if(low){sh++;ROWS.push({br:d.store,code:g.code,name:g.name,cls:g.cls,runsTxt:g.runsTxt,price:g.price,qty:g.q,bal:g.bal,rate:g.q/d.days,val:g.q*g.price})}else ok++});
  RES.push({br:d.store,days:d.days,n:ok+sh+un,ok,sh,un,pct:(ok+sh)?ok/(ok+sh)*100:null,has:d.has})});
 render(P,out,lim,{key:'gh',RES,ROWS,AGG,listTitle:'أصناف غالية (سعرها أكبر من '+f2(thr)+' ج) اتباعت ورصيدها (بكل تشغيلاتها) أقل من '+f2(lim1),unit:'صنف ناقص',
  cols1:[BR,{k:'n',t:'غالية اتباعت',f:n0},{k:'ok',t:'رصيدها كافي',f:n0},{k:'sh',t:'ناقصة (رصيد أقل من الحد)',f:n0},{k:'un',t:'غير موجودة في ALL',f:n0},{k:'pct',t:'نسبة التوفر (من المعروف)',f:p1},{k:'days',t:'أيام المبيعات',f:n0}],sk1:'sh',
  totLabel:'غالية اتباعت',badLabel:'ناقصة',pctLabel:'نسبة النقص',sk:'val',
  cols:[BR,{k:'code',t:'الكود'},NM,RN,{k:'price',t:'السعر',f:f2},{k:'qty',t:'مبيعات الفترة',f:f2},{k:'bal',t:'الرصيد (كل التشغيلات)',f:f2},{k:'rate',t:'معدل البيع اليومي',f:f2},{k:'val',t:'قيمة المبيعات',f:f2}],
  charts:rr=>{const S=k=>rr.reduce((a,r)=>a+r[k],0),ok=S('ok'),sh=S('sh'),un=S('un');return[{title:'الأصناف الغالية اللي اتباعت ومعروف رصيدها ('+(ok+sh).toLocaleString()+')',labels:['رصيدها كافي','ناقصة'],values:[ok,sh],colors:[COL.ok,COL.bad],big:(ok+sh)?(ok/(ok+sh)*100).toFixed(1)+'%':'—',cap:'نسبة توفر الغوالي من المعروف رصيدها'+(un?' (وغير محسوب '+un.toLocaleString()+' صنف مش موجود في ALL)':''),color:COL.ok}]},
  xl:b=>xls([['غوالي ناقصة',['الفرع','الكود','الصنف','التصنيف','التشغيلات','السعر','مبيعات الفترة','الرصيد','معدل البيع اليومي','قيمة المبيعات'],ROWS.filter(x=>!b||x.br==b).sort((x,y)=>y.val-x.val).map(r=>[r.br,r.code,r.name,r.cls,r.runsTxt,r.price,r.qty,r.bal,+r.rate.toFixed(3),r.val])],['غير موجودة في ALL',['الفرع','الكود','الصنف','التصنيف','السعر','مبيعات الفترة','قيمة المبيعات'],UNK.filter(x=>!b||x.br==b).sort((x,y)=>y.val-x.val).map(r=>[r.br,r.code,r.name,r.cls,r.price,r.qty,r.val])]],'طلبية_الغوالي.xlsx')});}

/* ---------- الرواكد ---------- */
function pgRk(P,out,lim){
 if(!DATA.length){out.innerHTML=NODATA;return}
 const minb=num(el('rkMin').value);
 const RES=[],ROWS=[],AGG=[];
 DATA.forEach(d=>{if(!d.has){RES.push({br:d.store,has:false,stock:0,dead:0,pct:null,vdead:0,vall:0,vpct:null,days:0});return}
  let stock=0,vall=0,vdead=0,dead=0;
  d.groups.forEach(g=>{if(!g.known||!(g.bal>minb))return;stock++;vall+=g.buyVal;const isDead=!(g.q>0);AGG.push(mkAgg(d,g,1,isDead?1:0));
   if(isDead){dead++;vdead+=g.buyVal;ROWS.push({br:d.store,code:g.code,name:g.name,cls:g.cls,runsTxt:g.runsTxt,bal:g.bal,vb:g.buyVal,vs:g.sellVal})}});
  RES.push({br:d.store,has:true,stock,dead,pct:stock?dead/stock*100:null,vdead,vall,vpct:vall?vdead/vall*100:null,days:d.days})});
 render(P,out,lim,{key:'rk',RES,ROWS,AGG,listTitle:'الأصناف الراكدة (رصيدها بكل التشغيلات أكبر من '+f2(minb)+' ومتباعتش في أي تشغيلة)',unit:'صنف راكد',
  cols1:[BR,{k:'stock',t:'أصناف برصيد',f:n0},{k:'dead',t:'راكدة',f:n0},{k:'pct',t:'نسبة الراكد (بالعدد)',f:p1},{k:'vdead',t:'قيمة الراكد (شراء)',f:f2},{k:'vall',t:'قيمة الرصيد (شراء)',f:f2},{k:'vpct',t:'نسبة الراكد (بالقيمة)',f:p1},{k:'days',t:'أيام المبيعات',f:n0}],sk1:'vdead',
  totLabel:'أصناف برصيد',badLabel:'راكدة',pctLabel:'نسبة الراكد',sk:'vb',
  cols:[BR,{k:'code',t:'الكود'},NM,RN,{k:'bal',t:'الرصيد (كل التشغيلات)',f:f2},{k:'vb',t:'قيمة الرصيد (شراء)',f:f2},{k:'vs',t:'قيمة الرصيد (بيع)',f:f2}],
  charts:rr=>{rr=rr.filter(r=>r.has);const S=k=>rr.reduce((a,r)=>a+r[k],0),st=S('stock'),dd=S('dead'),va=S('vall'),vd=S('vdead');return[
   {title:'الأصناف اللي ليها رصيد ('+st.toLocaleString()+')',labels:['اتباعت','راكد'],values:[st-dd,dd],colors:[COL.ok,COL.bad],big:st?((st-dd)/st*100).toFixed(1)+'%':'—',cap:'نسبة الأصناف اللي اتحركت',color:COL.ok},
   {title:'قيمة الرصيد بسعر الشراء',labels:['متحرك','راكد'],values:[Math.round(va-vd),Math.round(vd)],colors:[COL.ok,COL.bad],big:va?(vd/va*100).toFixed(1)+'%':'—',cap:'نسبة قيمة الراكد من الرصيد',color:COL.bad}]},
  xl:b=>xls([['الرواكد',['الفرع','الكود','الصنف','التصنيف','التشغيلات','الرصيد','قيمة الرصيد (شراء)','قيمة الرصيد (بيع)'],ROWS.filter(x=>!b||x.br==b).sort((x,y)=>y.vb-x.vb).map(r=>[r.br,r.code,r.name,r.cls,r.runsTxt,r.bal,+r.vb.toFixed(2),+r.vs.toFixed(2)])]],'الرواكد.xlsx')})}

/* ---------- آخر قطعة ---------- */
function pgLast(P,out,lim){
 if(!DATA.length){out.innerHTML=NODATA;return}
 const mx=Math.max(0,num(el('lsMax').value)),cd=Math.max(1,num(el('lsDays').value)||2);
 const RES=[],ROWS=[],AGG=[];
 DATA.forEach(d=>{let ok=0,un=0,z=0;
  if(d.has)d.groups.forEach(g=>{if(!(g.q>0)||!lsOk(g))return;if(!g.known){un++;return}
   const isZ=g.bal<=mx+EPS;AGG.push(mkAgg(d,g,1,isZ?1:0));
   if(isZ){z++;const rate=g.q/d.days;ROWS.push({br:d.store,code:g.code,name:g.name,kind:kindTxt(g),cls:g.cls,runsTxt:g.runsTxt,qty:g.q,rate,price:g.price,bal:g.bal,sug:Math.max(1,Math.ceil(rate*cd-1e-6))})}else ok++});
  RES.push({br:d.store,has:d.has,days:d.days,sold:ok+z+un,ok,zero:z,un,pct:(ok+z)?z/(ok+z)*100:null})});
 render(P,out,lim,{key:'ls',RES,ROWS,AGG,listTitle:'أصناف اتباعت ورصيدها (بكل تشغيلاتها) بقى صفر — للتعويض'+lsTitle(),unit:'صنف خلّص',
  cols1:[BR,{k:'sold',t:'أصناف اتباعت',f:n0},{k:'ok',t:'لسه عليها رصيد',f:n0},{k:'zero',t:'آخر قطعة (رصيد صفر)',f:n0},{k:'un',t:'غير موجودة في ALL',f:n0},{k:'pct',t:'نسبة خلّصت (من المعروف)',f:p1},{k:'days',t:'أيام المبيعات',f:n0}],sk1:'zero',
  totLabel:'اتباعت',badLabel:'آخر قطعة',pctLabel:'نسبة الخلاص',sk:'qty',
  cols:[BR,{k:'code',t:'الكود'},NM,{k:'kind',t:'النوع'},RN,{k:'qty',t:'مبيعات الفترة',f:f2},{k:'rate',t:'معدل البيع اليومي',f:f2},{k:'price',t:'السعر',f:f2},{k:'bal',t:'الرصيد',f:f2},{k:'sug',t:'المقترح للتعويض ('+cd+' يوم)',f:n0}],
  charts:rr=>{const S=k=>rr.reduce((a,r)=>a+r[k],0),ok=S('ok'),z=S('zero'),un=S('un');return[{title:'الأصناف اللي اتباعت ومعروف رصيدها ('+(ok+z).toLocaleString()+')',labels:['لسه عليها رصيد','آخر قطعة (صفر)'],values:[ok,z],colors:[COL.ok,COL.bad],big:(ok+z)?(z/(ok+z)*100).toFixed(1)+'%':'—',cap:'نسبة الأصناف اللي خلّصت من اللي اتباع ومعروف رصيدها'+(un?' (وغير محسوب '+un.toLocaleString()+' صنف مش موجود في ALL)':''),color:COL.bad}]},
  xl:b=>xls([['آخر قطعة',['الفرع','الكود','الصنف','النوع','التصنيف','التشغيلات','مبيعات الفترة','معدل البيع اليومي','السعر','الرصيد','المقترح للتعويض ('+cd+' يوم)'],ROWS.filter(x=>!b||x.br==b).sort((x,y)=>y.qty-x.qty).map(r=>[r.br,r.code,r.name,r.kind,r.cls,r.runsTxt,r.qty,+r.rate.toFixed(3),r.price,r.bal,r.sug])]],'آخر_قطعة.xlsx')})}

/* ---------- ضبط المعدلات (من غير النواقص) ---------- */
function pgRt(P,out,lim){
 if(!DATA.length){out.innerHTML=NODATA;return}
 const cd=Math.max(1,num(el('rtDays').value)||4),minq=Math.max(0,num(el('rtMin').value));
 const RES=[],ROWS=[],AGG=[];
 DATA.forEach(d=>{let en=0,pa=0,no=0,un=0;
  if(d.has)d.groups.forEach(g=>{if(!(g.q>minq)||g.tagged)return;if(!g.known){un++;return}
   const rate=g.q/d.days,need=rate*cd,b=g.bal,low=b<need-1e-9;
   AGG.push(mkAgg(d,g,1,low?1:0));
   if(!low){en++;return}
   if(b<=EPS)no++;else pa++;
   ROWS.push({br:d.store,code:g.code,name:g.name,cls:g.cls,runsTxt:g.runsTxt,bal:b,qty:g.q,rate,cover:rate?b/rate:0,need,def:need-b,sug:Math.ceil(need-b-1e-6)})});
  const n=en+pa+no;RES.push({br:d.store,has:d.has,days:d.days,n,en,pa,no,un,low:pa+no,pct:n?en/n*100:null})});
 render(P,out,lim,{key:'rt',RES,ROWS,AGG,listTitle:'أصناف (غير النواقص) رصيدها بكل تشغيلاتها لا يكفي بيع '+cd+' أيام',unit:'صنف يحتاج طلب',
  cols1:[BR,{k:'n',t:'أصناف اتباعت (معروف رصيدها)',f:n0},{k:'en',t:'رصيدها يكفي '+cd+' أيام',f:n0},{k:'pa',t:'لا يكفي',f:n0},{k:'no',t:'رصيدها صفر',f:n0},{k:'pct',t:'نسبة الكفاية',f:p1},{k:'un',t:'غير موجودة في ALL',f:n0},{k:'days',t:'أيام المبيعات',f:n0}],sk1:'pa',
  totLabel:'اتباعت',badLabel:'لا يكفي',pctLabel:'نسبة النقص',sk:'def',
  cols:[BR,{k:'code',t:'الكود'},NM,RN,{k:'bal',t:'الرصيد (كل التشغيلات)',f:f2},{k:'qty',t:'مبيعات الفترة (كل التشغيلات)',f:f2},{k:'rate',t:'معدل البيع اليومي',f:f2},{k:'cover',t:'يكفي كام يوم',f:f2},{k:'need',t:'احتياج '+cd+' أيام',f:f2},{k:'def',t:'العجز',f:f2},{k:'sug',t:'المقترح للطلب',f:n0}],
  charts:rr=>{const S=k=>rr.reduce((a,r)=>a+r[k],0),en=S('en'),pa=S('pa'),no=S('no'),un=S('un'),n=en+pa+no;return[{title:'الأصناف اللي اتباعت ومعروف رصيدها ('+n.toLocaleString()+')',labels:['رصيدها يكفي '+cd+' أيام','موجود لكن لا يكفي','رصيدها صفر'],values:[en,pa,no],colors:[COL.ok,COL.mid,COL.bad],big:n?(en/n*100).toFixed(1)+'%':'—',cap:'نسبة الأصناف اللي رصيدها يكفي '+cd+' أيام'+(un?' (وغير محسوب '+un.toLocaleString()+' صنف مش موجود في ALL)':''),color:COL.ok}]},
  xl:b=>xls([['ضبط المعدلات',['الفرع','الكود','الصنف','التصنيف','التشغيلات','الرصيد','مبيعات الفترة','معدل البيع اليومي','يكفي كام يوم','احتياج '+cd+' أيام','العجز','المقترح للطلب'],ROWS.filter(x=>!b||x.br==b).sort((x,y)=>y.def-x.def).map(r=>[r.br,r.code,r.name,r.cls,r.runsTxt,r.bal,r.qty,+r.rate.toFixed(3),+r.cover.toFixed(2),+r.need.toFixed(3),+r.def.toFixed(3),r.sug])]],'ضبط_المعدلات.xlsx')})}

/* ---------- ربط كل حاجة ---------- */
const PAGES=[['short','طلبية النواقص',pgShort,'shOut','hSh'],['gh','طلبية الغوالي',pgGh,'ghOut','hGh'],['rk','الرواكد',pgRk,'rkOut','hRk'],['last','آخر قطعة',pgLast,'lsOut','hLs'],['rt','ضبط المعدلات',pgRt,'rtOut','hRt']];
function drawHub(){
 const host=el('stRep');
 if(!host.dataset.built){host.dataset.built=1;host.innerHTML=PAGES.map(p=>'<div class="box hrep"><h2>'+p[1]+'</h2><div id="'+p[4]+'"></div></div>').join('');
  if(typeof mkPin=='function')host.querySelectorAll('.hrep').forEach((b,i)=>mkPin(b.querySelector('h2'),STORE_TIPS[PAGES[i][0]]))}
 PAGES.forEach(p=>p[2]('h',el(p[4]),10))}
function drawPages(){PAGES.forEach(p=>p[2]('',el(p[3]),0))}
function status(){
 el('stA').innerHTML=ST.allf.length?'ملف ALL: '+ST.allf.map(o=>'📎 '+esc(o.fn)+' — '+Object.entries(o.st).map(([s,m])=>esc(s)+' ('+Object.keys(m).length.toLocaleString()+' صنف)').join('، ')).join('<br>'):'ملف ALL: لم يتم الرفع بعد';
 el('stS').innerHTML=ST.salf.length?'ملف البيع: '+ST.salf.map(o=>'📎 '+esc(o.fn)+' — '+esc(o.br)+' ('+dfmt(o.from)+' → '+dfmt(o.to)+'، '+o.days+' يوم)').join('<br>'):'ملف البيع: لم يتم الرفع بعد';
 const t=ST.allf.length&&ST.salf.length?'الملفات جاهزة':'ارفع ملف ALL وملف البيع من صفحة المخزن';
 document.querySelectorAll('.stst').forEach(x=>x.textContent=t);
 const mr=DATA.reduce((a,d)=>a+d.groups.filter(g=>g.nruns>1).length,0),gt=DATA.reduce((a,d)=>a+d.groups.filter(g=>g.known).length,0),uc=DATA.reduce((a,d)=>a+d.groups.filter(g=>g.known&&g.cls==NOCLS).length,0);
 el('stRun').textContent=DATA.length?'التشغيلات: '+mr.toLocaleString()+' صنف له أكتر من تشغيلة (من '+gt.toLocaleString()+')'+(Object.keys(CLS.map).length?' — بدون تصنيف: '+uc.toLocaleString():' — ⚠ التصنيفات لم تتحمّل بعد (افتح «تصنيفات الأصناف» واضغط «حفظ وتحديث الآن»)'):''}
function refresh(){const un=build();status();drawMatch(un);drawPages();drawHub()}
const dz=el('stDz'),fi=el('stFi');
['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('on')}));
['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('on')}));
dz.addEventListener('drop',e=>loadFiles(e.dataTransfer.files));
fi.onchange=async e=>{await loadFiles(e.target.files);e.target.value=''};
el('stBal').onchange=refresh;el('stClr').onclick=()=>{ST.allf=[];ST.salf=[];ST.rej={};refresh()};
['shDays','shMin'].forEach(id=>el(id).onchange=()=>{pgShort('',el('shOut'),0);pgShort('h',el('hSh'),10)});
['ghPrice','ghLim'].forEach(id=>el(id).onchange=()=>{pgGh('',el('ghOut'),0);pgGh('h',el('hGh'),10)});
el('rkMin').onchange=()=>{pgRk('',el('rkOut'),0);pgRk('h',el('hRk'),10)};
['lsMax','lsDays'].forEach(id=>el(id).onchange=()=>{pgLast('',el('lsOut'),0);pgLast('h',el('hLs'),10)});
el('lsKind').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const v=b.dataset.v;
 if(v==='all')LSK.clear();else if(LSK.has(v))LSK.delete(v);else LSK.add(v);
 el('lsKind').querySelectorAll('[data-v]').forEach(x=>{const on=x.dataset.v==='all'?!LSK.size:LSK.has(x.dataset.v);x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});
 pgLast('',el('lsOut'),0);pgLast('h',el('hLs'),10)});
{const gp=el('ghPrice');if(gp)gp.addEventListener('change',()=>{if(LSK.size){pgLast('',el('lsOut'),0);pgLast('h',el('hLs'),10)}})}
['rtDays','rtMin'].forEach(id=>el(id).onchange=()=>{pgRt('',el('rtOut'),0);pgRt('h',el('hRt'),10)});
el('stRep').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(!b)return;const m={sh:'short',gh:'gh',rk:'rk',ls:'last',rt:'rt'}[b.dataset.open];const t=document.querySelector('#store .sg [data-p="'+m+'"]');if(t)t.click()});
/* تصنيفات */
el('stClsGo').onclick=()=>{CLS.url=el('stClsUrl').value.trim();clsSave();if(!CLS.url){cMsg('اكتب رابط السكريبت أو ارفع ملف التصنيفات',1);return}fetchCls(false)};
el('stClsFi').onchange=async e=>{if(e.target.files[0])await clsFile(e.target.files[0]);e.target.value=''};
const dayOld=()=>CLS.url&&(Date.now()-CLS.at>864e5);
if(typeof mkPin=='function'){
 mkPin(document.querySelector('#store .sbar h1'),STORE_TIPS.general);
 PAGES.forEach(p=>mkPin(document.querySelector('#'+p[0]+' .sbar h1'),STORE_TIPS[p[0]]));
 mkPin(el('stClsBox').querySelector('summary b'),'التصنيف بيتجاب من رابط Google Apps Script (الكود في عمود والتصنيف في عمود)، وبيتحدّث تلقائيًا مرة كل يوم لما الصفحة تتفتح. لو الرابط مش جاهز، ارفع ملف الشيت (Excel/CSV): العمود B الكود والعمود D التصنيف.');
 mkPin(el('stUp').querySelector('h2'),'التشغيلات: نفس الصنف بتشغيلات مختلفة (ت.ق / ت.ج / ت.ج1...) كل واحدة بكود. التقارير بتجمع مبيعات وأرصدة كل تشغيلات الصنف الواحد وتحللهم كصنف واحد، والتجميع بيتم جوه كل فرع. التعرف على التشغيلة بنفس طريقة «تحليل التشغيلات».')}
clsStatus();
if(dayOld())fetchCls(true);
setInterval(()=>{if(dayOld())fetchCls(true)},3600000);
refresh();
})();
