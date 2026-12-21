#!/usr/bin/env python3
"""Static consistency and release metadata checks for WordToPDF v1.2.4."""
from pathlib import Path
from bs4 import BeautifulSoup
from urllib.parse import urljoin, urlsplit, unquote
import csv, json, re, sys, os, xml.etree.ElementTree as ET
from collections import Counter

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
checks=[]
def check(name, condition, detail=''):
    checks.append({'check':name,'status':'PASS' if condition else 'FAIL','detail':str(detail)[:1000]})
    print(('[PASS] ' if condition else '[FAIL] ')+name+(' — '+str(detail) if detail else ''),flush=True)

version=(ROOT/'VERSION').read_text().strip()
readme=(ROOT/'README.md').read_text(encoding='utf-8')
notes=(ROOT/'RELEASE-NOTES-v1.2.4.md').read_text(encoding='utf-8')
workflow=(ROOT/'.github/workflows/production-readiness.yml').read_text(encoding='utf-8')
manifest=json.loads((ROOT/'dependency-versions.json').read_text(encoding='utf-8'))
check('Release marker is v1.2.4',version=='1.2.4',version)
check('README identifies v1.2.4','# WordToPDF.fun — v1.2.4' in readme)
check('Release notes identify v1.2.4','v1.2.4' in notes and 'v1.2.1' not in notes)
check('Workflow artifact name identifies v1.2.4','wordtopdf-v1.2.4-production-audit' in workflow)
check('Pinned Python requirements manifest exists',(ROOT/'tests/requirements.txt').is_file())
req=(ROOT/'tests/requirements.txt').read_text().splitlines()
check('Python test dependencies are pinned',all(re.search(r'^[A-Za-z0-9_.-]+==[0-9][A-Za-z0-9_.+!-]*$',x) for x in req if x.strip()) and len([x for x in req if x.strip()])>=2,req)
check('setup-python cache points to requirements manifest','cache-dependency-path: tests/requirements.txt' in workflow)
check('Workflow installs the pinned requirements','python -m pip install -r tests/requirements.txt' in workflow)
quality_workflow_path=ROOT/'.github/workflows/quality-checks.yml'
quality_workflow=quality_workflow_path.read_text(encoding='utf-8') if quality_workflow_path.is_file() else ''
check('Automatic quality workflow runs on pushes and pull requests',bool(quality_workflow) and 'pull_request:' in quality_workflow and 'push:' in quality_workflow and 'branches:' in quality_workflow)
check('Production readiness remains manually triggered','workflow_dispatch:' in workflow)
check('Root project rights notice exists',(ROOT/'LICENSE').is_file() and 'No license is granted' in (ROOT/'LICENSE').read_text())
check('Third-party notice index exists',(ROOT/'THIRD-PARTY-NOTICES.md').is_file())
check('Dependency manifest release matches',manifest.get('release')==version,manifest.get('release'))
required={'pdfjs-dist','mammoth','pdf-lib','tesseract.js','docx','cropperjs','heic2any','utif','html2canvas','@arshad-shah/qpdf-wasm','@cantoo/pdf-lib','JSZip','PptxGenJS','QRCode for JavaScript'}
check('Dependency inventory includes all identified direct libraries',required.issubset(set(manifest.get('dependencies',{}))),sorted(required-set(manifest.get('dependencies',{}))))
check('Dependency entries have pinned versions and license metadata',all(x.get('version') and x.get('license') for x in manifest.get('dependencies',{}).values()))

def is_google_verification_file(path):
    """A root-level Google ownership proof is a text token, not a site page."""
    if path.parent != ROOT or not re.fullmatch(r'google[0-9a-f]{16}\.html', path.name):
        return False
    token = f'google-site-verification: {path.name}'.encode('ascii')
    return path.read_bytes() in (token, token + b'\n', token + b'\r\n')


all_html = sorted(ROOT.rglob('*.html'))
verification_files = {p for p in all_html if is_google_verification_file(p)}
html_files = [p for p in all_html if p not in verification_files]
if verification_files:
    print('Verified Google ownership file format:', ', '.join(sorted(p.name for p in verification_files)))

privacy=(ROOT/'privacy-policy/index.html').read_text(encoding='utf-8')
analytics_pages=[p for p in html_files if 'assets/js/analytics.js' in p.read_text(encoding='utf-8',errors='ignore')]
check('Privacy policy no longer claims Analytics is homepage-only','homepage only' not in privacy.lower() and 'invoice-related tools' in privacy, f'analytics helper included on {len(analytics_pages)} HTML pages')
consent=(ROOT/'assets/js/consent.js').read_text(encoding='utf-8')
check('Consent UI uses Privacy choices label',"button('Privacy choices'" in consent and 'Open privacy choices' in consent)
check('Analytics helper remains consent-gated','analyticsAllowed()' in (ROOT/'assets/js/analytics.js').read_text(encoding='utf-8'))

headers=(ROOT/'_headers').read_text(encoding='utf-8')
m=re.search(r'^\s*Content-Security-Policy:\s*(.+)$',headers,re.M)
csp=m.group(1) if m else ''
check('CSP includes default-src self',"default-src 'self'" in csp)
check('CSP includes explicit resource directives',all(x in csp for x in ["connect-src 'self' https:","img-src 'self' data: blob: https:","font-src 'self' data: https://fonts.gstatic.com","frame-src 'self' blob: data:","manifest-src 'self'"]))
script_policy=next((x for x in csp.split(';') if x.strip().startswith('script-src ')), '')
check('CSP retains strict script restrictions',"'unsafe-inline'" not in script_policy and "'unsafe-eval'" not in script_policy and "script-src-attr 'none'" in csp)
check('CSP permits the Cloudflare Web Analytics beacon','https://static.cloudflareinsights.com' in script_policy)
sw_headers=re.search(r'^/sw\.js\n((?:^[ \t].*\n?)*)',headers,re.M)
check('Service worker is explicitly no-store',bool(sw_headers and 'Cache-Control: no-store' in sw_headers.group(1)))

bad_breadcrumbs=[]
for html in html_files:
    soup=BeautifulSoup(html.read_text(encoding='utf-8',errors='ignore'),'html.parser')
    for tag in soup.select('script[type="application/ld+json"]'):
        try: data=json.loads(tag.string or tag.get_text())
        except Exception: continue
        nodes=data if isinstance(data,list) else [data]
        for node in nodes:
            if isinstance(node,dict) and node.get('@type')=='BreadcrumbList' and node.get('@id'):
                canonical=soup.find('link',rel='canonical')
                expected=(canonical.get('href','').rstrip('/')+'/#breadcrumb') if canonical else ''
                if expected and node['@id']!=expected: bad_breadcrumbs.append((html.relative_to(ROOT).as_posix(),node['@id'],expected))
check('BreadcrumbList IDs match their page canonical URLs',not bad_breadcrumbs,bad_breadcrumbs[:10])

# Check the published HTML inventory, metadata uniqueness, H1 structure and local references.
titles=Counter(); descriptions=Counter(); h1_errors=[]; broken_refs=[]; ref_count=0
for html in html_files:
    soup=BeautifulSoup(html.read_text(encoding='utf-8',errors='ignore'),'html.parser')
    titles[soup.title.get_text(' ',strip=True) if soup.title else ''] += 1
    meta=soup.find('meta',attrs={'name':'description'})
    descriptions[meta.get('content','').strip() if meta else ''] += 1
    if len(soup.find_all('h1'))!=1: h1_errors.append((html.relative_to(ROOT).as_posix(),len(soup.find_all('h1'))))
    for tag_name,attr in [('a','href'),('link','href'),('script','src'),('img','src'),('source','src'),('iframe','src')]:
        for tag in soup.find_all(tag_name):
            value=tag.get(attr)
            if not value: continue
            url=urlsplit(value)
            if url.scheme or url.netloc or value.startswith(('#','mailto:','tel:','javascript:','data:','blob:')): continue
            path=unquote(url.path)
            if not path: continue
            target=(ROOT/path.lstrip('/')) if path.startswith('/') else (html.parent/path)
            ref_count+=1
            if target.is_dir(): target=target/'index.html'
            if not target.exists(): broken_refs.append((html.relative_to(ROOT).as_posix(),value))
check('HTML inventory contains 536 pages',len(html_files)==536,len(html_files))
check('All page titles are present and unique',len(titles)==len(html_files) and '' not in titles and max(titles.values(),default=0)==1, f'{len(titles)} unique titles')
check('All meta descriptions are present and unique',len(descriptions)==len(html_files) and '' not in descriptions and max(descriptions.values(),default=0)==1, f'{len(descriptions)} unique descriptions')
check('Every HTML page has exactly one H1',not h1_errors,h1_errors[:10])
check('All local HTML, asset and download references resolve',not broken_refs, f'{ref_count} local references checked; broken={len(broken_refs)}; sample={broken_refs[:5]}')

sitemap_root=ET.parse(ROOT/'sitemap.xml').getroot()
sitemap_ns='{http://www.sitemaps.org/schemas/sitemap/0.9}'
sitemap_urls=[el.text.strip() for el in sitemap_root.iter(sitemap_ns+'loc') if el.text]
sitemap_missing=[]
for item in sitemap_urls:
    path=urlsplit(item).path
    target=ROOT/path.lstrip('/')
    if target.is_dir(): target=target/'index.html'
    if not target.exists(): sitemap_missing.append(item)
check('XML sitemap contains 325 valid local pages',len(sitemap_urls)==325 and not sitemap_missing, f'urls={len(sitemap_urls)} missing={sitemap_missing[:5]}')
alias_soup=BeautifulSoup((ROOT/'pdf-table-extractor/index.html').read_text(encoding='utf-8',errors='ignore'),'html.parser')
alias_robots=alias_soup.find('meta',attrs={'name':'robots'})
alias_canonical=alias_soup.find('link',rel='canonical')
check('Retired PDF Table Extractor alias is noindex and canonicalizes to PDF to CSV',bool(alias_robots and 'noindex' in alias_robots.get('content','').lower() and alias_canonical and alias_canonical.get('href')=='https://wordtopdf.fun/pdf-to-csv/') and '/pdf-table-extractor/ /pdf-to-csv/ 301' in (ROOT/'_redirects').read_text(encoding='utf-8'))

# SEO/indexability and anonymous-rating feature checks.
catalog=json.loads((ROOT/'assets/js/home-tool-catalog.json').read_text(encoding='utf-8'))
catalog_paths=[item[2] for item in catalog]
seo_errors=[]; rating_errors=[]; app_schema_missing=[]
for item in catalog:
    slug, title, route = item[0], item[1], item[2]
    page_path=ROOT/route.lstrip('/')/'index.html'
    soup=BeautifulSoup(page_path.read_text(encoding='utf-8',errors='ignore'),'html.parser')
    canonical=soup.find('link',rel='canonical')
    robots=soup.find('meta',attrs={'name':'robots'})
    expected='https://wordtopdf.fun'+route
    if not canonical or canonical.get('href')!=expected: seo_errors.append((slug,'canonical',canonical.get('href') if canonical else None))
    if robots and 'noindex' in robots.get('content','').lower(): seo_errors.append((slug,'noindex',robots.get('content')))
    if expected not in sitemap_urls: seo_errors.append((slug,'missing sitemap URL',expected))
    if 'data-tool-rating' not in page_path.read_text(encoding='utf-8',errors='ignore') or '/assets/js/tool-ratings.js' not in page_path.read_text(encoding='utf-8',errors='ignore'):
        rating_errors.append(slug)
    types=[]
    for tag in soup.select('script[type="application/ld+json"]'):
        try:
            data=json.loads(tag.string or tag.get_text())
            if isinstance(data,dict):
                value=data.get('@type')
                types.extend(value if isinstance(value,list) else ([value] if value else []))
        except Exception:
            pass
    if not any(t in ('SoftwareApplication','WebApplication') for t in types): app_schema_missing.append(slug)
check('All 239 tool catalog routes are unique, canonical, indexable and included in sitemap',len(catalog)==239 and len(set(catalog_paths))==239 and not seo_errors, f'catalog={len(catalog)} unique_routes={len(set(catalog_paths))} issues={seo_errors[:8]}')
check('All 239 tool pages include SoftwareApplication/WebApplication schema',not app_schema_missing,app_schema_missing)
check('All 239 tool pages include anonymous rating widget',not rating_errors,rating_errors[:10])
check('Cloudflare D1 ratings function and migration exist',(ROOT/'functions/api/tool-ratings.js').is_file() and (ROOT/'migrations/0001_tool_ratings.sql').is_file())
check('New tool slugs have an additive D1 migration',all(x in (ROOT/'migrations/0002_add_keyword_tools.sql').read_text(encoding='utf-8') for x in ["('pdf-to-csv')","('qfx-to-pdf')"]))
ratings_api=(ROOT/'functions/api/tool-ratings.js').read_text(encoding='utf-8')
check('Ratings API enforces a bounded streaming body and avoids unbounded request.text()', 'readLimitedBody(request, MAX_RATING_BODY_BYTES)' in ratings_api and 'request.text()' not in ratings_api)
check('Ratings API unit test is included',(ROOT/'tests/ratings-api-test.mjs').is_file() and 'node tests/ratings-api-test.mjs' in workflow)
production_audit=(ROOT/'tests/production-audit.py').read_text(encoding='utf-8')
check('PDF.js production audit destroys its loading task','await task.destroy();' in production_audit and 'await pdf.destroy();' not in production_audit)
check('QFX parser and CSV exporter tests are included', (ROOT/'tests/qfx-parser-test.cjs').is_file() and (ROOT/'tests/csv-export-test.cjs').is_file() and 'node tests/qfx-parser-test.cjs' in workflow and 'node tests/csv-export-test.cjs' in workflow)
check('New PDF/CSV and QFX/PDF tools have browser workflow tests', (ROOT/'tests/new-keyword-tools-browser-test.py').is_file() and 'python tests/new-keyword-tools-browser-test.py' in workflow)
check('PDF to CSV tool has its browser-side exporter', (ROOT/'assets/js/csv-export.js').is_file() and 'window.WTDCsv.toCsv' in (ROOT/'assets/js/expanded-tools.js').read_text(encoding='utf-8'))
check('QFX to PDF tool has local parser and converter', (ROOT/'assets/js/qfx-parser.js').is_file() and (ROOT/'assets/js/qfx-to-pdf.js').is_file())
check('Rating widget JS and CSS assets exist',(ROOT/'assets/js/tool-ratings.js').is_file() and (ROOT/'assets/css/tool-ratings.css').is_file())
check('Robots file permits OAI-SearchBot','User-agent: OAI-SearchBot\nAllow: /' in (ROOT/'robots.txt').read_text(encoding='utf-8'))

coverage=list(csv.DictReader((ROOT/'tests/workflow-coverage.csv').open(encoding='utf-8')))
coverage_paths=[x.get('path','') for x in coverage]
check('Workflow coverage matrix includes each of the 239 catalog routes once',len(coverage)==239 and len(set(coverage_paths))==239 and set(coverage_paths)==set(catalog_paths), f'rows={len(coverage)} unique_paths={len(set(coverage_paths))} missing={sorted(set(catalog_paths)-set(coverage_paths))[:5]} extra={sorted(set(coverage_paths)-set(catalog_paths))[:5]}')
check('Workflow coverage separates output testing from initialization',all(x.get('page_initialization') in ('PASS','PENDING_RETEST') and x.get('full_conversion_output') in ('PASS','PENDING_TOOL_SPECIFIC_FIXTURE') for x in coverage))
check('At least seven calculator pages have expected-output assertions',sum(x.get('full_conversion_output')=='PASS' for x in coverage)>=7,sum(x.get('full_conversion_output')=='PASS' for x in coverage))
check('Representative workflow coverage column exists','representative_workflow' in (coverage[0] if coverage else {}))

measurement_js=(ROOT/'assets/js/measurement-tools.js').read_text(encoding='utf-8')
measurement_workflow='python tests/measurement-tools-regression.py' in workflow and 'python tests/measurement-tools-regression.py' in quality_workflow
check('Measurement regression suite is wired into GitHub Actions',measurement_workflow)
check('Homepage Unicode search regression suite is wired into GitHub Actions','python tests/home-search-regression.py' in workflow and 'python tests/home-search-regression.py' in quality_workflow)
home_search=(ROOT/'assets/js/home-search.js').read_text(encoding='utf-8')
check('Homepage search validates catalog records and supports localized routes', 'if(!Array.isArray(rows)||!rows.length)' in home_search and "r[2]==='/'+r[0]+'/'" in home_search and '(?:[a-z]{2}\\/)?' in home_search)
check('Homepage search supports Unicode tool names','\\p{L}' in home_search and 'toLocaleLowerCase' in home_search)
check('Blank numeric values are rejected rather than converted to zero','const readNumber=' in measurement_js and "String(el.value).trim()===''" in measurement_js)
check('Pentathlon generated markup has no nested labels','<div class=\"mt-event-field\">' in measurement_js and '<label class=\"mt-check\">' not in measurement_js)
check('Pentathlon displayed performance values are HTML escaped','${escapeHTML(r.raw)}' in measurement_js)
check('Inch charts deduplicate the special example rows','new Set([...Array.from({length:25}' in measurement_js)
check('All 21 measurement calculator slugs are in the home search catalogue',all(x in [item[0] for item in catalog] for x in ['pentathlon-score-calculator','pentathlon-calculator','pentathlon-points-calculator','100m-wind-conversion','track-wind-calculator','mens-d1-800m-time','kg-to-lbs','inches-to-mm','inch-to-cm','inches-to-mm-chart','inches-to-cm-chart','fluid-oz-to-ml','metric-mass-converter','mass-to-volume-calculator','acres-to-square-feet','es/cm-a-pulgadas','es/galones-a-litros','es/libras-a-kilos','ar/pounds-a-kilograms-ar','he/kilograms-to-pounds-he','zh/ounces-to-pounds-zh']))
check('Measurement tool ratings migration exists',(ROOT/'migrations/0003_add_measurement_tool_slugs.sql').is_file() and all(f"('{x}')" in (ROOT/'migrations/0003_add_measurement_tool_slugs.sql').read_text(encoding='utf-8') for x in ['pentathlon-score-calculator','kg-to-lbs','ounces-to-pounds-zh']))
check('AdSense remains disabled pending account CMP setup','enabled: false' in (ROOT/'assets/js/monetization-config.js').read_text(encoding='utf-8') and 'Google-certified CMP' in (ROOT/'privacy-policy/index.html').read_text(encoding='utf-8'))
check('Measurement tools hub has a dedicated social preview','measurement-tools-social-preview.png' in (ROOT/'measurement-tools/index.html').read_text(encoding='utf-8') and (ROOT/'assets/images/measurement-tools-social-preview.png').is_file())

summary={'version':version,'total':len(checks),'passed':sum(x['status']=='PASS' for x in checks),'failed':sum(x['status']=='FAIL' for x in checks),'checks':checks}
out=Path(os.environ.get('QA_OUTPUT', ROOT/'tests/artifacts')).resolve(); out.mkdir(parents=True,exist_ok=True)
(out/'release-static-audit.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
if summary['failed']:
    raise SystemExit(f"{summary['failed']} static release audit checks failed")
