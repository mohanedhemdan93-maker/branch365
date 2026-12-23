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
  <div class="lsk-wrap"><span class="note">الأصناف المعروضة (اختار نوع أو أكتر):</span><div class="seg" id="lsKind" role="group" aria-label="الأصناف المعروضة"><button type="button" data-v="all" class="on" aria-pressed="true">الكل</button><button type="button" data-v="g" aria-pressed="false" title="سعر الوحدة أكبر من حد الغوالي في إعدادات طلبية الغوالي">الغوالي</button><button type="button" data-v="n" aria-pressed="false" title="أصناف فيها C# أو B# أو NA#">النواقص</button><button type="button" data-v="j" aria-pressed="false" title="أصناف فيها #g">الجدول (#g)</button><button type="button" data-v="c" aria-pressed="false">العادية</button></div></div>
  <p class="note">الأصناف اللي اتباعت في فترة ملف البيع، ورصيدها في ملف ALL بقى صفر (أو أقل من الحد)، يعني بيعت آخر قطعة منها.</p></div>
 <div id="lsOut"></div>
</div>`);
