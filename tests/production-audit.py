#!/usr/bin/env python3
"""Post-deploy production audit for WordToPDF.fun.
Run after the new static build has been deployed to Cloudflare Pages.
"""
from __future__ import annotations
import argparse, base64, csv, json, os, re, sys, time, urllib.parse, urllib.request, urllib.error
from pathlib import Path
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PDFJS_VERSION = '6.5.438'
MAMMOTH_VERSION = '1.13.1'


def fetch(url: str, timeout: int = 30):
    req = urllib.request.Request(url, headers={'User-Agent': 'WordToPDF-Production-Audit/1.2.3'})
    with urllib.request.urlopen(req, timeout=timeout) as response:
        return response.status, dict(response.headers.items()), response.read()


def record(rows, name, status, detail=''):
    rows.append({'check': name, 'status': status, 'detail': str(detail)[:1200]})
    print(f'[{status}] {name}: {str(detail)[:220]}', flush=True)


def parse_sitemap(raw):
    root = ET.fromstring(raw)
    namespace = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
    if root.tag != namespace + 'urlset':
        raise ValueError('Expected a sitemap urlset document.')
    entries = []
    for node in root.findall(namespace + 'url'):
        loc = (node.findtext(namespace + 'loc') or '').strip()
        lastmod = (node.findtext(namespace + 'lastmod') or '').strip()
        if not loc:
            raise ValueError('Sitemap contains a URL entry without a loc value.')
        if lastmod:
            from datetime import date
            date.fromisoformat(lastmod)
        entries.append((loc, lastmod))
    if not entries:
        raise ValueError('Sitemap is empty.')
    return entries


def page_cwv(url, strategy, api_key=''):
    endpoint = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed'
    params = {'url': url, 'strategy': strategy, 'category': 'performance'}
    if api_key:
        params['key'] = api_key
    api_url = endpoint + '?' + urllib.parse.urlencode(params)
    last_error = None
    for attempt in range(3):
        try:
            status, headers, raw = fetch(api_url, timeout=120)
            last_error = None
            break
        except urllib.error.HTTPError as error:
            last_error = error
            if error.code not in (429, 500, 502, 503, 504) or attempt == 2:
                raise
            retry_after = error.headers.get('Retry-After', '') if error.headers else ''
            try:
                delay = min(30, max(5, int(retry_after))) if retry_after else 5 * (2 ** attempt)
            except ValueError:
                delay = 5 * (2 ** attempt)
            time.sleep(delay)
    if last_error is not None:
        raise last_error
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

    # 0. Live crawl directives and sitemap integrity.
    try:
        robots_status, robots_headers, robots_body = fetch(site + '/robots.txt', timeout=30)
        robots_text = robots_body.decode('utf-8', errors='replace')
        robots_lines = [line.strip() for line in robots_text.splitlines() if line.strip() and not line.lstrip().startswith('#')]
        normalized_robots = [line.lower() for line in robots_lines]
        has_global_group = 'user-agent: *' in normalized_robots
        allows_root = 'allow: /' in normalized_robots
        blocks_api = 'disallow: /api/' in normalized_robots
        blocks_root = 'disallow: /' in normalized_robots
        sitemap_directive = 'sitemap: https://wordtopdf.fun/sitemap.xml' in normalized_robots
        record(rows, 'Live robots.txt returns HTTP 200', 'PASS' if robots_status == 200 else 'FAIL', robots_status)
        record(rows, 'robots.txt permits public crawling and only blocks the API path', 'PASS' if has_global_group and allows_root and blocks_api and not blocks_root else 'FAIL', robots_lines)
        record(rows, 'robots.txt declares the canonical XML sitemap', 'PASS' if sitemap_directive else 'FAIL', [line for line in robots_lines if line.lower().startswith('sitemap:')])
    except Exception as error:
        record(rows, 'Live robots.txt fetch and parse', 'FAIL', error)

    sitemap_urls = set()
    try:
        sitemap_status, sitemap_headers, sitemap_body = fetch(site + '/sitemap.xml', timeout=45)
        sitemap_entries = parse_sitemap(sitemap_body)
        sitemap_locs = [loc for loc, _ in sitemap_entries]
        local_entries = parse_sitemap((ROOT / 'sitemap.xml').read_bytes())
        valid_hosts = all(urllib.parse.urlsplit(loc).scheme == 'https' and urllib.parse.urlsplit(loc).netloc.lower() == 'wordtopdf.fun' for loc in sitemap_locs)
        unique_locs = len(sitemap_locs) == len(set(sitemap_locs))
        sitemap_urls = set(sitemap_locs)
        sitemap_type = {k.lower(): v for k, v in sitemap_headers.items()}.get('content-type', '').lower()
        xml_type_ok = 'xml' in sitemap_type
        record(rows, 'Live XML sitemap returns HTTP 200', 'PASS' if sitemap_status == 200 else 'FAIL', sitemap_status)
        record(rows, 'Live sitemap is valid, unique and uses canonical HTTPS URLs', 'PASS' if unique_locs and valid_hosts and xml_type_ok else 'FAIL', {'count': len(sitemap_locs), 'unique': unique_locs, 'canonical_hosts': valid_hosts, 'content_type': sitemap_type})
        record(rows, 'Live sitemap matches the checked-out release', 'PASS' if sitemap_entries == local_entries else 'FAIL', {'live_count': len(sitemap_entries), 'source_count': len(local_entries), 'same_entries': sitemap_entries == local_entries})
    except Exception as error:
        record(rows, 'Live sitemap fetch and parse', 'FAIL', error)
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
        ('CSP permits the Cloudflare Web Analytics beacon host', 'https://static.cloudflareinsights.com' in script_policy, 'static.cloudflareinsights.com in script-src'),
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
        record(rows, 'Service worker is reachable and not cached long-term', 'PASS' if sw_status == 200 and ('no-store' in sw_cache or 'no-cache' in sw_cache or 'max-age=0' in sw_cache) else 'FAIL', {'status': sw_status, 'cache-control': sw_cache})
    except Exception as e:
        record(rows, 'Service worker is reachable and not cached long-term', 'FAIL', e)

    # 2. Fetch the 217-tool catalog.
    cat_status, _, cat_raw = fetch(site + '/assets/js/home-tool-catalog.json', timeout=45)
    catalog = json.loads(cat_raw)
    record(rows, 'Tool catalog is reachable', 'PASS' if cat_status == 200 else 'FAIL', cat_status)
    record(rows, 'Catalog contains the expected 217 tool pages', 'PASS' if len(catalog) == 217 else 'FAIL', f'{len(catalog)} entries')
    production_host = urllib.parse.urlsplit(site).hostname == 'wordtopdf.fun'

    # 3. Live browser page smoke and canonical/indexability checks across every catalog route.
    tool_rows = []
    invoice_rows = []
    current_slug = {'value': ''}
    page_errors = []
    csp_errors = []
    local_script_failures = []
    indexability_failures = []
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
                js_errors = page_errors[before_errors:]
                csp_hits = csp_errors[before_csp:]
                script_fails = local_script_failures[before_script_failures:]
                canonical = page.locator('link[rel=canonical]').get_attribute('href')
                robots_meta = page.locator('meta[name=robots]').get_attribute('content') or ''
                googlebot_meta = page.locator('meta[name=googlebot]').get_attribute('content') or ''
                x_robots = (response.headers.get('x-robots-tag', '') if response else '') or ''
                expected_canonical = 'https://wordtopdf.fun' + path
                noindex = 'noindex' in ' '.join((robots_meta, googlebot_meta, x_robots)).lower()
                seo_ok = (canonical == expected_canonical and expected_canonical in sitemap_urls and not noindex) if production_host else True
                if production_host and not seo_ok:
                    indexability_failures.append({'slug': slug, 'canonical': canonical, 'expected': expected_canonical, 'in_sitemap': expected_canonical in sitemap_urls, 'robots': robots_meta, 'googlebot': googlebot_meta, 'x_robots': x_robots})
                failure_reasons = []
                if response is None: failure_reasons.append('no main-document response')
                elif response.status != 200: failure_reasons.append(f'HTTP {response.status}')
                if h1_count != 1: failure_reasons.append(f'expected one H1, found {h1_count}')
                if controls <= 0: failure_reasons.append('no controls found inside main')
                if js_errors: failure_reasons.append(f'{len(js_errors)} uncaught JavaScript error(s)')
                if script_fails: failure_reasons.append(f'{len(script_fails)} failed same-origin script request(s)')
                if not seo_ok: failure_reasons.append('canonical/indexability/sitemap check failed')
                # CSP violations are reported by the dedicated global check below. They must not
                # make a functioning converter look like a broken tool in the route smoke matrix.
                ok = not failure_reasons
                detail = {'http': response.status if response else None, 'final_url': page.url, 'h1': h1_count, 'controls': controls, 'file_inputs': file_inputs, 'js_errors': len(js_errors), 'csp_errors': len(csp_hits), 'local_script_failures': len(script_fails), 'canonical': canonical, 'indexable': (not noindex) if production_host else None, 'in_sitemap': expected_canonical in sitemap_urls if production_host else None, 'failure_reasons': failure_reasons}
                tool_rows.append({'slug': slug, 'path': path, 'status': 'PASS' if ok else 'FAIL', 'detail': json.dumps(detail)})
            except Exception as e:
                tool_rows.append({'slug': slug, 'path': path, 'status': 'FAIL', 'detail': json.dumps({'error': str(e)[:1000], 'final_url': page.url})})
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
        failed_tool_rows = [row for row in tool_rows if row['status'] != 'PASS']
        record(rows, 'Tool-page smoke failure diagnostics', 'PASS' if not failed_tool_rows else 'WARN', {'failed_count': len(failed_tool_rows), 'samples': failed_tool_rows[:10]})
        if production_host:
            record(rows, 'All 217 live tool pages are canonical, indexable and included in sitemap', 'PASS' if not indexability_failures and len(catalog) == 217 else 'FAIL', {'checked': len(catalog), 'failures': indexability_failures[:10]})
        else:
            record(rows, 'Live page indexability checks on production canonical host', 'WARN', f'Skipped for preview host: {urllib.parse.urlsplit(site).hostname}')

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
              const pdfPages=pdf.numPages;
              await task.destroy();
              const script=document.createElement('script');
              script.src='https://cdn.jsdelivr.net/npm/mammoth@1.13.1/mammoth.browser.min.js';
              script.crossOrigin='anonymous';
              await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=()=>reject(Error('Mammoth CDN script failed'));document.head.appendChild(script);});
              const docxBytes=Uint8Array.from(atob(docxB64),c=>c.charCodeAt(0));
              const mammothResult=await window.mammoth.convertToHtml({arrayBuffer:docxBytes.buffer},{externalFileAccess:false});
              return {pdfVersion:pdfjs.version,pdfPages,pdfText:text.items.map(x=>x.str).join(' '),mammothScript:script.src,mammothVersion:window.mammoth.version||null,mammothHtml:mammothResult.value};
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
        'tool_page_failure_samples': [x for x in tool_rows if x['status']!='PASS'][:20],
        'invoice_persistence_tested': len(invoice_rows),
        'invoice_persistence_passed': sum(x['status']=='PASS' for x in invoice_rows),
        'invoice_persistence_failed': sum(x['status']!='PASS' for x in invoice_rows),
        'page_errors': page_errors,
        'csp_errors': csp_errors,
        'local_script_failures': local_script_failures,
        'indexability_failures': indexability_failures,
        'core_web_vitals': cwv,
        'checks': rows,
        'note': 'The 217-page smoke suite verifies page initialization and UI presence; it is not a full conversion-output test for every individual tool. The v1.2.3 local suite adds expected-output assertions for seven calculators and a representative invoice-generator preview/print handoff. PDF.js and Mammoth receive separate real fixture conversions.'
    }
    (out / 'production-audit.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    failures = [x for x in rows if x['status']=='FAIL'] + [x for x in tool_rows if x['status']!='PASS'] + [x for x in invoice_rows if x['status']!='PASS']
    print(json.dumps({k:report[k] for k in ('site','tool_catalog_count','tool_page_smoke_passed','tool_page_smoke_failed','invoice_persistence_tested','invoice_persistence_passed','invoice_persistence_failed')}, indent=2))
    if failures:
        raise SystemExit(f'{len(failures)} production audit failures. See {out}/production-audit.json')

if __name__ == '__main__':
    main()
