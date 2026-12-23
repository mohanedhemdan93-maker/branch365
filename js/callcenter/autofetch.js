/* Call Center: جلب الشيت تلقائيًا من الموقع (Apps Script) */
/* ===== جلب الشيت تلقائيًا من الموقع (Apps Script) ===== */
{const URL_='https://script.google.com/macros/s/AKfycbyCr9aVuy7Pl9MTRfHwlGzGQjBzCAlzndP9Hz8oW91wTnQiNC1I5sGIzg9A2xYp0QoG/exec',MAXD=5,S=$('#afS'),B=$('#afB'),K=$('#afK'),F=$('#afF'),T=$('#afT');
 const iso=d=>d.toISOString().slice(0,10),add=(d,n)=>new Date(d.getTime()+n*864e5);
 try{K.value=localStorage.getItem('afKey')||''}catch(e){}
 {const eye=$('#afEye');if(eye)eye.onclick=()=>{K.type=K.type=='password'?'text':'password'}}
 {const t=new Date(),n=new Date(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate()));T.value=iso(n);F.value=iso(add(n,-4))}
 const msg=(t,err)=>{S.textContent=t;S.style.color=err?'#c0392b':''};
 const b64=x=>{const a=atob(x),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);return u};
 const call=async(p)=>{let r;
  try{r=await fetch(URL_+'?'+new URLSearchParams(p))}catch(e){throw new Error('تعذّر الاتصال بالسكريبت (غالبًا إضافة/شبكة بتمنع script.google.com، أو الصفحة مفتوحة من مكان بيمنع الاتصال الخارجي)')}
  const t=await r.text();let j;
  try{j=JSON.parse(t)}catch(e){throw new Error('الرد مش بالشكل المتوقع (كود '+r.status+'): '+t.replace(/<[^>]*>/g,' ').slice(0,140))}
  if(!j.ok)throw new Error(j.error||'خطأ غير معروف');return j};
 const lim=(p,ms,txt)=>{let to;return Promise.race([p,new Promise((_,rej)=>{to=setTimeout(()=>rej(new Error(txt)),ms)})]).finally(()=>clearTimeout(to))};
 const get=async(a,b,key,onp)=>{
  await lim(call({key,action:'ping'}),30000,'السكريبت مش بيرد (انتهت مهلة الاتصال)');
  const st=await lim(call({key,action:'start',from:a,to:b}),330000,'انتهت المهلة (5 دقايق) من غير رد');
  const out=[];
  for(let i=0;i<st.parts;i+=8){onp&&onp(Math.min(i+8,st.parts),st.parts);out.push((await lim(call({key,action:'part',id:st.id,i,k:8}),60000,'تعطّل تحميل جزء من الملف')).data)}
  call({key,action:'done',id:st.id}).catch(()=>{});
  return {base64:out.join('')}};
 B.onclick=async()=>{
  const key=K.value.trim();
  if(!key)return msg('اكتب مفتاح الوصول أولًا',1);
  if(!F.value||!T.value||F.value>T.value)return msg('راجع التاريخ: من لازم يكون قبل إلى',1);
  const ch=[];for(let a=new Date(F.value+'T00:00:00Z'),end=new Date(T.value+'T00:00:00Z');a<=end;a=add(a,MAXD)){const b=add(a,MAXD-1);ch.push([iso(a),iso(b>end?end:b)])}
  if(ch.length>14&&!confirm('المدة هتتقسّم على '+ch.length+' جزء وده ممكن ياخد أكتر من 10 دقايق. نكمل؟'))return;
  B.disabled=true;const files=[];
  try{
   for(let i=0;i<ch.length;i++){
    const [a,b]=ch[i];let j=null,last=null;
    for(let t=0;t<2&&!j;t++){const base='جاري جلب الجزء '+(i+1)+' من '+ch.length+' ('+a+' → '+b+')'+(t?' — محاولة تانية':'')+' ... ما تقفلش الصفحة',t0=Date.now();msg(base);let pp='';const iv=setInterval(()=>msg(base+' — '+Math.round((Date.now()-t0)/1000)+' ثانية'+pp),1000);try{j=await get(a,b,key,(x,y)=>{pp=' — تحميل الملف '+x+'/'+y})}catch(e){last=e}finally{clearInterval(iv)}}
    if(!j)throw new Error('الجزء '+(i+1)+' ('+a+' → '+b+') فشل: '+last.message);
    files.push(new File([b64(j.base64)],'PrepareSheet_'+a+'_'+b+'.xlsx'));
   }
   msg('تم جلب '+files.length+' ملف — جاري التحليل ...');
   await load(files);
   try{localStorage.setItem('afKey',key)}catch(e){}
   msg('تم الجلب والتحليل ('+F.value+' → '+T.value+', '+files.length+' جزء)');
  }catch(e){
   const m=String(e.message||e);
   if(m.includes('غير صحيح')){try{localStorage.removeItem('afKey')}catch(x){}K.value='';K.type='password';msg('مفتاح الوصول غير صحيح — اكتبه تاني بنفسك (اضغط 👁 علشان تتأكد من اللي اتكتب). لو المتصفح بيملا الخانة لوحده بكلمة سر محفوظة امسحها واكتب المفتاح.',1);K.focus()}
   else msg(m+' — لم يتم التحليل، حاول تاني.',1)}
  B.disabled=false};
}
