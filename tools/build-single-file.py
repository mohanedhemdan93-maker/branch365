#!/usr/bin/env python3
"""
يجمّع المشروع كله (css + views + js + الصور) في ملف HTML واحد: dist/index.html
الاستخدام (من داخل مجلد المشروع):   python3 tools/build-single-file.py
مفيد لو عايز ترفع ملف واحد بس، أو لو هتستخدم زرار "نسخة HTML بالبيانات" في Call Center.
"""
import re, base64, os, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out=sys.argv[1] if len(sys.argv)>1 else os.path.join(ROOT,'dist','index.html')
rd=lambda p:open(os.path.join(ROOT,p),encoding='utf-8').read()
html=rd('index.html')
html=re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">',lambda m:'<style>\n'+rd(m.group(1))+'\n</style>',html)
html=re.sub(r'<script src="((?:js|views)/[^"]+)"></script>',lambda m:'<script>\n'+rd(m.group(1)).replace('</script>','<\\/script>')+'\n</script>',html)
def img(m):
    p=os.path.join(ROOT,m.group(1)); b=base64.b64encode(open(p,'rb').read()).decode()
    return 'src="data:image/jpeg;base64,'+b+'"'
html=re.sub(r'src="(assets/[^"]+)"',img,html)
# الصور اللي بتتحط من جوه ملفات الـ views/js بعد ما اتدمجت
html=re.sub(r'src=\\?"(assets/[^"\\]+)\\?"',lambda m:img(m),html)
os.makedirs(os.path.dirname(out),exist_ok=True)
open(out,'w',encoding='utf-8').write(html)
print('تم:',out,round(len(html)/1024),'KB')
