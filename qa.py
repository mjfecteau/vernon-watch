import json,re
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8867'
assert base in ['http://127.0.0.1:8867','https://mvpdrecords.com'] or base.endswith('.mvpdrecords.pages.dev')
stage='local' if '127.0' in base else 'live' if base=='https://mvpdrecords.com' else 'preview'
roster=json.load(open('catalog-counts.json'))['names']
hits=json.load(open('approved-full-name-hits.json'))
report={}
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 for w,h in [(1440,1000),(375,812),(768,1100),(320,760)]:
  page=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
  page.set_default_timeout(19000)
  errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('response',lambda x: errors.append((x.url,x.status)) if x.status>=400 else None)
  def check():
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert page.locator('footer a[href="https://914labs.dev/"]').all_inner_texts()==['Designed by 914 Labs']
   assert not errors,errors
  page.goto(base,wait_until='networkidle')
  check()
  assert page.locator('.navbar-brand').inner_text().strip()=='Vernon Watch'
  assert page.locator('h1').inner_text()=='Vernon Watch'
  assert page.locator('.archive-name').inner_text()=='Mount Vernon Police Records'
  assert page.locator('.stats, #doc-count, #page-count, #file-count').count()==0
  assert page.locator('#year option').all_text_contents()==['All years']+[str(y) for y in range(2024,2009,-1)]
  if w in [1440,375]:page.screenshot(path=f'{stage}-home-{w}.png')
  idx=hits[0][0]
  first,last=roster[idx]['name'].split()
  page.fill('#first',first);page.fill('#last',last);page.click('#find')
  expect(page.locator('#officer-mentions h3')).to_have_text('Unverified OCR matches')
  assert page.locator('#officer-mentions button').count()==sum(v[0]==idx for v in hits)
  page.locator('#officer-mentions button').first.click()
  page.wait_for_selector('#detail[open]');page.wait_for_selector('.review-page')
  assert page.locator('#page-number').input_value()==str(hits[0][2]);page.click('#close-detail')
  page.click('.reset-link')
  page.fill('#first','Joseph');page.fill('#last','Detz');page.fill('#case','CC-2023-MV-5805')
  page.select_option('#year','2023');page.click('#find')
  assert page.locator('.match').count()==1
  page.locator('.match [data-detail]').first.click()
  page.wait_for_selector('#detail[open]')
  page.fill('#page-number','2');page.press('#page-number','Enter');page.press('#page-number','Tab')
  expect(page.locator('#page-number')).to_have_value('2')
  page.click('#close-detail')
  page.click('.reset-link')
  assert page.input_value('#first')=='' and not page.input_value('#year') and page.locator('.match').count()==0
  page.select_option('#availability','none');page.click('#find')
  assert page.locator('.match').count()==sum(not d['searchablePages'] for d in json.load(open('site/catalog.json'))['documents'])
  page.click('.reset-link')
  page.fill('#shield','2060');page.click('#find')
  page.wait_for_selector('.match button[data-page]')
  page.locator('.match button[data-page]').first.click()
  page.wait_for_selector('.page-text')
  assert re.search(r'(?i)\b(?:shield|badge|shld)\b[\s.:#-]*(?:(?:no|number|num)[\s.:#-]*)?0*2060\b',page.locator('.page-text').inner_text())
  page.press('body','Escape')
  page.click('.reset-link');page.fill('#last','XYZNOTARECORD');page.click('#find')
  assert 'No matching PDFs' in page.inner_text('#officer-status')
  page.click('.reset-link')
  assert not page.locator('#search-form,#results,#collection').count()
  page.click('a.resource[href="/library/"]');page.wait_for_selector('#results .record')
  assert page.url.endswith('/library/') and not page.locator('#officer-form,#assistant').count()
  check()
  if w in [1440,375]:page.screenshot(path=f'{stage}-library-{w}.png')
  page.fill('#search','Detz');expect(page.locator('#results .record')).to_have_count(1)
  assert not page.locator('[data-save],#saved-records,#method,#ocr-coverage').count()
  page.locator('.record-title').first.click();page.wait_for_selector('#detail[open]');page.click('#close-detail')
  page.goto(base+'/',wait_until='networkidle')
  assert page.is_visible('#officer-panel') and page.is_visible('#assistant')
  assert "Powered by Cloudflare AI Search and Workers AI" not in page.locator("body").inner_text()
  check()
  if w in (1440,375):
   page.locator('.chat-input').fill('records on detz');page.locator('.chat-input').press('Enter')
   page.wait_for_selector('chat-page-snippet a[href*="#record-"]')
   page.locator('#officers').scroll_into_view_if_needed()
   page.screenshot(path=f'{stage}-chat-{w}.png')
   page.locator('chat-page-snippet a[href*="#record-"]').first.click()
   page.wait_for_selector('#detail[open]');page.click('#close-detail')
  page.goto(base+'/guide/',wait_until='networkidle');check()
  assert page.locator('.navbar-brand').inner_text().strip()=='Vernon Watch'
  assert 'Vernon Watch' in page.title() and 'Independent guide by Vernon Watch' in page.inner_text('main')
  page.click('.contents [href="#process"]');check()
  assert page.locator('.flow dt').count()==5
  page.click('.contents [href="#footage"]')
  assert 'audit trail' in page.input_value('#request')
  page.click('#copy-request')
  expect(page.locator('#copy-message')).not_to_be_empty()
  check()
  for a in page.locator('main a[href$=".pdf"],main a[href*=".pdf#"]').all():
   u=a.get_attribute('href')
   if u.startswith('/'):
    pdf=page.request.get(base+u.split('#')[0])
    assert pdf.ok and pdf.body().startswith(b'%PDF-')
  page.goto(base+'/#saved',wait_until='networkidle')
  assert page.url.endswith('/library/') and page.locator('#results .record').count()>1
  check()
  report[w]={'filters':True,'copied_or_selected':True,'shield_page':True,'legacy_library_link':True,'chat_tab':True,'chat_check':w in (1440,375),'flowchart':True,'pdf_links':True,'errors':errors}
  print(w,report[w],flush=True);page.close()
 b.close()
Path(stage+'-browser-qa.json').write_text(json.dumps(report,indent=2))

