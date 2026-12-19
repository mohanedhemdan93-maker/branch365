/* ============================================================
   صفحة: Bank: مقابلات الزملاء وعدد العمليات
   عدّل الـ HTML هنا (جوه علامات ` `).
   التنسيق: css/bank.css   |   المنطق: js/pages/bank.js
   ============================================================ */
Views.add(`<div id="bank" hidden>
 <div class="sbar"><button class="bk" data-p="home">⮌ الرئيسية الكبرى</button><h1>Bank</h1><span class="note" id="bkSt"></span></div>
 <div class="sg bk-sg" id="bkTabs">
  <button type="button" class="pb main" data-tab="iv" aria-selected="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16.5 14.2c2.6.3 4.5 2.4 4.5 5.1"/></svg><b>مقابلات الزملاء</b><small>تسجيل المقابلات وتقييماتها وتقرير الفروع</small></button>
  <button type="button" class="pb main" data-tab="op" aria-selected="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg><b>عدد العمليات</b><small>رفع سجل الحركة وتقرير عدد العمليات</small></button>
 </div>

 <div id="bkIv">
  <div class="box" id="bkFm"><h2 id="bkFh">إضافة مقابلة</h2>
   <div class="afr">
    <label>التاريخ<input type="date" id="ivDate"></label>
    <label>الفرع<input type="text" id="ivBr" list="ivBrL" placeholder="اسم الفرع"></label>
    <label>مسلسل الأوردر<input type="text" id="ivSer" placeholder="رقم المسلسل"></label>
    <label>اسم الزميل<input type="text" id="ivNm" list="ivNmL" placeholder="اسم الزميل"></label>
    <label>التقييم بدون بونص (من 100)<input type="number" id="ivRw" min="0" max="100" step="0.5" placeholder="مثال 85" style="min-width:150px;width:150px"></label>
    <label>التقييم بالبونص (حتى 110)<input type="number" id="ivRb" min="0" max="110" step="0.5" placeholder="مثال 105" style="min-width:150px;width:150px"></label>
   </div><datalist id="ivBrL"></datalist><datalist id="ivNmL"></datalist>
   <div class="ivi" id="ivItems"></div>
   <div class="afr" style="margin-top:10px"><label style="flex:1;min-width:240px">ملاحظات (اختياري)<input type="text" id="ivNote" style="width:100%"></label></div>
   <div class="tools" style="margin-top:12px"><button class="bk" id="ivAdd" type="button">إضافة المقابلة</button><button class="bk" id="ivCancel" type="button" style="background:#777" hidden>إلغاء التعديل</button><button class="bk" id="ivAll1" type="button" style="background:#007a3d">كل البنود صح</button><span class="note" id="ivMsg"></span></div>
  </div>
  <div class="box"><h2 id="bkRh">تقرير المقابلات</h2>
   <div class="tools"><label>الفرع: <select id="rpBr"></select></label><label>من <input type="date" id="rpFrom"></label><label>إلى <input type="date" id="rpTo"></label><label class="chk"><input type="checkbox" id="rpExtra" checked> مقابلة إضافية لكل زميل بأعلى تقييم بالبونص</label><button class="bk" id="ivX" type="button">تصدير Excel</button></div>
   <div id="rpOut"></div></div>
  <div class="box"><h2 id="bkLh">المقابلات المسجلة</h2><div class="scr" id="ivList"></div></div>
 </div>

 <div id="bkOp" hidden>
  <div class="box"><h2 id="opUh">رفع ملف سجل الحركة (عدد العمليات)</h2>
   <div class="upg2">
    <label class="drop" id="opDz"><input id="opFi" type="file" accept=".htm,.html" multiple hidden><span class="tt">اسحب ملف سجل الحركة التفصيلي هنا</span><span class="btn">اختيار الملفات</span></label>
    <div><div id="opLs"></div><div class="note" id="opMsg"></div>
     <div class="tools" style="margin-top:10px"><label>الفرع: <select id="opBr"></select></label><button class="bk" id="opX" type="button">تصدير Excel</button><button class="bk" id="opClr" type="button" style="background:#777">مسح الملفات المحفوظة</button></div></div>
   </div></div>
  <div id="opOut"></div>
 </div>
</div>`);
