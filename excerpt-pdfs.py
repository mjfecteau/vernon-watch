"""Create fresh text-only sheets from the public allowlist. No scan or OCR inputs."""
from pathlib import Path
import json,re,hashlib,os
from reportlab.pdfgen import canvas
from reportlab.lib.utils import simpleSplit
from reportlab.lib.colors import HexColor
from pypdf import PdfReader
from io import BytesIO
root=Path(__file__).resolve().parent
db=json.loads((root/'packets.json').read_text())
out=root/'site/library/2026'
out.mkdir(exist_ok=True,parents=True)
for d in db['rows']+[db['memo']]:
 if d.get('scan'):continue
 m=d['id']=='memo'
 buf=BytesIO()
 c=canvas.Canvas(buf,pagesize=(612,792),invariant=1)
 navy='#102f58';blue='#1155b4';grey='#435d78'
 c.setTitle('Vernon Watch | '+d['ref']);c.setAuthor('Vernon Watch')
 shown=[]
 def line(y,s,size=12,color=navy,b=False,x=44):
  c.setFont('Helvetica-Bold' if b else 'Helvetica',size);c.setFillColor(HexColor(color))
  assert c.stringWidth(s,'Helvetica-Bold' if b else 'Helvetica',size)<614-x-35,(s,d['ref'])
  c.drawString(x,y,s);shown.append(s)
 def paragraph(y,s,size=12,x=44,wd=518,color=navy):
  for t in simpleSplit(s,'Helvetica',size,wd):
   line(y,t,size,color,x=x);y-=size*1.36
  return y
 c.setFillColor(HexColor(navy));c.rect(0,709,612,83,fill=1,stroke=0)
 line(750,'Vernon Watch',21,'#ffffff',True)
 line(727,'MOUNT VERNON    /    NEW YORK                                      LIBRARY     /     2026',10,'#d2e6ff',True)
 line(667,('Shared memo   /   ' if m else '')+d['ref'],23,navy,True)
 line(643,'MVPD   /   Source pages · Páginas de origen    '+d['pages'],11,grey)
 c.setFillColor(HexColor('#edf4ff'));c.roundRect(43,536,526,87,8,fill=1,stroke=0)
 line(600,'TRANSCRIBED EXCERPT    /    EXTRACTO TRANSCRITO      ·      p. '+str(d['page']),10,blue,True,56)
 assert paragraph(574,'“'+d['quote']+'”',13,56,489)>=536
 y=506
 for i in (0,1):
  line(y,('ENGLISH','ESPAÑOL')[i],10,blue,True)
  y-=23
  for field,title in [('what',('What the memo says','Qué dice el memorando') if m else ('What was alleged','Qué se denunció')),('result',('How it is counted','Cómo se cuenta') if m else ('What the review shows','Qué indica la revisión'))]:
   line(y,title[i],12,navy,True);y=paragraph(y-17,d[field][i],11.5)-10
  y-=13
 assert y>=106,(d['id'],y)
 c.setStrokeColor(HexColor('#d0dfeb'));c.line(44,106,568,106)
 paragraph(88,'Redacted extract. Names and surrounding text omitted. Page numbers refer to the October 2026 records release. A recommendation alone cannot confirm final discipline.',9.5,color=grey)
 paragraph(57,'Extracto sin nombres ni texto circundante. Las páginas corresponden a los documentos de octubre de 2026. Una recomendación por sí sola no confirma una sanción definitiva.',9.5,color=grey)
 line(17,'vernonwatch.com/library/?complaints=2026',9,blue,True)
 c.showPage();c.save()
 body=buf.getvalue()
 pdf=PdfReader(BytesIO(body),strict=True)
 assert len(pdf.pages)==1 and not pdf.attachments
 page=pdf.pages[0]
 assert '/Annots' not in page and '/XObject' not in page['/Resources'] and '/AcroForm' not in pdf.trailer['/Root']
 assert not re.search(r'@|/Users/|/home/|\d{5}|@|\bDOB\b',page.extract_text())
 assert page.extract_text().split()==(' '.join(shown)).split(),d['id']
 (out/(d['id']+'.pdf')).write_bytes(body)
print('Validated every text span and absence of embedded images, links, forms and attachments on new sheets. Original scan packets were preserved.')
