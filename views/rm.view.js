/* ============================================================
   صفحة: Regional Managers — صفحة المربعات (تقييم المديرين + الزيارات)
   عدّل الـ HTML هنا (جوه علامات ` `). لإضافة مربع جديد: زرار جديد بـ data-p وتسجيله في js/shared/navigation.js
   التنسيق: css/visits.css   |   المنطق: js/shared/navigation.js
   ============================================================ */
Views.add(`<div id="rm" hidden>
 <div class="sbar"><button class="bk" data-p="home">⮌ الرئيسية الكبرى</button><h1>Regional Managers</h1></div>
 <div class="sg rm-sg">
  <button class="pb main" data-p="Managers evaluation"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7"/><path d="M17.5 4.5l1.2 1.2 2.3-2.4"/></svg><b>Managers evaluation</b><small>تقييم المديرين والمشرفين شهريًا</small></button>
  <button class="pb main" data-p="visits"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg><b>Visits</b><small>تسجيل ملاحظات زيارات الفروع، وتعليقات رئيس القطاع</small></button>
 </div>
</div>`);
