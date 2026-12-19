/* ============================================================
   صفحة: Store: صفحة المخزن الرئيسية (رفع الملفات + الأزرار + الرسومات)
   عدّل الـ HTML هنا (جوه علامات ` `).
   التنسيق: css/store.css + store-reports.css   |   المنطق: js/pages/store.js
   ============================================================ */
Views.add(`<div id="store" hidden>
 <div class="sbar"><button class="bk" data-p="home">⮌ الرئيسية الكبرى</button><h1>Store</h1></div>
 <div class="box" id="stUp"><h2>رفع الملفات (مرة واحدة تخدم كل الصفحات)</h2>
  <div class="upg2">
   <label class="drop" id="stDz"><input id="stFi" type="file" accept=".htm,.html" multiple hidden><span class="tt">اسحب ملف ALL وملف البيع هنا (مع بعض)</span><span class="btn">اختيار الملفات</span><span class="note">البرنامج بيتعرف لوحده مين ملف ALL ومين ملف البيع</span></label>
   <div>
    <div class="note" id="stA">ملف ALL: لم يتم الرفع بعد</div>
    <div class="note" id="stS" style="margin-top:6px">ملف البيع: لم يتم الرفع بعد</div>
    <label class="stl">الرصيد المعتمد <select id="stBal"><option value="bal">الرصيد</option><option value="av">الرصيد المتاح</option></select></label>
    <button class="bk" id="stClr" type="button" style="margin-top:8px">مسح الملفات</button>
   </div>
  </div>
  <div class="note" id="stMsg"></div>
  <div class="note" id="stRun"></div>
  <div id="stMatch"></div>
 </div>
 <details class="box" id="stClsBox"><summary><b>تصنيفات الأصناف</b> <span class="note" id="stClsSt"></span></summary>
  <div class="afr" style="margin-top:10px"><label style="flex:1;min-width:280px">رابط تصنيفات الأكواد (Google Apps Script)<input type="text" id="stClsUrl" placeholder="https://script.google.com/macros/s/.../exec" style="width:100%"></label><button class="bk" id="stClsGo" type="button">حفظ وتحديث الآن</button></div>
  <div class="tools" style="margin-top:8px"><label class="chk">أو ارفع ملف التصنيفات (Excel/CSV): <input type="file" id="stClsFi" accept=".xlsx,.xls,.csv"></label></div>
  <div class="note" id="stClsMsg"></div>
 </details>
 <div class="sg">
  <button class="pb main" data-p="short"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg><b>طلبية النواقص</b><small>النواقص المسجلة ومعدل بيعها ونسب التوفر</small></button>
  <button class="pb main" data-p="gh"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.3 6.7 19.1l1-5.8L3.5 9.2l5.9-.9z"/></svg><b>طلبية الغوالي</b><small>أصناف غالية اتباعت ورصيدها قليل</small></button>
  <button class="pb main" data-p="rk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2"/><path d="M9 2h6"/></svg><b>الرواكد</b><small>أصناف رصيدها موجود ومتباعتش</small></button>
  <button class="pb main" data-p="last"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/></svg><b>آخر قطعة</b><small>أصناف اتباعت ورصيدها بقى صفر للتعويض</small></button>
  <button class="pb main" data-p="rt"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg><b>ضبط المعدلات</b><small>أصناف (غير النواقص) رصيدها لا يكفي بيع 4 أيام</small></button>
 </div>
 <div id="stRep"></div>
</div>`);
