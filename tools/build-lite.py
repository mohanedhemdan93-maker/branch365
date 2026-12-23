#!/usr/bin/env python3
"""
نسخة مصغّرة في ملف HTML واحد: صفحة رئيسية فيها زرار Store وBank وCashier فقط (من غير تسجيل دخول).
الاستخدام (من داخل مجلد المشروع):   python3 tools/build-lite.py [المسار الناتج]
الناتج الافتراضي: dist/branch360-lite.html
"""
import re, base64, os, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out=sys.argv[1] if len(sys.argv)>1 else os.path.join(ROOT,'dist','branch360-lite.html')
rd=lambda p:open(os.path.join(ROOT,p),encoding='utf-8').read()

# ---------- رأس الصفحة (المكتبات والخطوط) من index.html ----------
idx=rd('index.html')
head=idx[:idx.index('<link rel="stylesheet" href="css/base.css">')]
head=head.replace('<title>Branch 360 |','<title>Branch 360 Lite |')
css=''.join('<style>\n'+rd('css/'+f)+'\n</style>\n' for f in ['base.css','portal.css','callcenter.css','store.css','cashier.css','bank.css','store-reports.css'])
css+='''<style>
/* النسخة المصغّرة: 3 أزرار بس، متوسطة في الصفحة */
.pg4{grid-template-columns:repeat(3,minmax(0,1fr))!important}
.pg4 .pb{grid-column:auto!important;grid-row:auto!important}
@media (max-width:760px){.pg4{grid-template-columns:1fr!important}}
</style>
'''

# ---------- الصفحة الرئيسية المصغّرة ----------
def view_html(name):
    s=rd('views/%s.view.js'%name)
    m=re.search(r'Views\.add\(`(.*)`\);',s,re.S)
    return m.group(1)
portal=view_html('portal')
portal=re.sub(r'<nav class="lk"[^>]*></nav>\s*','',portal)                     # الاختصارات الصغيرة
portal=re.sub(r'\s*<div class="hier">.*?</div>\s*</div>\s*(?=<div class="pf">)','\n ',portal,flags=re.S)  # بلوك أسماء المديرين
def btn(p):
    m=re.search(r'<button class="pb[^"]*" data-p="%s"[^>]*>.*?</button>'%re.escape(p),portal,re.S); assert m,p
    return m.group(0)
keep=[btn('Store'),btn('Bank'),btn('Cashier')]
portal=re.sub(r'<div class="pg4">.*?</div>','<div class="pg4">\n  '+'\n  '.join(keep)+'\n </div>',portal,count=1,flags=re.S)
assert 'class="hier"' not in portal and 'homeLinks' not in portal and 'Target' not in portal.replace('Dev','')

def esc_t(h): return h.replace('\\','\\\\').replace('`','\\`').replace('${','\\${')
views=[('portal',portal)]+[(n,view_html(n)) for n in ['cc','store','short','gh','rk','last','rt','cashier','bank']]
views_js=''.join('<script>\nViews.add(`%s`);\n</script>\n'%esc_t(h) for _,h in views)

nav='''/* تنقل النسخة المصغّرة: الرئيسية / Store (وتقاريره) / Bank / Cashier */
{const V=['portal','cc','store','short','gh','rk','last','rt','cashier','bank'].reduce((o,i)=>(o[i]=document.getElementById(i),o),{});
 const m={home:'portal',cc:'cc',store:'store',short:'short',gh:'gh',rk:'rk',last:'last',rt:'rt',cashier:'cashier',bank:'bank'};
 const show=w=>{Object.keys(V).forEach(k=>V[k].hidden=k!=m[w]);window.scrollTo(0,0)};
 document.querySelector('.wrap').addEventListener('click',e=>{const b=e.target.closest('#portal [data-p],#store [data-p],#short [data-p],#gh [data-p],#rk [data-p],#last [data-p],#rt [data-p],#cashier [data-p],#bank [data-p],header .bk[data-p]');if(!b)return;const p=b.dataset.p;
  if(p=='home')show('home');else if(p=='Store'||p=='store')show('store');else if(p=='short'||p=='gh'||p=='rk'||p=='last'||p=='rt')show(p);else if(p=='Cashier')show('cashier');else if(p=='Bank')show('bank')});
 if(document.getElementById('snap'))show('cc');
}
'''
logic=['js/callcenter/callcenter.js','@nav','js/shared/theme.js','js/config/store-tips.js','js/pages/store.js','js/shared/table-sort.js','js/pages/cashier.js','js/pages/bank.js','js/shared/date-lang.js']
logic_js=''
for f in logic:
    src=nav if f=='@nav' else rd(f)
    logic_js+='<script>\n'+src.replace('</script>','<\\/script>')+'\n</script>\n'

html=head+css+'''</head>
<body>
<button id="thm" type="button" aria-label="تبديل الوضع الليلي" title="الوضع الليلي / النهاري"></button>
<div class="wrap" id="views"></div>
<script>
const Views={root:document.getElementById('views'),add(html){this.root.insertAdjacentHTML('beforeend',html)}};
</script>
'''+views_js+logic_js+'</body>\n</html>\n'

def img(m):
    p=os.path.join(ROOT,m.group(1)); b=base64.b64encode(open(p,'rb').read()).decode()
    return 'src="data:image/jpeg;base64,'+b+'"'
html=re.sub(r'src=\\?"(assets/[^"\\]+)\\?"',img,html)
os.makedirs(os.path.dirname(out),exist_ok=True)
open(out,'w',encoding='utf-8').write(html)
print('تم:',out,round(len(html.encode('utf-8'))/1024),'KB')
