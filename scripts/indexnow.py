#!/usr/bin/env python3
"""Production-gated IndexNow notifier for the static WordToPDF site."""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from datetime import date, datetime, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote, urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
HOST = 'wordtopdf.fun'
ORIGIN = 'https://' + HOST
ENDPOINT = 'https://api.indexnow.org/indexnow'
NS = '{http://www.sitemaps.org/schemas/sitemap/0.9}'

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

class Page(HTMLParser):
    def __init__(self, raw):
        super().__init__(); self.canon = []; self.noindex = False
        self.feed(raw.decode('utf-8', errors='replace'))
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'link' and 'canonical' in (a.get('rel') or '').lower().split():
            self.canon.append(a.get('href'))
        if tag == 'meta' and (a.get('name') or '').lower() in ('robots', 'googlebot', 'bingbot', 'msnbot'):
            if re.search(r'\b(noindex|none)\b', a.get('content') or '', re.I): self.noindex = True

def request(url, data=None, headers=None):
    h = {'User-Agent':'WordToPDF-IndexNow-Deployment-Check/1.0', 'Cache-Control':'no-cache', **(headers or {})}
    req = Request(url, data=data, headers=h)
    try:
        with build_opener(NoRedirect()).open(req, timeout=25) as r:
            return r.status, r.headers, r.read(20_000_001)
    except HTTPError as e:
        return e.code, e.headers, e.read(8192)

def valid_url(url):
    # Restrict notifications to canonical HTTPS directory URLs used by this project.
    if not isinstance(url, str) or not re.fullmatch(r'https://wordtopdf\.fun/(?:[a-z0-9-]+/)*', url):
        raise ValueError(f'Unexpected canonical URL: {url!r}')
    return url

def sitemap(raw):
    if len(raw) > 20_000_000 or b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():
        raise ValueError('Unexpected sitemap document')
    root = ET.fromstring(raw)
    if root.tag != NS+'urlset': raise ValueError('Expected a sitemap urlset')
    out = {}
    for item in root.findall(NS+'url'):
        loc = item.findall(NS+'loc')
        if len(loc) != 1: raise ValueError('Missing or duplicate loc')
        url = valid_url(loc[0].text)
        if url in out: raise ValueError(f'Duplicate URL: {url}')
        lastmod = item.findtext(NS+'lastmod', '')
        if lastmod: date.fromisoformat(lastmod)
        out[url] = lastmod
    if not out: raise ValueError('Empty sitemap')
    return out

def snapshot(root):
    out = {}
    for url, lastmod in sitemap((root/'sitemap.xml').read_bytes()).items():
        rel = url.removeprefix(ORIGIN+'/') + 'index.html'
        raw = (root/rel).read_bytes(); page = Page(raw)
        if page.canon != [url] or page.noindex: raise ValueError(f'Not canonical/indexable in source: {url}')
        out[url] = {'sha256':hashlib.sha256(raw).hexdigest(), 'lastmod':lastmod}
    return out

def read_state(path):
    if not path.exists(): return None
    obj = json.loads(path.read_text())
    if obj.get('schema') != 1 or obj.get('host') != HOST or not isinstance(obj.get('pages'), dict) or not obj['pages']:
        raise ValueError('Invalid state; recover last known baseline manually')
    for url, record in obj['pages'].items():
        valid_url(url)
        if not re.fullmatch('[0-9a-f]{64}', record['sha256']): raise ValueError('Invalid state hash')
        if record['lastmod']: date.fromisoformat(record['lastmod'])
    return obj

def changes(old, new):
    return {'added':sorted(new.keys()-old.keys()), 'updated':sorted(u for u in old.keys() & new.keys() if old[u] != new[u]), 'deleted':sorted(old.keys()-new.keys())}

def production(commit):
    account, project, token = (os.environ.get(x,'') for x in ('CF_ACCOUNT_ID','CF_PAGES_PROJECT','CF_API_TOKEN'))
    if not re.fullmatch(r'[0-9a-fA-F]{32}', account) or not re.fullmatch(r'[a-z0-9][a-z0-9-]*', project) or not token:
        raise ValueError('Missing/invalid Cloudflare credentials or project configuration')
    status, _, raw = request(f'https://api.cloudflare.com/client/v4/accounts/{account}/pages/projects/{quote(project)}', headers={'Authorization':'Bearer '+token})
    if status != 200: raise RuntimeError(f'Cloudflare project API HTTP {status}')
    response = json.loads(raw); p = response.get('result') or {}; d = p.get('canonical_deployment') or {}; stage = d.get('latest_stage') or {}; meta = (d.get('deployment_trigger') or {}).get('metadata') or {}
    if not (response.get('success') and HOST in (p.get('domains') or []) and d.get('environment') == 'production' and not d.get('is_skipped') and stage.get('name') == 'deploy' and stage.get('status') == 'success' and meta.get('commit_hash') == commit and meta.get('branch') == p.get('production_branch') and not meta.get('commit_dirty') and d.get('id')):
        raise RuntimeError('Production deployment does not match checked-out commit/branch/domain or is not successful; no notification sent')
    return d['id']

def key(root):
    value = (root/'scripts/indexnow-key-name.txt').read_text().strip()
    if not re.fullmatch(r'[a-f0-9]{32}', value) or (root/(value+'.txt')).read_text().strip() != value:
        raise ValueError('Invalid IndexNow key file')
    return value

def verify_public(root, value):
    status, h, raw = request(ORIGIN+'/sitemap.xml')
    if status != 200 or sitemap(raw) != sitemap((root/'sitemap.xml').read_bytes()): raise RuntimeError('Public sitemap does not match checked-out source')
    status, h, raw = request(ORIGIN+'/'+value+'.txt')
    if status != 200 or raw.decode('utf-8').strip() != value: raise RuntimeError('Public key file verification failed')

def verify_url(url, deleted=False):
    valid_url(url); status, h, raw = request(url)
    if deleted and (status in (404,410) or (status in (301,308) and h.get('Location'))): return
    if status != 200 or 'text/html' not in h.get('Content-Type','').lower(): raise RuntimeError(f'Unexpected HTTP {status}/content type: {url}')
    page = Page(raw)
    blocked = page.noindex or bool(re.search(r'\b(noindex|none)\b', h.get('X-Robots-Tag',''), re.I))
    if deleted:
        if blocked or (len(page.canon)==1 and page.canon[0] != url): return
        raise RuntimeError(f'Removed from sitemap but still appears indexable: {url}')
    if blocked or page.canon != [url]: raise RuntimeError(f'Live canonical/noindex check failed: {url}')

def submit(urls, value):
    if not urls or len(urls)>10000: raise ValueError('Unexpected batch size')
    payload = {'host':HOST, 'key':value, 'keyLocation':ORIGIN+'/'+value+'.txt', 'urlList':[valid_url(u) for u in urls]}
    status,h,_=request(ENDPOINT,json.dumps(payload).encode(),{'Content-Type':'application/json; charset=utf-8'})
    if status in (200,202):
        print(f'IndexNow HTTP {status}: '+('accepted' if status==200 else 'accepted; key validation pending')+f' ({len(urls)} URLs)'); return
    if status == 429:
        retry = h.get('Retry-After',''); now=time.time()
        try: until = now+int(retry) if retry.isdigit() else parsedate_to_datetime(retry).timestamp()
        except (ValueError,TypeError,OverflowError): until=now+7200
        raise RateLimit(max(now+7200,until))
    raise RuntimeError(f'IndexNow HTTP {status}: submission failed; baseline unchanged (400 format; 403 key; 422 host/schema; 5xx service error)')

class RateLimit(RuntimeError):
    def __init__(self, until): self.until=until; super().__init__('IndexNow rate limited; no immediate retry')

def write_state(path, obj):
    path.parent.mkdir(parents=True,exist_ok=True); tmp=path.with_suffix('.tmp'); tmp.write_text(json.dumps(obj,sort_keys=True,indent=2)+'\n'); tmp.replace(path)
    if os.environ.get('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'],'a') as f: f.write('state_changed=true\n')

def run(mode, state_path, root=ROOT):
    current=snapshot(root); value=key(root); prior=read_state(state_path)
    delta=changes(prior['pages'] if prior else {},current)
    print(f'{len(current)} current canonical URLs; '+', '.join(f'{k}: {len(v)}' for k,v in delta.items()))
    if mode=='dry-run':
        print(json.dumps(delta,indent=2)); print('Offline only; no network or state changes'); return
    if mode=='bootstrap' and prior: raise RuntimeError('Baseline already exists; use submit')
    if mode=='submit' and not prior: raise RuntimeError('No baseline; manually bootstrap after successful production deployment')
    if prior and prior.get('retry_after',0)>time.time(): print('Rate limit cooldown active; skipping'); return
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
    deployment=production(commit); verify_public(root,value)
    if mode=='submit':
        urls=sorted(delta['added']+delta['updated']+delta['deleted'])
        if not urls: print('No URL changes; no submission'); return
        if len(urls)>10000: raise RuntimeError('Over 10,000 changes; split into reviewed batches before submission')
        for u in urls:
            verify_url(u,u in delta['deleted']); print('Verified',u); time.sleep(.15)
        if production(commit)!=deployment: raise RuntimeError('Production changed during validation; no submission')
        try: submit(urls,value)
        except RateLimit as exc:
            prior['retry_after']=exc.until; write_state(state_path,prior); raise
    else:
        print('Baseline initialized without submitting existing URLs')
    write_state(state_path,{'schema':1,'host':HOST,'commit':commit,'pages':current})

def main():
    parser=argparse.ArgumentParser(description=__doc__); parser.add_argument('--mode',choices=['dry-run','bootstrap','submit'],default='dry-run'); parser.add_argument('--state',type=Path,required=True); args=parser.parse_args()
    try: run(args.mode,args.state)
    except Exception as e: print(f'ERROR: {e}',file=sys.stderr); return 1
    return 0

if __name__=='__main__': sys.exit(main())
