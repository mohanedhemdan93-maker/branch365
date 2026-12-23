/* التنقل بين الصفحات (الرئيسية / Store / Target / Cashier / Bank / Call Center) */
/* ===== portal navigation ===== */
{const V=['portal','cc','soon','rm','visits','mgr','mgrEval','settings','store','short','gh','rk','last','rt','target','cashier','bank'].reduce((o,i)=>(o[i]=document.getElementById(i),o),{});
 const show=w=>{const m={home:'portal',cc:'cc',soon:'soon',rm:'rm',visits:'visits',mgr:'mgr',mgrEval:'mgrEval',settings:'settings',store:'store',short:'short',gh:'gh',rk:'rk',last:'last',rt:'rt',target:'target',cashier:'cashier',bank:'bank'};Object.keys(V).forEach(k=>V[k].hidden=k!=m[w]);document.body.classList.toggle('on-home',w=='home');window.scrollTo(0,0)};
 document.querySelector('.wrap').addEventListener('click',e=>{const b=e.target.closest('#portal [data-p],#soon [data-p],#rm [data-p],#visits [data-p],#mgr [data-p],#mgrEval [data-p],#settings [data-p],#store [data-p],#short [data-p],#gh [data-p],#rk [data-p],#last [data-p],#rt [data-p],#target [data-p],#cashier [data-p],#bank [data-p],header .bk[data-p]');if(!b)return;const p=b.dataset.p;
  if(p=='home')show('home');else if(p=='cc')show('cc');else if(p=='Store'||p=='store')show('store');else if(p=='short'||p=='gh'||p=='rk'||p=='last'||p=='rt')show(p);else if(p=='Target')show('target');else if(p=='Cashier')show('cashier');else if(p=='Bank')show('bank');else if(p=='Regional Managers'||p=='rm')show('rm');else if(p=='visits'){show('visits');window.dispatchEvent(new CustomEvent('b360:visits'))}else if(p=='Managers evaluation'||p=='mgr')show('mgr');else if(p=='settings'){show('settings');window.dispatchEvent(new CustomEvent('b360:settings'))}else if(p=='mgrEval'){show('mgrEval');window.dispatchEvent(new CustomEvent('b360:mgrEval'))}
  else{document.getElementById('soonT').textContent=p;document.getElementById('soonS').hidden=!b.closest('#store');show('soon')}});
 document.body.classList.add('on-home');
 if(document.getElementById('snap'))show('cc');
}
