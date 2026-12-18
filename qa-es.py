import json,sys,xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8867'
assert base in ('http://127.0.0.1:8867','https://mvpdrecords.com','https://vernonwatch.com','https://www.vernonwatch.com')
mode='live' if base.startswith('https:') else 'local'
report={}
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 for w,h in [(1440,1000),(375,812),(320,760),(768,1024),(992,900)]:
  p=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
  p.set_default_timeout(14000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)[:160]))
  p.on('response',lambda r:errors.append((r.url,r.status)) if r.status>=400 and r.status!=503 else None)
  def check():
   assert not errors,(p.url,errors)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,p.url,'overflow')
   assert p.locator('.locale').is_visible() and p.locator('footer a[href="https://914labs.dev/"]').count()==1
   assert not p.locator('[data-save],#saved-records,#method,#ocr-coverage').count()
  def go(path):
   p.goto(base+path,wait_until='domcontentloaded')
   p.wait_for_selector('footer')
   check()
  go('/')
  p.click('.locale');p.wait_for_url(base+'/es/');p.wait_for_selector('#find:enabled')
  assert p.locator('html').get_attribute('lang')=='es'
  assert not p.locator('#collection,#search-form').count()
  if w in (1440,375):p.screenshot(path=f'{mode}-es-home-{w}.png')
  p.fill('#case','CC-2023-MV-5805');p.click('#find')
  expect(p.locator('.match')).to_have_count(1)
  if w<992:p.click('#menu')
  p.click('nav a[href="/es/library/"]')
  p.wait_for_selector('#results article');check()
  assert not p.locator('#assistant,#officer-panel').count()
  p.select_option('#sort','pages');p.click('#more');expect(p.locator('#results article')).to_have_count(24)
  p.fill('#search','Detz');p.press('#search','Enter')
  expect(p.locator('#results article')).to_have_count(1)
  assert 'PDF ORIGINAL' in p.inner_text('#results')
  p.locator('#results .record-title').first.click();p.wait_for_selector('#detail[open]');expect(p.locator('#next-page')).to_have_text('Página siguiente');p.click('#close-detail')
  p.click('.locale');p.wait_for_url(base+'/library/');check()
  go('/es/#collection');p.wait_for_url(base+'/es/library/')
  go('/es/guide/#forms')
  for lang in ['en','es']:assert p.locator(f'#forms a[href*="mvpd-complaint-{lang}.pdf"]').count()==1
  assert p.locator('.flow dt').count()==5
  p.click('.locale');p.wait_for_url(base+'/guide/#forms')
  go('/es/news/')
  assert p.locator('.news-list .story').count()>=4
  assert p.locator('a[href*="former-mount-vernon-police-officer-pleads"]').count()==1
  assert 'declara culpable' in p.inner_text('.news-list')
  feed=p.request.get(base+'/es/news/feed.xml')
  assert feed.ok and len(ET.fromstring(feed.body()).findall('.//item'))==4
  if w in (1440,375):p.screenshot(path=f'{mode}-es-news-{w}.png')
  p.click('footer a[href="/es/app/"]');p.wait_for_selector('.qr')
  assert p.evaluate("document.querySelector('.qr').naturalWidth>0")
  p.evaluate('navigator.serviceWorker.ready.then(r=>r.scope)')
  p.wait_for_function("!!navigator.serviceWorker.controller")
  assert p.request.get(base+'/es/manifest.webmanifest').json()['start_url']=='/es/'
  check()
  if w==1440 and mode=='local':
   p.goto(base+'/es/library/?offline-check',wait_until='domcontentloaded')
   assert 'Sin conexión' in p.inner_text('body'),p.inner_text('body')[:75]
  if w in (1440,375):
   go('/es/#assistant');p.wait_for_selector('.chat-input')
   widget=p.locator('chat-page-snippet')
   if w==1440:
    p.locator('#starters button').filter(has_text='¿Cómo presento una queja?').click()
    widget.locator('a[href*="mvpd-complaint-es.pdf"]').first.wait_for()
    assert widget.locator('a[href*="mvpd-complaint-en.pdf"]').count()>=1
    assert '914-665-2599' in widget.locator('.chat-message-text').last.inner_text()
   else:
    p.locator('.chat-input').fill('registros de Detz');p.locator('.chat-input').press('Enter')
    a=widget.locator('a[href*="#record-"]').first;a.wait_for()
    assert '/es/#record-' in a.get_attribute('href')
    a.click();p.wait_for_selector('#detail[open]');p.click('#close-detail')
   check()
  print('OK',w,flush=True)
  report[w]={'language':True,'navigation':True,'library':True,'forms':True,'chat':w in (1440,375),'feed':True,'app':True,'offline_checked':w==1440,'errors':errors}
  p.close()
 b.close()
Path(mode+'-es.json').write_text(json.dumps(report,indent=2))
