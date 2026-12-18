import sys,json
from playwright.sync_api import sync_playwright
from pathlib import Path
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8867'
assert base in ('http://127.0.0.1:8867','https://mvpdrecords.com')
stage='live' if base.startswith('https') else 'local'
results={}
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 for w in (320,375,768,992,1440):
  p=b.new_page(viewport={'width':w,'height':920},device_scale_factor=2,reduced_motion='reduce')
  p.goto(base,wait_until='networkidle')
  assert p.locator('h1').inner_text()=='Vernon Watch'
  assert p.locator('.navbar-brand').inner_text()=='Vernon Watch'
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  metrics=p.locator('h1,.navbar-brand').evaluate_all("""els=>els.map(el=>{
   const r=el.querySelector('.brand-r'),s=getComputedStyle(r);
   const range=document.createRange();range.selectNodeContents(r);const a=range.getBoundingClientRect();
   range.setStart(r.nextSibling,0);range.setEnd(r.nextSibling,1);const n=range.getBoundingClientRect();
   const style=getComputedStyle(el);
   return {tracking:parseFloat(s.letterSpacing),size:parseFloat(s.fontSize),adjacent:n.left>=a.right-0.1&&Math.abs(a.top-n.top)<1,
     oneLine:el.tagName!=='H1'||el.getBoundingClientRect().height<=parseFloat(style.lineHeight)+1};
   })""")
  print(w,metrics,flush=True)
  assert all(m['tracking']>0 and m['adjacent'] and m['oneLine'] for m in metrics)
  if w in (375,1440):
   h=p.locator('h1').bounding_box()
   x=max(0,h['x']-12)
   p.screenshot(path=f'{stage}-wordmark-{w}.png',clip={'x':x,'y':h['y']-46,'width':min(w-x,545),'height':h['height']+98})
  results[w]=metrics
  p.close()
 b.close()
Path(stage+'-wordmark.json').write_text(json.dumps(results,indent=2))

