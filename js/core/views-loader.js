/* يضيف كل صفحة (من مجلد views/) جوه .wrap بنفس ترتيب الملفات في index.html */
const Views={
  root:document.getElementById('views'),
  add(html){this.root.insertAdjacentHTML('beforeend',html)}
};
