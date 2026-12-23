/* ===== الإعدادات (للمطوّر فقط) =====
   - مربع «المستخدمون والصلاحيات» بيفتح لوحة الإدارة (js/auth/admin-panel.js).
   - «حالة المزامنة» بتفحص رابط Apps Script وإن الكود المرفوع محدّث. */
(function(){'use strict';
const el=id=>document.getElementById(id);
const out=h=>{const o=el('stgSyncOut');if(o)o.innerHTML=h};
function render(){
  if(typeof Auth==='undefined')return;
  const remote=Auth.mode==='remote';
  el('stgTest').hidden=!remote;
  out(remote?'✅ المزامنة مفعّلة (الرابط موجود في <code>js/config/sync-config.js</code>). اضغط «اختبار الاتصال» للتأكد إن السيرفر شغّال ومحدّث.'
            :'⚠️ المزامنة <b>غير مفعّلة</b>: الرابط فاضي في <code>js/config/sync-config.js</code>. بدونها اليوزرات بتتحفظ على هذا الجهاز بس، وتقييمات المديرين مش بتشتغل. فعّلها حسب README.');
}
async function test(){
  const b=el('stgTest');b.disabled=true;out('جاري الاختبار...');
  try{
    const r1=await Auth.call('me');
    if(!r1.ok){out('❌ '+(r1.msg||'فشل الاتصال')+'<br><span class="note">تأكد إن رابط Apps Script بينتهي بـ /exec وإن الإتاحة (Who has access) = Anyone.</span>');return}
    const r2=await Auth.call('ev_load');
    if(!r2.ok&&String(r2.msg||'').includes('غير معروف')){out('⚠️ السيرفر متصل لكن نسخته <b>قديمة</b> (مفيهاش تقييمات المديرين). الصق ملف <code>Code.gs</code> الجديد في Apps Script، وبعدين Deploy ← Manage deployments ← Edit ← New version.');return}
    out('✅ السيرفر شغّال ومحدّث، وجلستك سليمة.');
  }catch(e){out('❌ حصل خطأ غير متوقع')}finally{b.disabled=false}
}
el('settings').addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  if(b.dataset.act==='users'){if(typeof AdminPanel!=='undefined')AdminPanel.open()}
  else if(b.dataset.act==='branches'){if(typeof Branches!=='undefined')Branches.openEditor()}
  else if(b.dataset.act==='test')test();
});
const brN=()=>{const x=el('stgBrN');if(x&&typeof Branches!=='undefined'){const n=Branches.names().length;x.textContent=n?n+' فرع — كروت تعريفية (عربي / إنجليزي / المحافظة / النوع / الخدمات)':'لسه مفيش فروع — اضغط وضيفها'}};
window.addEventListener('b360:settings',()=>{render();if(typeof Branches!=='undefined')Branches.load().then(brN);brN()});
window.addEventListener('b360:branches',brN);
})();
