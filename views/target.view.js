/* ============================================================
   صفحة: Target: تحليل مبيعات الفروع والتارجت
   عدّل الـ HTML هنا (جوه علامات ` `).
   التنسيق: css/target.css   |   المنطق: js/pages/target.js
   ============================================================ */
Views.add(`<div id="target" hidden>
 <div class="sbar"><button class="bk" data-p="home">⮌ الرئيسية الكبرى</button><h1>Target</h1><span class="note" id="tg_sub"></span></div>
 <div class="box"><div class="tgup">
  <label class="dz"><input type="file" id="tg_fi" multiple accept=".xlsx,.xlsm,.xls"><b>ارفع شيتات الإكسل</b><span class="note">أو اسحبها هنا. كل ملف يمثل شهر، ويمكن رفع عدة شهور وسنوات مرة واحدة.</span></label>
  <div><div id="tg_ls"></div><div id="tg_msg" class="note"></div><button class="bt" id="tg_clr" type="button" style="margin-top:10px">مسح كل البيانات المحفوظة</button></div>
 </div></div>
 <nav id="tg_navb"></nav>
 <div id="tg_av"></div><div id="tg_ov" hidden></div><div id="tg_fv" hidden></div><div id="tg_sv" hidden></div>
</div>`);
