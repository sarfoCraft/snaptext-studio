from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import hashlib,base64,re,json,csv
root=Path(__file__).resolve().parents[1]
headers=(root/'_headers').read_text()
m=re.search(r'^\s*Content-Security-Policy:\s*(.+)$',headers,re.M)
assert m,'Missing enforced CSP'
csp=m.group(1).strip()
script_policy = next((x for x in csp.split(';') if x.strip().startswith('script-src ')), '')
assert "'unsafe-inline'" not in script_policy and "'unsafe-eval'" not in script_policy
assert "script-src-attr 'none'" in csp and "'wasm-unsafe-eval'" in csp
required_directives = [
    "default-src 'self'", "connect-src 'self' https:",
    "img-src 'self' data: blob: https:", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com", "frame-src 'self' blob: data:",
    "https://static.cloudflareinsights.com",
    "media-src 'self' blob: data:", "manifest-src 'self'"
]
missing_directives = [directive for directive in required_directives if directive not in csp]
assert not missing_directives, missing_directives
allowed=set(re.findall(r"'sha256-([^']+)'",csp))
inline=[]; handlers=[]; html_files=list(root.rglob('*.html'))
for p in html_files:
 soup=BeautifulSoup(p.read_text(errors='ignore'),'html.parser')
 for tag in soup.find_all(True):
  handlers += [(p.relative_to(root).as_posix(),tag.name,a) for a in tag.attrs if a.lower().startswith('on')]
 for tag in soup.select('script:not([src])'):
  typ=(tag.get('type') or '').lower()
  if typ in ('application/ld+json','application/json','importmap','application/x-wordtopdf-monetization'):continue
  code=tag.string if tag.string is not None else tag.get_text()
  if code.strip():
   digest=base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()
   inline.append((p.relative_to(root).as_posix(),digest,code))
assert not handlers,handlers[:10]
missing=sorted({h for _,h,_ in inline}-allowed)
assert not missing,missing
unique_scripts={}
for page_name,digest,code in inline: unique_scripts.setdefault(digest,(page_name,code))
rows=[]
Path(__import__('os').environ.get('QA_OUTPUT',Path(__file__).resolve().parent/'artifacts')).mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 launch_args={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if __import__('os').environ.get('CHROMIUM_EXECUTABLE'): launch_args['executable_path']=__import__('os').environ['CHROMIUM_EXECUTABLE']
 browser=p.chromium.launch(**launch_args)
 page=browser.new_page()
 for digest,(page_name,code) in unique_scripts.items():
  errors=[]; csp_errors=[]
  page.on('pageerror',lambda e,errors=errors:errors.append(str(e)))
  page.on('console',lambda msg,csp_errors=csp_errors: csp_errors.append(msg.text) if 'Content Security Policy' in msg.text and 'frame-ancestors' not in msg.text else None)
  fixture='<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="'+csp.replace('&','&amp;').replace('"','&quot;')+'"></head><body><script>'+code+'</script></body></html>'
  page.set_content(fixture,wait_until='domcontentloaded')
  page.wait_for_timeout(5)
  assert not errors,(page_name,errors[:2])
  assert not csp_errors,(page_name,csp_errors[:2])
  rows.append({'page':page_name,'hash':digest,'status':'PASS'})
  page.close();page=browser.new_page()
 # Synthetic enforcement fixture: approved and blocked script origins, a hashed inline script,
 # an unapproved inline script, an inline event handler, and a Blob worker.
 page.route('https://cdnjs.cloudflare.com/allowed.js',lambda r:r.fulfill(status=200,content_type='application/javascript',headers={'access-control-allow-origin':'*'},body='window.allowedScriptRan=true; const w=new Worker(URL.createObjectURL(new Blob(["postMessage(\\\"worker-ok\\\")"],{type:"text/javascript"}))); w.onmessage=e=>{window.workerState=e.data;w.terminate();};'))
 page.route('https://evil.example/blocked.js',lambda r:r.fulfill(status=200,content_type='application/javascript',headers={'access-control-allow-origin':'*'},body='window.blockedScriptRan=true;'))
 page.route('https://static.cloudflareinsights.com/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body='window.cloudflareBeaconRan=true;'))
 root_soup=BeautifulSoup((root/'index.html').read_text(errors='ignore'),'html.parser')
 known=next((t.string if t.string is not None else t.get_text()) for t in root_soup.select('script:not([src])') if 'WordToPDFConfig' in (t.string or t.get_text()))
 fixture='''<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="'''+csp+'''"></head><body>
 <script>'''+known+'''</script><script>window.unhashedInlineRan=true;</script>
 <button id="bad" onclick="window.inlineHandlerRan=true">Click</button>
 <script src="https://cdnjs.cloudflare.com/allowed.js"></script><script src="https://evil.example/blocked.js"></script><script src="https://static.cloudflareinsights.com/beacon.min.js/vce-test"></script>
 </body></html>'''
 page.set_content(fixture,wait_until='load')
 deadline=__import__('time').monotonic()+8
 worker_state=None
 while __import__('time').monotonic()<deadline:
  worker_state=page.evaluate('() => window.workerState')
  if worker_state=='worker-ok': break
  page.wait_for_timeout(50)
 assert worker_state=='worker-ok',f'Blob worker did not complete; state={worker_state!r}'
 page.locator('#bad').click()
 fixture_result=page.evaluate("({brand:window.WordToPDFConfig?.brand,allowed:window.allowedScriptRan,blocked:window.blockedScriptRan,cloudflareBeacon:window.cloudflareBeaconRan,unhashed:window.unhashedInlineRan,handler:window.inlineHandlerRan,worker:window.workerState})")
 assert fixture_result=={'brand':'WordToPDF','allowed':True,'blocked':None,'cloudflareBeacon':True,'unhashed':None,'handler':None,'worker':'worker-ok'},fixture_result
 # ESM PDF.js loader and classic Mammoth browser-bundle loader, with CDN responses intercepted.
 page.close();page=browser.new_page()
 loader=(root/'assets/js/dependency-loader.js').read_text()
 page.add_script_tag(content=loader)
 pdf_url='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.mjs'
 mammoth_url='https://cdn.jsdelivr.net/npm/mammoth@1.13.1/mammoth.browser.min.js'
 page.route(pdf_url,lambda r:r.fulfill(status=200,content_type='application/javascript',headers={'access-control-allow-origin':'*'},body='export const GlobalWorkerOptions={workerSrc:""}; export function getDocument(){return {promise:Promise.resolve({numPages:1})};}'))
 page.route(mammoth_url,lambda r:r.fulfill(status=200,content_type='application/javascript',body='window.mammoth={convertToHtml:async()=>({value:"<p>mocked docx</p>"})};'))
 loaded=page.evaluate('''async ({pdfUrl,mammothUrl})=>{
  const pdf=await window.WordToPDFLibraries.load('pdfjsLib',pdfUrl);
  const mammoth=await window.WordToPDFLibraries.load('mammoth',mammothUrl);
  const result=await mammoth.convertToHtml({arrayBuffer:new ArrayBuffer(0)},{externalFileAccess:false});
  return {pdfGlobal:!!window.pdfjsLib,pdfApi:typeof pdf.getDocument,worker:pdf.GlobalWorkerOptions.workerSrc,mammothGlobal:!!window.mammoth,mammothOutput:result.value,versions:window.WordToPDFLibraries.versions};
 }''',{'pdfUrl':pdf_url,'mammothUrl':mammoth_url})
 assert loaded['pdfGlobal'] and loaded['pdfApi']=='function' and loaded['worker']==pdf_url.replace('pdf.mjs','pdf.worker.mjs'),loaded
 assert loaded['mammothGlobal'] and loaded['mammothOutput']=='<p>mocked docx</p>' and loaded['versions']=={'pdfjs':'6.5.438','mammoth':'1.13.1'},loaded
 browser.close()
failed=[x for x in rows if x['status']!='PASS']
with (Path(__import__('os').environ.get('QA_OUTPUT',Path(__file__).resolve().parent/'artifacts'))/'csp-page-matrix.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=['page','hash','status']);w.writeheader();w.writerows(rows)
report={'html_pages_scanned':len(html_files),'inline_script_blocks':len(inline),'unique_hashes':len(allowed),'unique_inline_script_checks_passed':len(rows)-len(failed),'unique_inline_script_checks_failed':len(failed),'inline_event_handlers':len(handlers),'synthetic_enforcement_fixture':fixture_result,'dependency_loader_fixture':loaded}
(Path(__import__('os').environ.get('QA_OUTPUT',Path(__file__).resolve().parent/'artifacts'))/'csp-and-dependency-results.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
if failed: raise SystemExit(f'{len(failed)} CSP inline-script checks failed: {failed[:5]}')
