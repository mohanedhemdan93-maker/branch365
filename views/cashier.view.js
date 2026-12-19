/* ============================================================
   صفحة: Cashier: تقفيل الخزائن
   عدّل الـ HTML هنا (جوه علامات ` `).
   التنسيق: css/cashier.css   |   المنطق: js/pages/cashier.js
   ============================================================ */
Views.add(`<div id="cashier" hidden>
 <div class="sbar"><button class="bk" data-p="home">⮌ الرئيسية الكبرى</button><h1>Cashier</h1><span class="note" id="csSt"></span></div>
 <div class="box" id="csUp"><h2>رفع تقارير تقفيل الخزائن</h2>
  <div class="upg2">
   <label class="drop" id="csDz"><input id="csFi" type="file" accept=".pdf,application/pdf" multiple hidden><span class="tt">اسحب تقارير PDF هنا (تقرير لكل خزينة)</span><span class="btn">اختيار التقارير</span></label>
   <div><div id="csLs"></div><div class="note" id="csMsg"></div>
    <div class="tools" style="margin-top:10px"><button class="bk" id="csX" type="button">تصدير Excel لكل الخزائن</button><button class="bk" id="csClr" type="button" style="background:#777">مسح كل البيانات المحفوظة</button></div></div>
  </div></div>
 <div class="box" id="csSet"><h2>الإعدادات</h2><div class="afr">
  <label>العجز المسموح من النقدي (من كل 10,000) <input type="number" id="csPerm" min="0" step="0.5" value="5"></label>
  <label>أقل صافي عجز يظهر في الجدول <input type="number" id="csMin" min="0" step="1" value="0"></label></div></div>
 <div id="csOut"></div>
</div>`);
