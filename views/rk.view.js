/* ============================================================
   صفحة: Store › الرواكد
   عدّل الـ HTML هنا (جوه علامات ` `).
   التنسيق: css/store.css   |   المنطق: js/pages/store.js
   ============================================================ */
Views.add(`<div id="rk" hidden>
 <div class="sbar"><button class="bk" data-p="store">⮌ المخزن</button><h1>الرواكد</h1><span class="note stst"></span></div>
 <div class="box"><h2>الإعدادات</h2><div class="afr">
  <label>الرصيد أكبر من <input type="number" id="rkMin" min="0" step="0.5" value="1"></label></div>
  <p class="note">الأصناف اللي رصيدها في ملف ALL أكبر من الحد، ومتباعتش خالص في فترة ملف البيع.</p></div>
 <div id="rkOut"></div>
</div>`);
