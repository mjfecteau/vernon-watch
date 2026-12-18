import sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8867'
assert base in ('http://127.0.0.1:8867','https://mvpdrecords.com')
mode='live' if base.startswith('https:') else 'local'
report={}
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 for width,height in [(1440,1024),(375,812)]:
  page=b.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
  page.set_default_timeout(14000)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+'/#assistant',wait_until='networkidle')
  page.locator('#starters button').filter(has_text='What are my rights?').click()
  pane=page.locator('chat-page-snippet')
  citation=pane.locator('a[href*="/guide/#rights"]').last
  citation.wait_for(state='visible')
  reply=pane.locator('.chat-message-text').last
  for t in ['Immediately after the encounter','Freedom of Information Law (FOIL)','body-worn camera (BWC)','audit trails','six-month minimum','Fourth Amendment','Fifth Amendment']:
   expect(reply).to_contain_text(t)
  assert pane.locator('a[href*="FOIL-Request-Online-Form-77"]').count()==1
  assert pane.locator('a[href*="mvpd-body-camera-policy.pdf#page=11"]').count()==1
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.goto(base+'/guide/#rights',wait_until='networkidle')
  assert page.locator('#rights').is_visible()
  assert page.locator('footer a[href="https://914labs.dev/"]').all_inner_texts()==['Designed by 914 Labs']
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.locator('#rights').screenshot(path=f'{mode}-rights-{width}.png')
  assert not errors,errors
  report[width]=dict(links=True,rights=True,credits=True,errors=errors)
  print(width,report[width],flush=True)
  page.close()
 b.close()
Path(mode+'-rights.json').write_text(json.dumps(report,indent=2))

