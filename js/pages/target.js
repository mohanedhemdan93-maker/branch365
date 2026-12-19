/* ===== Target: تحليل مبيعات الفروع والتارجت ===== */
(function(){'use strict';
const $=id=>document.getElementById('tg_'+id);
const f=n=>Math.round(n).toLocaleString('en-US'),p=n=>n.toFixed(1)+'%',M=n=>(n/1e6).toFixed(2)+'M',sg=n=>(n>=0?'+':'−')+f(Math.abs(n));
const sm=(a,k)=>a.reduce((s,x)=>s+(x[k]||0),0),sum=a=>a.reduce((s,v)=>s+v,0),cl=v=>v>=100?'ok':'bad',pc=(a,b)=>b?a/b*100:0,gp=(a,b)=>b?(a/b-1)*100:0;
const svp=v=>(v>=0?'+':'−')+Math.abs(v).toFixed(1)+'%',gcl=v=>`<span class="${v>=0?'ok':'bad'}">${svp(v)}</span>`;
const MN_=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const dim=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate(),mk=(y,m)=>y+'-'+String(m).padStart(2,'0');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const COLS=['D','E','F','G','K','N','R','T','U'],tv=(ws,a)=>{const z=ws[a];return z&&typeof z.v==='number'?z.v:null};

/* قراءة الشيت: كل ورقة = فرع، التاريخ في العمود A من الصف 4 */
function parse(wb){const out=[];let y,m;
wb.SheetNames.forEach(nm=>{const ws=wb.Sheets[nm],rows=[];
for(let r=4;r<=40;r++){const c=ws['A'+r];if(!c||typeof c.v!=='number'||c.v<40000)continue;
const dt=new Date(Math.round((c.v-25569)*864e5)),o={d:dt.getUTCDate()};
COLS.forEach(k=>{const z=ws[k+r];o[k]=z&&typeof z.v==='number'?Math.round(z.v*100)/100:0});
if(y===undefined){y=dt.getUTCFullYear();m=dt.getUTCMonth()+1}
if(o.R||o.U)rows.push(o)}
if(rows.length)out.push({n:esc(nm.trim()),r:rows,k35:tv(ws,'K35'),n35:tv(ws,'N35'),f35:tv(ws,'F35'),c35:(()=>{const q=['G35','E35','D35'].map(a=>tv(ws,a));return q.every(v=>v!=null)?q[0]+q[1]+q[2]:null})()})});
if(!out.length||!y)return null;
return{y,m,MD:dim(y,m),D:out}}

/* الحالة والتخزين على الجهاز */
let months={},grb={},dcfg={},cy=null,vw='',tab='a',ck='',gr=10,opF=1,opT=12,opB='',adjOpen=false;
try{dcfg=JSON.parse(localStorage.getItem('tg_dl')||'{}');gr=+localStorage.getItem('tg_gr')||10}catch(e){}
const KEEP=['n','r','k35','n35','f35','l35','o35','m35','p35','c35'];
function save(){try{const m={};Object.keys(months).forEach(k=>{const o=months[k];m[k]={y:o.y,m:o.m,MD:o.MD,file:o.file,adj:o.adj,mgr:o.mgr,D:o.D.map(b=>{const c={};KEEP.forEach(q=>c[q]=b[q]);return c})}});localStorage.setItem('tg_bm2',JSON.stringify({m,g:grb}))}catch(e){$('msg').textContent='تعذر حفظ البيانات على الجهاز (المساحة ممتلئة أو التخزين غير متاح)'}}
function load(){try{const s=JSON.parse(localStorage.getItem('tg_bm2')||'null');if(s&&s.m&&Object.keys(s.m).length){months=s.m;grb=s.g||{};$('msg').textContent='تم استرجاع البيانات المحفوظة على هذا الجهاز'}}catch(e){}}
let ca=0;function clearAll(){const b=$('clr');if(!ca){ca=1;b.textContent='اضغط مرة أخرى لتأكيد المسح';setTimeout(()=>{ca=0;b.textContent='مسح كل البيانات المحفوظة'},4000);return}ca=0;b.textContent='مسح كل البيانات المحفوظة';months={};grb={};cy=null;vw='';try{localStorage.removeItem('tg_bm2')}catch(e){}$('msg').textContent='تم مسح البيانات';go()}

const hasT=b=>sm(b.r,'T')>0,dl=n=>dcfg[n]!==false,ad=(o,n)=>(o.adj&&o.adj[n])||{g:0,n:0};
function setD(e){dcfg[esc(e.dataset.n)]=e.checked;try{localStorage.setItem('tg_dl',JSON.stringify(dcfg))}catch(x){};go()}
function setG(e){const n=esc(e.dataset.n);if(e.value==='')delete grb[n];else grb[n]=+e.value;save();go()}
function setA(e,k){const o=months[ck],n=esc(e.dataset.n);(o.adj=o.adj||{});(o.adj[n]=o.adj[n]||{g:0,n:0})[k]=+e.value||0;save();go()}
function del(k){delete months[k];save();go()}

/* ===== تبويب التحقيق ===== */
const calc=(mo,b)=>{const r=b.r,n=r.length,a=ad(mo,b.n),U=sm(r,'U')-a.g-a.n,T=sm(r,'T'),TM=r[0].T*mo.MD,proj=U/n*mo.MD;return{n:b.n,U,T,TM,days:n,ach:pc(U,T),proj,pj:pc(proj,TM),need:mo.MD>n?(TM-U)/(mo.MD-n):0,hit:r.filter(x=>x.U>=x.T).length}};
function agg(y){const r={months:[],br:{}};Object.keys(months).sort().map(k=>months[k]).filter(o=>o.y==y).forEach(o=>{let U=0,T=0,d=0;
o.D.filter(hasT).forEach(b=>{const c=calc(o,b),e=r.br[b.n]||(r.br[b.n]={U:0,T:0,d:0});U+=c.U;T+=c.T;d=Math.max(d,c.days);e.U+=c.U;e.T+=c.T;e.d+=c.days});
if(d)r.months.push({m:o.m,U,T,d,MD:o.MD})});
r.U=sm(r.months,'U');r.T=sm(r.months,'T');r.d=sm(r.months,'d');r.ach=pc(r.U,r.T);return r}
function periodSel(ms){return`<div class="ctl noprint">الفترة: <select onchange="TG.s('vw',this.value)"><option value="y"${vw=='y'?' selected':''}>كل الشهور المرفوعة</option>${ms.map(m=>`<option value="${m}"${vw==m?' selected':''}>${MN_[m-1]}</option>`).join('')}</select></div>`}
function achView(ms){const el=$('av'),sub=$('sub'),ctl=periodSel(ms);
if(vw=='y'){const a=agg(cy);sub.textContent='تحقيق عام '+cy;
el.innerHTML=ctl+`<section class="hero"><div><div class="mu">تحقيق عام ${cy} من التارجت (${a.months.length} شهر مرفوع)</div><div class="big ${cl(a.ach)}">${p(a.ach)}</div></div><div class="kp"><div><b>${f(a.U)}</b><span>إجمالي المبيعات</span></div><div><b>${f(a.T)}</b><span>التارجت لحد آخر يوم مسجل</span></div><div><b class="${cl(a.ach)}">${sg(a.U-a.T)}</b><span>الفرق عن التارجت</span></div></div></section>
<h2>الشهور</h2><div class="tw"><table><tr><th>الشهر</th><th>أيام مسجلة</th><th>المبيعات</th><th>التارجت</th><th>التحقيق</th></tr>${a.months.map(x=>`<tr><td><b>${MN_[x.m-1]}</b></td><td>${x.d} من ${x.MD}</td><td>${f(x.U)}</td><td>${f(x.T)}</td><td class="${cl(pc(x.U,x.T))}">${p(pc(x.U,x.T))}</td></tr>`).join('')}</table></div>
<h2>الفروع</h2><div class="tw"><table><tr><th>الفرع</th><th>المبيعات</th><th>التارجت</th><th>التحقيق</th><th>نصيبه من السلسلة</th></tr>${Object.keys(a.br).map(n=>{const e=a.br[n];return`<tr><td><b>${n}</b></td><td>${f(e.U)}</td><td>${f(e.T)}</td><td class="${cl(pc(e.U,e.T))}">${p(pc(e.U,e.T))}</td><td>${p(pc(e.U,a.U))}</td></tr>`}).join('')}</table></div>`;return}
const mo=months[mk(cy,+vw)];ck=mk(cy,+vw);const EX=mo.D.filter(b=>!hasT(b)).map(b=>b.n),B=mo.D.filter(hasT).map(b=>calc(mo,b));
if(!B.length){sub.textContent='';el.innerHTML=ctl+`<p class="mu">لا يوجد تارجت لأي فرع في ملف ${MN_[mo.m-1]}، فتم استبعاد الشهر كله.</p>`;return}
const MD=mo.MD,N=Math.max(...B.map(b=>b.days)),MNm=MN_[mo.m-1],C={U:sum(B.map(b=>b.U)),T:sum(B.map(b=>b.T)),TM:sum(B.map(b=>b.TM))};
C.ach=pc(C.U,C.T);C.avg=C.U/N;C.proj=C.avg*MD;C.pj=pc(C.proj,C.TM);C.need=MD>N?(C.TM-C.U)/(MD-N):0;
sub.textContent=`بيانات ${MNm} ${cy}: ${N} يوم من ${MD}، ${B.length} فروع`;
el.innerHTML=ctl+`<section class="hero"><div><div class="mu">تحقيق السلسلة من التارجت لحد ${N} ${MNm}</div><div class="big ${cl(C.ach)}">${p(C.ach)}</div>
<div class="trk"><div class="fil ${C.ach<100?'b':''}" style="width:${Math.min(C.ach,120)/1.2}%"></div><div class="mk" style="inset-inline-start:${100/1.2}%"></div></div>
<div class="mu">مبيعات ${f(C.U)} مقابل تارجت ${f(C.T)} (الخط = 100%)</div></div>
<div class="kp"><div><b class="${cl(C.ach)}">${sg(C.U-C.T)}</b><span>الفرق عن التارجت</span></div><div><b>${M(C.proj)}</b><span>المتوقع آخر الشهر (${p(C.pj)} من ${M(C.TM)})</span></div><div><b>${f(C.need)}</b><span>المطلوب يوميًا لباقي ${MD-N} يوم (المتوسط الحالي ${f(C.avg)})</span></div><div><b>${B.filter(b=>b.ach>=100).length} من ${B.length}</b><span>فروع فوق التارجت</span></div></div></section>
<h2>الفروع</h2><div class="tw"><table><tr><th>الفرع</th><th>المبيعات</th><th>التارجت لحد اليوم</th><th>التحقيق</th><th>المتوقع آخر الشهر</th><th>المطلوب يوميًا</th></tr>${B.map(b=>`<tr><td><b>${b.n}</b></td><td>${f(b.U)}</td><td>${f(b.T)}</td><td class="${cl(b.ach)}">${p(b.ach)}</td><td>${f(b.proj)} (${p(b.pj)})</td><td>${f(b.need)}</td></tr>`).join('')}<tr class="t"><td>الإجمالي</td><td>${f(C.U)}</td><td>${f(C.T)}</td><td>${p(C.ach)}</td><td>${f(C.proj)} (${p(C.pj)})</td><td>${f(C.need)}</td></tr></table></div>
<div class="ch">${B.map(b=>`<div class="br"><b>${b.n}</b><div class="trk"><div class="fil ${b.ach<100?'b':''}" style="width:${Math.min(b.ach,180)/1.8}%"></div><div class="mk" style="inset-inline-start:${100/1.8}%"></div></div><span class="${cl(b.ach)}">${p(b.ach)}</span></div>`).join('')}<div class="mu" style="font-size:.85rem">الخط الأسود = 100% من التارجت.</div></div>
${EX.length?`<div class="lg">فروع مستبعدة من هذا الشهر لعدم وجود تارجت في الملف: <b>${EX.join('، ')}</b></div>`:''}
<details class="noprint"${adjOpen?' open':''} ontoggle="TG.s('adjOpen',this.open,1)"><summary>تعديل مبيعات الفروع (عجز الجرد / بيع NET)</summary><div class="tw"><table><tr><th>الفرع</th><th>فرق عجز الجرد</th><th>بيع NET</th><th>المبيعات بعد الخصم</th></tr>${B.map(b=>{const a=ad(mo,b.n);return`<tr><td><b>${b.n}</b></td><td><input type="number" min="0" data-n="${b.n}" value="${a.g||''}" onchange="TG.setA(this,'g')"></td><td><input type="number" min="0" data-n="${b.n}" value="${a.n||''}" onchange="TG.setA(this,'n')"></td><td>${f(b.U)}</td></tr>`}).join('')}</table></div><div class="lg">الرقمان يتخصمان من مبيعات الفرع، فتقل نسبة التحقيق في الصفحة كلها.</div></details>`}

/* ===== تبويب البنك مقابل الدليفري ===== */
const COL=['var(--mu)','var(--ac)','var(--tl)','var(--wn)'];
function opsData(y){const r={};Object.keys(months).filter(k=>months[k].y==y).forEach(k=>{const o=months[k];o.D.filter(hasT).forEach(b=>{(r[b.n]=r[b.n]||{})[o.m]={bk:b.n35!=null?b.n35:sm(b.r,'N'),dv:b.k35!=null?b.k35:sm(b.r,'K'),gs:b.c35!=null?b.c35:sm(b.r,'G')+sm(b.r,'E')+sm(b.r,'D'),fs:b.f35!=null?b.f35:sm(b.r,'F'),d:b.r.length}})});return r}
const agb=(rec,S)=>{let bk=0,dv=0,d=0,gs=0,fs=0;S.forEach(m=>{const x=rec&&rec[m];if(x){bk+=x.bk;dv+=x.dv;d+=x.d;gs+=x.gs;fs+=x.fs}});return{bk,dv,d,gs,fs,bp:d?bk/d:0,dp:d?dv/d:0}};
function lchart(sers,ms,fm=f){const W=720,H=260,l=46,r=14,t=12,b=26,all=sers.flatMap(s=>s.v).filter(v=>v!=null),mx=Math.max(1,...all)*1.1,xx=i=>ms.length>1?l+(W-l-r)*i/(ms.length-1):(l+W-r)/2,y=v=>t+(H-t-b)*(1-v/mx);
let o=`<svg viewBox="0 0 ${W} ${H}" role="img">`;
for(let k=0;k<=4;k++){const v=mx*k/4;o+=`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${l-6}" y="${y(v)+4}" text-anchor="end" class="ax">${fm(v)}</text>`}
ms.forEach((m,i)=>o+=`<text x="${xx(i)}" y="${H-8}" text-anchor="middle" class="ax">${MN_[m-1]}</text>`);
sers.forEach(s=>{const pts=s.v.map((v,i)=>v==null?null:[xx(i),y(v)]).filter(Boolean);o+=`<polyline points="${pts.map(q=>q.join(',')).join(' ')}" fill="none" style="stroke:${s.col}" stroke-width="2.2"/>`;s.v.forEach((v,i)=>{if(v!=null)o+=`<circle cx="${xx(i)}" cy="${y(v)}" r="3.5" style="fill:${s.col}"><title>${s.name} ${MN_[ms[i]-1]}: ${fm(v)}</title></circle>`})});return o+'</svg>'}
const lgd=a=>`<div class="lgd">${a.map(s=>`<span><i style="background:${s.col}"></i>${s.name}</span>`).join('')}</div>`;
function opsView(){const A=opsData(cy),B=opsData(cy-1),el=$('ov'),mo=D0=>[...new Set(Object.values(D0).flatMap(o=>Object.keys(o).map(Number)))],hasB=Object.keys(B).length>0;
const sel=(id,v)=>`<select onchange="TG.s('${id}',+this.value)">${MN_.map((m,i)=>`<option value="${i+1}"${v==i+1?' selected':''}>${m}</option>`).join('')}</select>`;
const rng=m=>m>=opF&&m<=opT,inR=mo(A).filter(rng).sort((a,b)=>a-b),cm=inR.filter(m=>Object.values(B).some(o=>o[m])),hasC=cm.length>0,S=hasC?cm:inR;
const ctl=`<div class="ctl noprint">الفترة: من ${sel('opF',opF)} إلى ${sel('opT',opT)} &nbsp; الفرع (للرسم الشهري): <select onchange="TG.s('opB',this.value)"><option value="">كل السلسلة</option>${Object.keys(A).map(n=>`<option value="${n}"${opB==n?' selected':''}>${n}</option>`).join('')}</select></div>`;
if(!S.length){el.innerHTML=ctl+`<p class="mu">لا توجد بيانات لعام ${cy} في هذه الفترة.</p>`;return}
const rows=Object.keys(A).map(n=>({n,a:agb(A[n],S),b:agb(B[n],S)})).filter(x=>x.a.d);
const cs=k=>{const q=a=>sum(rows.map(x=>x[k][a]));return{bk:q('bk'),dv:q('dv'),gs:q('gs'),fs:q('fs'),bp:q('bp'),dp:q('dp'),d:1}},T={n:'السلسلة',a:cs('a'),b:cs('b')};
const ib=x=>x.bk?x.gs/x.bk:0,idv=x=>x.dv?x.fs/x.dv:0,bp=x=>x.bp,dp=x=>x.dp;
const cv=(x,fn,ok)=>`<b>${f(fn(x.a))}</b>${ok?`<small>كان ${f(fn(x.b))} ${gcl(gp(fn(x.a),fn(x.b)))}</small>`:''}`;
const ok=x=>hasC&&x.b.d>0&&x.b.bk>0;
const kcard=(t,fn)=>`<div><b>${f(fn(T.a))}</b><span>${t}${hasC?' ('+svp(gp(fn(T.a),fn(T.b)))+' عن '+(cy-1)+')':''}</span></div>`;
const ms=[...new Set([...mo(A),...mo(B)])].filter(rng).sort((a,b)=>a-b);
const vv=(D0,m,k)=>{if(opB){const x=(D0[opB]||{})[m];return x?x[k]/x.d:null}const os=Object.values(D0).filter(o=>o[m]);return os.length?sum(os.map(o=>o[m][k]/o[m].d)):null};
const vi=(D0,m,k)=>{const os=(opB?[D0[opB]]:Object.values(D0)).filter(o=>o&&o[m]).map(o=>o[m]);if(!os.length)return null;const n=sum(os.map(x=>k=='b'?x.gs:x.fs)),d=sum(os.map(x=>k=='b'?x.bk:x.dv));return d?n/d:null};
const specs=(fn,kb,kd)=>[...(hasB?[{name:'بنك '+(cy-1),col:COL[0],k:kb,D:B}]:[]),{name:'بنك '+cy,col:COL[1],k:kb,D:A},...(hasB?[{name:'دليفري '+(cy-1),col:COL[2],k:kd,D:B}]:[]),{name:'دليفري '+cy,col:COL[3],k:kd,D:A}].map(s=>({...s,v:ms.map(m=>fn(s.D,m,s.k))}));
const lo=specs(vv,'bk','dv'),li=specs(vi,'b','d'),g=(a,b)=>a!=null&&b!=null&&b?gcl(gp(a,b)):'';
el.innerHTML=ctl+`<h2>مقارنة عمليات البنك والدليفري ومتوسط الفاتورة${hasC?' (نفس الشهور في '+cy+' و'+(cy-1)+')':''}</h2>
<div class="kp">${kcard('عمليات البنك يوميًا',bp)}${kcard('عمليات الدليفري يوميًا',dp)}${kcard('متوسط فاتورة البنك',ib)}${kcard('متوسط فاتورة الدليفري',idv)}</div>
<h2>لكل فرع</h2><div class="tw"><table><tr><th>الفرع</th><th>عمليات البنك / يوم</th><th>عمليات الدليفري / يوم</th><th>نسبة الدليفري من العمليات</th><th>متوسط فاتورة البنك</th><th>متوسط فاتورة الدليفري</th></tr>${rows.map(x=>`<tr><td><b>${x.n}</b></td><td>${cv(x,bp,ok(x))}</td><td>${cv(x,dp,ok(x))}</td><td>${p(pc(x.a.dv,x.a.bk+x.a.dv))}</td><td>${cv(x,ib,ok(x))}</td><td>${cv(x,idv,ok(x))}</td></tr>`).join('')}<tr class="t"><td>السلسلة</td><td>${cv(T,bp,hasC)}</td><td>${cv(T,dp,hasC)}</td><td>${p(pc(T.a.dv,T.a.bk+T.a.dv))}</td><td>${cv(T,ib,hasC)}</td><td>${cv(T,idv,hasC)}</td></tr></table></div>
<h2>شهريًا (${opB?opB:'إجمالي السلسلة'})</h2><div class="ch"><b>عمليات البنك والدليفري يوميًا</b>${lchart(lo,ms)}${lgd(lo)}</div><div class="ch"><b>متوسط الفاتورة</b>${lchart(li,ms)}${lgd(li)}</div>
<div class="tw" style="margin-top:12px"><table><tr><th>الشهر</th><th>عمليات البنك</th><th>عمليات الدليفري</th><th>فاتورة البنك</th><th>فاتورة الدليفري</th></tr>${ms.map((m,i)=>{const c=(a,n)=>a.find(s=>s.name==n).v[i],cell=(a,k)=>{const cur=c(a,k+' '+cy),prv=hasB?c(a,k+' '+(cy-1)):null;return cur==null?'-':`<b>${f(cur)}</b>${prv!=null?`<small>كان ${f(prv)} ${g(cur,prv)}</small>`:''}`};return`<tr><td><b>${MN_[m-1]}</b></td><td>${cell(lo,'بنك')}</td><td>${cell(lo,'دليفري')}</td><td>${cell(li,'بنك')}</td><td>${cell(li,'دليفري')}</td></tr>`}).join('')}</table></div>
<div class="lg">عمليات يومية = صافي العمليات ÷ الأيام المسجلة (العمود N للبنك وK للدليفري، صف 35). متوسط الفاتورة = المبيعات ÷ عدد العمليات: البنك (G + E + D) ÷ N، والدليفري F ÷ K.</div>`}

/* ===== تبويب تارجت العام الجديد ===== */
function fcInfo(y){const by={},pv={},feed=(yy,t)=>Object.keys(months).filter(k=>months[k].y==yy).sort().forEach(k=>{const o=months[k];o.D.filter(hasT).forEach(b=>{const a=ad(o,b.n),bo=!dl(b.n),d=b.r.length,vu=sm(b.r,'U')-a.g-a.n-(bo?sm(b.r,'F'):0),T=sm(b.r,'T'),e=t[b.n]||(t[b.n]={U:0,T:0,d:0,m:{},dm:{},td:{}});e.U+=vu;e.T+=T;e.d+=d;e.m[o.m]=vu/d;e.dm[o.m]=[vu,d];e.td[o.m]=T/d})});
feed(y,by);feed(y-1,pv);
return Object.keys(by).map(n=>{const e=by[n],q=pv[n],ap=e.U/e.d,ms=Object.keys(e.m).map(Number).sort((a,b)=>a-b);let U1=0,d1=0,U0=0,d0=0;
if(q)ms.forEach(m=>{if(q.m[m]){U1+=e.dm[m][0];d1+=e.dm[m][1];U0+=q.dm[m][0];d0+=q.dm[m][1]}});
const lv=d0&&U0>0&&d1?(U1/d1)/(U0/d0):0,sug=lv?(lv-1)*100:gr,man=grb[n]!==undefined,g=man?grb[n]:sug;
const mon=[...Array(12).keys()].map(i=>{const m=i+1;let pd=e.m[m],est=0;if(pd===undefined){est=lv&&q&&q.m[m]?2:1;pd=est==2?q.m[m]*lv:ap}return{m,est,v:Math.round(pd*dim(y+1,m)*(1+g/100)/1000)*1000,pv:pd*dim(y,m)}});
const tdv=Object.values(e.td),tda=sum(tdv)/tdv.length,t26=sum([...Array(12).keys()].map(k=>(e.td[k+1]!==undefined?e.td[k+1]:tda)*dim(y,k+1)));
return{n,bo:!dl(n),g,sug,man,lv,mon,ms,t26,tot:sum(mon.map(x=>x.v)),est26:sum(mon.map(x=>x.pv))}})}
function gbar(rows,fm){const W=720,H=260,l=46,r=10,t=14,b=28,mx=Math.max(1,...rows.map(x=>x.v))*1.1,gw=(W-l-r)/rows.length,y=v=>t+(H-t-b)*(1-v/mx);
let o=`<svg viewBox="0 0 ${W} ${H}" role="img">`;
for(let k=0;k<=4;k++){const v=mx*k/4;o+=`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${l-6}" y="${y(v)+4}" text-anchor="end" class="ax">${fm(v)}</text>`}
rows.forEach((x,i)=>{o+=`<rect x="${l+gw*i+gw*.12}" y="${y(x.v)}" width="${gw*.76}" height="${Math.max(0,H-b-y(x.v))}" style="fill:var(--ac)" rx="2"><title>${x.n}: ${f(x.v)}</title></rect><text x="${l+gw*(i+.5)}" y="${H-10}" text-anchor="middle" class="ax">${x.n}</text>`});return o+'</svg>'}
function fcView(){const y=cy,I=fcInfo(y),el=$('fv');
if(!I.length){el.innerHTML='<p class="mu">لا توجد فروع لها تارجت في عام '+y+'.</p>';return}
const tot=sum(I.map(i=>i.tot)),e26=sum(I.map(i=>i.est26)),cmp=I.filter(i=>!i.bo),t26=sum(cmp.map(i=>i.t26)),totc=sum(cmp.map(i=>i.tot)),cmo=[...Array(12).keys()].map(k=>sum(I.map(i=>i.mon[k].v)));
const why=i=>i.man?'نسبة يدوية':i.lv?`نمو متوسط مبيعات اليوم ${svp(i.sug)} عن ${y-1}`:`لا توجد بيانات ${y-1}، زيادة افتراضية`;
el.innerHTML=`<section class="hero"><div><div class="mu">إجمالي تارجت ${y+1} المقترح للسلسلة</div><div class="big">${f(tot)}</div></div>
<div class="kp"><div><b>${svp(gp(tot,e26))}</b><span>مقابل تقدير مبيعات ${y} لسنة كاملة (${f(e26)})</span></div>${cmp.length?`<div><b>${svp(gp(totc,t26))}</b><span>مقابل تارجت ${y} الحالي${cmp.length<I.length?' (للفروع المحتسب دليفريها)':''} (${f(t26)})</span></div>`:''}<div><b>${I.length}</b><span>فرع</span></div></div></section>
<div class="ctl noprint">الزيادة الافتراضية للفروع بدون عام سابق: <input type="number" style="width:80px" value="${gr}" onchange="TG.s('gr',+this.value||0)"> % <button class="bt" onclick="TG.resetG()">إعادة النسب المقترحة</button></div>
<h2>تارجت ${y+1} لكل فرع</h2><div class="tw"><table><tr><th>الفرع</th><th class="noprint">يُحتسب الدليفري</th><th>نسبة النمو %</th><th>سبب النسبة</th><th>تقدير ${y} لسنة كاملة</th><th>تارجت ${y+1}</th></tr>${I.map(i=>`<tr><td><b>${i.n}</b>${i.bo?'<small>على أساس البنك فقط</small>':''}</td><td class="noprint"><input type="checkbox" data-n="${i.n}" ${i.bo?'':'checked'} onchange="TG.setD(this)"></td><td><input type="number" step="0.1" style="width:80px" data-n="${i.n}" value="${Math.round(i.g*10)/10}" onchange="TG.setG(this)"></td><td class="mu">${why(i)}</td><td>${f(i.est26)}</td><td><b>${f(i.tot)}</b></td></tr>`).join('')}<tr class="t"><td>المؤسسة</td><td class="noprint"></td><td>${svp(gp(tot,e26))}</td><td></td><td>${f(e26)}</td><td>${f(tot)}</td></tr></table></div>
<h2>توزيع التارجت على شهور ${y+1}</h2><div class="tw"><table><tr><th>الفرع</th>${MN_.map(m=>`<th>${m}</th>`).join('')}<th>الإجمالي</th></tr>${I.map(i=>`<tr><td><b>${i.n}</b></td>${i.mon.map(x=>`<td class="${x.est?'mu':''}">${f(x.v)}</td>`).join('')}<td><b>${f(i.tot)}</b></td></tr>`).join('')}<tr class="t"><td>المؤسسة</td>${cmo.map(v=>`<td>${f(v)}</td>`).join('')}<td>${f(tot)}</td></tr></table></div>
<div class="ch">${gbar(cmo.map((v,k)=>({n:MN_[k],v})),v=>(v/1e6).toFixed(1)+'M')}</div>
<div class="lg">الطريقة: متوسط مبيعات اليوم لكل شهر في ${y} (بعد خصم عجز الجرد وNET) × أيام الشهر في ${y+1} × (1 + نسبة النمو)، مقربة لأقرب ألف. الأرقام الرمادية شهور غير مرفوعة وتقديرية (بموسمية ${y-1} لو متوفرة وإلا بمتوسط العام). نسبة النمو المقترحة = نمو متوسط مبيعات اليوم ${y} عن ${y-1} على الشهور المشتركة، وتقدر تعدلها لكل فرع. الفرع اللي الدليفري فيه غير محتسب يُبنى تارجته على مبيعات البنك فقط (الإجمالي ناقص الدليفري).</div>`}

const pk=(y,m)=>m==1?mk(y-1,12):mk(y,m-1),n1=v=>Math.round(v*10)/10,dlr=(r,n)=>{if(!dl(n)){r.del={na:1,e:0,w:0,x:0};const b=r.bank;b.w=2.5;if(!b.na){b.e=b.cur>b.prev?2.5:0;b.x=2.5-b.e}}return r};
/* ===== تبويب درجات المديرين ===== */
function bm(o,b){const d=b.r.length,a=ad(o,b.n);return{U:sm(b.r,'U')-a.g-a.n,T:sm(b.r,'T'),bank:(b.n35!=null?b.n35:sm(b.r,'N'))/d,del:(b.k35!=null?b.k35:sm(b.r,'K'))/d,d}}
function setM(e){const o=months[e.dataset.k];(o.mgr=o.mgr||{})[esc(e.dataset.n)]=e.value.trim();save();go()}
function pts(c,p,W){const r={};['bank','del'].forEach((k,i)=>{r[k]=p?{cur:c[k],prev:p[k],e:c[k]>p[k]?W[i]:0,w:W[i]}:{na:1,e:0,w:W[i]}});r.tg={cur:pc(c.U,c.T),e:c.U>=c.T?W[2]:0,w:W[2]};['bank','del','tg'].forEach(k=>r[k].x=r[k].na?0:r[k].w-r[k].e);return r}
function cell(r,t){return r.na?'<span class="mu">—</span>':`${t?p(r.cur):svp(gp(r.cur,r.prev))} · <b class="${r.x?'bad':'ok'}">${n1(r.e)}</b> من ${r.w}`}
function block(tt,recs,key,off){const K=['bank','del','tg'],L={bank:'نمو عمليات البنك',del:'نمو عمليات الدليفري',tg:'تحقيق التارجت'},A={tg:[0,0],bank:[0,0],del:[0,0]},an={},el={},X={},CP={},mg={};
recs.forEach(x=>{A.tg[0]+=x.c.U;A.tg[1]+=x.c.T;if(x.p){A.bank[0]+=x.c.bank;A.bank[1]+=x.p.bank;A.del[0]+=x.c.del;A.del[1]+=x.p.del}});
K.forEach(k=>{an[k]=(k=='del'&&off)||!A[k][1]?null:A[k][0]/A[k][1]*100;el[k]=an[k]!==null&&an[k]>=100;X[k]=sum(recs.map(x=>x.r[k].x));CP[k]=el[k]?X[k]:0});
recs.forEach(x=>{const m=x.mgr||'غير محدد',e=mg[m]||(mg[m]={e:0,x:0,c:0});K.forEach(k=>{e.e+=x.r[k].e;e.x+=x.r[k].x;if(el[k])e.c+=x.r[k].x})});
return`<h3>${tt}</h3><div class="tw"><table><tr><th>الشهر</th><th>المدير</th><th>${L.bank}</th><th>${L.del}</th><th>${L.tg}</th><th>المحصل</th><th>المخصوم</th></tr>`+recs.map(x=>`<tr><td>${MN_[x.mn-1]}</td><td><input type="text" data-k="${x.k}" data-n="${key}" value="${esc(x.mgr||'')}" onchange="TG.setM(this)"></td><td>${cell(x.r.bank)}</td><td>${cell(x.r.del)}</td><td>${cell(x.r.tg,1)}</td><td><b>${n1(sum(K.map(k=>x.r[k].e)))}</b></td><td class="bad">${n1(sum(K.map(k=>x.r[k].x)))}</td></tr>`).join('')+`</table></div>
<div class="tw" style="margin-top:8px"><table><tr><th>نهاية العام</th><th>الإنجاز السنوي</th><th>الدرجات المخصومة</th><th>التعويض</th></tr>${K.map(k=>`<tr><td>${L[k]}</td><td>${an[k]===null?'—':p(an[k])}</td><td>${n1(X[k])}</td><td class="${el[k]?'ok':''}">${el[k]?'+'+n1(CP[k]):'لا يوجد'}</td></tr>`).join('')}<tr class="t"><td>الإجمالي</td><td></td><td>${n1(sum(K.map(k=>X[k])))}</td><td>+${n1(sum(K.map(k=>CP[k])))}</td></tr></table></div>
<div class="tw" style="margin-top:8px"><table><tr><th>المدير</th><th>المحصل</th><th>المخصوم</th><th>التعويض</th><th>الصافي بعد التعويض</th></tr>${Object.keys(mg).map(m=>`<tr><td>${esc(m)}</td><td>${n1(mg[m].e)}</td><td>${n1(mg[m].x)}</td><td>${n1(mg[m].c)}</td><td><b>${n1(mg[m].e+mg[m].c)}</b></td></tr>`).join('')}</table></div>`}
function scoreView(){const ms=Object.keys(months).filter(k=>months[k].y==cy).sort().map(k=>{const o=months[k],pv=months[pk(o.y,o.m)],cur={},pre={};o.D.filter(hasT).forEach(b=>cur[b.n]=bm(o,b));if(pv)pv.D.filter(hasT).forEach(b=>pre[b.n]=bm(pv,b));return{k,o,pv,cur,pre}}).filter(m=>Object.keys(m.cur).length);
const ch=o=>{const v=Object.keys(o).map(n=>({n,z:o[n]}));return{U:sum(v.map(a=>a.z.U)),T:sum(v.map(a=>a.z.T)),bank:sum(v.map(a=>a.z.bank)),del:sum(v.filter(a=>dl(a.n)).map(a=>a.z.del))}},names=[...new Set(ms.flatMap(m=>Object.keys(m.cur)))];
const rec=(m,n)=>{const c=m.cur[n],q=m.pv?m.pre[n]||null:null;return{k:m.k,mn:m.o.m,mgr:(m.o.mgr||{})[n]||'',c,p:q,r:dlr(pts(c,q,[1.9,.6,7.5]),n)}};
const ar=ms.map(m=>{const c=ch(m.cur),q=m.pv&&Object.keys(m.pre).length?ch(m.pre):null;return{k:m.k,mn:m.o.m,mgr:(m.o.mgr||{}).__AM||'',c,p:q,r:pts(c,q,[5,5,10])}});
$('sv').innerHTML=`<h2>درجات مديري الفروع عام ${cy} (10 درجات شهريًا)</h2>`+names.map(n=>block(n+' <label class="mu" style="font-weight:400;font-size:.85rem"><input type="checkbox" data-n="'+n+'" '+(dl(n)?'checked':'')+' onchange="TG.setD(this)"> يُحتسب عدد عمليات الدليفري</label>',ms.filter(m=>m.cur[n]).map(m=>rec(m,n)),n,!dl(n))).join('')+`<h2>درجات مدير المنطقة (20 درجة شهريًا)</h2>`+block('كل الفروع مجتمعة',ar,'__AM')+`<div class="lg">افتراضات: عمليات البنك = صافي عمليات النقدي (العمود N صف 35 في الشيت)، وعمليات الدليفري = صافي عمليات الدليفري (العمود K صف 35)، والمقارنة بمتوسط العمليات اليومي مقابل الشهر السابق (لو الشهر السابق غير مرفوع لا يحدث خصم). تحقيق التارجت بعد خصم عجز الجرد وبيع NET. الإنجاز السنوي للنمو = مجموع المتوسطات اليومية للشهور ÷ مجموع الشهور السابقة لها، وللتارجت = المبيعات ÷ التارجت. لو وصل 100% أو أكثر يرجع كل ما خصم من هذا البند للمدير الذي كان مسجلًا في ذلك الشهر. اكتب اسم المدير بجوار كل شهر. الفرع الذي لا يوجد له تارجت في ملف شهر يُستبعد من ذلك الشهر. وعمليات الدليفري تُحتسب أو لا حسب الخانة بجوار اسم كل فرع (عند عدم احتسابها تصبح درجة البنك 2.5 كاملة بدل 1.9 ولا يوجد بند دليفري)، أما عمليات البنك فإجبارية دائمًا.</div>`}

/* ===== التنقل ===== */
async function addFiles(fl){const msg=[];let last=null;
for(const fi of fl){try{const mo=parse(XLSX.read(await fi.arrayBuffer(),{type:'array'}));
if(!mo){msg.push(esc(fi.name)+': لم أجد أيام مبيعات بنفس تصميم الشيت (التاريخ في العمود A من الصف 4)');continue}
const k=mk(mo.y,mo.m);mo.file=fi.name;const old=months[k];if(old){mo.adj=old.adj;mo.mgr=old.mgr}
msg.push(esc(fi.name)+': '+MN_[mo.m-1]+' '+mo.y+'، '+mo.D.length+' فروع'+(old?' (استبدل الشهر الموجود)':'')+(mo.D.some(b=>!hasT(b))?' | فروع بدون تارجت تم استبعادها: '+mo.D.filter(b=>!hasT(b)).map(b=>b.n).join('، '):''));months[k]=mo;last=k}
catch(e){msg.push(esc(fi.name)+': تعذر قراءة الملف')}}
save();$('msg').innerHTML=msg.join('<br>');if(last){cy=months[last].y;vw=String(months[last].m)}go()}
function go0(){const ks=Object.keys(months).sort(),ys=[...new Set(ks.map(k=>months[k].y))],av=$('av'),ov=$('ov'),fv=$('fv'),sv=$('sv'),sub=$('sub');
$('ls').innerHTML=ks.map(k=>`<span class="chip">${MN_[months[k].m-1]} ${months[k].y}<button aria-label="حذف الشهر" onclick="TG.del('${k}')">×</button></span>`).join('');
if(!ks.length){$('navb').innerHTML='';av.innerHTML='';ov.hidden=fv.hidden=sv.hidden=true;sub.textContent='ارفع ملف إكسل لبدء التحليل';return}
if(!ys.includes(cy))cy=ys[ys.length-1];
const ms=ks.filter(k=>months[k].y==cy).map(k=>months[k].m);
if(vw!=='y'&&!ms.includes(+vw))vw=String(ms[ms.length-1]);
const T=[['a','التحقيق'],['o','البنك والدليفري'],['f','تارجت '+(cy+1)],['s','درجات المديرين']];
$('navb').innerHTML=`<div class="tabs">${T.map(t=>`<button aria-selected="${tab==t[0]}" onclick="TG.s('tab','${t[0]}')">${t[1]}</button>`).join('')}${ys.length>1?`<select aria-label="السنة" onchange="TG.s('cy',+this.value)">${ys.map(y=>`<option value="${y}"${y==cy?' selected':''}>${y}</option>`).join('')}</select>`:''}</div>`;
av.hidden=tab!='a';ov.hidden=tab!='o';fv.hidden=tab!='f';sv.hidden=tab!='s';
if(tab=='a')achView(ms);else if(tab=='o'){sub.textContent='مقارنة عمليات البنك والدليفري عام '+cy;opsView()}else if(tab=='f'){sub.textContent='تارجت عام '+(cy+1)+' المقترح';fcView()}else{sub.textContent='درجات المديرين عام '+cy;scoreView()}}
$('fi').addEventListener('change',e=>{addFiles([...e.target.files]);e.target.value=''});
const TGR=document.getElementById('target');
['dragover','drop'].forEach(ev=>TGR.addEventListener(ev,e=>e.preventDefault()));
TGR.addEventListener('drop',e=>{if(e.dataTransfer&&e.dataTransfer.files.length)addFiles([...e.dataTransfer.files])});
$('clr').addEventListener('click',clearAll);
window.TG={s(k,v,quiet){if(k=='vw')vw=String(v);else if(k=='adjOpen')adjOpen=v;else if(k=='opF')opF=v;else if(k=='opT')opT=v;else if(k=='opB')opB=esc(v);
 else if(k=='gr'){gr=v;try{localStorage.setItem('tg_gr',gr)}catch(e){}}else if(k=='tab')tab=v;else if(k=='cy')cy=v;if(!quiet)go()},
 del,setD,setG,setA,setM,resetG(){grb={};save();go()}};

const pinAdd=(h,t)=>{const p=h.querySelector(':scope > .pin');if(p)p.setAttribute('data-tip',p.getAttribute('data-tip')+'\n'+t);else mkPin(h,t)};
function tgPins(){
 const R=document.getElementById('target'),hs=[...R.querySelectorAll('h2,h3,summary')];
 const prev=e=>{let h=null;hs.forEach(x=>{if(x.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)h=x});return h};
 R.querySelectorAll('.lg,.mu').forEach(e=>{const t=e.textContent.trim();
  if((e.classList.contains('lg')&&!/^فروع مستبعدة/.test(t))||/^الخط الأسود/.test(t)){const h=prev(e);if(h){pinAdd(h,t);e.remove()}}});
 const b=R.querySelector('.dz b'),n=R.querySelector('.dz .note');if(b&&n){pinAdd(b,n.textContent.trim());n.remove()}
 if(window.tbSort)window.tbSort(R,'tg:')}
function go(){go0();tgPins()}
load();go();

})();
