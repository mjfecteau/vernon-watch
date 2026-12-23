"""Exercise the built chat in a real browser without invoking hosted AI.

From project root after building, run python3 test/archie-browser.py.
Optional ARCHIE_QA_DIR saves screenshots. VW_QA_ENGINE and VW_QA_BROWSER
select the local Playwright engine and binary.
"""
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Event, Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1] / 'site'
requests = []
release = Event()
photo = os.environ.get('ARCHIE_QA_DIR')


class Chat(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(root), **kwargs)

    def log_message(self, *args):
        pass

    def do_POST(self):
        if self.path not in ['/records-ai/chat/completions', '/records-ai/es/chat/completions']:
            self.send_error(404)
            return
        es = '/es/' in self.path
        body = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        requests.append((self.path, self.headers.get('X-Archie-Stream'), body))
        prompt = body['messages'][-1]['content']
        self.send_response(200)
        self.send_header('Content-Type', 'text/event-stream; charset=utf-8')
        self.end_headers()

        def event(event):
            self.wfile.write(('data: '+json.dumps(event, ensure_ascii=False)+'\r\n\r\n').encode())
            self.wfile.flush()

        def text(content):
            event({'choices': [{'delta': {'content': content}}]})

        try:
            event({'progress': 'searching'})
            if prompt in ['hold', 'stall']:
                release.wait(10)
            event({'progress': 'reviewing'})
            event({'meta': {'kind': 'privacy' if prompt == 'private' else 'busy' if prompt == 'busy' else 'catalog',
                             'lang': 'es' if es else 'en', 'search': 'catalog'}})
            event({'progress': 'preparing'})
            event({'choices': [{'delta': {'reasoning': 'NOT FOR DISPLAY'}}]})
            if prompt == 'private':
                text('Private request declined.')
            elif prompt == 'index':
                prefix = '/es' if es else ''
                text(f'[Name index]({prefix}/database/?view=people) [Other]({prefix}/database/?view=bad)')
            elif prompt == 'busy':
                text('Please try again.')
            elif prompt in ['interrupt', 'stop']:
                text('Partial data')
                if prompt == 'interrupt':
                    return
                release.wait(10)
            else:
                text('**Resultados**\n\n' if es else '**Results**\n\n')
                text('|Agentes|Quejas|Archivo|\n|:--|--:|--|\n' if es else '|Officers|Complaints|Source|\n|:--|--:|--|\n')
                text('|A|2|[PDF](/library/2026/020.pdf#page=3)|\n|B|1|[PDF](/library/2026/021.pdf#page=4)|\n\n')
                text('[Bad link](https://invalid.example/) <img src=x> **OK**')
            self.wfile.write(b'data: [DONE]\r\n\r\n')
        except (BrokenPipeError, ConnectionResetError):
            pass


def check(page, origin, lang, width):
    es = lang == 'es'
    prefix = '/es' if es else ''
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.route('**/*', lambda route: route.continue_() if urlsplit(route.request.url).hostname == '127.0.0.1' else route.abort())
    page.add_init_script("""Object.defineProperty(navigator, 'clipboard', {value: {
        writeText: async text => {window.testClipboard = text}
    }});window.print = () => window.testPrint=document.getElementById('archie-print')?.innerText;""")
    # Exercise the actual timeout callback without waiting 45 seconds per device.
    page.add_init_script('''const scheduleTimeout=window.setTimeout.bind(window);
        window.setTimeout=(fn,ms,...args)=>scheduleTimeout(fn,window.fastTimeout && ms===45000?250:ms,...args)''')
    page.goto(origin+prefix+('/library/' if width < 768 else '/'))
    field = page.locator('.chat-input')
    page.locator('#archie-launcher').click()
    expect(field).to_be_visible()
    if width < 768:
        expect(field).to_be_in_viewport(ratio=0.95)
        expect(page.locator('.close-archie')).to_be_in_viewport(ratio=0.95)
    notice = page.locator('#assistant .chat-note > div').nth(1)
    expect(notice).to_have_text('No se guarda el historial del chat.' if es else 'No saved chat history.')
    expect(page.locator('.chat-disclaimer')).to_contain_text('documento original' if es else 'original record')
    expect(page.locator('.chat-empty-title')).to_contain_text('Archie')
    stop = page.locator('.stop-reply')
    clear = page.locator('.clear-button')
    answers = page.locator('.chat-message-assistant')
    rows = page.locator('.chat-message')
    retry = page.locator('.regenerate')

    def send(prompt):
        field.fill(prompt)
        field.press('Enter')

    def confirm(count):
        expect(answers).to_have_count(count)
        expect(field).to_be_enabled()
        expect(stop).to_be_hidden()

    def check_width():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'page overflow'
        for css in ['.chat-page-header','.chat-messages','.chat-input-area','.chat-message-content','.chat-input-wrapper']:
            assert page.locator(css).evaluate_all('(els)=>els.every(el=>el.scrollWidth<=el.clientWidth+1)'), css

    release.clear()
    send('hold')
    expect(stop).to_be_visible()
    expect(page.locator('.archie-progress')).to_contain_text('Buscando' if es else 'Searching')
    check_width()
    release.set()
    confirm(1)
    url, header, body = requests[-1]
    assert url == '/records-ai'+prefix+'/chat/completions'
    assert header == '1' and body['stream'] and body['archieStream']
    expect(page.locator('.answer-table tbody tr')).to_have_count(2)
    expect(page.locator('.answer-table thead th')).to_have_count(3)
    expect(page.locator('.chat-message-text img, .chat-message-text a[href*="invalid"]')).to_have_count(0)
    expect(answers).not_to_contain_text('NOT FOR DISPLAY')
    expect(page.locator('.next-question').first).to_be_visible()
    check_width()
    if photo:
        Path(photo).mkdir(exist_ok=True, parents=True)
        page.screenshot(path=str(Path(photo)/f'{lang}-{width}.png'))
    page.locator('.answer-sources summary').click()
    expect(page.locator('.source-list a')).to_have_count(2)
    expect(page.locator('.source-list a').first).to_have_attribute('href','/library/2026/020.pdf#page=3')
    page.locator('.copy-response').click()
    page.wait_for_function("() => window.testClipboard?.includes(location.origin+'/library/2026/020.pdf#page=3')")
    page.locator('.print-chat').click()
    assert 'Archie' in page.evaluate('window.testPrint')
    page.evaluate("window.dispatchEvent(new Event('afterprint'))")
    retry.click()
    confirm(1)
    assert requests[-1][2]['regenerate'] and len(requests[-1][2]['messages']) == 1
    expect(rows).to_have_count(2)
    release.clear()
    send('stop')
    expect(answers.last).to_contain_text('Partial data')
    stop.click()
    confirm(2)
    expect(answers.last).to_contain_text('detenida' if es else 'Stopped')
    expect(answers.last).not_to_contain_text('Partial data')
    release.set()
    send('interrupt')
    confirm(3)
    assert len(requests[-1][2]['messages']) == 3
    expect(answers.last).to_contain_text('interrumpió' if es else 'interrupted')
    expect(answers.last).not_to_contain_text('Partial data')
    send('private')
    confirm(4)
    expect(page.locator('.follow-up')).to_have_count(0)
    send('fresh')
    confirm(5)
    assert requests[-1][2]['messages'] == [{'role':'user','content':'fresh'}]
    release.clear()
    send('hold')
    expect(stop).to_be_visible()
    clear.click()
    expect(answers).to_have_count(0)
    expect(field).to_be_enabled()
    send('new')
    confirm(1)
    release.set()
    assert requests[-1][2]['messages'] == [{'role':'user','content':'new'}]
    # Multiple PDF citations must not pick just the first one for an appeal.
    assert not any('CC-2026-020' in q for q in page.locator('.next-question').all_text_contents())
    send('index')
    confirm(2)
    answers.last.locator('.answer-sources summary').click()
    for block in ['.chat-message-text', '.source-list']:
        link = answers.last.locator(block+' a[href]')
        expect(link).to_have_count(1)
        expect(link).to_have_attribute('href', prefix+'/database/?view=people')
    clear.click()
    send('busy')
    confirm(1)
    expect(answers.last.locator('.copy-response')).to_have_count(0)
    expect(retry).to_be_visible()
    send('fresh')
    confirm(2)
    assert requests[-1][2]['messages'] == [{'role':'user','content':'fresh'}]
    release.clear()
    page.evaluate('window.fastTimeout=true')
    send('stall')
    confirm(3)
    expect(answers.last).to_contain_text('demasiado' if es else 'too long')
    release.set()
    page.evaluate('window.fastTimeout=false')
    send('again')
    confirm(4)
    assert [row['content'] for row in requests[-1][2]['messages'] if row['role']=='user'] == ['fresh','again']
    page.locator('.close-archie').click()
    expect(field).to_be_hidden()
    expect(answers).to_have_count(0)
    assert not errors, errors


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Chat) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        origin = 'http://127.0.0.1:'+str(server.server_port)
        with sync_playwright() as p:
            engine = os.environ.get('VW_QA_ENGINE','chromium')
            browser = getattr(p, engine).launch(executable_path=os.environ.get('VW_QA_BROWSER'))
            for width,height in [(667,375),(320,568),(390,844),(768,1024),(1280,844)]:
                for lang in ['en','es']:
                    page = browser.new_page(viewport={'width':width,'height':height},
                                            is_mobile=width<768,has_touch=width<768,
                                            reduced_motion='reduce',service_workers='block')
                    page.set_default_timeout(11000)
                    try:
                        check(page, origin, lang, width)
                        print('PASS',engine,width,lang,flush=True)
                    except Exception:
                        if photo:
                            Path(photo).mkdir(exist_ok=True, parents=True)
                            page.screenshot(path=str(Path(photo)/'failed.png'))
                        raise
                    finally:
                        release.set()
                        page.close()
            browser.close()
        server.shutdown()
