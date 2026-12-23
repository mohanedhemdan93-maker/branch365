/* ===== مرجع الفروع: كارت تعريفي لكل فرع =====
   الكارت: الاسم عربي + إنجليزي، المحافظة، نوع الفرع (بنك فقط / بنك ودليفري)، وخدمات التمريض (داخل الفرع / خارجي بمناديب / خارجي بممرضين).
   - زرار «الفروع» (في شريط المستخدم) بيفتح الكروت لأي مستخدم: بحث + فلتر + نسخ الاسم.
   - المطوّر بيضيف ويعدّل الكروت من الإعدادات › الفروع.
   - أسماء الفروع (عربي) بتظهر كاقتراحات في النماذج: Branches.names()
   - مع المزامنة: بتتخزن على السيرفر وتوصل كل الأجهزة. بدون مزامنة: على الجهاز ده فقط. */
const Branches=(()=>{
  const LS='b360_branches_v2',LS_OLD='b360_branches_v1';
  const GOV=['القاهرة','الجيزة','الإسكندرية','القليوبية','الشرقية','الدقهلية','البحيرة','المنوفية','الغربية','كفر الشيخ','دمياط','بورسعيد','الإسماعيلية','السويس','شمال سيناء','جنوب سيناء','الفيوم','بني سويف','المنيا','أسيوط','سوهاج','قنا','الأقصر','أسوان','البحر الأحمر','الوادي الجديد','مطروح'];
  const TYPE={bank:'بنك فقط',bankdel:'بنك ودليفري'};
  const SV=[['nIn','خدمات تمريض داخل الفرع','تمريض داخل الفرع'],['nRep','خدمات تمريض خارجية بمناديب','تمريض خارجي بمناديب'],['nNurse','خدمات تمريض خارجية بممرضين','تمريض خارجي بممرضين']];
  const cut=(v,n)=>String(v==null?'':v).replace(/\s+/g,' ').trim().slice(0,n);
  const norm=x=>{const o=(x&&typeof x==='object')?x:{ar:x};const ar=cut(o.ar,80);if(ar.length<2)return null;
    return{ar,en:cut(o.en,80),gov:cut(o.gov,40),type:TYPE[o.type]?o.type:'',nIn:!!o.nIn,nRep:!!o.nRep,nNurse:!!o.nNurse}};
  const clean=arr=>{const seen={},out=[];(arr||[]).forEach(x=>{const b=norm(x);if(!b)return;const k=b.ar.toLowerCase();if(seen[k])return;seen[k]=1;out.push(b)});return out};
  let list=[];try{list=clean(JSON.parse(localStorage.getItem(LS)||localStorage.getItem(LS_OLD)||'[]'))}catch(e){}
  const remote=()=>typeof Auth!=='undefined'&&Auth.mode==='remote';
  const isAdmin=()=>typeof Auth!=='undefined'&&Auth.isAdmin();
  const esc1=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const cache=()=>{try{localStorage.setItem(LS,JSON.stringify(list))}catch(e){}};
  const fire=()=>window.dispatchEvent(new CustomEvent('b360:branches'));
  const toast=m=>{if(typeof Auth!=='undefined')Auth.toast(m)};
  const names=()=>list.map(b=>b.ar);
  const all=()=>list.map(b=>({...b}));

  async function load(){
    if(remote()){const r=await Auth.call('br_get');if(r&&r.ok){list=clean(r.branches);cache();fire()}}
    return all();
  }
  async function save(arr){
    const c=clean(arr);
    if(remote()){const r=await Auth.call('br_save',{list:c});if(!r||!r.ok)throw new Error((r&&r.msg)||'تعذر الحفظ');list=clean(r.branches)}
    else list=c;
    cache();fire();return all();
  }

  /* ---------- نوافذ ---------- */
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
  const chips=b=>(b.type?'<span class="brc-chip t-'+b.type+'">'+TYPE[b.type]+'</span>':'')+SV.filter(s=>b[s[0]]).map(s=>'<span class="brc-chip sv">'+s[2]+'</span>').join('');

  /* ---------- الكروت المرجعية (لكل المستخدمين) ---------- */
  function openRef(){
    const govs=[...new Set(list.map(b=>b.gov).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));
    const d=overlay('<div class="ad-card br-card br-wide"><div class="ad-top"><h2>🏬 الفروع <small id="brN" class="note"></small></h2><button type="button" class="ad-x" data-x="1" aria-label="إغلاق">✕</button></div>'
      +'<div class="ad-body"><div class="br-tools"><input type="search" id="brQ" class="br-q" placeholder="ابحث بالاسم (عربي / إنجليزي) أو المحافظة..." autocomplete="off">'
      +'<select id="brG"><option value="">كل المحافظات</option>'+govs.map(g=>'<option>'+esc1(g)+'</option>').join('')+'</select>'
      +'<select id="brT"><option value="">كل الأنواع</option><option value="bank">بنك فقط</option><option value="bankdel">بنك ودليفري</option></select>'
      +'<select id="brS"><option value="">كل الخدمات</option>'+SV.map(s=>'<option value="'+s[0]+'">'+s[2]+'</option>').join('')+'</select></div>'
      +'<div class="br-grid" id="brL"></div>'
      +'<div class="ad-bar"><button type="button" class="ad-b sm" id="brAll">نسخ كل الأسماء</button>'+(isAdmin()?'<button type="button" class="ad-b sm" id="brEd">✎ تعديل الفروع</button>':'')+'<span class="note">اضغط على الكارت لنسخ اسم الفرع بالعربي</span></div></div></div>');
    const L=d.querySelector('#brL'),q=()=>d.querySelector('#brQ').value.trim().toLowerCase();
    const draw=()=>{
      const k=q(),g=d.querySelector('#brG').value,t=d.querySelector('#brT').value,s=d.querySelector('#brS').value;
      const vis=list.filter(b=>(!k||(b.ar+' '+b.en+' '+b.gov).toLowerCase().includes(k))&&(!g||b.gov===g)&&(!t||b.type===t)&&(!s||b[s]));
      d.querySelector('#brN').textContent='('+(vis.length!==list.length?vis.length+' من ':'')+list.length+')';
      L.innerHTML=vis.length?vis.map(b=>'<div class="brc" data-ar="'+esc1(b.ar)+'" tabindex="0"><div class="brc-h"><b>'+esc1(b.ar)+'</b>'+(b.en?'<span class="brc-en" dir="ltr">'+esc1(b.en)+'</span>':'')+'</div>'
        +(b.gov?'<div class="brc-g">📍 '+esc1(b.gov)+'</div>':'')+'<div class="brc-c">'+(chips(b)||'<span class="note">بدون تفاصيل</span>')+'</div>'
        +(b.en?'<button type="button" class="brc-en-btn" data-en="'+esc1(b.en)+'">نسخ EN</button>':'')+'</div>').join('')
        :'<p class="note">'+(list.length?'مفيش نتايج.':'لسه مفيش فروع مسجّلة.'+(isAdmin()?' اضغط «تعديل الفروع» وضيفها.':' المطوّر بيضيفها من الإعدادات.'))+'</p>';
    };
    d.querySelectorAll('#brQ,#brG,#brT,#brS').forEach(x=>{x.oninput=draw;x.onchange=draw});draw();setTimeout(()=>{const x=d.querySelector('#brQ');if(x)x.focus()},50);
    L.onclick=async e=>{
      const en=e.target.closest('.brc-en-btn');if(en){e.stopPropagation();toast(await copy(en.dataset.en)?'تم نسخ: '+en.dataset.en:'تعذر النسخ');return}
      const c=e.target.closest('.brc');if(!c)return;toast(await copy(c.dataset.ar)?'تم نسخ: '+c.dataset.ar:'تعذر النسخ')};
    d.querySelector('#brAll').onclick=async()=>toast(await copy(names().join('\n'))?'تم نسخ كل الأسماء':'تعذر النسخ');
    const ed=d.querySelector('#brEd');if(ed)ed.onclick=openEditor;
    const onUp=()=>{if(document.getElementById('brL'))draw();else window.removeEventListener('b360:branches',onUp)};window.addEventListener('b360:branches',onUp);
  }

  /* ---------- التعديل (للمطوّر) ---------- */
  function openEditor(){
    if(!isAdmin())return;
    const d=overlay('<div class="ad-card br-card br-wide"><div class="ad-top"><h2 id="edT">الفروع — الكروت التعريفية</h2><button type="button" class="ad-x" data-x="1" aria-label="إغلاق">✕</button></div><div class="ad-body" id="edB"></div></div>');
    const B=d.querySelector('#edB');let editIdx=-1,filter='';
    const showList=msg=>{
      d.querySelector('#edT').textContent='الفروع — الكروت التعريفية';editIdx=-1;
      const vis=list.map((b,i)=>({b,i})).filter(x=>!filter||(x.b.ar+' '+x.b.en+' '+x.b.gov).toLowerCase().includes(filter));
      B.innerHTML=(msg?'<div class="ad-ok">'+esc1(msg)+'</div>':'')
        +'<div class="br-tools"><input type="search" id="edQ" class="br-q" placeholder="ابحث..." value="'+esc1(filter)+'" autocomplete="off"><button type="button" class="ad-b pr" id="edNew">＋ فرع جديد</button><button type="button" class="ad-b" id="edImp">استيراد أسماء (سطر لكل فرع)</button></div>'
        +'<p class="note">'+list.length+' فرع. اضغط على أي كارت لتعديله.</p>'
        +'<div class="br-grid">'+(vis.length?vis.map(x=>'<button type="button" class="brc brc-ed" data-i="'+x.i+'"><div class="brc-h"><b>'+esc1(x.b.ar)+'</b>'+(x.b.en?'<span class="brc-en" dir="ltr">'+esc1(x.b.en)+'</span>':'')+'</div>'+(x.b.gov?'<div class="brc-g">📍 '+esc1(x.b.gov)+'</div>':'')+'<div class="brc-c">'+(chips(x.b)||'<span class="note">بدون تفاصيل</span>')+'</div></button>').join(''):'<p class="note">'+(list.length?'مفيش نتايج.':'لسه مفيش فروع. اضغط «فرع جديد» أو «استيراد أسماء».')+'</p>')+'</div>';
      B.querySelector('#edQ').oninput=e=>{filter=e.target.value.trim().toLowerCase();const p=e.target.selectionStart;showList();const x=B.querySelector('#edQ');x.focus();x.setSelectionRange(p,p)};
      B.querySelector('#edNew').onclick=()=>showForm(-1);B.querySelector('#edImp').onclick=showImport;
      B.querySelectorAll('.brc-ed').forEach(c=>c.onclick=()=>showForm(+c.dataset.i));
    };
    const showForm=i=>{
      editIdx=i;const b=i>=0?list[i]:{ar:'',en:'',gov:'',type:'',nIn:false,nRep:false,nNurse:false};
      d.querySelector('#edT').textContent=i>=0?'تعديل: '+b.ar:'فرع جديد';
      B.innerHTML='<form class="br-form" autocomplete="off"><div class="ad-grid">'
        +'<label>اسم الفرع بالعربي <span class="vs-req">*</span><input name="ar" value="'+esc1(b.ar)+'" maxlength="80" required></label>'
        +'<label>اسم الفرع بالإنجليزي<input name="en" dir="ltr" value="'+esc1(b.en)+'" maxlength="80"></label>'
        +'<label>المحافظة<input name="gov" list="brGovL" value="'+esc1(b.gov)+'" maxlength="40"><datalist id="brGovL">'+GOV.map(g=>'<option value="'+g+'">').join('')+'</datalist></label></div>'
        +'<fieldset class="br-fs"><legend>نوع الفرع (اختار واحد)</legend>'+Object.keys(TYPE).map(k=>'<label class="br-ck"><input type="checkbox" name="type" value="'+k+'"'+(b.type===k?' checked':'')+'> '+TYPE[k]+'</label>').join('')+'</fieldset>'
        +'<fieldset class="br-fs"><legend>الخدمات</legend>'+SV.map(s=>'<label class="br-ck"><input type="checkbox" name="'+s[0]+'"'+(b[s[0]]?' checked':'')+'> '+s[1]+'</label>').join('')+'</fieldset>'
        +'<div class="ad-err" id="edE" role="alert"></div><div class="ad-bar end">'+(i>=0?'<button type="button" class="ad-b dn" id="edDel" style="margin-inline-end:auto">🗑 حذف الفرع</button>':'')+'<button type="button" class="ad-b" id="edBack">رجوع</button><button type="submit" class="ad-b pr">حفظ</button></div></form>';
      const f=B.querySelector('form'),E=f.elements;
      f.querySelectorAll('input[name=type]').forEach(c=>c.onchange=()=>{if(c.checked)f.querySelectorAll('input[name=type]').forEach(o=>{if(o!==c)o.checked=false})});   /* نوع واحد بس */
      B.querySelector('#edBack').onclick=()=>showList();
      const del=B.querySelector('#edDel');if(del)del.onclick=async()=>{if(!confirm('حذف فرع «'+b.ar+'» نهائيًا؟'))return;
        try{await save(list.filter((_,k)=>k!==i));showList('تم حذف الفرع')}catch(e){B.querySelector('#edE').textContent=e.message}};
      f.onsubmit=async ev=>{ev.preventDefault();const btn=f.querySelector('button[type=submit]');
        const nb={ar:E.ar.value,en:E.en.value,gov:E.gov.value,type:(f.querySelector('input[name=type]:checked')||{}).value||'',nIn:E.nIn.checked,nRep:E.nRep.checked,nNurse:E.nNurse.checked};
        const cn=norm(nb);if(!cn){B.querySelector('#edE').textContent='اكتب اسم الفرع بالعربي';return}
        if(list.some((x,k)=>k!==i&&x.ar.toLowerCase()===cn.ar.toLowerCase())){B.querySelector('#edE').textContent='في فرع تاني بنفس الاسم';return}
        btn.disabled=true;const next=list.slice();if(i>=0)next[i]=cn;else next.push(cn);
        try{await save(next);toast('تم حفظ الفرع');showList()}catch(e){B.querySelector('#edE').textContent=e.message;btn.disabled=false}};
      setTimeout(()=>{if(E.ar)E.ar.focus()},50);
    };
    const showImport=()=>{
      d.querySelector('#edT').textContent='استيراد أسماء الفروع';
      B.innerHTML='<p class="note">اكتب أو الصق اسم فرع في كل سطر (مثلًا من Excel). الأسماء الجديدة بس هتتضاف ككروت، وبعدين تكمّل بياناتها. الأسماء الموجودة بتتجاهل.</p><textarea id="impT" class="br-t" rows="12" spellcheck="false" placeholder="فرع المعادي&#10;فرع الزمالك"></textarea><div class="ad-err" id="edE" role="alert"></div><div class="ad-bar end"><button type="button" class="ad-b" id="edBack">رجوع</button><button type="button" class="ad-b pr" id="impGo">استيراد</button></div>';
      B.querySelector('#edBack').onclick=()=>showList();
      B.querySelector('#impGo').onclick=async()=>{
        const have=new Set(list.map(b=>b.ar.toLowerCase())),add=clean(B.querySelector('#impT').value.split('\n')).filter(b=>!have.has(b.ar.toLowerCase()));
        if(!add.length){B.querySelector('#edE').textContent='مفيش أسماء جديدة';return}
        try{await save(list.concat(add));showList('تمت إضافة '+add.length+' فرع جديد')}catch(e){B.querySelector('#edE').textContent=e.message}};
      setTimeout(()=>{const x=B.querySelector('#impT');if(x)x.focus()},50);
    };
    showList();
  }
  return{load,names,all,save,openRef,openEditor};
})();
