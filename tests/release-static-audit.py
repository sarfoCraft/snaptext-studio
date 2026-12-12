#!/usr/bin/env python3
"""Static consistency and release metadata checks for WordToPDF v1.2.3."""
from pathlib import Path
from bs4 import BeautifulSoup
from urllib.parse import urljoin, urlsplit, unquote
import csv, json, re, sys, os, xml.etree.ElementTree as ET
from datetime import date
from collections import Counter

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
checks=[]
def check(name, condition, detail=''):
    checks.append({'check':name,'status':'PASS' if condition else 'FAIL','detail':str(detail)[:1000]})
    print(('[PASS] ' if condition else '[FAIL] ')+name+(' — '+str(detail) if detail else ''),flush=True)

version=(ROOT/'VERSION').read_text().strip()
readme=(ROOT/'README.md').read_text(encoding='utf-8')
notes=(ROOT/'RELEASE-NOTES-v1.2.3.md').read_text(encoding='utf-8')
workflow=(ROOT/'.github/workflows/production-readiness.yml').read_text(encoding='utf-8')
manifest=json.loads((ROOT/'dependency-versions.json').read_text(encoding='utf-8'))
check('Release marker is v1.2.3',version=='1.2.3',version)
check('README identifies v1.2.3','# WordToPDF.fun — v1.2.3' in readme)
check('Release notes identify v1.2.3','v1.2.3' in notes and 'v1.2.2' not in notes)
check('Workflow artifact name identifies v1.2.3','wordtopdf-v1.2.3-production-audit' in workflow)
ci_workflow=(ROOT/'.github/workflows/quality-checks.yml').read_text(encoding='utf-8') if (ROOT/'.github/workflows/quality-checks.yml').is_file() else ''
check('Automatic quality workflow runs on push and pull request','push:' in ci_workflow and 'pull_request:' in ci_workflow)
check('Pinned Python requirements manifest exists',(ROOT/'tests/requirements.txt').is_file())
req=(ROOT/'tests/requirements.txt').read_text().splitlines()
check('Python test dependencies are pinned',all(re.search(r'^[A-Za-z0-9_.-]+==[0-9][A-Za-z0-9_.+!-]*$',x) for x in req if x.strip()) and len([x for x in req if x.strip()])>=2,req)
check('setup-python cache points to requirements manifest','cache-dependency-path: tests/requirements.txt' in workflow)
check('Workflow installs the pinned requirements','python -m pip install -r tests/requirements.txt' in workflow)
check('Root project rights notice exists',(ROOT/'LICENSE').is_file() and 'No license is granted' in (ROOT/'LICENSE').read_text())
check('Third-party notice index exists',(ROOT/'THIRD-PARTY-NOTICES.md').is_file())
check('Dependency manifest release matches',manifest.get('release')==version,manifest.get('release'))
required={'pdfjs-dist','mammoth','pdf-lib','tesseract.js','docx','cropperjs','heic2any','utif','html2canvas','@arshad-shah/qpdf-wasm','@cantoo/pdf-lib','JSZip','PptxGenJS','QRCode for JavaScript'}
check('Dependency inventory includes all identified direct libraries',required.issubset(set(manifest.get('dependencies',{}))),sorted(required-set(manifest.get('dependencies',{}))))
check('Dependency entries have pinned versions and license metadata',all(x.get('version') and x.get('license') for x in manifest.get('dependencies',{}).values()))

privacy=(ROOT/'privacy-policy/index.html').read_text(encoding='utf-8')
analytics_pages=[p for p in ROOT.rglob('*.html') if 'assets/js/analytics.js' in p.read_text(encoding='utf-8',errors='ignore')]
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
check('CSP permits the Cloudflare Web Analytics beacon host','https://static.cloudflareinsights.com' in script_policy)
headers_sw=re.search(r'^/sw\.js\n((?:^[ \t].*\n?)*)',headers,re.M)
check('Retiring service worker is explicitly no-store',bool(headers_sw and 'Cache-Control: no-store' in headers_sw.group(1)))
ratings_api=(ROOT/'functions/api/tool-ratings.js').read_text(encoding='utf-8')
check('Ratings API bounds streaming request bodies','readLimitedBody(request, MAX_RATING_BODY_BYTES)' in ratings_api and 'request.text()' not in ratings_api)
production_audit=(ROOT/'tests/production-audit.py').read_text(encoding='utf-8')
check('Production tool smoke separates CSP from functional tool status','failure_reasons' in production_audit and 'and not csp_hits' not in production_audit and 'No CSP violations across tool-page loads' in production_audit)
check('PDF.js audit destroys its loading task','await task.destroy();' in production_audit and 'await pdf.destroy();' not in production_audit)

bad_breadcrumbs=[]
for html in ROOT.rglob('*.html'):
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
html_files=list(ROOT.rglob('*.html'))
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
check('HTML inventory contains 311 pages',len(html_files)==311,len(html_files))
check('All page titles are present and unique',len(titles)==len(html_files) and '' not in titles and max(titles.values(),default=0)==1, f'{len(titles)} unique titles')
check('All meta descriptions are present and unique',len(descriptions)==len(html_files) and '' not in descriptions and max(descriptions.values(),default=0)==1, f'{len(descriptions)} unique descriptions')
check('Every HTML page has exactly one H1',not h1_errors,h1_errors[:10])
check('All local HTML, asset and download references resolve',not broken_refs, f'{ref_count} local references checked; broken={len(broken_refs)}; sample={broken_refs[:5]}')

sitemap_text=(ROOT/'sitemap.xml').read_text(encoding='utf-8')
sitemap_urls=re.findall(r'<loc>(.*?)</loc>',sitemap_text)
sitemap_missing=[]
for item in sitemap_urls:
    path=urlsplit(item).path
    target=ROOT/path.lstrip('/')
    if target.is_dir(): target=target/'index.html'
    if not target.exists(): sitemap_missing.append(item)
check('XML sitemap contains 298 valid local pages',len(sitemap_urls)==298 and not sitemap_missing, f'urls={len(sitemap_urls)} missing={sitemap_missing[:5]}')

sitemap_errors=[]
try:
    sitemap_root=ET.fromstring(sitemap_text)
    ns='{http://www.sitemaps.org/schemas/sitemap/0.9}'
    if sitemap_root.tag!=ns+'urlset': sitemap_errors.append('root element is not urlset')
    entries=sitemap_root.findall(ns+'url')
    for entry in entries:
        loc=(entry.findtext(ns+'loc') or '').strip()
        lastmod=(entry.findtext(ns+'lastmod') or '').strip()
        if not loc.startswith('https://wordtopdf.fun/'): sitemap_errors.append((loc,'non-canonical host/scheme'))
        if lastmod:
            try: date.fromisoformat(lastmod)
            except ValueError: sitemap_errors.append((loc,'invalid lastmod',lastmod))
        path=urlsplit(loc).path
        target=ROOT/path.lstrip('/')
        if target.is_dir(): target=target/'index.html'
        if not target.is_file():
            sitemap_errors.append((loc,'missing file')); continue
        page=BeautifulSoup(target.read_text(encoding='utf-8',errors='ignore'),'html.parser')
        canonical=page.find('link',rel='canonical')
        robots_meta=page.find('meta',attrs={'name':'robots'})
        if not canonical or canonical.get('href')!=loc: sitemap_errors.append((loc,'canonical mismatch'))
        if robots_meta and 'noindex' in robots_meta.get('content','').lower(): sitemap_errors.append((loc,'noindex page in sitemap'))
except Exception as error:
    sitemap_errors.append(str(error))
check('Every sitemap URL is unique, canonical, indexable and has valid lastmod',len(sitemap_urls)==len(set(sitemap_urls)) and not sitemap_errors, sitemap_errors[:10])

robots_text=(ROOT/'robots.txt').read_text(encoding='utf-8')
robots_lines=[line.strip().lower() for line in robots_text.splitlines() if line.strip() and not line.lstrip().startswith('#')]
check('robots.txt allows public crawling and blocks only /api/','user-agent: *' in robots_lines and 'allow: /' in robots_lines and 'disallow: /api/' in robots_lines and 'disallow: /' not in robots_lines)
check('robots.txt declares the canonical sitemap','sitemap: https://wordtopdf.fun/sitemap.xml' in robots_lines)

# SEO/indexability and anonymous-rating feature checks.
catalog=json.loads((ROOT/'assets/js/home-tool-catalog.json').read_text(encoding='utf-8'))
seo_errors=[]; rating_errors=[]; app_schema_missing=[]
for item in catalog:
    slug, title, route = item[0], item[1], item[2]
    page_path=ROOT/slug/'index.html'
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
check('All 217 tool pages are canonical, indexable and included in sitemap',len(catalog)==217 and not seo_errors, f'catalog={len(catalog)} issues={seo_errors[:8]}')
check('All 217 tool pages include SoftwareApplication/WebApplication schema',not app_schema_missing,app_schema_missing)
check('All 217 tool pages include anonymous rating widget',not rating_errors,rating_errors[:10])
check('Cloudflare D1 ratings function and migration exist',(ROOT/'functions/api/tool-ratings.js').is_file() and (ROOT/'migrations/0001_tool_ratings.sql').is_file())
check('Ratings API unit test is included',(ROOT/'tests/ratings-api-test.mjs').is_file() and 'node tests/ratings-api-test.mjs' in workflow)
check('Rating widget JS and CSS assets exist',(ROOT/'assets/js/tool-ratings.js').is_file() and (ROOT/'assets/css/tool-ratings.css').is_file())
check('Robots file permits OAI-SearchBot','User-agent: OAI-SearchBot\nAllow: /' in (ROOT/'robots.txt').read_text(encoding='utf-8'))

coverage=list(csv.DictReader((ROOT/'tests/workflow-coverage.csv').open(encoding='utf-8')))
check('Workflow coverage matrix includes all 217 tools',len(coverage)==217,len(coverage))
check('Workflow coverage separates output testing from initialization',all(x.get('page_initialization')=='PASS' and x.get('full_conversion_output') in ('PASS','PENDING_TOOL_SPECIFIC_FIXTURE') for x in coverage))
check('Seven calculator pages have expected-output assertions',sum(x.get('full_conversion_output')=='PASS' for x in coverage)==7,sum(x.get('full_conversion_output')=='PASS' for x in coverage))
check('Representative workflow coverage column exists','representative_workflow' in (coverage[0] if coverage else {}))

summary={'version':version,'total':len(checks),'passed':sum(x['status']=='PASS' for x in checks),'failed':sum(x['status']=='FAIL' for x in checks),'checks':checks}
out=Path(os.environ.get('QA_OUTPUT', ROOT/'tests/artifacts')).resolve(); out.mkdir(parents=True,exist_ok=True)
(out/'release-static-audit.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
if summary['failed']:
    raise SystemExit(f"{summary['failed']} static release audit checks failed")
