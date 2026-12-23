/* ============================================================
   صفحة: Store › ضبط المعدلات
   عدّل الـ HTML هنا (جوه علامات ` `).
   التنسيق: css/store.css   |   المنطق: js/pages/store.js
   ============================================================ */
Views.add(`<div id="rt" hidden>
 <div class="sbar"><button class="bk" data-p="store">⮌ المخزن</button><h1>ضبط المعدلات</h1><span class="note stst"></span></div>
 <div class="box"><h2>الإعدادات</h2><div class="afr">
  <label>عدد أيام التغطية المطلوبة <input type="number" id="rtDays" min="1" step="1" value="4"></label>
  <label>الصنف يُحسب إذا باع أكثر من <input type="number" id="rtMin" min="0" step="0.5" value="0"></label></div>
  <p class="note">الأصناف اللي اتباعت في فترة ملف البيع ورصيدها في ملف ALL لا يكفي بيع عدد الأيام المحدد (الافتراضي 4)، بمعدل البيع اليومي = مبيعات الفترة ÷ عدد أيامها. <b>الأصناف اللي اسمها فيه C# أو B# أو NA# (النواقص) مستبعدة</b> لأن ليها صفحة طلبية النواقص.</p></div>
 <div id="rtOut"></div>
</div>`);
