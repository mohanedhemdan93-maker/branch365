/* ============================================================
   صفحة: Store › طلبية النواقص
   عدّل الـ HTML هنا (جوه علامات ` `).
   التنسيق: css/store.css   |   المنطق: js/pages/store.js
   ============================================================ */
Views.add(`<div id="short" hidden>
 <div class="sbar"><button class="bk" data-p="store">⮌ المخزن</button><h1>طلبية النواقص</h1><span class="note stst"></span></div>
 <div class="box"><h2>الإعدادات</h2><div class="afr">
  <label>عدد أيام التغطية المطلوبة <input type="number" id="shDays" min="1" step="1" value="2"></label>
  <label>الصنف هام إذا باع أكثر من <input type="number" id="shMin" min="0" step="0.5" value="1"></label></div></div>
 <div id="shOut"></div>
</div>`);
