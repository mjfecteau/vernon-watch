from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlsplit
import subprocess,json,sys,os,shutil,time
base="http://127.0.0.1:8867"
rows=[]
proc=subprocess.Popen(['node','preview.js'],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
try:
 assert 'Local archive review only' in proc.stdout.readline()
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,**({'channel':'chrome'} if sys.platform=='darwin' else {'executable_path':shutil.which('chromium') or shutil.which('google-chrome')}))
  for lang in ['','es/']:
   for w in (320,375,768,1440):
    p=browser.new_page(viewport={'width':w,'height':850},reduced_motion='reduce')
    p.set_default_timeout(7000)
    errors=[];posts=[]
    p.on('pageerror',lambda exc:errors.append(str(exc)))
    p.on('request',lambda req:posts.append(req.method) if req.method!='GET' else None)
    p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.testCopy=text}})")
    p.goto(base+'/'+lang+'guide/#complaint-file')
    p.locator('#complaint-file').wait_for()
    assert not p.evaluate('document.documentElement.scrollWidth>innerWidth'),(w,lang)
    assert p.locator('#complaint-file .filing a').get_attribute('href').endswith('/FOIL-Request-Online-Form-77')
    for button,field,msg in [('copy-file','file-request','file-message'),('copy-request','request','copy-message')]:
     p.locator('#'+button).click()
     p.locator('#'+msg).filter(has_text='copiado' if lang else 'copied').wait_for()
     val=p.locator('#'+field).input_value()
     assert val==p.evaluate('window.testCopy') and len(val)>200
     assert ('expediente completo' if lang else 'civilian complaint file') in val if field=='file-request' else ('expediente completo' if lang else 'civilian complaint file') not in val
    p.evaluate("()=>{navigator.clipboard.writeText=async()=>{throw Error('disabled')}}")
    p.locator('#copy-file').click()
    assert p.locator('#file-request').evaluate("e=>e.selectionStart===0&&e.selectionEnd===e.value.length")
    assert p.locator('.contents a[href="#complaint-file"]').count()==1
    assert p.locator('#complaint-file a[href="#footage"]').count()==1
    assert p.locator('#footage a[href="#complaint-file"]').count()==1
    assert not posts and not errors,(posts,errors)
    rows.append(dict(lang=lang or 'en',width=w,correct_templates=2,fallback=True,errors=errors,posts=posts))
    p.close()
  browser.close()
 print(json.dumps(rows))
finally:
 proc.terminate()
 proc.wait(timeout=6)
