/* ============================================================
   خريطة الصلاحيات — هنا بتتحدد "كل حاجة" ممكن تتحكم فيها لكل يوزر
   كل سطر = صلاحية واحدة:  P(مفتاح, الاسم الظاهر, النوع, محدّدات العناصر...)
   - النوع: page (صفحة) | tab (تبويب) | section (قسم/جدول) | action (زر/رفع/تصدير)
   - المحدّد: CSS selector عادي، أو كائن:
       {q:'selector', has:'نص في عنوان القسم', up:'.box', nth:0}
         has = يختار العناصر اللي عنوانها (h2/summary) فيه النص
         up  = يطبّق الصلاحية على أقرب عنصر أب بالـ selector ده
         nth = يختار عنصر واحد بالترتيب
   - لإضافة صلاحية جديدة: ضيف سطر P(...) في الجروب المناسب، وهتظهر تلقائيًا في لوحة المستخدمين.
   - الافتراضي: أي صلاحية مش متحددة للمستخدم = مخفية (المطور admin بيشوف كل حاجة).
   ============================================================ */
const PERM_GROUPS=[];
(function(){
  const G=(id,title,opts={})=>{const g={id,title,gate:opts.gate||null,parent:opts.parent||null,items:[]};PERM_GROUPS.push(g);
    return (k,t,kind,...s)=>{g.items.push({k,t,kind,s});if(opts.gate&&g.items.length==1)g.gate=k}};

  /* ---------- الصفحة الرئيسية ---------- */
  let P=G('home','الصفحة الرئيسية الكبرى');
  P('page.Manager','زر Manager (قريبًا)','page','#portal .pb[data-p="Manager"]');
  P('home.hier','بلوك أسماء المديرين (رئيس القطاع / Regional / Area)','section','#portal .hier');
  /* اختصارات المواقع (link.*) بتتضاف تلقائيًا من js/config/shortcuts.js في الجروب 'links' */

  /* ---------- Regional Managers ---------- */
  P=G('rm','Regional Managers',{gate:'page.RegionalManagers'});
  P('page.RegionalManagers','دخول الصفحة (زر الصفحة الرئيسية + الصفحة نفسها)','page','#portal .pb[data-p="Regional Managers"]','#rm');
  const V=G('rm.visits','Regional Managers › Visits (زيارات الفروع)',{parent:'rm',gate:'rm.visits'});
  V('rm.visits','دخول Visits (المربع + الصفحة)','page','#rm .sg .pb[data-p="visits"]','#visits');
  V('rm.visits.new','تسجيل زيارة جديدة','action','#visNew');
  /* ملحوظة: التعليق على الزيارات لرئيس القطاع فقط (حسب الدور)، ومدير الفرع/اليوزر بدون دور مش بيفتح Visits */

  /* ---------- Managers evaluation (جوه Regional Managers) ---------- */
  P=G('mgr','Regional Managers › Managers evaluation — تقييم المديرين',{parent:'rm',gate:'page.ManagersEvaluation'});
  P('page.ManagersEvaluation','دخول الصفحة (المربع + الصفحة نفسها)','page','#rm .sg .pb[data-p="Managers evaluation"]','#mgr');
  const Q=G('mgr.eval','Regional Managers › Managers evaluation › تقييمات المديرين',{parent:'mgr',gate:'mgr.eval'});
  Q('mgr.eval','دخول تقييمات المديرين (المربع + الصفحة)','page','#mgr .sg .pb[data-p="mgrEval"]','#mgrEval');
  /* ملحوظة: داخل تقييمات المديرين، الصلاحيات حسب "الدور" (رئيس القطاع / مدير إقليمي / مدير منطقة) من لوحة المستخدمين */

  /* ---------- Call Center ---------- */
  P=G('cc','Call Center — تحليل المحضرين',{gate:'page.cc'});
  P('page.cc','دخول الصفحة (زر الصفحة الرئيسية + الصفحة نفسها)','page','#portal .pb[data-p="cc"]','#cc');
  P('cc.upload','رفع شيتات Excel','action','#dz');
  P('cc.autofetch','جلب الشيت تلقائيًا من الموقع','action','#af');
  P('cc.files','قائمة الملفات المرفوعة','section','#flw');
  P('cc.range','فترة التحليل (من/إلى)','section','#rg');
  P('cc.export.xlsx','تصدير Excel','action','#bx');
  P('cc.export.pdf','تصدير PDF','action','#bp');
  P('cc.export.html','نسخة HTML بالبيانات','action','#bs');
  [['home','الصفحة الرئيسية للتحليل'],['t1','النتيجة الكلية'],['t2','مقارنة الفروع'],['t3','أعلى 15 أوردر'],['t4','الشيفتات'],['t5','مقارنة المحضرين'],['t7','التوصيات'],['t9','تقارير متنوعة'],['t10','تحليلات الفرع الواحد'],['t11','مراجعة التلاعبات'],['t14','مقارنة فترتين'],['t8','شرح القواعد'],['t12','شرح سحبات الشيت'],['t13','تحليل الاستعجالات']]
    .forEach(([t,l])=>P('cc.tab.'+t,'تبويب: '+l,'tab','#nv button[data-t="'+t+'"]'));

  /* ---------- Store ---------- */
  P=G('store','Store — المخزن',{gate:'page.Store'});
  P('page.Store','دخول الصفحة (زر الصفحة الرئيسية + الصفحة نفسها)','page','#portal .pb[data-p="Store"]','#store');
  P('store.upload','رفع ملفات ALL والبيع','action','#stUp');
  const STORE=[['short','sh','طلبية النواقص',0],['gh','gh','طلبية الغوالي',1],['rk','rk','الرواكد',2],['last','ls','آخر قطعة',3],['rt','rt','ضبط المعدلات',4]];
  STORE.forEach(([pg,k,title,i])=>{
    const Q=G('store.'+pg,'Store › '+title,{parent:'store',gate:'store.'+pg});
    Q('store.'+pg,'دخول التقرير (زر المخزن + رسم الصفحة الرئيسية + الصفحة)','page','#store .sg .pb[data-p="'+pg+'"]',{q:'#stRep .hrep',nth:i},'#'+pg);
    Q('store.'+pg+'.settings','الإعدادات','section','#'+pg+' > .box');
    Q('store.'+pg+'.perf','مستوى الأداء (الرسومات)','section',{q:'#'+k+'Out .box',has:'مستوى الأداء'});
    Q('store.'+pg+'.branches','جدول ملخص الفروع','section',{q:'#'+k+'Out details.tbd',has:'ملخص الفروع'});
    Q('store.'+pg+'.classes','جدول ملخص حسب التصنيف','section',{q:'#'+k+'Out details.tbd',has:'ملخص حسب التصنيف'});
    Q('store.'+pg+'.list','قائمة الأصناف (التفاصيل)','section',{q:'#'+k+'L',up:'.box'});
    Q('store.'+pg+'.export','تصدير Excel','action','#'+pg+' button[id$="X"]');
  });

  /* ---------- Target ---------- */
  P=G('target','Target — تحليل المبيعات والتارجت',{gate:'page.Target'});
  P('page.Target','دخول الصفحة (زر الصفحة الرئيسية + الصفحة نفسها)','page','#portal .pb[data-p="Target"]','#target');
  P('target.upload','رفع شيتات المبيعات','action','#target > .box');
  P('target.clear','مسح كل البيانات المحفوظة','action','#tg_clr');
  [['a','التحقيق'],['o','البنك والدليفري'],['f','تارجت العام القادم'],['s','درجات المديرين']]
    .forEach(([t,l])=>P('target.tab.'+t,'تبويب: '+l,'tab','#tg_navb button[onclick*="\'tab\',\''+t+'\'"]'));

  /* ---------- Cashier ---------- */
  P=G('cashier','Cashier — تقفيل الخزائن',{gate:'page.Cashier'});
  P('page.Cashier','دخول الصفحة (زر الصفحة الرئيسية + الصفحة نفسها)','page','#portal .pb[data-p="Cashier"]','#cashier');
  P('cashier.upload','رفع تقارير الخزائن (PDF)','action','#csUp');
  P('cashier.export','تصدير Excel لكل الخزائن','action','#csX');
  P('cashier.clear','مسح كل البيانات المحفوظة','action','#csClr');
  P('cashier.settings','الإعدادات (العجز المسموح)','section','#csSet');
  P('cashier.report','جدول العجز والزيادة','section','#csOut');

  /* ---------- Bank ---------- */
  P=G('bank','Bank — مقابلات الزملاء وعدد العمليات',{gate:'page.Bank'});
  P('page.Bank','دخول الصفحة (زر الصفحة الرئيسية + الصفحة نفسها)','page','#portal .pb[data-p="Bank"]','#bank');
  P('bank.iv','تبويب: مقابلات الزملاء','tab','#bkTabs button[data-tab="iv"]','#bkIv');
  P('bank.iv.form','إضافة / تعديل مقابلة','section','#bkFm');
  P('bank.iv.report','تقرير المقابلات','section',{q:'#rpOut',up:'.box'});
  P('bank.iv.list','المقابلات المسجلة','section',{q:'#ivList',up:'.box'});
  P('bank.op','تبويب: عدد العمليات','tab','#bkTabs button[data-tab="op"]','#bkOp');
  P('bank.op.upload','رفع ملف سجل الحركة','action',{q:'#opUh',up:'.box'});
  P('bank.op.export','تصدير Excel','action','#opX');
  P('bank.op.clear','مسح الملفات المحفوظة','action','#opClr');
  P('bank.op.report','تقرير العمليات','section','#opOut');
})();

/* اختصارات المواقع: كل اختصار في js/config/shortcuts.js بيبقى صلاحية link.<id> */
(function(){
  const g={id:'links',title:'الأزرار الصغيرة في الصفحة الرئيسية (اختصارات المواقع) — علّم على اللي يظهر لهذا المستخدم',gate:null,parent:null,items:[]};
  (typeof SHORTCUTS!=='undefined'?SHORTCUTS:[]).forEach(s=>g.items.push({k:'link.'+s.id,t:s.label,kind:'link',s:['#homeLinks a[data-sc="'+s.id+'"]']}));
  PERM_GROUPS.splice(1,0,g);
})();
