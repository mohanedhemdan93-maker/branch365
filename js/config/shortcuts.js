/* ============================================================
   اختصارات المواقع في الصفحة الرئيسية
   - لإضافة اختصار عام: ضيف سطر جديد (id لازم يكون فريد).
   - صلاحية رؤية كل اختصار بتتحدد لكل يوزر من لوحة المستخدمين.
   - اختصارات خاصة بيوزر واحد بتتضاف من لوحة المستخدمين نفسها.
   ============================================================ */
const SHORTCUTS=[
  {id:'s1',label:"عدد الساعات",url:"https://docs.google.com/spreadsheets/d/1yXGpk8N9ljcEZdobn3V7PR9hAiG1I8ONYp8Jy35es1A/edit?pli=1&gid=1188839488#gid=1188839488"},
  {id:'s2',label:"شيت التحضير",url:"https://altarshoubywhats.com/Chat/IndexIn"},
  {id:'s3',label:"الأبلكاشن",url:"https://admin.alabdellatif-tarshouby.com/pages/home"},
  {id:'s4',label:"روبوست",url:"https://tarshouby.roboost.app/#/dispatch/dashboard"},
  {id:'s5',label:"إدارة",url:"http://172.16.200.231"},
  {id:'s6',label:"ب.ترانسفير",url:"https://ta7welat-branch-only.vercel.app"},
  {id:'s7',label:"وصولات الإيداع",url:"https://docs.google.com/spreadsheets/d/1SsqprxBW2cMO7s8xNdxWWac4HGTskoAjj_--ryIg_wM/edit?gid=492823150#gid=492823150"},
  {id:'s8',label:"حوافز الصيدليات",url:"https://docs.google.com/spreadsheets/d/1VlWPKaVaqGjcqTHArfmnGvin4-4DhvOb6ZQiOa69VNo/edit?gid=1669332924#gid=1669332924"},
  {id:'s9',label:"HR-فورم",url:"https://drive.google.com/drive/folders/1dNZcOmYJybyzSR114jTNCktWmlgvCIJb"},
  {id:'s10',label:"توزيع الفروع HR",url:"https://docs.google.com/spreadsheets/d/1dl31CYVwPYez5BH3zMz6CXZOGO-fEWWG/edit?pli=1&gid=1701554260#gid=1701554260"},
  {id:'s11',label:"الخصومات والسلف",url:"https://tarshouby19121.web.app"},
  {id:'s12',label:"ساعات الزيارات",url:"https://regional-manager-s-working-hours.vercel.app"},
  {id:'s13',label:"شيت المعدلات",url:"https://docs.google.com/spreadsheets/d/1Wxu9cW6DEULlJV4S0ShK9HBo8gNt38aX/edit?usp=drivesdk&ouid=114282048084499224712&rtpof=true&sd=true"},
  {id:'s14',label:"الجيميل",url:"https://mail.google.com/"},
];
function renderShortcuts(){
  const nav=document.getElementById('homeLinks');if(!nav)return;
  nav.innerHTML='';
  SHORTCUTS.forEach(s=>nav.appendChild(makeShortcut(s.label,s.url,s.id)));
}
function makeShortcut(label,url,id){
  const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.dir='auto';a.textContent=label;
  if(id)a.dataset.sc=id;return a;
}
renderShortcuts();
