/* ============================================================
   صفحة: Store › طلبية الغوالي
   عدّل الـ HTML هنا (جوه علامات ` `).
   التنسيق: css/store.css   |   المنطق: js/pages/store.js
   ============================================================ */
Views.add(`<div id="gh" hidden>
 <div class="sbar"><button class="bk" data-p="store">⮌ المخزن</button><h1>طلبية الغوالي</h1><span class="note stst"></span></div>
 <div class="box"><h2>الإعدادات</h2><div class="afr">
  <label>الصنف غالي إذا سعره أكبر من (ج) <input type="number" id="ghPrice" min="0" step="10" value="500"></label>
  <label>الرصيد أقل من <input type="number" id="ghLim" min="0" step="0.5" value="1"></label></div>
  <p class="note">الأصناف اللي اتباعت في فترة ملف البيع وسعر الوحدة بتاعها أكبر من السعر المحدد، ورصيدها في ملف ALL أقل من الحد.</p></div>
 <div id="ghOut"></div>
</div>`);
