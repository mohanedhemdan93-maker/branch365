/* الوضع الليلي / النهاري */
/* ===== night mode ===== */
{const R=document.documentElement,B=document.getElementById('thm');
 let t=null;try{t=localStorage.getItem('ppTheme')}catch(e){}
 const set=v=>{R.setAttribute('data-theme',v);B.textContent=v=='dark'?'☀️':'🌙'};
 set(t=='dark'?'dark':'light');
 B.onclick=()=>{const v=R.getAttribute('data-theme')=='dark'?'light':'dark';set(v);try{localStorage.setItem('ppTheme',v)}catch(e){}
  const a=document.getElementById('app');if(a&&!a.hidden){const on=document.querySelector('#nv button.on');if(on&&on.dataset.t!='home')on.click()}}}
