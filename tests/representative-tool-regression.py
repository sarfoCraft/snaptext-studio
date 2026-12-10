#!/usr/bin/env python3
"""Representative browser-level output checks for high-use invoice calculators and generators.

This is a sample of individual workflow assertions, not full output coverage for all 217 tools.
"""
from __future__ import annotations
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import csv, json, os, sys

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get('QA_OUTPUT', Path(__file__).resolve().parent / 'artifacts')).resolve()
OUT.mkdir(parents=True, exist_ok=True)


def load_page(page, slug):
    html_path = ROOT / slug / 'index.html'
    soup = BeautifulSoup(html_path.read_text(encoding='utf-8'), 'html.parser')
    deferred = []
    for tag in list(soup.select('script')):
        typ = (tag.get('type') or '').lower()
        if typ not in ('', 'text/javascript', 'application/javascript', 'module'):
            continue
        src = tag.get('src')
        if src:
            url = urlsplit(urljoin('https://wordtopdf.fun/' + slug + '/', src))
            local_file = ROOT / url.path.lstrip('/')
            if url.netloc != 'wordtopdf.fun' or not local_file.is_file():
                tag.decompose()
                continue
            code = local_file.read_text(encoding='utf-8', errors='replace').replace('</script', '<\\/script')
            inline = soup.new_tag('script')
            inline.string = code
            if tag.has_attr('defer') or tag.has_attr('async'):
                deferred.append(inline)
                tag.decompose()
            else:
                tag.replace_with(inline)
    for tag in soup.select('link, img, iframe, source'):
        tag.decompose()
    for tag in deferred:
        soup.body.append(tag)
    shim = soup.new_tag('script')
    shim.string = """(()=>{const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}});})();"""
    soup.head.insert(0, shim)
    page.set_content(str(soup), wait_until='domcontentloaded', timeout=10000)
    page.wait_for_timeout(80)


results = []
def record(name, fn):
    try:
        detail = fn()
        results.append({'test': name, 'status': 'PASS', 'detail': str(detail)[:1000]})
        print('[PASS]', name, detail, flush=True)
    except Exception as exc:
        results.append({'test': name, 'status': 'FAIL', 'detail': str(exc)[:1000]})
        print('[FAIL]', name, exc, flush=True)

with sync_playwright() as p:
    launch_args = {'args': ['--no-sandbox', '--disable-dev-shm-usage']}
    if os.environ.get('CHROMIUM_EXECUTABLE'):
        launch_args['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
    browser = p.chromium.launch(**launch_args)

    def calculator(slug, updates, expected_values):
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        load_page(page, slug)
        for selector, value in updates.items():
            page.locator(selector).fill(str(value)) if selector.startswith('input') or selector.startswith('#calc-amount') else page.locator(selector).select_option(str(value))
        values = page.locator('#calc-results strong[data-value]').evaluate_all('(els)=>els.map(e=>Number(e.dataset.value))')
        assert values == expected_values, {'actual': values, 'expected': expected_values}
        assert not errors, errors
        page.close()
        return values

    record('Sales tax calculator: 100 at 6% + 2% = 108', lambda: calculator(
        'sales-tax-calculator', {}, [10000, 800, 800, 10800]))
    record('VAT calculator: reverse 20% from 120 inclusive', lambda: calculator(
        'vat-calculator', {'#calc-mode': 'inclusive'}, [10000, 2000, 2000, 12000]))
    record('Invoice discount calculator: sequential 10% then 5%', lambda: calculator(
        'invoice-discount-calculator', {}, [25000, 2500, 1125, 3625, 21375, 0, 21375]))
    record('Invoice balance calculator: credits, charges and payments', lambda: calculator(
        'invoice-balance-calculator', {}, [47500, 20000, 27500]))
    record('Partial payment calculator: three-way cent allocation', lambda: calculator(
        'partial-payment-calculator', {}, [80000, 26667, 26666, 80000]))

    def due_date():
        page = browser.new_page(); errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        load_page(page, 'invoice-due-date-calculator')
        page.locator('#inv-date').fill('2026-01-31')
        page.locator('#inv-days').select_option('30')
        text = page.locator('#inv-due-result').inner_text()
        assert text == 'Payment due: 2026-03-02', text
        assert not errors, errors
        page.close(); return text
    record('Invoice due date: Net 30 from 31 January', due_date)

    def invoice_preview_and_print():
        page = browser.new_page(); errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        load_page(page, 'invoice-generator')
        page.evaluate('window.print = () => { window.__printCalled = true; }')
        page.locator('#inv-number').fill('QA-121')
        page.locator('#inv-from').fill('Example Business\\n1 Test Street')
        page.locator('#inv-to').fill('Example Customer\\n2 Test Avenue')
        line = page.locator('#inv-lines .inv-line').first
        fields = line.locator('input')
        fields.nth(0).fill('Test service')
        fields.nth(1).fill('2')
        fields.nth(2).fill('10')
        page.locator('#inv-tax').fill('5')
        preview = page.locator('#inv-preview').inner_text()
        assert '20.00' in preview and '21.00' in preview, preview
        page.locator('#inv-print').click()
        assert page.evaluate('window.__printCalled === true'), 'Print handler was not reached.'
        assert not errors, errors
        page.close(); return 'Preview subtotal $20.00; total $21.00; print flow invoked.'
    record('Invoice generator: line item, tax, preview and print handoff', invoice_preview_and_print)

    def invoice_calculator():
        page=browser.new_page(); errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        load_page(page,'invoice-calculator')
        line=page.locator('#inv-lines .inv-line').first
        fields=line.locator('input')
        fields.nth(0).fill('Test service')
        fields.nth(1).fill('2')
        fields.nth(2).fill('10')
        page.locator('#inv-discount').fill('10')
        page.locator('#inv-tax').fill('5')
        page.locator('#inv-paid').fill('5')
        preview=page.locator('#inv-preview').inner_text()
        for expected in ('20.00','2.00','0.90','18.90','13.90'):
            assert expected in preview, {'missing':expected,'preview':preview}
        assert not errors, errors
        page.close(); return 'Subtotal $20.00; discount $2.00; tax $0.90; total $18.90; balance $13.90.'
    record('Invoice calculator: line items, discount, tax and remaining balance', invoice_calculator)

    browser.close()

report = {'suite': 'representative-tool-regression', 'scope': 'Selected browser-level expected-output checks; not full 217-tool output coverage.', 'total': len(results), 'passed': sum(x['status']=='PASS' for x in results), 'failed': sum(x['status']=='FAIL' for x in results), 'results': results}
(OUT / 'representative-tool-regression.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
with (OUT / 'representative-tool-regression.csv').open('w', newline='', encoding='utf-8') as f:
    writer = csv.DictWriter(f, fieldnames=['test','status','detail']); writer.writeheader(); writer.writerows(results)
print(json.dumps({k: report[k] for k in ('total','passed','failed')}, indent=2))
if report['failed']:
    raise SystemExit(f"{report['failed']} representative tool workflow checks failed")
