from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
def extract_function(source, marker, next_marker):
    start=source.index(marker); end=source.index(next_marker,start); return source[start:end].strip()
payload='<p onclick="alert(1)">Safe</p><script>alert(2)</script><a href="javascript:alert(3)" onclick="alert(4)">bad</a><a href="https://example.com/path" target="_blank">good</a><img src="https://evil.example/x.png" onerror="alert(5)" alt="external"><img src="data:image/png;base64,AAAA" onerror="alert(6)" alt="inline"><svg><script>alert(7)</script></svg><iframe src="https://evil.example"></iframe>'
summary=[]
Path(__import__('os').environ.get('QA_OUTPUT',Path(__file__).resolve().parent/'artifacts')).mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    launch_args={'args':['--no-sandbox','--disable-dev-shm-usage']}
    if __import__('os').environ.get('CHROMIUM_EXECUTABLE'): launch_args['executable_path']=__import__('os').environ['CHROMIUM_EXECUTABLE']
    browser=p.chromium.launch(**launch_args)
    for file,next_marker in [('runtime.js','\n  function initPdfToWord'),('home-runtime.js','\n  function init')]:
        source=(root/'assets/js'/file).read_text()
        fn=extract_function(source,'function sanitizeDocumentHtml(html)',next_marker)
        page=browser.new_page();page.set_content('<!doctype html><html><body></body></html>')
        page.add_script_tag(content=fn+';window.__sanitize=sanitizeDocumentHtml;')
        out=page.evaluate('(x)=>window.__sanitize(x)',payload)
        result=page.evaluate('''(html)=>{const d=document.createElement('div');d.innerHTML=html;return {scripts:d.querySelectorAll('script,iframe,svg').length,events:d.querySelectorAll('[onerror],[onclick]').length,javascriptLinks:[...d.querySelectorAll('a')].filter(a=>(a.getAttribute('href')||'').startsWith('javascript:')).length,goodLink:d.querySelector('a[href="https://example.com/path"]')?.getAttribute('rel')||'',externalImages:[...d.querySelectorAll('img')].filter(i=>(i.getAttribute('src')||'').startsWith('http')).length,inlineImages:d.querySelectorAll('img[src^="data:image/png;base64,"]').length,text:d.textContent.trim()};}''',out)
        expected={'scripts':0,'events':0,'javascriptLinks':0,'goodLink':'noopener noreferrer','externalImages':0,'inlineImages':1,'text':'Safebadgood'}
        assert result==expected,(file,result)
        summary.append({'file':file,'status':'PASS','result':result})
        print('PASS',file,result)
        page.close()
    browser.close()
(Path(__import__('os').environ.get('QA_OUTPUT',Path(__file__).resolve().parent/'artifacts'))/'sanitizer-results.json').write_text(json.dumps(summary,indent=2))
print('TOTAL',len(summary),'PASS')
