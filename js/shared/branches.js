/* ===== مرجع أسماء الفروع =====
   - زرار «الفروع» (في شريط المستخدم) بيفتح قايمة قابلة للبحث والنسخ لأي مستخدم، من أي صفحة.
   - المطوّر بيعدّل القايمة من الإعدادات › أسماء الفروع (اسم في كل سطر، ممكن يلصقها من Excel).
   - الأسماء بتظهر كاقتراحات في نماذج الزيارات والتقييمات: Branches.names()
   - مع المزامنة: بتتخزن على السيرفر وتوصل كل الأجهزة. بدون مزامنة: على الجهاز ده فقط. */
const Branches=(()=>{
  const LS='b360_branches_v1';
  let list=[];try{list=JSON.parse(localStorage.getItem(LS))||[]}catch(e){}
  const remote=()=>typeof Auth!=='undefined'&&Auth.mode==='remote';
  const isAdmin=()=>typeof Auth!=='undefined'&&Auth.isAdmin();
  const esc1=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const cache=()=>{try{localStorage.setItem(LS,JSON.stringify(list))}catch(e){}};
  const clean=arr=>{const seen={},out=[];(arr||[]).forEach(x=>{const n=String(x==null?'':x).replace(/\s+/g,' ').trim().slice(0,80);if(n.length<2)return;const k=n.toLowerCase();if(seen[k])return;seen[k]=1;out.push(n)});return out};
  const names=()=>list.slice();

  async function load(){
    if(remote()){const r=await Auth.call('br_get');if(r&&r.ok){list=r.branches||[];cache();fire()}}
    return names();
  }
  async function save(arr){
    const c=clean(arr);
    if(remote()){const r=await Auth.call('br_save',{list:c});if(!r||!r.ok)throw new Error((r&&r.msg)||'تعذر الحفظ');list=r.branches}
    else{list=c}
    cache();fire();return names();
  }
  const fire=()=>window.dispatchEvent(new CustomEvent('b360:branches'));

  function close(){const m=document.getElementById('brModal');if(m)m.remove()}
  function overlay(inner){
    close();const d=document.createElement('div');d.id='brModal';d.className='br-ov';d.innerHTML=inner;document.body.appendChild(d);
    d.addEventListener('click',e=>{if(e.target===d||(e.target.dataset&&e.target.dataset.x))close()});return d;
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});

  async function copy(text){
    try{await navigator.clipboard.writeText(text);return true}catch(e){}
    try{const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();const ok=document.execCommand('copy');t.remove();return ok}catch(e){return false}
  }
  const toast=m=>{if(typeof Auth!=='undefined')Auth.toast(m)};

  /* ---------- القايمة المرجعية (لكل المستخدمين) ---------- */
  function openRef(){
    const d=overlay('<div class="ad-card br-card"><div class="ad-top"><h2>🏬 أسماء الفروع <small id="brN" class="note"></small></h2><button type="button" class="ad-x" data-x="1" aria-label="إغلاق">✕</button></div>'
      +'<div class="ad-body"><input type="search" id="brQ" class="br-q" placeholder="ابحث باسم الفرع..." autocomplete="off"><div class="br-list" id="brL"></div>'
      +'<div class="ad-bar"><button type="button" class="ad-b sm" id="brAll">نسخ كل الأسماء</button>'+(isAdmin()?'<button type="button" class="ad-b sm" id="brEd">✎ تعديل القايمة</button>':'')+'<span class="note">اضغط على أي فرع لنسخ اسمه</span></div></div></div>');
    const L=d.querySelector('#brL'),Q=d.querySelector('#brQ');
    const draw=()=>{
      const q=Q.value.trim().toLowerCase(),all=names(),vis=all.filter(n=>!q||n.toLowerCase().includes(q));
      d.querySelector('#brN').textContent='('+(q?vis.length+' من ':'')+all.length+')';
      L.innerHTML=vis.length?vis.map(n=>'<button type="button" class="br-item" data-n="'+esc1(n)+'">'+esc1(n)+'</button>').join(''):'<p class="note">'+(all.length?'مفيش نتايج.':'لسه مفيش فروع مسجّلة.'+(isAdmin()?' اضغط «تعديل القايمة» وضيفها.':' المطوّر بيضيفها من الإعدادات.'))+'</p>';
    };
    Q.oninput=draw;draw();setTimeout(()=>Q.focus(),50);
    L.onclick=async e=>{const b=e.target.closest('.br-item');if(!b)return;toast(await copy(b.dataset.n)?'تم نسخ: '+b.dataset.n:'تعذر النسخ')};
    d.querySelector('#brAll').onclick=async()=>toast(await copy(names().join('\n'))?'تم نسخ كل الأسماء':'تعذر النسخ');
    const ed=d.querySelector('#brEd');if(ed)ed.onclick=openEditor;
    const onUp=()=>{if(document.getElementById('brL'))draw();else window.removeEventListener('b360:branches',onUp)};window.addEventListener('b360:branches',onUp);
  }

  /* ---------- التعديل (للمطوّر) ---------- */
  function openEditor(){
    if(!isAdmin())return;
    const d=overlay('<form class="ad-card br-card"><div class="ad-top"><h2>أسماء الفروع</h2><button type="button" class="ad-x" data-x="1" aria-label="إغلاق">✕</button></div>'
      +'<div class="ad-body"><p class="note">اكتب اسم فرع في كل سطر (أو الصق العمود من Excel). التكرار والأسطر الفاضية بتتشال لوحدها.</p>'
      +'<textarea id="brT" class="br-t" rows="14" spellcheck="false" placeholder="فرع المعادي&#10;فرع الزمالك&#10;..."></textarea><div class="note" id="brC"></div><div class="ad-err" id="brE" role="alert"></div>'
      +'<div class="ad-bar end"><button type="button" class="ad-b" id="brSort">ترتيب أبجدي</button><button type="button" class="ad-b" data-x="1">إلغاء</button><button type="submit" class="ad-b pr">حفظ</button></div></div></form>');
    const T=d.querySelector('#brT'),C=d.querySelector('#brC');
    T.value=names().join('\n');
    const cnt=()=>{const raw=T.value.split('\n').filter(x=>x.trim()).length,u=clean(T.value.split('\n')).length;C.textContent=u+' فرع'+(raw>u?' (اتشال '+(raw-u)+' مكرر/قصير)':'')};
    T.oninput=cnt;cnt();
    d.querySelector('#brSort').onclick=()=>{T.value=clean(T.value.split('\n')).sort((a,b)=>a.localeCompare(b,'ar')).join('\n');cnt()};
    d.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const b=d.querySelector('button[type=submit]');b.disabled=true;
      try{await save(T.value.split('\n'));toast('تم حفظ أسماء الفروع ('+names().length+')');close()}
      catch(e){const x=d.querySelector('#brE');if(x){x.textContent=e.message;b.disabled=false}}};
    setTimeout(()=>T.focus(),50);
  }
  return{load,names,save,openRef,openEditor};
})();
