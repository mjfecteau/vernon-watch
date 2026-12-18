"""Run after npm run build. Playwright drives only the loopback preview."""
from os import environ
from shutil import which
from subprocess import Popen, PIPE
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright, expect

def check(page, base, lang):
    library = base + lang + '/library/'
    alternate = base + ('' if lang else '/es') + '/library/'
    query = page.locator('#search')
    cards = page.locator('#results article')
    controls = page.locator('#result-controls')
    case = 'CC-2023-37'
    target = page.locator(f'#results [data-case="{case}"]')
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))

    def switch_language():
        button = page.locator('a.locale')
        if not button.is_visible():
            page.locator('#menu').click()
        button.click()

    def expect_case():
        expect(target).to_be_visible()
        expect(query).to_have_value(case)
        expect(cards).to_have_count(1)
        expect(target.locator('h3')).to_contain_text('Felix, Andrew')
        expect(target.locator('a.full-file')).to_have_attribute('href', '/library/originals/526409e63dbd1d0d5404.pdf')
        assert page.request.get(base + target.locator('a.full-file').get_attribute('href')).ok

    page.goto(library)
    expect(page.locator('#results')).to_have_attribute('aria-busy', 'false')
    expect(controls).to_be_hidden()
    expect(cards).to_have_count(0)
    for name in ('all', 'case'):
        chip = page.locator(f'[data-filter="{name}"]')
        chip.click()
        expect(controls).to_be_visible()
        expect(cards).to_have_count(12)
        expect(chip).to_have_attribute('aria-pressed', 'true')
        assert page.locator('#results-status').inner_text().startswith('80 ' if name=='all' else '78 ')
        assert parse_qs(urlsplit(page.url).query).get('filter') == [name]
        page.locator('#more').click()
        expect(cards).to_have_count(24)
        page.reload()
        expect(cards).to_have_count(12)
        switch_language()
        expect(page).to_have_url(alternate + '?filter=' + name)
        expect(cards).to_have_count(12)
        page.go_back()
        expect(chip).to_have_attribute('aria-pressed', 'true')
        expect(cards).to_have_count(12)
        page.locator('#complaint-view').click()
        expect(page.locator('#cc-year')).to_be_visible()
    page.locator('[data-filter=all]').click()
    expect(cards).to_have_count(12)
    page.goto(library + '?q=' + case)
    expect_case()
    page.reload()
    expect_case()
    switch_language()
    expect(page).to_have_url(alternate + '?complaints=' + case)
    expect_case()
    page.go_back()
    expect_case()
    page.goto(library + '?q=Abreu')
    expect(query).to_have_value('Abreu')
    expect(cards.first).to_be_visible()
    query.fill('NoMatchingRecordX')
    query.press('Enter')
    expect(page.locator('#reset')).to_be_visible()
    assert not urlsplit(page.url).query
    page.locator('#reset').click()
    expect(controls).to_be_hidden()
    expect(cards).to_have_count(0)
    page.reload()
    expect(query).to_have_value('')
    page.goto(library + '?complaints=2026&q=' + case)
    expect(page.locator('#packet-group')).to_be_visible()
    expect(query).to_have_value('')
    expect(cards).to_have_count(12)
    assert page.locator('#results-status').inner_text().startswith('54 ')
    page.locator('[data-filter=case]').click()
    expect(cards).to_have_count(12)
    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
    assert not errors, errors

port = environ.get('VW_QA_PORT', '17849')
base = 'http://127.0.0.1:' + port
with Popen(['node', 'preview.js'], env={**environ, 'VW_PORT': port}, stdout=PIPE, text=True) as server:
    try:
        assert base in server.stdout.readline()
        with sync_playwright() as pw:
            engine = environ.get('VW_QA_ENGINE', 'chromium')
            binary = environ.get('VW_QA_BROWSER') or (which('chromium') if engine == 'chromium' else None)
            browser = getattr(pw, engine).launch(executable_path=binary)
            for width in (390, 1280):
                for locale in ('', '/es'):
                    page = browser.new_page(viewport={'width': width, 'height': 844}, has_touch=width < 768, reduced_motion='reduce')
                    page.set_default_timeout(6000)
                    check(page, base, locale)
                    page.close()
                    print(engine, width, locale or '/en', 'Library navigation passed')
            browser.close()
    finally:
        server.terminate()
