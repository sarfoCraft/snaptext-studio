#!/usr/bin/env python3
"""Post-deploy production audit for WordToPDF.fun.
Run after the new static build has been deployed to Cloudflare Pages.
"""
from __future__ import annotations
import argparse, base64, csv, json, os, re, sys, time, urllib.parse, urllib.request, urllib.error, xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PDFJS_VERSION = '6.5.438'
MAMMOTH_VERSION = '1.13.1'


def fetch(url: str, timeout: int = 30):
    req = urllib.request.Request(url, headers={'User-Agent': 'WordToPDF-Production-Audit/1.2.4'})
    with urllib.request.urlopen(req, timeout=timeout) as response:
        return response.status, dict(response.headers.items()), response.read()


def record(rows, name, status, detail=''):
    rows.append({'check': name, 'status': status, 'detail': str(detail)[:1200]})
    print(f'[{status}] {name}: {str(detail)[:220]}', flush=True)


def page_cwv(url, strategy, api_key=''):
    endpoint = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed'
    params = {'url': url, 'strategy': strategy, 'category': 'performance'}
    if api_key:
        params['key'] = api_key
    api_url = endpoint + '?' + urllib.parse.urlencode(params)
    status, headers, raw = fetch(api_url, timeout=120)
    data = json.loads(raw)
    lighthouse = data.get('lighthouseResult', {})
    audits = lighthouse.get('audits', {})
    metrics = {}
    for key in ('largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time', 'speed-index', 'first-contentful-paint'):
        audit = audits.get(key, {})
        if 'numericValue' in audit:
            metrics[key] = {'value': audit['numericValue'], 'display': audit.get('displayValue', ''), 'unit': audit.get('numericUnit', '')}
    field = data.get('loadingExperience', {}).get('metrics', {})
    field_metrics = {}
    for key in ('LARGEST_CONTENTFUL_PAINT_MS', 'INTERACTION_TO_NEXT_PAINT', 'CUMULATIVE_LAYOUT_SHIFT_SCORE'):
        if key in field:
            field_metrics[key] = field[key]
    return {
        'http_status': status,
        'strategy': strategy,
        'performance_score': (lighthouse.get('categories', {}).get('performance', {}).get('score') or 0) * 100,
        'lab_metrics': metrics,
        'field_metrics': field_metrics,
        'field_data_available': bool(field_metrics),
        'fetch_time': data.get('analysisUTCTimestamp'),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--site-url', default=os.environ.get('SITE_URL', 'https://wordtopdf.fun'))
    parser.add_argument('--output', default='production-audit-results')
    args = parser.parse_args()
    site = args.site_url.rstrip('/')
    out = Path(args.output); out.mkdir(parents=True, exist_ok=True)
    rows = []

    # 1. Live Cloudflare and response-header checks.
    status, headers, body = fetch(site + '/', timeout=45)
    h = {k.lower(): v for k, v in headers.items()}
    csp = h.get('content-security-policy', '')
    script_policy = next((x for x in csp.split(';') if x.strip().startswith('script-src ')), '')
    checks = [
        ('Homepage returns HTTP 200', status == 200, status),
        ('Cloudflare edge is serving the site', 'cloudflare' in h.get('server', '').lower() or 'cf-ray' in h, {'server': h.get('server'), 'cf-ray': h.get('cf-ray')}),
        ('Enforced CSP is present', bool(csp), csp[:250]),
        ('CSP script-src does not allow unsafe-inline', "'unsafe-inline'" not in script_policy, "script-src unsafe-inline absent"),
        ('CSP script-src does not allow unsafe-eval', "'unsafe-eval'" not in script_policy, "script-src unsafe-eval absent"),
        ('CSP includes hash-based script allowlist', len(re.findall(r"'sha256-[^']+'", csp)) >= 7, len(re.findall(r"'sha256-[^']+'", csp))),
        ('CSP blocks inline event attributes', "script-src-attr 'none'" in csp, "script-src-attr 'none'" in csp),
        ('CSP has an explicit default-src policy', "default-src 'self'" in csp, "default-src 'self'" in csp),
        ('CSP defines resource-specific directives', all(x in csp for x in ["connect-src 'self' https:", "img-src 'self' data: blob: https:", "font-src 'self' data: https://fonts.gstatic.com"]), 'connect, image and font directives'),
        ('CSP allows the PDF.js module worker CDN', 'worker-src' in csp and 'https://cdn.jsdelivr.net' in csp.split('worker-src', 1)[1], 'jsdelivr worker source'),
        ('HSTS is enabled', 'max-age=' in h.get('strict-transport-security', ''), h.get('strict-transport-security', 'missing')),
    ]
    for name, ok, detail in checks:
        record(rows, name, 'PASS' if ok else 'FAIL', detail)

    # HTML revalidation, service-worker freshness, and immutable hashed assets.
    html_cache = h.get('cache-control', '').lower()
    record(rows, 'HTML is revalidated instead of cached long-term', 'PASS' if 'max-age=0' in html_cache or 'no-cache' in html_cache else 'FAIL', html_cache)
    asset_match = re.search(r'<script[^>]+src=[\"\']([^\"\']*/assets/cache/[^\"\']+)[\"\']', body.decode('utf-8', errors='ignore'))
    if asset_match:
        asset_url = urllib.parse.urljoin(site + '/', asset_match.group(1))
        try:
            asset_status, asset_headers, _ = fetch(asset_url)
            asset_cache = {k.lower(): v for k, v in asset_headers.items()}.get('cache-control', '').lower()
            record(rows, 'Hashed static asset uses immutable long-term caching', 'PASS' if asset_status == 200 and 'immutable' in asset_cache and 'max-age=31536000' in asset_cache else 'FAIL', {'status': asset_status, 'cache-control': asset_cache})
        except Exception as e:
            record(rows, 'Hashed static asset uses immutable long-term caching', 'FAIL', e)
    else:
        record(rows, 'Hashed static asset uses immutable long-term caching', 'WARN', 'No /assets/cache/ script reference found in homepage HTML.')
    try:
        sw_status, sw_headers, _ = fetch(site + '/sw.js')
        sw_h = {k.lower(): v for k, v in sw_headers.items()}
        sw_cache = sw_h.get('cache-control', '').lower()
        record(rows, 'Service worker is reachable and not cached long-term', 'PASS' if sw_status == 200 and ('no-cache' in sw_cache or 'max-age=0' in sw_cache) else 'FAIL', {'status': sw_status, 'cache-control': sw_cache})
    except Exception as e:
        record(rows, 'Service worker is reachable and not cached long-term', 'FAIL', e)

    # 2. Verify crawl controls and the published XML sitemap.
    try:
        robots_status, _, robots_raw = fetch(site + '/robots.txt', timeout=30)
        robots_text = robots_raw.decode('utf-8', errors='replace')
        robots_ok = robots_status == 200 and re.search(r'(?im)^User-agent:\s*\*\s*$', robots_text) and re.search(r'(?im)^Allow:\s*/\s*$', robots_text) and re.search(r'(?im)^Disallow:\s*/api/\s*$', robots_text) and not re.search(r'(?im)^Disallow:\s*/\s*$', robots_text)
        record(rows, 'Live robots.txt allows public crawling and blocks only the API', 'PASS' if robots_ok else 'FAIL', {'status': robots_status, 'body': robots_text[:1200]})
        record(rows, 'Live robots.txt declares the canonical XML sitemap', 'PASS' if 'Sitemap: https://wordtopdf.fun/sitemap.xml' in robots_text else 'FAIL', robots_text[-400:])
    except Exception as e:
        record(rows, 'Live robots.txt can be fetched', 'FAIL', e)

    sitemap_urls = []
    try:
        sitemap_status, _, sitemap_raw = fetch(site + '/sitemap.xml', timeout=45)
        sitemap_root = ET.fromstring(sitemap_raw)
        ns = {'sm': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
        sitemap_urls = [node.text.strip() for node in sitemap_root.findall('.//sm:loc', ns) if node.text]
        sitemap_unique = len(sitemap_urls) == len(set(sitemap_urls))
        sitemap_host_ok = all(url.startswith('https://wordtopdf.fun/') for url in sitemap_urls)
        sitemap_ok = sitemap_status == 200 and sitemap_root.tag.endswith('urlset') and sitemap_unique and sitemap_host_ok and len(sitemap_urls) == 325
        record(rows, 'Live XML sitemap is valid, unique and has 325 canonical URLs', 'PASS' if sitemap_ok else 'FAIL', {'status': sitemap_status, 'count': len(sitemap_urls), 'unique': sitemap_unique, 'canonical_host': sitemap_host_ok})
    except Exception as e:
        record(rows, 'Live XML sitemap can be fetched and parsed', 'FAIL', e)

    # 3. Fetch the 239-route canonical tool catalog.
    cat_status, _, cat_raw = fetch(site + '/assets/js/home-tool-catalog.json', timeout=45)
    catalog = json.loads(cat_raw)
    catalog_paths = [item[2] for item in catalog]
    catalog_unique = len(catalog_paths) == len(set(catalog_paths))
    record(rows, 'Tool catalog is reachable', 'PASS' if cat_status == 200 else 'FAIL', cat_status)
    record(rows, 'Catalog contains the expected 239 unique tool routes', 'PASS' if len(catalog) == 239 and catalog_unique else 'FAIL', {'entries': len(catalog), 'unique_routes': len(set(catalog_paths))})
    record(rows, 'All catalog routes appear in the XML sitemap', 'PASS' if all('https://wordtopdf.fun'+item[2] in sitemap_urls for item in catalog) else 'FAIL', {'missing': [item[2] for item in catalog if 'https://wordtopdf.fun'+item[2] not in sitemap_urls][:10]})

    # 3. Live browser page smoke across every catalog route.
    tool_rows = []
    invoice_rows = []
    current_slug = {'value': ''}
    page_errors = []
    csp_errors = []
    local_script_failures = []
    with sync_playwright() as p:
        launch_args={'headless': True}
        if os.environ.get('CHROMIUM_EXECUTABLE'): launch_args['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
        browser = p.chromium.launch(**launch_args)
        context = browser.new_context(viewport={'width': 1365, 'height': 900}, accept_downloads=True)
        page = context.new_page()
        page.on('dialog', lambda dialog: dialog.accept())
        page.on('pageerror', lambda error: page_errors.append({'slug': current_slug['value'], 'error': str(error)}))
        page.on('console', lambda msg: csp_errors.append({'slug': current_slug['value'], 'message': msg.text}) if 'Content Security Policy' in msg.text and 'frame-ancestors' not in msg.text else None)
        page.on('requestfailed', lambda req: local_script_failures.append({'slug': current_slug['value'], 'url': req.url, 'error': req.failure}) if req.url.startswith(site) and req.url.endswith('.js') else None)
        for item in catalog:
            slug, title, path = item[0], item[1], item[2]
            current_slug['value'] = slug
            before_errors = len(page_errors); before_csp = len(csp_errors); before_script_failures = len(local_script_failures)
            try:
                response = page.goto(site + path, wait_until='domcontentloaded', timeout=30000)
                page.wait_for_selector('h1', timeout=10000)
                try:
                    page.locator('main input, main select, main textarea, main button').first.wait_for(state='attached', timeout=5000)
                except Exception:
                    pass
                page.wait_for_timeout(80)
                h1_count = page.locator('h1').count()
                file_inputs = page.locator('input[type=file]').count()
                controls = page.locator('main input, main select, main textarea, main button').count()
                canonical = page.locator('link[rel="canonical"]').get_attribute('href') if page.locator('link[rel="canonical"]').count() else ''
                robots_meta = page.locator('meta[name="robots"]').get_attribute('content') if page.locator('meta[name="robots"]').count() else ''
                expected_canonical = 'https://wordtopdf.fun' + path
                js_errors = page_errors[before_errors:]
                csp_hits = csp_errors[before_csp:]
                script_fails = local_script_failures[before_script_failures:]
                failure_reasons = []
                if response is None or response.status != 200: failure_reasons.append('http_status')
                if h1_count != 1: failure_reasons.append('h1_count')
                if controls <= 0: failure_reasons.append('missing_controls')
                if js_errors: failure_reasons.append('uncaught_javascript_error')
                if script_fails: failure_reasons.append('same_origin_script_request_failed')
                if canonical != expected_canonical: failure_reasons.append('canonical_mismatch')
                if 'noindex' in (robots_meta or '').lower(): failure_reasons.append('noindex_directive')
                ok = not failure_reasons
                detail = {'http': response.status if response else None, 'final_url': page.url, 'h1': h1_count, 'controls': controls, 'file_inputs': file_inputs, 'canonical': canonical, 'expected_canonical': expected_canonical, 'robots_meta': robots_meta, 'js_errors': len(js_errors), 'csp_errors_observed': len(csp_hits), 'local_script_failures': len(script_fails), 'failure_reasons': failure_reasons}
                tool_rows.append({'slug': slug, 'path': path, 'status': 'PASS' if ok else 'FAIL', 'detail': json.dumps(detail)})
            except Exception as e:
                tool_rows.append({'slug': slug, 'path': path, 'status': 'FAIL', 'detail': str(e)[:1000]})
            # Exercise real localStorage persistence on invoice generators in an isolated browser context.
            if page.locator('.inv-draft-panel').count():
                try:
                    number = page.locator('#inv-number')
                    customer = page.locator('#inv-to')
                    if page.get_by_role('button', name='Load example', exact=True).count():
                        page.get_by_role('button', name='Load example', exact=True).click()
                    if number.count(): number.fill('QA-PERSIST-' + slug[:28])
                    if customer.count(): customer.fill('Production Persistence QA')
                    save = page.get_by_role('button', name='Save new local draft', exact=True)
                    save.click()
                    page.locator('#inv-draft-status').filter(has_text='Saved on this device').wait_for(state='attached', timeout=5000)
                    page.reload(wait_until='domcontentloaded', timeout=30000)
                    page.wait_for_selector('.inv-draft-panel', timeout=10000)
                    history = page.get_by_label('Saved invoice history', exact=True)
                    option_count = history.locator('option').count()
                    if option_count < 2: raise AssertionError('Saved draft did not survive a real browser reload.')
                    option = history.locator('option').nth(1)
                    history.select_option(option.get_attribute('value'))
                    page.get_by_role('button', name='Load selected draft', exact=True).click()
                    page.locator('#inv-draft-status').filter(has_text='Saved draft loaded').wait_for(state='attached', timeout=5000)
                    restored_number = page.locator('#inv-number').input_value() if page.locator('#inv-number').count() else ''
                    restored_customer = page.locator('#inv-to').input_value() if page.locator('#inv-to').count() else ''
                    if number.count() and not restored_number.startswith('QA-PERSIST-'): raise AssertionError('Invoice number did not restore.')
                    if customer.count() and 'Production Persistence QA' not in restored_customer: raise AssertionError('Customer did not restore.')
                    page.get_by_role('button', name='Delete selected draft', exact=True).click()
                    page.locator('#inv-draft-status').filter(has_text='Selected draft deleted').wait_for(state='attached', timeout=5000)
                    invoice_rows.append({'slug': slug, 'status': 'PASS', 'detail': f'real reload restored draft; options={option_count}; cleanup=deleted'})
                except Exception as e:
                    invoice_rows.append({'slug': slug, 'status': 'FAIL', 'detail': str(e)[:1000]})

        # Record page-wide JavaScript and CSP failures separately from route-level results.
        record(rows, 'No uncaught browser errors across tool-page loads', 'PASS' if not page_errors else 'FAIL', page_errors[:10])
        record(rows, 'No CSP violations across tool-page loads', 'PASS' if not csp_errors else 'FAIL', csp_errors[:10])
        record(rows, 'No failed same-origin JavaScript requests across tool-page loads', 'PASS' if not local_script_failures else 'FAIL', local_script_failures[:10])

        # 4. Real CDN compatibility: PDF.js ESM worker and Mammoth browser bundle.
        pdf_b64 = base64.b64encode((ROOT / 'tests/fixtures/pdfjs-fixture.pdf').read_bytes()).decode()
        docx_b64 = base64.b64encode((ROOT / 'tests/fixtures/mammoth-fixture.docx').read_bytes()).decode()
        current_slug['value'] = 'dependency-integration'
        try:
            page.goto(site + '/', wait_until='domcontentloaded', timeout=30000)
            result = page.evaluate('''async ({pdfB64,docxB64})=>{
              const pdfModuleUrl='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.mjs';
              const workerUrl='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.mjs';
              const pdfjs=await import(pdfModuleUrl);
              if(pdfjs.version!=='6.5.438') throw Error('Unexpected PDF.js version: '+pdfjs.version);
              pdfjs.GlobalWorkerOptions.workerSrc=workerUrl;
              const pdfBytes=Uint8Array.from(atob(pdfB64),c=>c.charCodeAt(0));
              const task=pdfjs.getDocument({data:pdfBytes,isEvalSupported:false});
              const pdf=await task.promise;
              const first=await pdf.getPage(1);
              const text=await first.getTextContent();
              await task.destroy();
              const script=document.createElement('script');
              script.src='https://cdn.jsdelivr.net/npm/mammoth@1.13.1/mammoth.browser.min.js';
              script.crossOrigin='anonymous';
              await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=()=>reject(Error('Mammoth CDN script failed'));document.head.appendChild(script);});
              const docxBytes=Uint8Array.from(atob(docxB64),c=>c.charCodeAt(0));
              const mammothResult=await window.mammoth.convertToHtml({arrayBuffer:docxBytes.buffer},{externalFileAccess:false});
              return {pdfVersion:pdfjs.version,pdfPages:pdf.numPages,pdfText:text.items.map(x=>x.str).join(' '),mammothScript:script.src,mammothVersion:window.mammoth.version||null,mammothHtml:mammothResult.value};
            }''', {'pdfB64': pdf_b64, 'docxB64': docx_b64})
            ok = result.get('pdfVersion') == '6.5.438' and result.get('pdfPages') == 1 and 'WordToPDF PDF.js QA Fixture' in result.get('pdfText','') and result.get('mammothScript','').endswith('/mammoth@1.13.1/mammoth.browser.min.js') and 'WordToPDF QA Fixture' in result.get('mammothHtml','')
            record(rows, 'Live PDF.js 6.5.438 ESM + worker parses a real PDF', 'PASS' if ok else 'FAIL', result)
            record(rows, 'Live Mammoth 1.13.1 browser bundle converts a real DOCX', 'PASS' if ok else 'FAIL', result)
        except Exception as e:
            record(rows, 'Live PDF.js and Mammoth integration', 'FAIL', e)

        context.close(); browser.close()

    # 5. PageSpeed Insights / Core Web Vitals lab and field data.
    api_key = os.environ.get('PAGESPEED_API_KEY', '')
    cwv = {}
    for strategy in ('mobile', 'desktop'):
        try:
            cwv[strategy] = page_cwv(site + '/', strategy, api_key)
            record(rows, f'PageSpeed Insights {strategy} Lighthouse measurement', 'PASS', cwv[strategy])
            if cwv[strategy].get('field_data_available'):
                record(rows, f'CrUX field Core Web Vitals {strategy}', 'PASS', cwv[strategy]['field_metrics'])
            else:
                record(rows, f'CrUX field Core Web Vitals {strategy}', 'WARN', 'No field data available for this page/origin; lab metrics are reported separately.')
        except Exception as e:
            cwv[strategy] = {'error': str(e)}
            record(rows, f'PageSpeed Insights {strategy} Lighthouse measurement', 'WARN', e)

    # Write reports.
    with (out / 'production-audit.csv').open('w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=['check','status','detail']); w.writeheader(); w.writerows(rows)
    with (out / 'tool-page-smoke.csv').open('w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=['slug','path','status','detail']); w.writeheader(); w.writerows(tool_rows)
    with (out / 'invoice-persistence.csv').open('w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=['slug','status','detail']); w.writeheader(); w.writerows(invoice_rows)
    report = {
        'site': site,
        'timestamp_utc': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        'tool_catalog_count': len(catalog),
        'tool_page_smoke_passed': sum(x['status']=='PASS' for x in tool_rows),
        'tool_page_smoke_failed': sum(x['status']!='PASS' for x in tool_rows),
        'invoice_persistence_tested': len(invoice_rows),
        'invoice_persistence_passed': sum(x['status']=='PASS' for x in invoice_rows),
        'invoice_persistence_failed': sum(x['status']!='PASS' for x in invoice_rows),
        'page_errors': page_errors,
        'csp_errors': csp_errors,
        'local_script_failures': local_script_failures,
        'core_web_vitals': cwv,
        'checks': rows,
        'note': 'The 239-page smoke suite verifies page initialization, controls, canonical URLs and indexability; it is not a full conversion-output test for every individual tool. The local suite adds expected-output assertions for seven calculators, a representative invoice-generator preview/print handoff, QFX parser fixtures and CSV serialization checks. PDF.js and Mammoth receive separate real fixture conversions.'
    }
    (out / 'production-audit.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    failures = [x for x in rows if x['status']=='FAIL'] + [x for x in tool_rows if x['status']!='PASS'] + [x for x in invoice_rows if x['status']!='PASS']
    print(json.dumps({k:report[k] for k in ('site','tool_catalog_count','tool_page_smoke_passed','tool_page_smoke_failed','invoice_persistence_tested','invoice_persistence_passed','invoice_persistence_failed')}, indent=2))
    if failures:
        raise SystemExit(f'{len(failures)} production audit failures. See {out}/production-audit.json')

if __name__ == '__main__':
    main()
