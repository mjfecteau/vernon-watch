from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 page=b.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce',device_scale_factor=1.5)
 page.goto('http://127.0.0.1:8867/guide/#process',wait_until='networkidle')
 assert 'Independent guide by Vernon Watch' in page.locator('#process').inner_text()
 page.evaluate("document.title='Mount Vernon civilian complaint process | Vernon Watch'")
 page.emulate_media(media='print')
 page.pdf(path='site/guide/mvpd-complaint-process.pdf',scale=0.92,format='Letter',prefer_css_page_size=True,print_background=True,tagged=True)
 page.goto('http://127.0.0.1:8867/es/guide/#process',wait_until='networkidle')
 assert 'Guía independiente de Vernon Watch' in page.locator('#process').inner_text()
 page.evaluate("document.title='Proceso de queja ciudadana | Vernon Watch'")
 page.pdf(path='site/es/guide/mvpd-complaint-process.pdf',scale=0.91,format='Letter',prefer_css_page_size=True,print_background=True,tagged=True)
 b.close()
