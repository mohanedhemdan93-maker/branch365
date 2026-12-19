/* ترتيب الجداول بالضغط على العناوين */
/* ===== ترتيب الجداول (sort) ===== */
(function(){'use strict';
const S={};
const raw=td=>{if(td.dataset.v!=null&&td.dataset.v!=='')return td.dataset.v;const i=td.querySelector('input');return (i?i.value:td.textContent).trim()};
const numv=t=>{const m=String(t).replace(/,/g,'').match(/^([-+]?\d*\.?\d+)\s*%?(?![\d\/:.])/);return m?parseFloat(m[1]):null};
const emp=x=>x===''||x==='—';
function sortRows(rows,c,d){return rows.slice().sort((ra,rb)=>{const x=raw(ra.cells[c]),y=raw(rb.cells[c]),ex=emp(x),ey=emp(y);if(ex||ey)return ex&&ey?0:ex?1:-1;const nx=numv(x),ny=numv(y);return ((nx!=null&&ny!=null)?nx-ny:x.localeCompare(y,'ar'))*d})}
function apply(t,k){const st=S[k],tb=t.tBodies[0];if(!tb)return;const n=t.tHead.rows[0].cells.length,rows=[...tb.rows],body=rows.filter(r=>!r.classList.contains('t')&&r.cells.length==n),rest=rows.filter(r=>!body.includes(r));
 if(st)sortRows(body,st.c,st.d).concat(rest).forEach(r=>tb.appendChild(r));
 [...t.tHead.rows[0].cells].forEach((th,i)=>{let a=th.querySelector('.srt');if(!a){a=document.createElement('span');a.className='srt';th.appendChild(a)}a.textContent=st&&st.c==i?(st.d>0?' ▲':' ▼'):''})}
window.tbSort=function(root,prefix){root.querySelectorAll('table').forEach((t,i)=>{
 if(!t.tHead||t.tHead.rows.length!=1||[...t.tHead.rows[0].cells].some(c=>c.colSpan>1))return;
 const k=prefix+i;t.classList.add('sortable');
 if(!t.dataset.srt){t.dataset.srt=1;t.tHead.rows[0].addEventListener('click',e=>{const th=e.target.closest('th');if(!th)return;const c=th.cellIndex,cur=S[k],first=[...t.tBodies[0].rows].find(r=>r.cells.length==t.tHead.rows[0].cells.length&&!r.classList.contains('t')),isNum=first&&numv(raw(first.cells[c]))!=null;
  S[k]={c,d:cur&&cur.c==c?-cur.d:(isNum?-1:1)};apply(t,k)})}
 apply(t,k)})};
})();
