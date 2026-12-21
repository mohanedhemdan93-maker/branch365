/* Call Center: القلب الأساسي (قراءة الشيتات، التحليل، التبويبات، التصدير، الشروحات المخفية mkPin)
   ملاحظة: الدوال والمتغيرات هنا عامة (global) وبتستخدمها باقي الصفحات: $, esc, tbl, mkPin ... */
const $=s=>document.querySelector(s),EX=new Set(['ملاحظات','إلغاء_بسبب','إستعجال']);
const SH=['صباحي','ميديل','نايت'];
let RAW=new Map(),FILES=[],D=[],X={},chart,SNAP=null,ALLA=[],AG=new Map(),RA9=[],SUS=[],RB=[],RAB=[],EXB={},TOT={},DF=[],SF=[],AF=[],SCOPE=null,LASTS=null,GRP={map:{}};
try{GRP.map=JSON.parse(localStorage.getItem('ppGrp4')||'{}')||{}}catch(e){}
const GL=['A','B','C','D'],GN={A:'مجموعة A',B:'مجموعة B',C:'مجموعة C',D:'مجموعة D',all:'كل الفروع'},saveGrp=()=>{try{localStorage.setItem('ppGrp4',JSON.stringify(GRP.map))}catch(e){}};
const SN=()=>SNAP?(SNAP.scopeName||'نسخة محفوظة'):(GN[SCOPE]||''),fn=()=>SN().replace(/\s+/g,'_');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ser=v=>{if(v==null||v==='')return null;if(typeof v==='number')return v;if(v instanceof Date)return v/864e5+25569;
 const m=String(v).match(/(\d+)-(\d+)-(\d+)[ T](\d+):(\d+):(\d+(?:\.\d+)?)/);return m?Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5],+m[6])/864e5+25569:null};
const fmt=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+':':'')+String(m).padStart(h?2:1,'0')+':'+String(x).padStart(2,'0')};
const pc=v=>v.toFixed(1)+'%',cl=c=>({e:'ممتاز',g:'جيد',w:'ضعيف'}[c]);
const dts=s=>{const d=new Date(Math.round((s-25569)*864e5));return String(d.getUTCDate()).padStart(2,'0')+'/'+String(d.getUTCMonth()+1).padStart(2,'0')+'/'+d.getUTCFullYear()};
const dur=(v,fb)=>{if(v==null||v==='')return fb;if(typeof v==='number')return v*86400;const p=String(v).trim().split(':');if(p.length<3)return fb;const r=+p[0]*3600+ +p[1]*60+ +p[2];return isNaN(r)?fb:r};
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();

$('#nv').onclick=e=>{const b=e.target.closest('button'),t=b&&b.dataset.t;if(!t)return;
 if(t=='home'){if(DF.length||AF.length||SF.length)showHome();return}
 if(!SCOPE)go(LASTS||'all');
 document.querySelectorAll('#nv button,section').forEach(x=>x.classList.remove('on'));b.classList.add('on');$('#'+t).classList.add('on');
 if(t=='t2'){drawChart();drawVol()}if(t=='t9')drawHr();if(t=='t10')drawBr();if(t=='t14')drawCmp()};
const dz=$('#dz');
['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('on')}));
['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('on')}));
dz.addEventListener('drop',e=>load(e.dataTransfer.files));
$('#fi').onchange=async e=>{await load(e.target.files);e.target.value=''};

const NEED=['مسلسل','الفرع','رقم الاوردر','النوع','تاريخ البدايه','رقم المحضر','نهاية التحضير','مدة التحضير','مدة المراجعه'];
async function load(files){if(SNAP){SNAP=null;FILES=[];RNG={a:null,b:null}}if(SCOPE=='snap')SCOPE=null;document.querySelector('#nv [data-t="home"]').hidden=false;
 const list=[...files],tick=()=>new Promise(r=>setTimeout(r,30));let k=0,warn='';
 for(const f of list){
  $('#st').textContent=`جاري قراءة ${f.name} (${++k} من ${list.length}) — قد يستغرق دقيقة للملفات الكبيرة ...`;
  await tick();
  try{
   let wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),ws=wb.Sheets['Orders']||wb.Sheets[wb.SheetNames[0]];
   let a=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null});wb=ws=null;
   const h=(a[0]||[]).map(x=>String(x==null?'':x).trim()),ix=NEED.map(c=>h.indexOf(c));
   if(ix.includes(-1)){warn='أعمدة ناقصة في '+f.name+': '+NEED.filter((c,i)=>ix[i]<0).join('، ');a=null;continue}
   const rows=[];for(let i=1;i<a.length;i++){const r=a[i];if(r[ix[0]]==null)continue;const o={};NEED.forEach((c,j)=>o[c]=r[ix[j]]);rows.push(o)}
   const ds=new Set();rows.forEach(r=>{const s=ser(r['تاريخ البدايه']);if(s!=null)ds.add(Math.floor(Math.round(s*86400)/86400))});
   a=null;FILES=FILES.filter(x=>x.name!=f.name);FILES.push({name:f.name,rows,on:true,days:[...ds].sort((x,y)=>x-y)});
  }catch(err){$('#st').textContent='تعذّر قراءة '+f.name;return}
 }
 $('#st').textContent='جاري التحليل ...';await tick();
 analyze();
 if(warn)$('#st').textContent+=' — '+warn;
}

function analyze(){
 if(SNAP){useSnap();return}
 const ex={type:0,short:0,open:0,date:0};RAW=new Map();AG=new Map();SUS=[];EXB={};TOT={};FILES.filter(f=>f.on).forEach(f=>f.rows.forEach(r=>RAW.set(r['مسلسل'],r)));renderFiles();setRange();if(!RAW.size){clearAll();return}D=[];
 RAW.forEach(r=>{
  const b0=String(r['الفرع']||'').trim();TOT[b0]=(TOT[b0]||0)+1;const xc=k=>{ex[k]++;const e=EXB[b0]||(EXB[b0]={});e[k]=(e[k]||0)+1};
  const s0=ser(r['تاريخ البدايه']),y0=s0==null?null:Math.floor(Math.round(s0*86400)/86400);
  if(y0!=null&&((RNG.a!=null&&y0<RNG.a)||(RNG.b!=null&&y0>RNG.b))){xc('date');return}
  if(s0!=null){const k=String(r['الفرع']||'').trim()+'|'+y0+'|'+Math.floor(Math.round((s0%1)*86400)%86400/3600);AG.set(k,(AG.get(k)||0)+1)}
  const type=String(r['النوع']||'').trim();
  if(EX.has(type)){xc('type');return}
  const st=ser(r['تاريخ البدايه']),en=ser(r['نهاية التحضير']);
  if(st==null||en==null){xc('open');return}
  const pr=dur(r['مدة التحضير'],(en-st)*86400);
  if(pr<=15){const w0=dur(r['مدة المراجعه'],0);SUS.push({br:String(r['الفرع']||'').trim(),pn:r['رقم المحضر'],ord:r['رقم الاوردر']==null?'':String(Math.round(r['رقم الاوردر'])),type,pr,rw:w0,ts:Math.round(st*86400)});xc('short');return}
  const rw=dur(r['مدة المراجعه'],0);
  const t=pr+rw,h=Math.round((st%1)*86400)%86400/3600;
  D.push({br:String(r['الفرع']||'').trim(),pn:r['رقم المحضر'],ord:r['رقم الاوردر']==null?'':String(Math.round(r['رقم الاوردر'])),type,pr,rw,ts:Math.round(st*86400),
   c:t<=360?'e':t<=540?'g':'w',dy:Math.floor(Math.round(st*86400)/86400),hr:Math.floor(h),sh:h>=8&&h<16?0:h>=16?1:2});
 });
 ALLA=[...AG].map(([k,n])=>{const[b,y,hh]=k.split('|');return{br:b,dy:+y,hr:+hh,n}});X={ex,total:RAW.size};DF=D;SF=SUS;AF=ALLA;
 $('#st').textContent=`تم تحميل ${RAW.size.toLocaleString()} أوردر (بعد حذف التكرار)`;
 afterAnalyze();
}
function afterAnalyze(){ensureGroups();if(SCOPE&&SCOPE!='snap'){applyScope();if(D.length){$('#home').hidden=true;$('#app').hidden=false;$('#side').hidden=false;render();banner();return}}showHome()}
function ensureGroups(){
 const vol={};agg(DF,d=>d.br).forEach(o=>vol[o.k]=o.n);AF.forEach(a=>{if(!(a.br in vol))vol[a.br]=0});SF.forEach(d=>{if(!(d.br in vol))vol[d.br]=0});
 const bs=Object.keys(vol).sort((x,y)=>vol[y]-vol[x]||x.localeCompare(y)),base=Math.floor(bs.length/4),ext=bs.length%4;let i=0;
 GL.forEach((g,k)=>{for(let j=0;j<base+(k<ext?1:0);j++,i++){if(!GL.includes(GRP.map[bs[i]]))GRP.map[bs[i]]=g}});saveGrp();return vol}
function applyScope(){
 const all=SCOPE=='all',ok=b=>all||GRP.map[b]==SCOPE,mk=b=>b+' ('+GRP.map[b]+')';
 if(all){D=DF.map(d=>({...d,br:mk(d.br)}));SUS=SF.map(d=>({...d,br:mk(d.br)}));ALLA=AF.map(a=>({...a,br:mk(a.br)}))}
 else{D=DF.filter(d=>ok(d.br));SUS=SF.filter(d=>ok(d.br));ALLA=AF.filter(a=>ok(a.br))}
 const ex={type:0,short:0,open:0,date:0};for(const b in EXB)if(ok(b))for(const k in EXB[b])ex[k]+=EXB[b][k];
 X={ex,total:Object.keys(TOT).filter(ok).reduce((s,b)=>s+TOT[b],0)}}
function go(s){SCOPE=s;LASTS=s;applyScope();if(!D.length){showHome();return}$('#home').hidden=true;$('#app').hidden=false;$('#side').hidden=false;render();banner();document.querySelector('#nv button[data-t="t1"]').click()}
function banner(){
 const bs=new Set(D.map(d=>d.br)).size;
 $('#sb').innerHTML=`تعرض الآن: <b>${SN()}</b> — ${bs} فرع`+(SCOPE=='all'?' · <span class="note">الحرف بجانب كل فرع = مجموعته (A–D)</span>':'')+(SNAP?'':' <button id="hb">رجوع للرئيسية</button>');
 const b=$('#hb');if(b)b.onclick=showHome}
function showHome(){
 SCOPE=null;if(!DF.length&&!AF.length&&!SF.length)return;
 const vol=ensureGroups(),st={};agg(DF,d=>d.br).forEach(o=>st[o.k]=o);
 const bs=Object.keys(vol).sort((x,y)=>(vol[y]-vol[x])||x.localeCompare(y)),f=x=>x.toFixed(1);
 const box=g=>{const l=bs.filter(b=>GRP.map[b]==g),n=l.reduce((s,b)=>s+vol[b],0),e=l.reduce((s,b)=>s+(st[b]?st[b].e:0),0),ge=n?e/n*100:0,cl=b=>!st[b]?'':st[b].pe>=ge+3?'ce':st[b].pe<=ge-3?'cw':'cg';
  return `<div class="gb2 s-${g}"><h2>${GN[g]}</h2><div class="gst"><span><b>${l.length}</b>عدد الفروع</span><span><b>${n.toLocaleString()}</b>الأوردرات المحللة</span><span><b>${n?f(e/n*100)+'%':'—'}</b>متوسط نسبة الممتاز</span></div>
  <div class="bl">${l.map(b=>`<div class="bc ${cl(b)}"><b>${esc(b)}</b><small>${vol[b].toLocaleString()} أوردر · ممتاز ${st[b]?f(st[b].pe)+'%':'—'}</small>${GL.map(x=>`<button data-b="${esc(b)}" data-to="${x}" ${x==g?'disabled':''} style="border-color:var(--g${x});color:var(--g${x})" title="نقل إلى ${GN[x]}">${x}</button>`).join('')}</div>`).join('')}</div>
  <button class="go" data-s="${g}" ${l.length?'':'disabled'}>عرض تحليل ${GN[g]}</button></div>`};
 $('#app').hidden=true;$('#home').hidden=false;$('#side').hidden=true;document.querySelector('#nv [data-t="home"]').hidden=false;document.querySelectorAll('#nv button').forEach(x=>x.classList.toggle('on',x.dataset.t=='home'));
 $('#home').innerHTML=`<h1>الصفحة الرئيسية</h1><p class="note">تم توزيع الفروع تلقائيًا على 4 مجموعات حسب عدد الأوردرات المحللة: A الأكبر ثم B ثم C ثم D الأصغر، بعدد متقارب من الفروع في كل مجموعة. انقل أي فرع بالحروف تحته، ويُحفظ التقسيم في المتصفح. اختر مجموعة لعرض تحليلها وحدها، أو قارن كل الفروع. لون كل فرع: أخضر = نسبة ممتازه أعلى من متوسط مجموعته بـ3 نقاط أو أكثر، أصفر = قريب منه، أحمر = أقل منه بـ3 نقاط أو أكثر.</p><div class="gm"><button data-s="all">مقارنة كل الفروع</button></div><div class="g4">${GL.map(box).join('')}</div>`;
 $('#home').onclick=e=>{const t=e.target;if(t.dataset.to){GRP.map[t.dataset.b]=t.dataset.to;saveGrp();showHome()}else if(t.dataset.s)go(t.dataset.s)}}
function render(){
 const brs=[...new Set(D.map(d=>d.br))].sort();
 ['#b3','#b4'].forEach(s=>$(s).innerHTML='<option value="">كل الفروع</option>'+brs.map(b=>`<option>${esc(b)}</option>`).join(''));
 t1();drawChart();drawVol();t3();t4();t5();t6();t7();t9();t10();t11();t14(1);rgInfo();$('#ex').hidden=false;
}
function useSnap(){
 const s=SNAP;
 FILES=s.files.map(f=>({name:f.name,rows:[],n:f.n,on:true,days:f.days,snap:true}));RAW=new Map();
 D=s.rows.map(r=>({br:s.br[r[0]],pn:r[1],ord:r[2],type:s.ty[r[3]],pr:r[4],rw:r[5],c:r[6],sh:r[7],hr:r[8],dy:r[9],ts:r[10]}));
 SUS=(s.sus||[]).map(r=>({br:s.br[r[0]],pn:r[1],ord:r[2],type:s.ty[r[3]],pr:r[4],rw:r[5],ts:r[6]}));
 ALLA=s.all?s.all.map(r=>({br:s.br[r[0]],dy:r[1],hr:r[2],n:r[3]})):(()=>{const m=new Map();D.forEach(d=>{const k=d.br+'|'+d.dy+'|'+d.hr;m.set(k,(m.get(k)||0)+1)});return[...m].map(([k,n])=>{const[b,y,hh]=k.split('|');return{br:b,dy:+y,hr:+hh,n}})})();
 SCOPE='snap';CMPKEEP=s.cmp||null;X={ex:s.ex,total:s.total};RNG=s.rng||{a:null,b:null};renderFiles();$('#rg').hidden=true;
 render();banner();$('#home').hidden=true;$('#app').hidden=false;$('#side').hidden=false;document.querySelector('#nv [data-t="home"]').hidden=true;
 $('#st').textContent=`نسخة محفوظة بتاريخ ${new Date(s.at).toLocaleDateString('ar-EG')} — ${D.length.toLocaleString()} أوردر محلل`+(RNG.a!=null||RNG.b!=null?' — '+$('#rgs').textContent:'')+'. ارفع شيتات جديدة لبدء تحليل جديد.';
}

const agg=(rows,kf)=>{const m=new Map();rows.forEach(d=>{const k=kf(d);let o=m.get(k);if(!o)m.set(k,o={k,n:0,e:0,g:0,w:0,sp:0,sr:0});o.n++;o[d.c]++;o.sp+=d.pr;o.sr+=d.rw});
 return[...m.values()].map(o=>({...o,pe:o.e/o.n*100,pg:o.g/o.n*100,pw:o.w/o.n*100,score:(o.e+.5*o.g)/o.n*100,ap:o.sp/o.n,ar:o.sr/o.n}))};

function tbl(el,cols,rows,k0){
 let sk=k0||null,asc=false;
 const draw=()=>{const r=[...rows];if(sk!=null)r.sort((a,b)=>(a[sk]>b[sk]?1:a[sk]<b[sk]?-1:0)*(asc?1:-1));
  el.innerHTML='<table><thead><tr>'+cols.map(c=>`<th data-k="${c.k}">${c.t}${sk==c.k?(asc?' ▲':' ▼'):''}</th>`).join('')+'</tr></thead><tbody>'+
  (r.map(x=>'<tr>'+cols.map(c=>`<td class="${c.c||''}">${c.f?c.f(x[c.k],x):(typeof x[c.k]=='string'?esc(x[c.k]):x[c.k])}</td>`).join('')+'</tr>').join('')||'<tr><td>لا توجد بيانات</td></tr>')+'</tbody></table>';
  el.querySelectorAll('th').forEach(th=>th.onclick=()=>{const k=th.dataset.k;if(sk==k)asc=!asc;else{sk=k;asc=false}draw()})};
 draw()};
const P=[{k:'pe',t:'ممتاز',c:'ce',f:pc},{k:'pg',t:'جيد',c:'cg',f:pc},{k:'pw',t:'ضعيف',c:'cw',f:pc}];

function t1(){
 const n=D.length,e=D.filter(d=>d.c=='e').length,g=D.filter(d=>d.c=='g').length,w=n-e-g,nb=new Set(D.map(d=>d.br)).size;
 const exn=Object.values(X.ex).reduce((a,b)=>a+b,0);
 $('#t1').innerHTML=`<div class="cards"><div class="card"><b>${X.total.toLocaleString()}</b><span>عدد الأوردرات الكلي</span></div><div class="card"><b>${n.toLocaleString()}</b><span>أوردر تم تحليله</span></div><div class="card"><b>${nb}</b><span>عدد الفروع</span></div><div class="card"><b>${exn.toLocaleString()}</b><span>أوردر مستبعد</span></div>
 <div class="card"><b class="ce">${pc(e/n*100)}</b><span>ممتاز</span></div><div class="card"><b class="cg">${pc(g/n*100)}</b><span>جيد</span></div><div class="card"><b class="cw">${pc(w/n*100)}</b><span>ضعيف</span></div></div>
 ${perBox()}<h1>الأعلى أداءً</h1><div class="box"><h2>أفضل 5 محضرين إنتاجية</h2><div class="scr" id="a1"></div></div>
 <div class="two"><div class="box"><h2>أفضل 5 شيفتات</h2><div class="scr" id="a2"></div></div><div class="box"><h2>أفضل 5 فروع</h2><div class="scr" id="a3"></div></div></div>
 <h1>الأقل أداءً</h1><div class="box"><h2>أقل 5 محضرين أداءً</h2><div class="scr" id="a4"></div></div><div class="two"><div class="box"><h2>أقل 5 شيفتات</h2><div class="scr" id="a5"></div></div><div class="box"><h2>أقل 5 فروع</h2><div class="scr" id="a6"></div></div></div><p class="sum">المستبعد: أنواع ${X.ex.type} · تحضير ≤15ث ${X.ex.short} · بدون نهاية تحضير ${X.ex.open} · خارج الفترة المحددة ${X.ex.date}.</p>`;
 const top=(a,l)=>a.sort((x,y)=>y.score-x.score||y.n-x.n).slice(0,l).map((o,i)=>({...o,i:i+1}));
 const low=(a,l)=>a.sort((x,y)=>x.score-y.score||y.n-x.n).slice(0,l).map((o,i)=>({...o,i:i+1}));
 const pr=agg(D,d=>d.br+'|'+d.pn).map(o=>{const[b,p]=o.k.split('|');return{...o,b,p}}).sort((x,y)=>y.e-x.e||y.n-x.n).slice(0,5).map((o,i)=>({...o,i:i+1}));
 tbl($('#a1'),[{k:'i',t:'المركز'},{k:'p',t:'رقم المحضر'},{k:'b',t:'الفرع'},{k:'n',t:'الأوردرات'},{k:'e',t:'ممتاز (عدد)',c:'ce'},...P,{k:'ap',t:'متوسط التحضير',f:fmt},{k:'ar',t:'متوسط المراجعة',f:fmt}],pr);
 const sh=top(agg(D,d=>d.br+'|'+SH[d.sh]).filter(o=>o.n>=30).map(o=>{const[b,s]=o.k.split('|');return{...o,b,s}}),5);
 tbl($('#a2'),[{k:'i',t:'المركز'},{k:'b',t:'الفرع'},{k:'s',t:'الشيفت'},...P,{k:'n',t:'الأوردرات'}],sh);
 const br=top(agg(D,d=>d.br).filter(o=>o.n>=30),5);
 tbl($('#a3'),[{k:'i',t:'المركز'},{k:'k',t:'الفرع'},...P,{k:'n',t:'الأوردرات'}],br);
 const pa=agg(D,d=>d.br+'|'+d.pn).filter(o=>o.n>=30).map(o=>{const[b,p]=o.k.split('|');return{...o,b,p}});
 tbl($('#a4'),[{k:'i',t:'المركز'},{k:'p',t:'رقم المحضر'},{k:'b',t:'الفرع'},{k:'n',t:'الأوردرات'},...P,{k:'ap',t:'متوسط التحضير',f:fmt},{k:'ar',t:'متوسط المراجعة',f:fmt}],low(pa,5));
 const sa=agg(D,d=>d.br+'|'+SH[d.sh]).filter(o=>o.n>=30).map(o=>{const[b,s]=o.k.split('|');return{...o,b,s}});
 tbl($('#a5'),[{k:'i',t:'المركز'},{k:'b',t:'الفرع'},{k:'s',t:'الشيفت'},...P,{k:'n',t:'الأوردرات'}],low(sa,5));
 tbl($('#a6'),[{k:'i',t:'المركز'},{k:'k',t:'الفرع'},...P,{k:'n',t:'الأوردرات'}],low(agg(D,d=>d.br).filter(o=>o.n>=30),5));
}

const VL3={id:'vl3',afterDatasetsDraw(ch){const c=ch.ctx,ds=ch.data.datasets[0].data;if(ds.length>45)return;ch.getDatasetMeta(0).data.forEach((b,j)=>{if(!ds[j])return;c.save();c.fillStyle=css('--tx');c.font='10px Tahoma';c.textAlign='center';c.fillText(ds[j].toLocaleString(),b.x,b.y-4);c.restore()})}};
let R9=[];
function dayData(rows){
 const m={};rows.forEach(d=>m[d.dy]=(m[d.dy]||0)+(d.n||1));const ks=Object.keys(m).map(Number);if(!ks.length)return{days:[],m};
 let lo=ks[0],hi=ks[0];ks.forEach(k=>{if(k<lo)lo=k;if(k>hi)hi=k});
 const a=RNG.a!=null?RNG.a:(BND.lo||lo),b=RNG.b!=null?RNG.b:(BND.hi||hi);if(b-a<=400){lo=Math.min(lo,a);hi=Math.max(hi,b)}
 const days=[];for(let d=lo;d<=hi;d++)days.push(d);return{days,m}}
function hrData(rows=D){const m=agg(rows,d=>d.hr);return[...Array(24).keys()].map(k=>m.find(o=>o.k==k)||{k,n:0,pe:0,pg:0,pw:0,score:0,ap:0,ar:0})}
const CH={};
function mkCharts(RAx,Rx,ids){
 if(!D.length||!$('#'+ids[0]))return;
 const ha=Array(24).fill(0);RAx.forEach(x=>ha[x.hr]+=x.n);
 const H=hrData(Rx),lb=H.map(o=>String(o.k).padStart(2,'0')+':00'),dd=dayData(RAx);
 Chart.defaults.font.family='Tahoma,Arial';Chart.defaults.color=css('--mu');
 ids.forEach(i=>{if(CH[i]){CH[i].destroy();delete CH[i]}});
 const yt=t=>({beginAtZero:true,grid:{color:css('--bd')},title:{display:true,text:t}}),base={animation:false,responsive:true,maintainAspectRatio:false};
 CH[ids[0]]=new Chart($('#'+ids[0]),{type:'bar',plugins:[VL3],data:{labels:lb,datasets:[{label:'عدد الأوردرات',data:ha,backgroundColor:css('--pr')}]},options:{...base,layout:{padding:{top:22}},scales:{y:yt('عدد الأوردرات'),x:{grid:{display:false}}},plugins:{legend:{display:false}}}});
 CH[ids[1]]=new Chart($('#'+ids[1]),{type:'bar',data:{labels:lb,datasets:[['e','ممتاز','--e'],['g','جيد','--g'],['w','ضعيف','--w']].map(x=>({label:x[1],data:H.map(o=>o['p'+x[0]]||0),backgroundColor:css(x[2])}))},options:{...base,scales:{x:{stacked:true,grid:{display:false}},y:{stacked:true,max:100,grid:{color:css('--bd')},title:{display:true,text:'النسبة %'}}},plugins:{tooltip:{callbacks:{label:i=>`${i.dataset.label}: ${i.raw.toFixed(1)}%`}}}}});
 CH[ids[2]]=new Chart($('#'+ids[2]),{type:'bar',plugins:[VL3],data:{labels:dd.days.map(d=>dts(d).slice(0,5)),datasets:[{label:'عدد الأوردرات',data:dd.days.map(d=>dd.m[d]||0),backgroundColor:css('--pr')}]},options:{...base,layout:{padding:{top:22}},scales:{y:yt('عدد الأوردرات'),x:{grid:{display:false}}},plugins:{legend:{display:false}}}});
}
function drawHr(){mkCharts(RA9,R9,['cv3','cv4','cv5'])}
function drawBr(){mkCharts(RAB,RB,['cv6','cv7','cv8'])}
const dtt=ts=>{if(ts==null)return'—';const d=new Date((ts-2209161600)*1000),p=x=>String(x).padStart(2,'0');return p(d.getUTCDate())+'/'+p(d.getUTCMonth()+1)+'/'+d.getUTCFullYear()+' '+p(d.getUTCHours())+':'+p(d.getUTCMinutes())+':'+p(d.getUTCSeconds())};
let CMP=null,CMPR=[],CMPX=null,CMPKEEP=null,INC={S:new Set(),m:{}};
const DAY=86400;
function incDays(){const m={};ALLA.forEach(a=>m[a.dy]=(m[a.dy]||0)+a.n);const k=Object.keys(m).map(Number),S=new Set();
 if(k.length>1){const mean=k.reduce((s,d)=>s+m[d],0)/k.length;k.forEach(d=>{if(m[d]<.2*mean)S.add(d)})}return{S,m}}
function initCmp(){
 INC=incDays();if(CMPKEEP){CMP=CMPKEEP;CMPKEEP=null;return}const all=Object.keys(INC.m).map(Number).sort((x,y)=>x-y),ds=all.filter(d=>!INC.S.has(d)),use=ds.length?ds:all;
 const f=FILES.filter(x=>x.on&&x.days&&x.days.length).sort((x,y)=>x.days[0]-y.days[0]);let a,b;
 if(f.length>=2){const l=f[f.length-1];a=[f[0].days[0],f[0].days[f[0].days.length-1]];b=[l.days[0],l.days[l.days.length-1]]}
 else{const k=Math.max(1,Math.floor(use.length/2));a=[use[0],use[k-1]];b=[use[Math.min(k,use.length-1)],use[use.length-1]]}
 CMP={a,b,ex:true,mt:'pe'}}
function pStats(r){
 const inc=CMP.ex?INC.S:new Set(),ok=d=>d>=r[0]&&d<=r[1]&&!inc.has(d);let days=0;for(let d=r[0];d<=r[1];d++)if(!inc.has(d))days++;
 return{Dp:D.filter(d=>ok(d.dy)),Sp:SUS.filter(d=>ok(Math.floor(d.ts/DAY))),days,tot:ALLA.filter(a=>ok(a.dy)).reduce((s,a)=>s+a.n,0)}}
function dayCounts(r){const inc=CMP.ex?INC.S:new Set(),m={};ALLA.forEach(a=>{if(a.dy>=r[0]&&a.dy<=r[1]&&!inc.has(a.dy))m[a.dy]=(m[a.dy]||0)+a.n});const o=[];for(let d=r[0];d<=r[1];d++)if(!inc.has(d))o.push(m[d]||0);return o}
function hourCmp(P,r){const inc=CMP.ex?INC.S:new Set(),ha=Array(24).fill(0);ALLA.forEach(a=>{if(a.dy>=r[0]&&a.dy<=r[1]&&!inc.has(a.dy))ha[a.hr]+=a.n});return{ha:ha.map(v=>P.days?v/P.days:0),pe:hrData(P.Dp).map(o=>o.n?o.pe:null)}}
function pMets(p){
 const g=agg(p.Dp,()=>1)[0]||{n:0,pe:0,pg:0,pw:0,ap:0,ar:0},er=p.Dp.filter(d=>d.type=='خطأ_تحضير').length,u=g.n+p.Sp.length;
 return{tot:p.tot,avgd:p.days?p.tot/p.days:0,n:g.n,pe:g.pe,pg:g.pg,pw:g.pw,ap:g.ap,ar:g.ar,at:g.ap+g.ar,un:u?p.Sp.length/u*100:0,er:g.n?er/g.n*100:0}}
const KP=[['tot','كل الأوردرات',0,'cnt'],['avgd','متوسط الأوردرات اليومي',0,'cnt1'],['n','الأوردرات المحللة',0,'cnt'],['pe','ممتاز %',1,'pct'],['pg','جيد %',0,'pct'],['pw','ضعيف %',-1,'pct'],['ap','متوسط التحضير',-1,'time'],['ar','متوسط المراجعة',-1,'time'],['at','متوسط التحضير + المراجعة',-1,'time'],['un','أوردرات غير معتادة %',-1,'pct'],['er','أخطاء التحضير %',-1,'pct']];
const sgT=v=>(v<0?'−':'+')+fmt(Math.abs(v)),vf=(k,v)=>k=='pct'?v.toFixed(1)+'%':k=='time'?fmt(v):k=='cnt1'?v.toFixed(1):Math.round(v).toLocaleString();
function t14(reset){
 if(reset||!CMP)initCmp();
 const all=Object.keys(INC.m).map(Number).sort((x,y)=>x-y),rg=(a,b)=>a==b?dts(a):dts(a)+' إلى '+dts(b);
 const PA=pStats(CMP.a),PB=pStats(CMP.b),MA=pMets(PA),MB=pMets(PB),msg=[];
 if(CMP.a[0]<=CMP.b[1]&&CMP.b[0]<=CMP.a[1])msg.push('الفترتان متداخلتان في بعض الأيام.');
 if(PA.days!=PB.days)msg.push(`الفترتان مختلفتان في عدد الأيام (${PA.days} مقابل ${PB.days}). تم احتساب نسبة التغيّر في الأعداد على أساس المتوسط اليومي، فالمقارنة عادلة.`);
 if(CMP.ex&&INC.S.size)msg.push('الأيام غير المكتملة المستبعدة: '+[...INC.S].sort((x,y)=>x-y).map(d=>dts(d)+' ('+INC.m[d].toLocaleString()+' أوردر)').join('، ')+'.');
 const empty=!MA.n||!MB.n;
 if(!MA.n)msg.push('الفترة أ ليس فيها أوردرات محللة.');if(!MB.n)msg.push('الفترة ب ليس فيها أوردرات محللة.');
 const dl=(k,t,d)=>{const a=MA[k],b=MB[k];let x,s;if(t=='pct'){x=b-a;s=(x>=0?'+':'−')+Math.abs(x).toFixed(1)+' نقطة'}else if(t=='time'){x=b-a;s=sgT(x)}else{let a2=a,b2=b,nr='';if(t=='cnt'&&PA.days&&PB.days&&PA.days!=PB.days){a2=a/PA.days;b2=b/PB.days;nr=' (يوميًا)'}x=a2?(b2-a2)/a2*100:0;s=a2?((x>=0?'+':'−')+Math.abs(x).toFixed(1)+'%'+nr):'—'}
  const c=d&&Math.abs(x)>1e-9?(x*d>0?'ce':'cw'):'';return`<div class="dl ${c}">${x>0?'▲':x<0?'▼':'■'} ${s}</div>`};
 $('#t14').innerHTML=`<div class="box"><h2>اختيار الفترتين</h2>
 <div class="cmpp"><b class="pa">الفترة أ</b> من <input type="date" id="ca1"> إلى <input type="date" id="ca2"> &nbsp; <b class="pb2">الفترة ب</b> من <input type="date" id="cb1"> إلى <input type="date" id="cb2"></div>
 <div class="tgl"><button data-p="f">ملف مقابل ملف</button><button data-p="h">نصف مقابل نصف</button><button data-p="w">آخر 7 أيام مقابل اللي قبلها</button></div>
 <label><input type="checkbox" id="cex" ${CMP.ex?'checked':''}> استبعاد الأيام غير المكتملة (أقل من 20% من متوسط الأيام)</label>
 ${msg.map(m=>`<p class="sum">⚠ ${m}</p>`).join('')}</div>
 ${empty?'':`<div class="box"><h2>مؤشرات الفترتين</h2><div class="kg">${KP.map(([k,t,d,ty])=>`<div class="kc"><h3>${t}</h3><div class="r"><span class="pa">أ</span><b class="pa">${vf(ty,MA[k])}</b></div><div class="r"><span class="pb2">ب</span><b class="pb2">${vf(ty,MB[k])}</b></div>${dl(k,ty,d)}</div>`).join('')}</div></div>
 <div class="box"><h2>مقارنة الفروع بين الفترتين</h2><p>المؤشر: <select id="cmpM">${[['pe','ممتاز %'],['pw','ضعيف %'],['at','متوسط التحضير + المراجعة (دقيقة)'],['n','الأوردرات المحللة (متوسط يومي)']].map(([k,t])=>`<option value="${k}"${CMP.mt==k?' selected':''}>${t}</option>`).join('')}</select></p><div class="ch"><canvas id="cv9"></canvas></div></div>
 <div class="box"><h2>جدول مقارنة الفروع</h2><div class="scr" id="cmpT"></div></div>
 <div class="box"><h2>الأيام: عدد الأوردرات في كل يوم</h2><div class="ch"><canvas id="cv10"></canvas></div></div>
 <div class="box"><h2>الساعات: متوسط الأوردرات اليومي في كل ساعة</h2><div class="ch"><canvas id="cv11"></canvas></div></div>
 <div class="box"><h2>الساعات: نسبة الممتاز في كل ساعة</h2><div class="ch"><canvas id="cv12"></canvas></div></div>
 <div class="two"><div class="box"><h2>أكبر 5 تحسّنًا: المحضرون</h2><div class="scr" id="tp1"></div></div><div class="box"><h2>أكبر 5 تراجعًا: المحضرون</h2><div class="scr" id="tp2"></div></div></div>
 <div class="two"><div class="box"><h2>أكبر 5 تحسّنًا: الشيفتات</h2><div class="scr" id="ts1"></div></div><div class="box"><h2>أكبر 5 تراجعًا: الشيفتات</h2><div class="scr" id="ts2"></div></div></div>`}`;
 const lo=iso(all[0]),hi=iso(all[all.length-1]);
 [['ca1',CMP.a[0]],['ca2',CMP.a[1]],['cb1',CMP.b[0]],['cb2',CMP.b[1]]].forEach(([i,v])=>{const e=$('#'+i);e.min=lo;e.max=hi;e.value=iso(v)});
 const rd=()=>{const a1=fromIso($('#ca1').value),a2=fromIso($('#ca2').value),b1=fromIso($('#cb1').value),b2=fromIso($('#cb2').value);if(a1==null||a2==null||b1==null||b2==null||a1>a2||b1>b2){alert_('تاريخ البداية يجب أن يسبق تاريخ النهاية');return}CMP.a=[a1,a2];CMP.b=[b1,b2];t14();drawCmp()},alert_=t=>{$('#t14').querySelectorAll('.cmpw').forEach(x=>x.remove());$('#t14').querySelector('.cmpp').insertAdjacentHTML('afterend',`<p class="sum cw cmpw">⚠ ${t}</p>`)};
 ['ca1','ca2','cb1','cb2'].forEach(i=>$('#'+i).onchange=rd);
 $('#cex').onchange=e=>{CMP.ex=e.target.checked;t14();drawCmp()};
 $('#t14').querySelector('.tgl').onclick=e=>{const k=e.target.dataset.p;if(!k)return;const ds=all.filter(d=>!CMP.ex||!INC.S.has(d)),u=ds.length?ds:all,mx=u[u.length-1];
  if(k=='f'){const f=FILES.filter(x=>x.on&&x.days&&x.days.length).sort((x,y)=>x.days[0]-y.days[0]);if(f.length<2){CMPR=CMPR;$('#t14').querySelectorAll('.cmpw').forEach(x=>x.remove());$('#t14').querySelector('.tgl').insertAdjacentHTML('afterend','<p class="sum cw cmpw">⚠ يلزم ملفان مفعّلان على الأقل.</p>');return}const l=f[f.length-1];CMP.a=[f[0].days[0],f[0].days[f[0].days.length-1]];CMP.b=[l.days[0],l.days[l.days.length-1]]}
  else if(k=='h'){const q=Math.max(1,Math.floor(u.length/2));CMP.a=[u[0],u[q-1]];CMP.b=[u[Math.min(q,u.length-1)],mx]}
  else{CMP.b=[Math.max(u[0],mx-6),mx];CMP.a=[Math.max(u[0],mx-13),Math.max(u[0],mx-7)]}
  t14();drawCmp()};
 if(empty){CMPR=[];return}
 const ba=agg(PA.Dp,d=>d.br),bb=agg(PB.Dp,d=>d.br),nm=[...new Set([...ba,...bb].map(o=>o.k))];
 CMPR=nm.map(k=>{const x=ba.find(o=>o.k==k),y=bb.find(o=>o.k==k),na=x?x.n:0,nb=y?y.n:0,d=x&&y?y.pe-x.pe:null;
  return{br:k,na,nb,nda:PA.days?na/PA.days:0,ndb:PB.days?nb/PB.days:0,pea:x?x.pe:null,peb:y?y.pe:null,dpe:d,pwa:x?x.pw:null,pwb:y?y.pw:null,ata:x?x.ap+x.ar:null,atb:y?y.ap+y.ar:null,dat:x&&y?(y.ap+y.ar)-(x.ap+x.ar):null,
   st:!na||!nb?'غير موجود':na<30||nb<30?'عينة صغيرة':d>=3?'تحسّن':d<=-3?'تراجع':'ثابت'}});
 const pf=v=>v==null?'—':v.toFixed(1)+'%',dp=v=>v==null?'—':`<span class="${v>=3?'ce':v<=-3?'cw':''}">${v>0?'+':v<0?'−':''}${Math.abs(v).toFixed(1)}</span>`,tf=v=>v==null?'—':fmt(v),dt=v=>v==null?'—':`<span class="${v<=-30?'ce':v>=30?'cw':''}">${sgT(v)}</span>`,sf=v=>`<span class="${v=='تحسّن'?'ce':v=='تراجع'?'cw':''}">${v}</span>`;
 tbl($('#cmpT'),[{k:'br',t:'الفرع'},{k:'na',t:'أوردرات أ'},{k:'nb',t:'أوردرات ب'},{k:'nda',t:'أوردر/يوم أ',f:v=>v.toFixed(1)},{k:'ndb',t:'أوردر/يوم ب',f:v=>v.toFixed(1)},{k:'pea',t:'ممتاز أ',f:pf},{k:'peb',t:'ممتاز ب',f:pf},{k:'dpe',t:'فرق الممتاز (نقطة)',f:dp},{k:'ata',t:'تحضير+مراجعة أ',f:tf},{k:'atb',t:'تحضير+مراجعة ب',f:tf},{k:'dat',t:'فرق الوقت',f:dt},{k:'st',t:'الحالة',f:sf}],CMPR,'dpe');
 const mm=(kf,fl)=>{const y=new Map(agg(PB.Dp,kf).map(o=>[o.k,o])),r=[];agg(PA.Dp,kf).forEach(a=>{const b=y.get(a.k);if(b&&a.n>=30&&b.n>=30)r.push({lbl:fl(a.k),na:a.n,nb:b.n,pea:a.pe,peb:b.pe,d:b.pe-a.pe})});return r};
 const up=r=>r.filter(x=>x.d>0).sort((p,q)=>q.d-p.d).slice(0,5),dn=r=>r.filter(x=>x.d<0).sort((p,q)=>p.d-q.d).slice(0,5);
 const cl=t=>[{k:'lbl',t},{k:'na',t:'أوردرات أ'},{k:'nb',t:'أوردرات ب'},{k:'pea',t:'ممتاز أ',f:pf},{k:'peb',t:'ممتاز ب',f:pf},{k:'d',t:'الفرق (نقطة)',f:dp}];
 const pr=mm(d=>d.br+'|'+d.pn,k=>{const[b,p]=k.split('|');return'رقم '+p+' — '+b}),sh=mm(d=>d.br+'|'+SH[d.sh],k=>k.replace('|',' — '));
 tbl($('#tp1'),cl('المحضر'),up(pr),'d');tbl($('#tp2'),cl('المحضر'),dn(pr));tbl($('#ts1'),cl('الفرع — الشيفت'),up(sh),'d');tbl($('#ts2'),cl('الفرع — الشيفت'),dn(sh));
 CMPX={da:dayCounts(CMP.a),db:dayCounts(CMP.b),ha:hourCmp(PA,CMP.a),hb:hourCmp(PB,CMP.b)};
 $('#cmpM').onchange=e=>{CMP.mt=e.target.value;drawCmp()}}
function drawCmp(){
 if(!CMPR.length||!$('#cv9'))return;const m=CMP.mt,K={pe:['pea','peb','نسبة الممتاز %'],pw:['pwa','pwb','نسبة الضعيف %'],at:['ata','atb','دقيقة'],n:['nda','ndb','متوسط الأوردرات المحللة يوميًا']}[m],sc=m=='at'?1/60:1;
 const L=CMPR.slice().sort((x,y)=>(y[K[0]]||0)-(x[K[0]]||0));
 Chart.defaults.font.family='Tahoma,Arial';Chart.defaults.color=css('--mu');if(CH.cv9){CH.cv9.destroy();delete CH.cv9}
 CH.cv9=new Chart($('#cv9'),{type:'bar',data:{labels:L.map(o=>o.br),datasets:[{label:'الفترة أ',data:L.map(o=>o[K[0]]==null?0:+(o[K[0]]*sc).toFixed(2)),backgroundColor:css('--gA')},{label:'الفترة ب',data:L.map(o=>o[K[1]]==null?0:+(o[K[1]]*sc).toFixed(2)),backgroundColor:css('--gC')}]},options:{animation:false,responsive:true,maintainAspectRatio:false,scales:{y:{beginAtZero:true,grid:{color:css('--bd')},title:{display:true,text:K[2]}},x:{grid:{display:false}}}}});
 if(!CMPX||!$('#cv10'))return;
 const cA=css('--gA'),cB=css('--gC'),base={animation:false,responsive:true,maintainAspectRatio:false},yt=t=>({beginAtZero:true,grid:{color:css('--bd')},title:{display:true,text:t}});
 ['cv10','cv11','cv12'].forEach(i=>{if(CH[i]){CH[i].destroy();delete CH[i]}});
 const n=Math.max(CMPX.da.length,CMPX.db.length),lb=Array.from({length:n},(_,i)=>'يوم '+(i+1)),hl=Array.from({length:24},(_,i)=>String(i).padStart(2,'0')+':00');
 const ds=(l,d,c,ex)=>({label:l,data:d,borderColor:c,backgroundColor:c,tension:.25,...ex});
 CH.cv10=new Chart($('#cv10'),{type:'line',data:{labels:lb,datasets:[ds('الفترة أ',CMPX.da,cA),ds('الفترة ب',CMPX.db,cB)]},options:{...base,scales:{y:yt('عدد الأوردرات'),x:{grid:{display:false}}}}});
 CH.cv11=new Chart($('#cv11'),{type:'bar',data:{labels:hl,datasets:[{label:'الفترة أ',data:CMPX.ha.ha.map(v=>+v.toFixed(1)),backgroundColor:cA},{label:'الفترة ب',data:CMPX.hb.ha.map(v=>+v.toFixed(1)),backgroundColor:cB}]},options:{...base,scales:{y:yt('أوردر / يوم'),x:{grid:{display:false}}}}});
 CH.cv12=new Chart($('#cv12'),{type:'line',data:{labels:hl,datasets:[ds('الفترة أ',CMPX.ha.pe,cA,{spanGaps:true}),ds('الفترة ب',CMPX.hb.pe,cB,{spanGaps:true})]},options:{...base,scales:{y:{...yt('ممتاز %'),max:100},x:{grid:{display:false}}}}})}
function t11(){
 const AL=D.concat(SUS),brs=[...new Set(AL.map(d=>d.br))].sort(),s0=$('#b11')?$('#b11').value:'',sel=brs.includes(s0)?s0:'',U=AL.filter(d=>!sel||d.br==sel),S=U.filter(d=>d.pr<=15),f=x=>x.toFixed(1);
 const z=S.filter(d=>d.pr==0).length,inv=new Set(S.map(d=>d.br+'|'+d.pn)).size,cd=(b,s)=>`<div class="card"><b>${b}</b><span>${s}</span></div>`;
 $('#t11').innerHTML=`<p>الفرع: <select id="b11"><option value="">كل الفروع</option>${brs.map(b=>`<option${b==sel?' selected':''}>${esc(b)}</option>`).join('')}</select></p>
 <div class="cards">${cd(S.length.toLocaleString(),'أوردر غير معتاد (تحضير 15 ثانية أو أقل)')}${cd(z.toLocaleString(),'منها تحضير صفر ثانية')}${cd(U.length?f(S.length/U.length*100)+'%':'—','نسبة غير المعتاد من الأوردرات')}${cd(inv.toLocaleString(),'محضر لديه أوردرات غير معتادة')}</div>
 <div class="two"><div class="box"><h2>أقل 15 أوردر في مدة التحضير</h2><div class="scr" id="k1"></div></div><div class="box"><h2>أقل 15 أوردر في مدة المراجعة</h2><div class="scr" id="k2"></div></div></div>
 <div class="box"><h2>أقل 15 أوردر تحضيرًا فوق 15 ثانية</h2><div class="scr" id="k3"></div></div>
 <div class="box"><h2>الأوردرات غير المعتادة لكل محضر</h2><div class="scr" id="k4"></div></div>
 <div class="box"><h2>الأوردرات غير المعتادة لكل فرع</h2><div class="scr" id="k5"></div><p class="note">تعمل هذه الجداول على الأوردرات بعد قواعد الاستبعاد (الأنواع، الفترة، بدون نهاية تحضير) ما عدا قاعدة التحضير 15 ثانية أو أقل لأنها محل المراجعة.</p></div>`;
 $('#b11').onchange=t11;
 const col=(t,k)=>[{k:'i',t:'#'},{k:'br',t:'الفرع'},{k:'pn',t:'رقم المحضر'},{k:'ord',t:'رقم الأوردر'},{k:'type',t:'النوع'},{k:'tm',t:'وقت البداية'},{k,t,f:fmt}];
 const low=(k,fl)=>U.filter(fl).sort((x,y)=>x[k]-y[k]||(x.ts||0)-(y.ts||0)).slice(0,15).map((o,i)=>({...o,i:i+1,tm:dtt(o.ts)}));
 tbl($('#k1'),col('مدة التحضير','pr'),low('pr',()=>true));tbl($('#k2'),col('مدة المراجعة','rw'),low('rw',d=>d.rw>0));tbl($('#k3'),col('مدة التحضير','pr'),low('pr',d=>d.pr>15));
 const grp=(kf,fn)=>{const sm={},zz={};S.forEach(d=>{const k=kf(d);sm[k]=(sm[k]||0)+1;if(d.pr==0)zz[k]=(zz[k]||0)+1});return agg(U,kf).filter(o=>sm[o.k]).map(o=>({...fn(o.k),n:o.n,s:sm[o.k],z:zz[o.k]||0,pc:sm[o.k]/o.n*100}))};
 const cs=[{k:'n',t:'إجمالي الأوردرات'},{k:'s',t:'أوردرات غير معتادة',c:'cw'},{k:'z',t:'منها صفر ثانية'},{k:'pc',t:'نسبة غير المعتاد',f:pc}];
 tbl($('#k4'),[{k:'b',t:'الفرع'},{k:'p',t:'رقم المحضر'},...cs],grp(d=>d.br+'|'+d.pn,k=>{const[b,p]=k.split('|');return{b,p:isNaN(+p)?p:+p}}),'s');
 tbl($('#k5'),[{k:'b',t:'الفرع'},...cs],grp(d=>d.br,k=>({b:k})),'s');
}
function t10(){
 const brs=[...new Set(D.map(d=>d.br))].sort(),s0=$('#b10')?$('#b10').value:'',sel=brs.includes(s0)?s0:brs[0];
 RB=D.filter(d=>d.br==sel);RAB=ALLA.filter(a=>a.br==sel);
 const T=RB.length,g=agg(RB,()=>1)[0],rk=agg(D,d=>d.br).sort((a,b)=>b.score-a.score).findIndex(o=>o.k==sel)+1,TA=RAB.reduce((s,a)=>s+a.n,0),np=new Set(RB.map(d=>d.pn)).size,f=x=>x.toFixed(1);
 const cd=(b,s,c)=>`<div class="card"><b class="${c||''}">${b}</b><span>${s}</span></div>`,rc=recs().find(r=>r.br==sel),cc={'أعلى من المتوسط':'ce','يحتاج تحسين':'cw','قريب من المتوسط':'cg'};
 $('#t10').innerHTML=`<p>اختر الفرع: <select id="b10">${brs.map(b=>`<option${b==sel?' selected':''}>${esc(b)}</option>`).join('')}</select></p>
 <div class="cards">${cd(TA.toLocaleString(),'كل أوردرات الفرع')}${cd(T.toLocaleString(),'أوردر محلل')}${cd(f(g.pe)+'%','ممتاز','ce')}${cd(f(g.pg)+'%','جيد','cg')}${cd(f(g.pw)+'%','ضعيف','cw')}${cd(fmt(g.ap),'متوسط التحضير')}${cd(fmt(g.ar),'متوسط المراجعة')}${cd(fmt(g.ap+g.ar),'متوسط التحضير + المراجعة')}${cd(np,'عدد المحضرين')}${cd(rk+' من '+brs.length,'ترتيب الفرع بالدرجة')}</div>
 <div class="box"><h2>عدد الأوردرات في كل ساعة (كل أوردرات الفرع)</h2><div class="ch"><canvas id="cv6"></canvas></div></div>
 <div class="box"><h2>نسبة الممتاز والجيد والضعيف في كل ساعة</h2><div class="ch"><canvas id="cv7"></canvas></div></div>
 <div class="box"><h2>توزيع أوردرات الفرع على أيام الفترة</h2><div class="ch"><canvas id="cv8"></canvas></div></div>
 <div class="box"><h2>أداء الشيفتات</h2><div class="scr" id="s1"></div></div>
 <div class="box"><h2>الأداء حسب نوع الأوردر</h2><div class="scr" id="s2"></div></div>
 <div class="box"><h2>أداء المحضرين</h2><div class="scr" id="s3"></div></div>
 <div class="two"><div class="box"><h2>أبطأ 15 مدة تحضير</h2><div class="scr" id="s4"></div></div><div class="box"><h2>أبطأ 15 مدة مراجعة</h2><div class="scr" id="s5"></div></div></div>
 <div class="two"><div class="box"><h2>أقل 15 أوردر في مدة التحضير</h2><div class="scr" id="s7"></div></div><div class="box"><h2>أقل 15 أوردر في مدة المراجعة</h2><div class="scr" id="s8"></div></div></div>
 <div class="box"><h2>أقل 15 أوردر تحضيرًا فوق 15 ثانية</h2><div class="scr" id="s9"></div></div>
 <div class="box"><h2>الأوردرات غير المعتادة (تحضير 15 ثانية أو أقل) لكل محضر</h2><div class="scr" id="s6"></div></div>
 <div class="box"><h2>توصيات الفرع <span class="${cc[rc.lvl]}">· ${rc.lvl}</span></h2><ul>${rc.items.map(t=>`<li>${t}</li>`).join('')}</ul></div>`;
 $('#b10').onchange=t10;
 const mp=o=>({ty:o.k||'غير محدد',n:o.n,sh:o.n/T*100,pe:o.pe,pg:o.pg,pw:o.pw,ap:o.ap,ar:o.ar}),cols=t=>[{k:'ty',t},{k:'n',t:'عدد الأوردرات'},{k:'sh',t:'النسبة من الأوردرات',f:pc},...P,{k:'ap',t:'متوسط التحضير',f:fmt},{k:'ar',t:'متوسط المراجعة',f:fmt}];
 tbl($('#s1'),cols('الشيفت'),agg(RB,d=>SH[d.sh]).map(mp),'pe');tbl($('#s2'),cols('النوع'),agg(RB,d=>d.type).map(mp),'n');
 tbl($('#s3'),[{k:'p',t:'رقم المحضر'},{k:'n',t:'عدد الأوردرات'},...P,{k:'ap',t:'متوسط التحضير',f:fmt},{k:'ar',t:'متوسط المراجعة',f:fmt},{k:'e',t:'ممتاز (عدد)',c:'ce'},{k:'g',t:'جيد (عدد)',c:'cg'},{k:'w',t:'ضعيف (عدد)',c:'cw'}],agg(RB,d=>d.pn).map(o=>({...o,p:o.k})),'pe');
 const sl=k=>[...RB].sort((a,b)=>b[k]-a[k]).slice(0,15).map((o,i)=>({...o,i:i+1,tm:dtt(o.ts)})),sc=(t,k)=>[{k:'i',t:'#'},{k:'pn',t:'رقم المحضر'},{k:'ord',t:'رقم الأوردر'},{k:'type',t:'النوع'},{k:'tm',t:'وقت البداية'},{k,t,f:fmt}];
 tbl($('#s4'),sc('مدة التحضير','pr'),sl('pr'));tbl($('#s5'),sc('مدة المراجعة','rw'),sl('rw'));
 const SB=SUS.filter(d=>d.br==sel),sm={},zz={},tot={};SB.forEach(d=>{sm[d.pn]=(sm[d.pn]||0)+1;if(d.pr==0)zz[d.pn]=(zz[d.pn]||0)+1});
 RB.concat(SB).forEach(d=>tot[d.pn]=(tot[d.pn]||0)+1);
 tbl($('#s6'),[{k:'p',t:'رقم المحضر'},{k:'n',t:'إجمالي الأوردرات'},{k:'s',t:'أوردرات غير معتادة',c:'cw'},{k:'z',t:'منها صفر ثانية'},{k:'pc',t:'نسبة غير المعتاد',f:pc}],Object.keys(sm).map(p=>({p:isNaN(+p)?p:+p,n:tot[p],s:sm[p],z:zz[p]||0,pc:sm[p]/tot[p]*100})),'s');
 const UB=RB.concat(SB),lw=(k,fl)=>UB.filter(fl).sort((x,y)=>x[k]-y[k]||(x.ts||0)-(y.ts||0)).slice(0,15).map((o,i)=>({...o,i:i+1,tm:dtt(o.ts)}));
 tbl($('#s7'),sc('مدة التحضير','pr'),lw('pr',()=>true));tbl($('#s8'),sc('مدة المراجعة','rw'),lw('rw',d=>d.rw>0));tbl($('#s9'),sc('مدة التحضير','pr'),lw('pr',d=>d.pr>15));
 drawBr();
}
function t9(){
 const f=x=>x.toFixed(1),b0=$('#b9')?$('#b9').value:'',brs=[...new Set(D.map(d=>d.br))].sort(),sel=brs.includes(b0)?b0:'',R=D.filter(d=>!sel||d.br==sel),T=R.length,RA=ALLA.filter(a=>!sel||a.br==sel),TA=RA.reduce((s,a)=>s+a.n,0);R9=R;RA9=RA;
 const ha=Array(24).fill(0);RA.forEach(x=>ha[x.hr]+=x.n);const hv=ha.map((n,k)=>({k,n})).filter(o=>o.n>0);
 const H=hrData(R),act=H.filter(o=>o.n>0),el=act.filter(o=>o.n>=30),hl=o=>o?String(o.k).padStart(2,'0')+':00':'—',
  pk=[...hv].sort((a,b)=>b.n-a.n)[0],qt=[...hv].sort((a,b)=>a.n-b.n)[0],bq=[...el].sort((a,b)=>b.score-a.score)[0],wq=[...el].sort((a,b)=>a.score-b.score)[0];
 const sm=act.filter(o=>o.n<30),exW=wq?sm.filter(o=>o.score<wq.score):[],exB=bq?sm.filter(o=>o.score>bq.score):[],exN=a=>a.length?`<br><small>استُبعدت لقلة الأوردرات (أقل من 30): ${a.map(o=>hl(o)+' ('+o.n+' أوردر، ضعيف '+f(o.pw)+'%)').join('، ')}</small>`:'';
 const tt={};R.forEach(d=>{tt[d.type]=(tt[d.type]||0)+1});
 const dd=dayData(RA),dv=dd.days.map(d=>dd.m[d]||0);let imx=0,imn=0;dv.forEach((v,i)=>{if(v>dv[imx])imx=i;if(v<dv[imn])imn=i});
 const dinfo=dd.days.length?`فترة التحليل ${dd.days.length} يوم · متوسط الأوردرات اليومي ${f(TA/dd.days.length)} · أعلى يوم ${dts(dd.days[imx])} (${dv[imx].toLocaleString()}) · أقل يوم ${dts(dd.days[imn])} (${dv[imn].toLocaleString()})${dv.filter(v=>!v).length?' · أيام بدون أوردرات: '+dv.filter(v=>!v).length:''}`:'';
 const types=Object.keys(tt).sort((a,b)=>tt[b]-tt[a]),mx=tt[types[0]]||1,nm=ty=>esc(ty||'غير محدد'),cd=(b,s)=>`<div class="card"><b>${b}</b><span>${s}</span></div>`;
 $('#t9').innerHTML=`<p>الفرع: <select id="b9"><option value="">كل الفروع</option>${brs.map(b=>`<option${b==sel?' selected':''}>${esc(b)}</option>`).join('')}</select></p>
 <div class="box"><h2>عدد الأوردرات في كل ساعة (كل الأوردرات)</h2><div class="ch"><canvas id="cv3"></canvas></div></div>
 <div class="box"><h2>توزيع الأوردرات على أيام الفترة (كل الأوردرات)</h2><div class="ch"><canvas id="cv5"></canvas></div><p class="sum">${dinfo}</p></div>
 <h1>نسبة كل نوع من إجمالي الأوردرات</h1><div class="tc">${types.map(ty=>`<div class="tcd"><span class="t">${nm(ty)}</span><b>${f(tt[ty]/T*100)}%</b><i><u style="width:${tt[ty]/mx*100}%"></u></i><small>${tt[ty].toLocaleString()} أوردر من ${T.toLocaleString()}</small></div>`).join('')}</div>
 <h1>تحليلات إضافية</h1><div class="cards">${cd(hl(pk),pk?`ساعة الذروة (${pk.n.toLocaleString()} أوردر، كل الأوردرات)`:'ساعة الذروة')}${cd(hl(qt),qt?`أهدأ ساعة (${qt.n.toLocaleString()} أوردر)`:'أهدأ ساعة')}${cd(hl(bq),bq?`أفضل ساعة أداء (ممتاز ${f(bq.pe)}% · ${bq.n.toLocaleString()} أوردر محلل)${exN(exB)}`:'أفضل ساعة أداء')}${cd(hl(wq),wq?`أضعف ساعة أداء (ضعيف ${f(wq.pw)}% · ${wq.n.toLocaleString()} أوردر محلل)${exN(exW)}`:'أضعف ساعة أداء')}</div>
 <div class="box"><h2>نسبة الممتاز والجيد والضعيف في كل ساعة</h2><div class="ch"><canvas id="cv4"></canvas></div></div>
 <div class="box"><h2>الأداء حسب نوع الأوردر</h2><div class="scr" id="tyt"></div></div>
 <div class="box"><h2>الأداء حسب الشيفت</h2><div class="scr" id="sht"></div></div>`;
 $('#b9').onchange=t9;
 const cols=t=>[{k:'ty',t},{k:'n',t:'عدد الأوردرات'},{k:'sh',t:'النسبة من الأوردرات',f:pc},...P,{k:'ap',t:'متوسط التحضير',f:fmt},{k:'ar',t:'متوسط المراجعة',f:fmt}],mp=o=>({ty:o.k||'غير محدد',n:o.n,sh:o.n/T*100,pe:o.pe,pg:o.pg,pw:o.pw,ap:o.ap,ar:o.ar});
 tbl($('#tyt'),cols('النوع'),agg(R,d=>d.type).map(mp),'n');
 tbl($('#sht'),cols('الشيفت'),agg(R,d=>SH[d.sh]).map(mp),'n');
 drawHr();
}
let chart2;
const VL2={id:'vl2',afterDatasetsDraw(ch){const c=ch.ctx,ds=ch.data.datasets[0].data,t=ds.reduce((a,b)=>a+b,0);ch.getDatasetMeta(0).data.forEach((b,j)=>{c.save();c.fillStyle=css('--tx');c.font='11px Tahoma';c.textAlign='left';c.textBaseline='middle';c.fillText(ds[j].toLocaleString()+' ('+(ds[j]/t*100).toFixed(1)+'%)',b.x+6,b.y);c.restore()})}};
function drawVol(){
 if(!D.length)return;
 const a=agg(D,d=>d.br).sort((x,y)=>y.n-x.n);
 $('#vw').style.height=(a.length*30+60)+'px';
 if(chart2)chart2.destroy();
 chart2=new Chart($('#cv2'),{type:'bar',plugins:[VL2],data:{labels:a.map(o=>o.k),datasets:[{label:'عدد الأوردرات',data:a.map(o=>o.n),backgroundColor:css('--pr')}]},options:{animation:false,indexAxis:'y',responsive:true,maintainAspectRatio:false,layout:{padding:{right:120}},scales:{x:{grid:{color:css('--bd')},title:{display:true,text:'عدد الأوردرات'}},y:{grid:{display:false}}},plugins:{legend:{display:false}}}});
}
const VL={id:'vl',afterDatasetsDraw(ch){const c=ch.ctx,rot=ch.data.labels.length*ch.data.datasets.length>30;
 ch.data.datasets.forEach((d,i)=>ch.getDatasetMeta(i).data.forEach((b,j)=>{c.save();c.fillStyle=css('--tx');c.font='11px Tahoma';c.translate(b.x,b.y-4);if(rot){c.rotate(-Math.PI/2);c.textAlign='left';c.textBaseline='middle'}else c.textAlign='center';c.fillText(d.data[j]+'%',0,0);c.restore()}))}};
function drawChart(){
 if(!D.length)return;
 let a=agg(D,d=>d.br),sel=['e','g','w'].filter(k=>$('#c_'+k).checked);if(!sel.length)sel=['e','g','w'];
 a.sort((x,y)=>y['p'+sel[0]]-x['p'+sel[0]]);
 const ds=[['e','ممتاز','--e'],['g','جيد','--g'],['w','ضعيف','--w']].filter(x=>sel.includes(x[0])).map(x=>({label:x[1],data:a.map(o=>+o['p'+x[0]].toFixed(1)),backgroundColor:css(x[2])}));
 if(chart)chart.destroy();
 Chart.defaults.font.family='Tahoma,Arial';Chart.defaults.color=css('--mu');
 chart=new Chart($('#cv'),{plugins:[VL],type:'bar',data:{labels:a.map(o=>o.k),datasets:ds},options:{animation:false,layout:{padding:{top:36}},responsive:true,maintainAspectRatio:false,scales:{y:{max:100,title:{display:true,text:'النسبة %'},grid:{color:css('--bd')}},x:{grid:{display:false}}},plugins:{tooltip:{rtl:true,callbacks:{label:i=>`${i.dataset.label}: ${i.raw}%`}}}}});
}
['e','g','w'].forEach(k=>$('#c_'+k).onchange=drawChart);

function t3(){
 const b=$('#b3').value,r=D.filter(d=>!b||d.br==b);
 const cols=k=>[{k:'i',t:'#'},{k:'br',t:'الفرع'},{k:'pn',t:'رقم المحضر'},{k:'ord',t:'رقم الأوردر'},{k:'type',t:'النوع'},{k:k,t:k=='pr'?'مدة التحضير':'مدة المراجعة',f:fmt}];
 const tp=k=>[...r].sort((x,y)=>y[k]-x[k]).slice(0,15).map((o,i)=>({...o,i:i+1}));
 tbl($('#tp'),cols('pr'),tp('pr'));tbl($('#tr'),cols('rw'),tp('rw'));
}
function t4(){
 const b=$('#b4').value,brs=b?[b]:[...new Set(D.map(d=>d.br))].sort(),a=agg(D,d=>d.br+'|'+SH[d.sh]),rows=[];
 brs.forEach(br=>SH.forEach(s=>{const o=a.find(x=>x.k==br+'|'+s)||{pe:0,pg:0,pw:0,n:0};rows.push({br,s,pe:o.pe,pg:o.pg,pw:o.pw,n:o.n,ap:o.ap||0,ar:o.ar||0})}));
 tbl($('#ts'),[{k:'br',t:'الفرع'},{k:'s',t:'اسم الشيفت'},...P.map(p=>({...p,t:'نسبة '+p.t})),{k:'n',t:'عدد الأوردرات'},{k:'ap',t:'متوسط التحضير',f:fmt},{k:'ar',t:'متوسط المراجعة',f:fmt}],rows,'pe');
}
function t5(){
 const a=agg(D,d=>d.br).map(o=>({br:o.k,n:o.n,pe:o.pe,pg:o.pg,pw:o.pw,ap:o.ap,ar:o.ar,at:o.ap+o.ar})).sort((x,y)=>x.at-y.at);
 tbl($('#tm'),[{k:'br',t:'الفرع'},{k:'n',t:'عدد الأوردرات'},...P,{k:'ap',t:'متوسط وقت التحضير',f:fmt},{k:'ar',t:'متوسط وقت المراجعة',f:fmt},{k:'at',t:'متوسط التحضير + المراجعة',f:fmt}],a);
}
let G6=[1,1,1];
function t6(){
 const brs=[...new Set(D.map(d=>d.br))].sort(),s0=$('#b6')?$('#b6').value:'',sel=brs.includes(s0)?s0:'';
 const a=agg(D.filter(d=>!sel||d.br==sel),d=>d.br+'|'+d.pn).map(o=>{const[b,p]=o.k.split('|');return{b,p:isNaN(+p)?p:+p,n:o.n,pe:o.pe,pg:o.pg,pw:o.pw,ap:o.ap,ar:o.ar,at:o.ap+o.ar,e:o.e,g:o.g,w:o.w}}).sort((x,y)=>y.n-x.n||y.pe-x.pe);
 const sz=Math.ceil(a.length/3),parts=[a.slice(0,sz),a.slice(sz,2*sz),a.slice(2*sz)].filter(x=>x.length),nm=parts.length==3?['الأكثر أوردرات','متوسطو الأوردرات','الأقل أوردرات']:parts.length==2?['الأكثر أوردرات','الأقل أوردرات']:['الأكثر أوردرات'];
 const on=parts.map((g,i)=>G6[i]!==0);if(!on.some(Boolean))on.fill(true);
 const rows=parts.flatMap((g,i)=>on[i]?g.map(o=>({...o,fq:nm[i]})):[]);
 $('#t5').innerHTML='<p>الفرع: <select id="b6"><option value="">كل الفروع</option>'+brs.map(b=>`<option${b==sel?' selected':''}>${esc(b)}</option>`).join('')+'</select></p>'+
  `<div class="tgl">${parts.map((g,i)=>`<button data-i="${i}" class="${on[i]?'on':''}">${nm[i]} (${g.length} محضر · ${g[g.length-1].n.toLocaleString()}–${g[0].n.toLocaleString()} أوردر)</button>`).join('')}</div>`+
  `<div class="box"><h2>مقارنة المحضرين <span class="note">(${rows.length} محضر)</span></h2><div class="scr" id="tpr"></div><p class="note">المحضرون مرتبون بعدد الأوردرات ومقسّمون إلى 3 فئات متساوية تقريبًا. اضغط على فئة لإظهارها أو إخفائها (الكل معًا أو فئة واحدة)، والجدول مرتب بنسبة الممتاز تنازليًا ويمكن ترتيب أي عمود. الأوردرات الصحيحة فقط، والمحضر مميّز برقمه + فرعه.</p></div>`;
 $('#b6').onchange=t6;
 $('#t5').querySelector('.tgl').onclick=e=>{const i=e.target.dataset.i;if(i==null)return;if(on[i]&&on.filter(Boolean).length==1)return;G6[i]=on[i]?0:1;t6()};
 tbl($('#tpr'),[{k:'fq',t:'الفئة'},{k:'b',t:'الفرع'},{k:'p',t:'رقم المحضر'},{k:'n',t:'عدد الأوردرات'},...P,{k:'ap',t:'متوسط التحضير',f:fmt},{k:'ar',t:'متوسط المراجعة',f:fmt},{k:'at',t:'متوسط التحضير + المراجعة',f:fmt},{k:'e',t:'ممتاز (عدد)',c:'ce'},{k:'g',t:'جيد (عدد)',c:'cg'},{k:'w',t:'ضعيف (عدد)',c:'cw'}],rows,'pe');
}
function per(){
 const ds=[...new Set(D.map(d=>d.dy))].sort((a,b)=>a-b),segs=[],gaps=[];
 ds.forEach((d,i)=>{if(i&&d-ds[i-1]==1)segs[segs.length-1].b=d;else{if(i)gaps.push({a:ds[i-1]+1,b:d-1});segs.push({a:d,b:d})}});
 segs.forEach(s=>s.n=s.b-s.a+1);gaps.forEach(g=>g.n=g.b-g.a+1);
 const on=FILES.filter(f=>f.on&&f.days.length),ov=[];
 for(let i=0;i<on.length;i++)for(let j=i+1;j<on.length;j++){const a=Math.max(on[i].days[0],on[j].days[0]),b=Math.min(on[i].days[on[i].days.length-1],on[j].days[on[j].days.length-1]);if(a<=b)ov.push({a,b,x:on[i].name,y:on[j].name})}
 return{segs,gaps,ov}}
function perBox(){
 const r=per(),rg=(a,b)=>a==b?dts(a):`من ${dts(a)} إلى ${dts(b)}`;
 return `<div class="box"><h2>الفترات المحللة</h2><ul>${r.segs.map(s=>`<li>${rg(s.a,s.b)} <span class="note">(${s.n} يوم)</span></li>`).join('')}</ul>${r.gaps.length?`<p class="cw"><b>تنبيه: الفترات غير متصلة.</b> أيام بدون أي أوردر: ${r.gaps.map(g=>rg(g.a,g.b)+' ('+g.n+' يوم)').join('، ')}. النتائج الكلية تجمع الفترات المنفصلة معًا.</p>`:'<p class="ce">الفترة متصلة (كل أيامها فيها أوردرات).</p>'}${r.ov.length?`<p class="cg">تنبيه: تداخل في الفترة بين ملفات: ${r.ov.map(o=>`${esc(o.x)} و${esc(o.y)} (${rg(o.a,o.b)})`).join('، ')}. تم حذف الأوردرات المكررة حسب المسلسل.</p>`:''}</div>`}
function recs(){
 const T=agg(D,()=>1)[0],ov={pe:T.pe,pw:T.pw,ap:T.ap,ar:T.ar,sc:T.score},f=x=>x.toFixed(1),EC={};
 D.forEach(d=>{if(d.type=='خطأ_تحضير')EC[d.br]=(EC[d.br]||0)+1});const eov=Object.values(EC).reduce((a,b)=>a+b,0)/D.length*100;
 const pst=agg(D,d=>d.br+'|'+d.pn).filter(o=>o.n>=20),sst=agg(D,d=>d.br+'|'+SH[d.sh]).filter(o=>o.n>=30);
 return agg(D,d=>d.br).map(o=>{
  const it=[],ps=pst.filter(p=>p.k.startsWith(o.k+'|')).map(p=>({...p,id:p.k.split('|')[1]})),ss=sst.filter(s=>s.k.startsWith(o.k+'|')).map(s=>({...s,nm:s.k.split('|')[1]}));
  const lvl=o.score>=ov.sc+3?'أعلى من المتوسط':o.score<=ov.sc-3?'يحتاج تحسين':'قريب من المتوسط',dpw=o.pw-ov.pw;
  if(dpw>=3)it.push(`نسبة الأوردرات الضعيفة (${f(o.pw)}%) أعلى من المتوسط العام بحوالي ${f(dpw)} نقطة. ابدأ بمراجعة الأوردرات التي تتجاوز 9 دقائق وحدّد أسبابها (نقص أصناف، ازدحام، تأخر المراجعة).`);
  if(o.ap>ov.ap*1.15)it.push(`متوسط وقت التحضير (${fmt(o.ap)}) أعلى من المتوسط العام (${fmt(ov.ap)}). راجع ترتيب الأرفف وقرّب الأصناف الأكثر طلبًا من منطقة التحضير، وتأكد من توفر الأصناف الشائعة.`);
  if(o.ar>ov.ar*1.15&&o.ar>20)it.push(`متوسط وقت المراجعة (${fmt(o.ar)}) أعلى من المتوسط العام (${fmt(ov.ar)}). زوّد عدد المراجعين وقت الذروة، وتجنّب تراكم الأوردرات في انتظار المراجعة.`);
  const ws=ss.filter(s=>s.pw>=ov.pw+3).sort((a,b)=>b.pw-a.pw)[0];
  if(ws)it.push(`شيفت ${ws.nm} هو الأضعف (ضعيف ${f(ws.pw)}%). أعد توزيع العمالة أو أضف دعمًا في هذا الشيفت، وراجع مستوى الازدحام فيه.`);
  const wp=ps.filter(p=>p.pw>=Math.max(15,ov.pw*1.5)).sort((a,b)=>b.pw-a.pw).slice(0,3);
  if(wp.length)it.push(`تابع وأعد تدريب المحضرين: ${wp.map(p=>`رقم ${p.id} (ضعيف ${f(p.pw)}%)`).join('، ')}.`);
  const bp=ps.filter(p=>p.pe>=ov.pe).sort((a,b)=>b.pe-a.pe).slice(0,2);
  if(bp.length&&o.pe>=ov.pe)it.push(`استفد من خبرة المحضرين ${bp.map(p=>`رقم ${p.id} (ممتاز ${f(p.pe)}%)`).join(' و')} في تدريب زملائهم ونقل أسلوب عملهم.`);
  const ec=EC[o.k]||0,e=ec/o.n*100;
  if(o.n>=100&&eov>0){
   if(e>=eov*1.5)it.push(`نسبة أخطاء التحضير (${f(e)}% — ${ec} خطأ) أعلى من المتوسط العام (${f(eov)}%) بمرة ونصف أو أكثر. راجع أسباب الأخطاء، وفعّل مراجعة الأوردر قبل التسليم، ودرّب المحضرين الأكثر أخطاءً، وانتبه للأصناف المتشابهة.`);
   else if(e<=eov*.5)it.push(`نسبة أخطاء التحضير (${f(e)}% — ${ec} خطأ) أقل من نصف المتوسط العام (${f(eov)}%). هذا لا يعني بالضرورة جودة أعلى، فقد يدل على تهاون في تسجيل الأخطاء. اطلب من المسؤول مراجعة عينة من الأوردرات والتأكد من تسجيل كل خطأ.`)}
  if(lvl=='أعلى من المتوسط')it.push('الأداء أعلى من المتوسط العام. حافظ على أسلوب العمل الحالي وتابع الأرقام بشكل دوري.');
  if(!it.length)it.push('لا توجد نقاط ضعف بارزة مقارنة بالمتوسط العام. ركّز على رفع نسبة الممتاز بتقليل زمن التحضير والمراجعة.');
  if(o.n<100)it.push(`عدد الأوردرات المحللة قليل (${o.n}) فالنتائج تقريبية. يُفضّل مراجعة بيانات أكبر قبل اتخاذ قرارات.`);
  return{br:o.k,n:o.n,lvl,score:o.score,items:it,sum:`ممتاز ${f(o.pe)}% · جيد ${f(o.pg)}% · ضعيف ${f(o.pw)}% | متوسط التحضير ${fmt(o.ap)} · المراجعة ${fmt(o.ar)} (المتوسط العام: ممتاز ${f(ov.pe)}% · ضعيف ${f(ov.pw)}%) | أخطاء التحضير ${f(e)}% (المتوسط العام ${f(eov)}%)`}});
}
function t7(){
 const R=recs().sort((a,b)=>a.score-b.score),brs=R.map(r=>r.br).sort(),s0=$('#b7')?$('#b7').value:'',sel=brs.includes(s0)?s0:'',cls={'أعلى من المتوسط':'ce','يحتاج تحسين':'cw','قريب من المتوسط':'cg'};
 $('#t7').innerHTML='<h1>التوصيات</h1><p>الفرع: <select id="b7"><option value="">كل الفروع</option>'+brs.map(b=>`<option${b==sel?' selected':''}>${esc(b)}</option>`).join('')+'</select></p><p class="note">معنى التقييم: <b class="ce">أعلى من المتوسط</b> = درجة الفرع (ممتاز % + جيد % ÷ 2) أعلى من المتوسط العام بـ3 نقاط أو أكثر · <b class="cg">قريب من المتوسط</b> = الفرق عن المتوسط العام أقل من 3 نقاط زيادة أو نقصانًا · <b class="cw">يحتاج تحسين</b> = أقل من المتوسط العام بـ3 نقاط أو أكثر.</p>'+
  R.filter(r=>!sel||r.br==sel).map(r=>`<div class="box"><h2>${esc(r.br)} <span class="${cls[r.lvl]}">· ${r.lvl}</span> <span class="note">(${r.n.toLocaleString()} أوردر)</span></h2><p class="sum">${r.sum}</p><ul>${r.items.map(t=>`<li>${t}</li>`).join('')}</ul></div>`).join('')+
  '<p class="note">التوصيات مولّدة تلقائيًا من البيانات بمقارنة كل فرع بالمتوسط العام (الأوردرات الصحيحة فقط)، وهي استرشادية. الفروع مرتبة من الأحوج للتحسين.</p>';
 $('#b7').onchange=t7;
}
$('#b3').onchange=t3;$('#b4').onchange=t4;

let RNG={a:null,b:null},BND={lo:0,hi:0};
const iso=s=>new Date(Math.round((s-25569)*864e5)).toISOString().slice(0,10),fromIso=v=>v?Math.round(Date.parse(v+'T00:00:00Z')/864e5+25569):null;
function setRange(){
 const ds=FILES.filter(f=>f.on).flatMap(f=>f.days);if(!ds.length){$('#rg').hidden=true;return}
 const lo=Math.min(...ds),hi=Math.max(...ds);BND={lo,hi};
 if(RNG.a!=null&&(RNG.a<lo||RNG.a>hi))RNG.a=null;if(RNG.b!=null&&(RNG.b<lo||RNG.b>hi))RNG.b=null;
 const d1=$('#d1'),d2=$('#d2');d1.min=d2.min=iso(lo);d1.max=d2.max=iso(hi);d1.value=iso(RNG.a??lo);d2.value=iso(RNG.b??hi);$('#rg').hidden=false}
function rgInfo(){const a=RNG.a!=null,b=RNG.b!=null;$('#rgs').textContent=a||b?`التحليل ${a?'من '+dts(RNG.a):''} ${b?'إلى '+dts(RNG.b):''} — تم استبعاد ${X.ex.date.toLocaleString()} أوردر خارج الفترة`:'  يشمل كل فترة الملفات'}
function onRg(){const a=fromIso($('#d1').value),b=fromIso($('#d2').value);
 if(a!=null&&b!=null&&a>b){$('#rgs').textContent='تاريخ البداية بعد تاريخ النهاية';return}
 RNG={a:a==BND.lo?null:a,b:b==BND.hi?null:b};analyze()}
$('#d1').onchange=onRg;$('#d2').onchange=onRg;$('#dr').onclick=()=>{RNG={a:null,b:null};analyze()};
function renderFiles(){$('#fl').innerHTML=FILES.map((f,i)=>f.snap?`<div class="fr"><label>📎 ${esc(f.name)}</label><span class="note">${f.n.toLocaleString()} أوردر · ${f.days.length?dts(f.days[0])+' إلى '+dts(f.days[f.days.length-1]):'بدون تاريخ'}</span></div>`:`<div class="fr"><label><input type="checkbox" data-i="${i}" ${f.on?'checked':''}> ${esc(f.name)}</label><span class="note">${f.rows.length.toLocaleString()} أوردر · ${f.days.length?dts(f.days[0])+' إلى '+dts(f.days[f.days.length-1]):'بدون تاريخ'}</span><button data-x="${i}">✕ حذف</button></div>`).join('')}
$('#fl').onchange=e=>{const i=e.target.dataset.i;if(i!=null){FILES[i].on=e.target.checked;analyze()}};
$('#fl').onclick=e=>{const i=e.target.dataset.x;if(i!=null){FILES.splice(i,1);analyze()}};
function clearAll(){D=[];SCOPE=null;DF=[];SF=[];AF=[];['#t1','#t5','#t7','#t9','#t10','#t11','#t14'].forEach(s=>$(s).innerHTML='<div class="note">ارفع شيت للبدء</div>');$('#tm').innerHTML='';['#b3','#b4'].forEach(s=>$(s).innerHTML='<option value="">كل الفروع</option>');
 t3();t4();if(chart){chart.destroy();chart=null}if(chart2){chart2.destroy();chart2=null}Object.values(CH).forEach(c=>c.destroy());for(const k in CH)delete CH[k];$('#ex').hidden=true;$('#rg').hidden=true;$('#home').hidden=true;$('#app').hidden=true;$('#side').hidden=true;$('#st').textContent=FILES.length?'كل الملفات مستبعدة من التحليل':'لم يتم رفع أي ملف بعد'}

const msg=t=>$('#exs').textContent=t;
async function save(name,data){const dl=window.claude?await claude.use('downloads'):null;if(!dl){const bl=new Blob([data]),a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=name;document.body.appendChild(a);a.click();a.remove();msg('تم تنزيل الملف');return}
 try{await dl.save({filename:name,data});msg('تم الحفظ')}catch(e){msg(e&&e.code=='declined'?'تم إلغاء الحفظ':'تعذّر الحفظ ('+(e&&e.code||'')+')')}}
function xlsDlg(){
 const it=[['الفروع','الفروع'],['الشيفتات','الشيفتات'],['المحضرين','المحضرين'],['الأوردرات المحللة','الأوردرات المحللة (كل أوردر بتقييمه، ثقيلة مع الملفات الكبيرة)'],['التوصيات','التوصيات'],['الأوردرات حسب الساعة','الأوردرات حسب الساعة'],...(SUS.length?[['مراجعة التلاعبات','مراجعة التلاعبات (الأوردرات غير المعتادة)']]:[]),...(CMPR.length?[['مقارنة فترتين','مقارنة فترتين (الفروع)']]:[]),['الفترات','الفترات'],['المستبعد','المستبعد']],ov=document.createElement('div');
 ov.style.cssText='position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px';
 ov.innerHTML=`<div class="dg" style="background:var(--card);color:var(--tx);border-radius:14px;max-width:520px;width:100%;max-height:85vh;display:flex;flex-direction:column"><div style="padding:14px 18px;border-bottom:1px solid var(--bd)"><b>اختر الأوراق المراد تصديرها في Excel</b><div style="margin-top:8px"><button data-a="all">تحديد الكل</button> <button data-a="none">إلغاء الكل</button></div></div>
 <div style="overflow:auto;padding:10px 18px">${it.map(([n,l])=>`<label><input type="checkbox" data-n="${n}" ${n=='الأوردرات المحللة'&&D.length>100000?'':'checked'}> ${l}</label>`).join('')}</div>
 <div style="padding:12px 18px;border-top:1px solid var(--bd)"><button class="pgo" data-a="go">إنشاء Excel</button> <button data-a="x">إلغاء</button></div></div>`;
 document.body.appendChild(ov);
 ov.onclick=e=>{const a=e.target.dataset.a;if(!a)return;const ch=[...ov.querySelectorAll('input')];
  if(a=='all'||a=='none')ch.forEach(x=>x.checked=a=='all');else if(a=='x')ov.remove();
  else{const s=new Set(ch.filter(x=>x.checked).map(x=>x.dataset.n));if(!s.size){msg('اختر ورقة واحدة على الأقل');return}ov.remove();exX(s)}}}
function exX(sel){
 const wb=XLSX.utils.book_new(),r1=x=>+x.toFixed(1),ad=(n,rows)=>{if(!sel||sel.has(n))XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),n)};
 const base=o=>({'عدد الأوردرات':o.n,'ممتاز %':r1(o.pe),'جيد %':r1(o.pg),'ضعيف %':r1(o.pw),'متوسط التحضير':fmt(o.ap),'متوسط المراجعة':fmt(o.ar),'متوسط التحضير + المراجعة':fmt(o.ap+o.ar)});
 ad('الفروع',agg(D,d=>d.br).map(o=>({'الفرع':o.k,...base(o)})));
 ad('الشيفتات',agg(D,d=>d.br+'|'+SH[d.sh]).map(o=>{const[b,s]=o.k.split('|');return{'الفرع':b,'الشيفت':s,...base(o)}}));
 ad('المحضرين',agg(D,d=>d.br+'|'+d.pn).map(o=>{const[b,p]=o.k.split('|');return{'الفرع':b,'رقم المحضر':p,...base(o),'ممتاز (عدد)':o.e,'جيد (عدد)':o.g,'ضعيف (عدد)':o.w}}));
 if(!sel||sel.has('الأوردرات المحللة'))ad('الأوردرات المحللة',D.map(d=>({'الفرع':d.br,'رقم المحضر':d.pn,'رقم الأوردر':d.ord,'النوع':d.type,'الشيفت':SH[d.sh],'مدة التحضير':fmt(d.pr),'مدة المراجعة':fmt(d.rw),'الإجمالي':fmt(d.pr+d.rw),'التقييم':cl(d.c)})));
 ad('التوصيات',recs().flatMap(r=>r.items.map(t=>({'الفرع':r.br,'التقييم':r.lvl,'التوصية':t}))));
 ad('الأوردرات حسب الساعة',hrData().map(o=>({'الساعة':String(o.k).padStart(2,'0')+':00','كل الأوردرات':ALLA.filter(a=>a.hr==o.k).reduce((s,a)=>s+a.n,0),'عدد الأوردرات المحللة':o.n,'ممتاز %':r1(o.pe||0),'جيد %':r1(o.pg||0),'ضعيف %':r1(o.pw||0)})));
 if(CMPR.length)ad('مقارنة فترتين',CMPR.map(r=>({'الفرع':r.br,'أوردرات أ':r.na,'أوردرات ب':r.nb,'ممتاز % أ':r.pea==null?'':+r.pea.toFixed(1),'ممتاز % ب':r.peb==null?'':+r.peb.toFixed(1),'فرق الممتاز (نقطة)':r.dpe==null?'':+r.dpe.toFixed(1),'تحضير+مراجعة أ':r.ata==null?'':fmt(r.ata),'تحضير+مراجعة ب':r.atb==null?'':fmt(r.atb),'الحالة':r.st})));
 if(SUS.length)ad('مراجعة التلاعبات',SUS.map(d=>({'الفرع':d.br,'رقم المحضر':d.pn,'رقم الأوردر':d.ord,'النوع':d.type,'وقت البداية':dtt(d.ts),'مدة التحضير (ث)':Math.round(d.pr),'مدة المراجعة (ث)':Math.round(d.rw)})));
 {const r=per();ad('الفترات',[...r.segs.map(s=>({'النوع':'فترة محللة','من':dts(s.a),'إلى':dts(s.b),'عدد الأيام':s.n})),...r.gaps.map(g=>({'النوع':'فراغ بدون أوردرات','من':dts(g.a),'إلى':dts(g.b),'عدد الأيام':g.n}))])}
 const x=X.ex;ad('المستبعد',[['أنواع مستبعدة',x.type],['تحضير 15 ثانية أو أقل',x.short],['بدون نهاية تحضير',x.open],['خارج الفترة المحددة',x.date]].map(a=>({'السبب':a[0],'العدد':a[1]})));
 save('تحليل_المحضرين_'+fn()+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}));
}
const TABS=[['t1','النتيجة الكلية'],['t2','مقارنة الفروع'],['t3','أعلى 15 أوردر'],['t4','الشيفتات'],['t5','مقارنة المحضرين'],['t7','التوصيات'],['t9','تقارير متنوعة'],['t10','تحليلات الفرع الواحد'],['t11','مراجعة التلاعبات'],['t14','مقارنة فترتين'],['t8','شرح القواعد'],['t12','شرح سحبات الشيت'],['t13','تحليل الاستعجالات']];
function grp(id){
 const s=$('#'+id),bl=[];[...s.children].forEach(c=>c.classList.contains('two')?bl.push(...c.children):bl.push(c));
 if(id=='t7')return[{label:'توصيات الفروع',els:bl}];
 const G=[];let pend=[];
 bl.forEach((b,i)=>{
  const h2=b.querySelector('h2'),pv=bl[i-1],cs=b.classList.contains('cards')||b.classList.contains('tc');
  const lbl=h2?h2.textContent.trim():cs?(pv&&pv.tagName=='H1'?pv.textContent.trim():'المربعات الملخصة'):null;
  if(lbl){G.push({label:lbl,els:[...pend,b]});pend=[]}
  else if(b.tagName=='H1'||!G.length)pend.push(b);
  else if(i==bl.length-1&&b.tagName=='P')G.push({label:'ملاحظات',els:[b]});
  else G[G.length-1].els.push(b)});
 if(pend.length&&G.length)G[G.length-1].els.push(...pend);
 return G}
function pdfDlg(){
 const data=TABS.filter(t=>$('#'+t[0])).map(([id,nm])=>({id,nm,G:grp(id)})).filter(d=>d.G.length),ov=document.createElement('div');
 ov.style.cssText='position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px';
 ov.innerHTML=`<div class="dg" style="background:var(--card);color:var(--tx);border-radius:14px;max-width:560px;width:100%;max-height:85vh;display:flex;flex-direction:column"><div style="padding:14px 18px;border-bottom:1px solid var(--bd)"><b>اختر التقارير المراد طباعتها في PDF</b><div style="margin-top:8px"><button data-a="all">تحديد الكل</button> <button data-a="none">إلغاء الكل</button></div></div>
 <div style="overflow:auto;padding:10px 18px">${data.map((d,i)=>`<div style="margin-bottom:8px"><label><b><input type="checkbox" data-t="${i}" ${(d.id=='t8'||d.id=='t12'||d.id=='t13')?'':'checked'}> ${d.nm}</b></label><div class="pg">${d.G.map((g,j)=>`<label><input type="checkbox" data-t="${i}" data-g="${j}" ${(d.id=='t8'||d.id=='t12'||d.id=='t13')?'':'checked'}> ${esc(g.label)}</label>`).join('')}</div></div>`).join('')}</div>
 <div style="padding:12px 18px;border-top:1px solid var(--bd)"><button class="pgo" data-a="go">إنشاء PDF</button> <button data-a="x">إلغاء</button></div></div>`;
 document.body.appendChild(ov);
 const all=()=>[...ov.querySelectorAll('input')];
 ov.onchange=e=>{const t=e.target.dataset.t;if(e.target.dataset.g==null)all().filter(x=>x.dataset.t==t&&x.dataset.g!=null).forEach(x=>x.checked=e.target.checked);else{const k=all().filter(x=>x.dataset.t==t&&x.dataset.g!=null);all().find(x=>x.dataset.t==t&&x.dataset.g==null).checked=k.some(x=>x.checked)}};
 ov.onclick=e=>{const a=e.target.dataset.a;if(!a)return;
  if(a=='all'||a=='none')all().forEach(x=>x.checked=a=='all');
  else if(a=='x')ov.remove();
  else{const sel=data.map((d,i)=>({id:d.id,groups:d.G.filter((g,j)=>all().find(x=>x.dataset.t==i&&x.dataset.g==j).checked)})).filter(s=>s.groups.length);
   if(!sel.length){msg('اختر تقريرًا واحدًا على الأقل');return}
   ov.remove();exP2(sel)}}}
async function exP2(sel){
 const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;z-index:9999;background:var(--bg);display:flex;align-items:center;justify-content:center;font-size:20px;color:var(--pr)';ov.textContent='جاري تجهيز PDF ...';document.body.appendChild(ov);
 const cur=document.querySelector('section.on');scrollTo(0,0);let out=null;
 try{
  const {jsPDF}=window.jspdf,pdf=new jsPDF({unit:'pt',format:'a4',orientation:'landscape'}),W=pdf.internal.pageSize.getWidth(),H=pdf.internal.pageSize.getHeight(),M=20,w=W-2*M,mh=H-2*M;
  const bg=css('--bg'),rgb=[1,3,5].map(i=>parseInt(bg.slice(i,i+2),16));let first=true,y=M;
  const newPage=()=>{if(first)first=false;else pdf.addPage();pdf.setFillColor(...rgb);pdf.rect(0,0,W,H,'F');y=M};
  const shot=(el,ww)=>html2canvas(el,{scale:1.5,backgroundColor:bg,windowWidth:ww,ignoreElements:e=>e.classList&&e.classList.contains('pin')});
  const put=(c,px)=>{const k=Math.min(w/px,1.15);let iw=px*k,ih=c.height/1.5*k;if(ih>mh){iw*=mh/ih;ih=mh}if(y+ih>H-M&&y>M)newPage();pdf.addImage(c.toDataURL('image/jpeg',.92),'JPEG',M,y,iw,ih);y+=ih+8};
  const mk=b=>{const W2=Math.max(b.querySelector('table').scrollWidth,700)+32,wr=document.createElement('div');wr.style.cssText=`position:absolute;left:0;top:0;width:${W2}px;background:${bg}`;const cl=b.cloneNode(true);cl.style.margin='0';cl.querySelector('.scr').style.overflow='visible';wr.appendChild(cl);document.body.appendChild(wr);return{wr,cl,W2}};
  const tpart=async b=>{
   const m=mk(b),rs=[...m.cl.querySelector('tbody').children],r0=m.wr.getBoundingClientRect().top,top=rs[0].getBoundingClientRect().top-r0,hs=rs.map(r=>r.getBoundingClientRect().height),
    pad=m.wr.offsetHeight-(rs[rs.length-1].getBoundingClientRect().bottom-r0),k=Math.min(w/m.W2,1.15),cap=mh/k,cap1=(H-M-y)/k,g=[];
   m.wr.remove();
   let np=false,lim=cap1;if(top+pad+hs[0]>cap1){np=true;lim=cap}
   for(let i=0;i<rs.length;){let j=i,s=top+pad;while(j<rs.length&&(j==i||s+hs[j]<=lim)){s+=hs[j];j++}g.push([i,j]);i=j;lim=cap}
   const res=[];
   for(const[a,z]of g){const n=mk(b);[...n.cl.querySelector('tbody').children].forEach((r,i)=>{if(i<a||i>=z)r.remove()});
    res.push({c:await shot(n.wr,n.W2+60),px:n.W2});n.wr.remove()}
   res.np=np;return res};
  for(const {id,groups} of sel){
   const s=$('#'+id);document.querySelectorAll('section').forEach(x=>x.classList.remove('on'));s.classList.add('on');if(id=='t2'){drawChart();drawVol()}if(id=='t9')drawHr();if(id=='t10')drawBr();if(id=='t14')drawCmp();
   await new Promise(r=>setTimeout(r,300));newPage();
   const bl=groups.flatMap(g=>g.els);
   for(const b of bl){if(!b.offsetHeight)continue;
    const ps=b.querySelector('.scr table')?await tpart(b):[{c:await shot(b),px:b.offsetWidth}];
    if(ps.np)newPage();ps.forEach(p=>put(p.c,p.px))}
  }
  out=pdf.output('arraybuffer');
 }catch(e){msg('تعذّر إنشاء PDF')}
 document.querySelectorAll('section').forEach(x=>x.classList.remove('on'));cur.classList.add('on');ov.remove();
 if(out)await save('تحليل_المحضرين_'+fn()+'.pdf',out);
}
$('#bx').onclick=xlsDlg;$('#bp').onclick=pdfDlg;$('#bs').onclick=exS;
async function exS(){
 if(!D.length)return;
 msg('جاري تجهيز النسخة ...');await new Promise(r=>setTimeout(r,30));
 const bl=[],bi={},tl=[],ti={};
 const rows=D.map(d=>[bi[d.br]??(bi[d.br]=bl.push(d.br)-1),d.pn,d.ord,ti[d.type]??(ti[d.type]=tl.push(d.type)-1),+d.pr.toFixed(1),+d.rw.toFixed(1),d.c,d.sh,d.hr,d.dy,d.ts]);
 const snap={v:1,at:Date.now(),br:bl,grp:GRP.map,scopeName:SN(),cmp:CMP,ty:tl,rows,sus:SUS.map(d=>[bi[d.br]??(bi[d.br]=bl.push(d.br)-1),d.pn,d.ord,ti[d.type]??(ti[d.type]=tl.push(d.type)-1),+d.pr.toFixed(1),+d.rw.toFixed(1),d.ts]),all:ALLA.map(a=>[bi[a.br]??(bi[a.br]=bl.push(a.br)-1),a.dy,a.hr,a.n]),ex:X.ex,total:X.total,rng:RNG,files:FILES.filter(f=>f.on).map(f=>({name:f.name,n:f.snap?f.n:f.rows.length,days:f.days}))};
 const c=document.documentElement.cloneNode(true),q=s=>c.querySelector(s);
 c.querySelectorAll('#snap').forEach(x=>x.remove());
 c.querySelectorAll('canvas').forEach(k=>{const n=document.createElement('canvas');n.id=k.id;k.replaceWith(n)});
 ['#t1','#t5','#t7','#t9','#t10','#t11','#t14'].forEach(s=>q(s).innerHTML='<div class="note">ارفع شيت للبدء</div>');
 ['#fl','#tm','#tp','#tr','#ts'].forEach(s=>{const e=q(s);if(e)e.innerHTML=''});
 ['#b3','#b4'].forEach(s=>q(s).innerHTML='<option value="">كل الفروع</option>');q('#home').hidden=true;q('#home').innerHTML='';q('#app').hidden=true;q('#sb').innerHTML='';q('#side').hidden=true;
 const sn=document.createElement('script');sn.id='snap';sn.type='application/json';sn.textContent=JSON.stringify(snap).replace(/</g,'\\u003c');
 q('body').prepend(sn);
 await save('تحليل_المحضرين_نسخة_'+fn()+'_'+new Date().toISOString().slice(0,10)+'.html',new Blob(['<!DOCTYPE html>\n'+c.outerHTML],{type:'text/html'}));
}
const TIPS=[["نسبة الممتاز والجيد والضعيف لكل فرع", "الأساس: كل أوردر يُصنَّف بمجموع مدة التحضير + مدة المراجعة (ممتاز ≤ 6 دقائق، جيد ≤ 9 دقائق، ضعيف أكثر من 9).\nالحساب: نسبة كل فئة = أوردرات الفئة ÷ الأوردرات المحللة للفرع × 100.\nالرسم: اختر الفئات من الخانات أسفل الرسم، ويترتب تنازليًا حسب أول فئة مختارة (ممتاز ثم جيد ثم ضعيف)."], ["ترتيب الفروع حسب حجم العمل", "الأساس: عدد الأوردرات المحللة لكل فرع (بعد الاستبعاد)، مرتبة من الأكبر للأصغر.\nالنسبة بجانب العمود = أوردرات الفرع ÷ إجمالي الأوردرات المحللة في النطاق المعروض."], ["مقارنة الفروع: متوسط", "المتوسط = مجموع المدد ÷ عدد الأوردرات المحللة للفرع، ويشمل متوسط التحضير والمراجعة ومجموعهما، مع نسب الممتاز والجيد والضعيف.\nالترتيب المبدئي من الأسرع للأبطأ حسب متوسط (التحضير + المراجعة)، ويمكنك ترتيب أي عمود."], ["أعلى 15 مدة", "الأساس: الأوردرات المحللة مرتبة تنازليًا بالمدة (تحضير أو مراجعة حسب الجدول)، ونعرض أبطأ 15 أوردر فقط.\nالنطاق: الفرع المختار من القائمة أو كل الفروع."], ["أداء الشيفتات", "الأساس: الشيفت يُحدد من وقت بداية الأوردر: صباحي 8ص–4م، ميديل 4م–12ص، نايت 12ص–8ص.\nالأعمدة: نسب الممتاز والجيد والضعيف، ومتوسطا التحضير والمراجعة، وعدد الأوردرات لكل شيفت في كل فرع. الترتيب المبدئي بنسبة الممتاز."], ["أفضل 5 محضرين", "الأساس: عدد الأوردرات الممتازة (تحضير + مراجعة ≤ 6 دقائق) لكل محضر، وعند التساوي يتقدم الأكثر أوردرات إجمالًا.\nالمحضر: يُميَّز برقمه + فرعه (نفس الرقم قد يتكرر في فروع مختلفة).\nملاحظة: الترتيب بالعدد لا بالنسبة، فالمحضر الأكثر شغلًا قد يتقدم. للنسبة راجع «أقل 5 محضرين أداءً» أو تبويب مقارنة المحضرين.\nالنطاق: الأوردرات المحللة في المعروض (كل الفروع أو المجموعة)."], ["أفضل 5", "الأساس: الدرجة = ممتاز % + (جيد % ÷ 2)، وكلما زادت تقدم الترتيب (وعند التساوي الأكثر أوردرات).\nالشرط: 30 أوردرًا محللًا على الأقل للفرع أو الشيفت، حتى لا تتحكم عينة صغيرة في الترتيب.\nالنطاق: المقارنة داخل النطاق المعروض (كل الفروع أو المجموعة المختارة). الشيفت يُحسب لكل فرع على حدة."], ["أقل 5 محضرين", "الأساس: أقل درجة (ممتاز % + جيد % ÷ 2) لكل محضر، وعند التساوي الأكثر أوردرات.\nالشرط: 30 أوردرًا محللًا على الأقل للمحضر. المحضر يُميَّز برقمه + فرعه.\nالنطاق: الأوردرات المحللة في المعروض."], ["أقل 5", "الأساس: أقل درجة (ممتاز % + جيد % ÷ 2)، وعند التساوي الأكثر أوردرات.\nالشرط: 30 أوردرًا محللًا على الأقل للفرع أو الشيفت.\nالنطاق: داخل النطاق المعروض."], ["أقل 15 أوردر في مدة التحضير", "الأساس: أقل مدة تحضير بين الأوردرات بعد الاستبعاد، وعند التساوي الأقدم أولًا.\nيشمل الأوردرات غير المعتادة (تحضير 15 ثانية أو أقل) لأنها محل المراجعة، فغالبًا تظهر هنا أوردرات بصفر ثانية."], ["أقل 15 أوردر في مدة المراجعة", "الأساس: أقل مدة مراجعة، للأوردرات التي لها مراجعة فقط (مدة أكبر من صفر)، لأن الصفر يعني أن الأوردر لم يُراجَع.\nيشمل الأوردرات غير المعتادة."], ["أقل 15 أوردر تحضيرًا", "الأساس: أقل 15 مدة تحضير بشرط أن تكون أكبر من 15 ثانية، أي الأوردرات القريبة من حد الاستبعاد (16 أو 17 ثانية مثلًا).\nالهدف: مراجعة الأوردرات التي تجاوزت الحد بقليل."], ["الأوردرات غير المعتادة", "الأوردر غير المعتاد: مدة تحضيره 15 ثانية أو أقل.\nالنسبة = الأوردرات غير المعتادة ÷ إجمالي أوردرات المحضر (أو الفرع) بما فيها غير المعتادة × 100.\nالترتيب المبدئي بعدد الأوردرات غير المعتادة."], ["عدد الأوردرات في كل ساعة", "الأساس: الساعة من وقت بداية الأوردر (00–23).\nيعدّ كل الأوردرات في فترة التحليل حتى المستبعدة من التقييم، ولا يحسب الأوردر الذي ليس له تاريخ بداية."], ["نسبة الممتاز والجيد والضعيف في كل ساعة", "الأساس: الأوردرات المحللة فقط، موزعة حسب ساعة بداية الأوردر.\nالنسبة = أوردرات الفئة في الساعة ÷ الأوردرات المحللة في نفس الساعة."], ["توزيع", "الأساس: عدد كل الأوردرات في كل يوم من فترة التحليل (من أول يوم لآخر يوم، أو الفترة التي حددتها).\nالأيام التي ليس فيها أوردرات تظهر بصفر، فتظهر الفراغات بين الملفات."], ["نسبة كل نوع", "الأساس: نسبة النوع = أوردرات النوع ÷ إجمالي الأوردرات المحللة × 100.\nالأنواع المستبعدة (ملاحظات وإلغاء_بسبب وإستعجال) لا تظهر."], ["تحليلات إضافية", "ساعة الذروة وأهدأ ساعة: من كل الأوردرات (عدد الأوردرات في الساعة).\nأفضل وأضعف ساعة أداء: بدرجة الأوردرات المحللة (ممتاز % + جيد % ÷ 2)، بشرط 30 أوردرًا على الأقل في الساعة. الساعات المستبعدة لقلة أوردراتها (ودرجتها أقل/أعلى) بتظهر تحت الكارت علشان تعرف ليه مدخلتش."], ["الأداء حسب", "الأساس: الأوردرات المحللة مقسمة حسب النوع أو الشيفت المذكور في العنوان.\nالأعمدة: العدد، والنسبة من الأوردرات، ونسب الممتاز والجيد والضعيف، ومتوسطا التحضير والمراجعة."], ["أداء المحضرين", "الأساس: كل محضر في الفرع المختار، مرتب مبدئيًا بنسبة الممتاز.\nالأعمدة: عدد الأوردرات، ونسب الفئات، ومتوسطا التحضير والمراجعة، وأعداد الأوردرات في كل فئة."], ["أبطأ 15", "الأساس: أبطأ 15 أوردرًا في مدة التحضير (أو المراجعة) في الفرع المختار بعد الاستبعاد، من الأبطأ للأسرع."], ["الفترات المحللة", "الأساس: الأيام التي فيها أوردرات محللة. الأيام المتتالية تُجمع في فترة واحدة، وأي يوم بلا أوردرات بين فترتين يُعتبر فراغًا ويظهر له تنبيه.\nيظهر تنبيه آخر لو تداخلت فترات ملفين."], ["توصيات الفرع", "توصيات مولّدة تلقائيًا من أرقام الفرع بالمقارنة بمتوسط النطاق المعروض (القواعد في تبويب شرح القواعد).\nالتقييم: درجة الفرع مقابل المتوسط بفارق ±3 نقاط."]];
TIPS.unshift(['الأيام:','عدد كل الأوردرات في كل يوم من الفترة، والفترتان متراصتان على اليوم 1 و2 و3... فتقارن فترتين من شهرين مختلفين مباشرة. الأيام غير المكتملة المستبعدة لا تظهر.'],['الساعات: متوسط','متوسط عدد كل الأوردرات في كل ساعة لليوم الواحد = أوردرات الساعة ÷ عدد أيام الفترة، فلا يتأثر بالفرق في عدد الأيام بين الفترتين.'],['الساعات: نسبة','نسبة الممتاز من الأوردرات المحللة في كل ساعة لكل فترة. الساعة بلا أوردرات محللة تُترك فارغة.'],['أكبر 5 تحسّنًا','الأساس: فرق نسبة الممتاز (فترة ب − فترة أ) بالنقاط، وتُعرض أعلى 5 فروق موجبة.\nالشرط: 30 أوردرًا محللًا على الأقل في كل فترة. المحضر مميز برقمه + فرعه، والشيفت لكل فرع على حدة.'],['أكبر 5 تراجعًا','الأساس: فرق نسبة الممتاز (فترة ب − فترة أ) بالنقاط، وتُعرض أكبر 5 فروق سالبة.\nالشرط: 30 أوردرًا محللًا على الأقل في كل فترة.']);
TIPS.push(['اختيار الفترتين','الأساس: حدد الفترة أ والفترة ب بتاريخ البداية، أو استخدم الأزرار الجاهزة (ملف مقابل ملف، نصف مقابل نصف، آخر 7 أيام مقابل اللي قبلها).\nالأيام غير المكتملة (أقل من 20% من متوسط الأيام) تُستبعد افتراضيًا حتى لا تشوه المتوسط اليومي.\nالمقارنة داخل المجموعة أو الفروع المعروضة.'],['مؤشرات الفترتين','كل مؤشر يعرض الفترة أ والفترة ب والفرق. الأخضر تحسن والأحمر تراجع حسب اتجاه المؤشر (ارتفاع الممتاز تحسن، وارتفاع الضعيف أو الأوقات أو الأخطاء تراجع). الأرقام العددية (الأوردرات) بدون لون.\nفرق النسب بالنقاط، وفرق الأوقات بالدقائق والثواني، وفرق الأعداد بالنسبة المئوية.\nكل الأوردرات تشمل المستبعد، والباقي من الأوردرات المحللة.'],['مقارنة الفروع بين الفترتين','أعمدة لكل فرع: الفترة أ (أزرق) والفترة ب (برتقالي) للمؤشر المختار، مرتبة تنازليًا حسب الفترة أ.'],['جدول مقارنة الفروع','الحالة: تحسّن أو تراجع لو فرق نسبة الممتاز 3 نقاط أو أكثر وفي كل فترة 30 أوردرًا محللًا على الأقل. عينة صغيرة لو أقل من 30 في أي فترة. غير موجود لو الفرع بلا أوردرات في إحدى الفترتين. وإلا ثابت.\nالترتيب المبدئي بفرق الممتاز تنازليًا.']);
const obs=new MutationObserver(()=>{clearTimeout(obs.t);obs.t=setTimeout(pinify,60)}),watch=()=>['#home','#app'].forEach(s=>obs.observe(document.querySelector(s),{childList:true,subtree:true}));
function mkPin(hd,text){const s=document.createElement('span');s.className='pin';s.tabIndex=0;s.setAttribute('data-tip',text);hd.appendChild(s)}
function pinify(){
 obs.disconnect();
 document.querySelectorAll('#home h1,#app section:not(#t8):not(#t12):not(#t13) h1,#app section:not(#t8):not(#t12):not(#t13) .box h2').forEach(hd=>{
  if(hd.querySelector('.pin'))return;
  const t=hd.textContent.replace(/\s+/g,' ').trim(),box=hd.closest('.box'),tips=[],rm=[];
  if(box)box.querySelectorAll(':scope > p.note').forEach(n=>{tips.push(n.textContent.trim());rm.push(n)});
  else{let n=hd.nextElementSibling;while(n&&n.matches('p.note')){tips.push(n.textContent.trim());rm.push(n);n=n.nextElementSibling}}
  const k=TIPS.find(x=>t.startsWith(x[0]));if(k)tips.unshift(k[1]);
  if(!tips.length)return;rm.forEach(n=>n.remove());mkPin(hd,tips.join('\n'))});
 const h0=document.querySelector('#cc > h1'),un=document.getElementById('upn');
 if(h0&&un&&!h0.querySelector('.pin')){mkPin(h0,un.textContent.trim());un.remove()}
 const h7=document.querySelector('#t7 > h1');
 if(h7&&!h7.querySelector('.pin')){const ns=[...document.querySelectorAll('#t7 > p.note')];if(ns.length){mkPin(h7,ns.map(n=>n.textContent.trim()).join('\n'));ns.forEach(n=>n.remove())}}
 watch()}
watch();pinify();
{const el=document.getElementById('snap');if(el){SNAP=JSON.parse(el.textContent);analyze()}}

