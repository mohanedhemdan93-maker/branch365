/* خانات التاريخ: لغة وأرقام إنجليزية (dd/mm/yyyy) */
/* خانات التاريخ: لغة وأرقام إنجليزية (dd/mm/yyyy) بدل لغة الجهاز */
(function(){const fix=r=>r.querySelectorAll&&r.querySelectorAll('input[type=date]').forEach(i=>{if(i.lang!=='en-GB')i.lang='en-GB'});
fix(document);new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{if(n.nodeType==1){if(n.matches&&n.matches('input[type=date]'))n.lang='en-GB';fix(n)}}))).observe(document.body,{childList:true,subtree:true})})();
