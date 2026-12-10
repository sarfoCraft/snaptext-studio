from pathlib import Path
from bs4 import BeautifulSoup
from urllib.parse import urljoin,urlsplit
from playwright.sync_api import sync_playwright
import json,sys,csv
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]; shard=int(sys.argv[2]) if len(sys.argv)>2 else 0; total=int(sys.argv[3]) if len(sys.argv)>3 else 1; out=Path(__import__('os').environ.get('QA_OUTPUT',Path(__file__).resolve().parent/'artifacts')); out.mkdir(parents=True,exist_ok=True)
cat=json.loads((root/'assets/js/home-tool-catalog.json').read_text()); slugs=[(a,c) for a,b,c,d in cat][shard::total]
if len(sys.argv)>4: slugs=[(a,c) for a,b,c,d in cat if a in sys.argv[4:]]
rows=[]
with sync_playwright() as p:
 launch_args={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if __import__('os').environ.get('CHROMIUM_EXECUTABLE'): launch_args['executable_path']=__import__('os').environ['CHROMIUM_EXECUTABLE']
 b=p.chromium.launch(**launch_args)
 for slug,url in slugs:
  page=b.new_page(); page.route('**/*',lambda r:r.abort()); errors=[];page.on('pageerror',lambda e:errors.append(str(e))); local=0
  try:
   s=BeautifulSoup((root/url.strip('/')/'index.html').read_text(),'html.parser');deferred=[]
   for t in s.select('script'):
    if t.get('type') not in (None,'text/javascript','application/javascript','module'):continue
    src=t.get('src')
    if src:
     u=urlsplit(urljoin('https://wordtopdf.fun'+url,src)); f=root/u.path.lstrip('/')
     if u.netloc!='wordtopdf.fun' or not f.is_file():t.decompose();continue
     tag=s.new_tag('script');tag.string=f.read_text().replace('</script','<\\/script');local+=1
     if t.has_attr('defer') or t.has_attr('async'):deferred.append(tag);t.decompose()
     else:t.replace_with(tag)
   for t in s.select('link,img,iframe,source'):t.decompose()
   for t in deferred:s.body.append(t)
   init=s.new_tag('script');init.string="""(()=>{const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}});})();""";s.head.insert(0,init)
   page.set_content(str(s),wait_until='domcontentloaded',timeout=8000);page.wait_for_timeout(40)
   page.wait_for_function("document.querySelectorAll('main input, main select, main textarea, main button').length > 0",timeout=5000)
   h=page.locator('h1').count();controls=page.locator('main input, main select, main textarea, main button').count();assert h==1,h;assert controls>0,controls
   rows.append([slug,url,local,controls,'PASS' if not errors else 'ERROR',' | '.join(errors)[:1000]])
  except Exception as e:rows.append([slug,url,local,0,'ERROR',str(e)[:1000]])
  finally:page.close()
  print(rows[-1],flush=True)
 b.close()
with (out/(f'smoke-{shard}.csv' if len(sys.argv)==4 else 'smoke-changed.csv')).open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['slug','path','local scripts','controls','initialization','details']);w.writerows(rows)
