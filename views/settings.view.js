/* ============================================================
   صفحة: الإعدادات (للمطوّر فقط) — مربعات الإدارة
   لإضافة مربع إعدادات جديد: ضيف زرار جديد جوه .sg بـ data-act ثم اربطه في js/pages/settings.js
   التنسيق: css/settings.css   |   المنطق: js/pages/settings.js
   ============================================================ */
Views.add(`<div id="settings" hidden data-admin-only>
 <div class="sbar"><button class="bk" data-p="home">⮌ الرئيسية الكبرى</button><h1>الإعدادات</h1></div>
 <div class="sg st-sg">
  <button class="pb main" type="button" data-act="users"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16.5 14.2c2.6.3 4.5 2.4 4.5 5.1"/></svg><b>المستخدمون والصلاحيات</b><small>إضافة اليوزرات، تحديد الأدوار، وصلاحية كل صفحة وزر</small></button>
  <button class="pb main" type="button" data-act="branches"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg><b>الفروع</b><small id="stgBrN">كارت تعريفي لكل فرع: الاسم عربي وإنجليزي، المحافظة، النوع، والخدمات</small></button>
 </div>
 <div class="box" id="stgSync"><h2>حالة المزامنة</h2><div id="stgSyncOut" class="note">...</div><div class="st-btns"><button class="bk" type="button" data-act="test" id="stgTest">اختبار الاتصال بالسيرفر</button></div></div>
</div>`);
