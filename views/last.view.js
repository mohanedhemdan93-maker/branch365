/* ============================================================
   صفحة: Store › آخر قطعة
   عدّل الـ HTML هنا (جوه علامات ` `).
   التنسيق: css/store.css   |   المنطق: js/pages/store.js
   ============================================================ */
Views.add(`<div id="last" hidden>
 <div class="sbar"><button class="bk" data-p="store">⮌ المخزن</button><h1>آخر قطعة</h1><span class="note stst"></span></div>
 <div class="box"><h2>الإعدادات</h2><div class="afr">
  <label>الرصيد أقل من أو يساوي <input type="number" id="lsMax" min="0" step="0.5" value="0"></label>
  <label>أيام التعويض المقترحة <input type="number" id="lsDays" min="1" step="1" value="2"></label></div>
  <p class="note">الأصناف اللي اتباعت في فترة ملف البيع، ورصيدها في ملف ALL بقى صفر (أو أقل من الحد)، يعني بيعت آخر قطعة منها.</p></div>
 <div id="lsOut"></div>
</div>`);
