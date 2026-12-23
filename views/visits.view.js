/* ============================================================
   صفحة: Visits — تسجيل زيارات الفروع (داخل Regional Managers)
   المحتوى بيتبني من js/pages/visits.js داخل #visBox. حقول التقرير: js/config/visit-template.js
   التنسيق: css/visits.css (+ manager.css للكروت)
   ============================================================ */
Views.add(`<div id="visits" hidden>
 <div class="sbar"><button class="bk" data-p="rm">⮌ Regional Managers</button><h1>Visits</h1><span class="note" id="visSt"></span></div>
 <div id="visBox"><p class="note">جاري التحميل...</p></div>
</div>`);
