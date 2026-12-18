import re
from pathlib import Path
def replace(m):
 c=m[0][1:]
 v=int(c[:2],16)
 if c=='1d5a4c':return '#105aca'
 if v<42:return '#112c55'
 if v<77:return '#164d9e'
 if v<133:return '#536a89'
 if v<223:return '#cddbed'
 if v<232:return '#dae7f8'
 if v<241:return '#eaf2fe'
 return '#f5f8fe'
s=re.sub(r'#[a-f0-9]{6}',replace,Path('base.css').read_text())
s=s.replace('29,90,76','16,90,202').replace('16,63,52','11,50,128')
Path('site/site.css').write_text(s+'\n'+Path('blue.css').read_text()+'\n'+(Path('flow.css').read_text() if Path('flow.css').exists() else ''))

