import json, re, collections
from pathlib import Path
from playwright.sync_api import sync_playwright
ds=json.load(open('site/catalog.json'))['documents']
base='http://127.0.0.1:8867'
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True)
 for w,h in [(1440,1000),(375,812)]:
  p=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
  p.set_default_timeout(6500)
  errors=[]
  p.on('pageerror',lambda x:errors.append(type(x).__name__))
  p.on('response',lambda x:errors.append(x.status) if x.status>=400 else None)
  p.goto(base+'/',wait_until='networkidle')
  out={'viewport':w,'statStrip':p.locator('.banner .stats').count()}
  p.screenshot(path='review-home-'+str(w)+'.png')
  years=p.locator('#year option').evaluate_all('opts=>opts.map(o=>o.value).filter(Boolean)')
  out['years']=years
  bad=[]
  for y in years:
   p.select_option('#year',y)
   p.click('#find')
   exp=sum(any(c.split('-')[1]==y and 1900<=int(y)<=2026 for c in r['caseIds']) for r in ds)
   observed=p.inner_text('#officer-status').split(' ')[0]
   if str(exp)!=observed:bad.append(y)
  out['invalidYearResults']=bad
  p.click('.reset-link')
  for key in ['93-2011-29','93-2011-029','93-2093-2011']:
   p.goto(base+'/');p.wait_for_selector('#find:enabled')
   p.fill('#case',key)
   p.click('#find')
   found=p.locator('#officer-results article .record-title').evaluate_all('els=>els.map(e=>e.dataset.detail)')
   p.goto(base+'/library/');p.wait_for_selector('#results article')
   p.fill('#search',key);p.press('#search','Enter')
   lib=p.locator('#results article button.record-title').evaluate_all('els=>els.map(e=>e.dataset.detail)')
   out[key]=[len(found),len(lib),found==lib and (not found or found==['0d4126ab127299de11b6'])]
  p.fill('#search','');p.press('#search','Enter')
  p.goto(base+'/#saved',wait_until='networkidle')
  out['library']=p.url.endswith('/library/') and p.locator('#results article').count()>1 and not p.locator('[data-save],#saved-records,#method,#ocr-coverage').count()
  p.goto(base+'/#record-0d4126ab127299de11b6-2')
  p.wait_for_selector('#detail[open] .page-text')
  p.click('#close-detail')
  p.wait_for_timeout(120)
  out['directClose']=(p.url.endswith('#assistant')==p.is_visible('#assistant'))
  out['errors']=errors
  print(json.dumps(out),flush=True)
  p.close()
  assert out['years']==[str(y) for y in range(2024,2009,-1)]
  assert not out['invalidYearResults'] and not out['statStrip'] and not errors
  assert out['93-2011-29']==out['93-2011-029']==[1,1,True]
  assert out['93-2093-2011']==[0,0,True]
  assert out['library'] and out['directClose']

 b.close()
