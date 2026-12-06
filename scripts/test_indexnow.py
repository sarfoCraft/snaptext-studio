import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import indexnow as m

U=m.ORIGIN+'/'
V=m.ORIGIN+'/word-to-pdf/'
W=m.ORIGIN+'/pdf-to-word/'
A={'sha256':'a'*64,'lastmod':'2026-12-06'}
B={'sha256':'b'*64,'lastmod':'2026-12-06'}
K='a'*32

def response(code=200,headers=None,raw=b''):
    return code,headers or {},raw

def html(url,meta=''):
    return f'<html><head><link rel="canonical" href="{url}">{meta}</head></html>'.encode()

class Tests(unittest.TestCase):
    def test_snapshot(self): self.assertEqual(set(m.snapshot(m.ROOT)),set(m.sitemap((m.ROOT/'sitemap.xml').read_bytes())))
    def test_change(self): self.assertEqual(m.changes({U:A,V:A},{U:B,W:A}),{'added':[W],'updated':[U],'deleted':[V]})
    def test_no_changes(self): self.assertEqual(m.changes({U:A},{U:A}),{'added':[],'updated':[],'deleted':[]})
    def test_key(self): self.assertRegex(m.key(m.ROOT),'^[a-f0-9]{32}$')
    def test_invalid_host(self):
        for url in ['http://wordtopdf.fun/','https://www.wordtopdf.fun/','https://example.pages.dev/','https://wordtopdf.fun/?x=1']:
            with self.subTest(url=url), self.assertRaises(ValueError): m.valid_url(url)
    def test_invalid_sitemap(self):
        for raw in [b'<html></html>',b'<urlset>',b'<!DOCTYPE x><urlset/>']:
            with self.subTest(raw=raw), self.assertRaises(Exception): m.sitemap(raw)
    def test_duplicate_sitemap(self):
        raw=f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{U}</loc></url><url><loc>{U}</loc></url></urlset>'.encode()
        with self.assertRaises(ValueError):m.sitemap(raw)
    def test_page_meta(self): self.assertTrue(m.Page(html(U,'<meta name="robots" content="none">')).noindex)
    def test_live_page(self):
        with patch.object(m,'request',return_value=response(headers={'Content-Type':'text/html'},raw=html(U))):m.verify_url(U)
    def test_live_noindex_header(self):
        with patch.object(m,'request',return_value=response(headers={'Content-Type':'text/html','X-Robots-Tag':'noindex'},raw=html(U))),self.assertRaises(RuntimeError):m.verify_url(U)
    def test_live_wrong_canonical(self):
        with patch.object(m,'request',return_value=response(headers={'Content-Type':'text/html'},raw=html(V))),self.assertRaises(RuntimeError):m.verify_url(U)
    def test_deleted(self):
        for status in (404,410,301,308):
            with self.subTest(status=status),patch.object(m,'request',return_value=response(status,{'Location':V})):m.verify_url(U,True)
    def test_deleted_still_indexable(self):
        with patch.object(m,'request',return_value=response(headers={'Content-Type':'text/html'},raw=html(U))),self.assertRaises(RuntimeError):m.verify_url(U,True)
    def test_server_error(self):
        with patch.object(m,'request',return_value=response(503)),self.assertRaises(RuntimeError):m.verify_url(U)
    def test_public_sitemap_and_key(self):
        with patch.object(m,'request',side_effect=[response(raw=(m.ROOT/'sitemap.xml').read_bytes()),response(raw=K.encode())]):m.verify_public(m.ROOT,K)
    def test_public_sitemap_mismatch(self):
        with patch.object(m,'request',return_value=response(403)),self.assertRaises(RuntimeError):m.verify_public(m.ROOT,K)
    def test_production_gate(self):
        p={'success':True,'result':{'domains':[m.HOST],'production_branch':'main','canonical_deployment':{'id':'deployment','environment':'production','latest_stage':{'name':'deploy','status':'success'},'deployment_trigger':{'metadata':{'commit_hash':'abc','branch':'main','commit_dirty':False}}}}}
        with patch.dict(m.os.environ,{'CF_ACCOUNT_ID':'a'*32,'CF_PAGES_PROJECT':'wordtopdf','CF_API_TOKEN':'fake'}),patch.object(m,'request',side_effect=lambda *a,**k:response(raw=json.dumps(p).encode())):
            self.assertEqual(m.production('abc'),'deployment')
            with self.assertRaises(RuntimeError):m.production('different')
            p['result']['canonical_deployment']['environment']='preview'
            with self.assertRaises(RuntimeError):m.production('abc')
    def test_post_payload(self):
        for status in (200,202):
            with self.subTest(status=status),patch.object(m,'request',return_value=response(status)) as req:
                m.submit([U,V],K); args=req.call_args.args; self.assertEqual(args[0],m.ENDPOINT);self.assertEqual(json.loads(args[1]),{'host':m.HOST,'key':K,'keyLocation':m.ORIGIN+'/'+K+'.txt','urlList':[U,V]})
    def test_post_errors(self):
        for status in (400,403,422,500):
            with self.subTest(status=status),patch.object(m,'request',return_value=response(status)),self.assertRaises(RuntimeError):m.submit([U],K)
    def test_rate_limit(self):
        with patch.object(m,'request',return_value=response(429,{'Retry-After':'14400'})),self.assertRaises(m.RateLimit) as err:m.submit([U],K)
        self.assertGreater(err.exception.until-m.time.time(),14390)
    def test_dry_run(self):
        with tempfile.TemporaryDirectory() as d,patch.object(m,'request',side_effect=AssertionError('network')),patch.object(m,'snapshot',return_value={U:A}):
            p=Path(d)/'state.json';m.run('dry-run',p);self.assertFalse(p.exists())
    def test_bootstrap_submit_unchanged(self):
        with tempfile.TemporaryDirectory() as d,patch.object(m,'snapshot',return_value={U:A}),patch.object(m,'production',return_value='id'),patch.object(m,'verify_public'),patch.object(m.subprocess,'check_output',return_value='commit\n'),patch.object(m,'submit') as send:
            p=Path(d)/'state.json';m.run('bootstrap',p);self.assertEqual(m.read_state(p)['pages'],{U:A});m.run('submit',p);send.assert_not_called()
    def test_submit_without_state(self):
        with tempfile.TemporaryDirectory() as d,patch.object(m,'snapshot',return_value={U:A}),patch.object(m,'request',side_effect=AssertionError('network')),self.assertRaises(RuntimeError):m.run('submit',Path(d)/'state.json')
    def test_failed_submission_preserves_state(self):
        with tempfile.TemporaryDirectory() as d,patch.object(m,'snapshot',return_value={U:B}),patch.object(m,'production',return_value='id'),patch.object(m,'verify_public'),patch.object(m,'verify_url'),patch.object(m.subprocess,'check_output',return_value='commit\n'),patch.object(m,'submit',side_effect=RuntimeError('failed')):
            p=Path(d)/'state.json';m.write_state(p,{'schema':1,'host':m.HOST,'pages':{U:A}})
            with self.assertRaises(RuntimeError):m.run('submit',p)
            self.assertEqual(m.read_state(p)['pages'],{U:A})
    def test_successful_submission_updates_state(self):
        with tempfile.TemporaryDirectory() as d,patch.object(m,'snapshot',return_value={U:B,W:A}),patch.object(m,'production',return_value='id'),patch.object(m,'verify_public'),patch.object(m,'verify_url') as verify,patch.object(m.subprocess,'check_output',return_value='commit\n'),patch.object(m,'submit') as send:
            p=Path(d)/'state.json';m.write_state(p,{'schema':1,'host':m.HOST,'pages':{U:A,V:A}});m.run('submit',p);send.assert_called_once_with(sorted([U,V,W]),m.key(m.ROOT));verify.assert_any_call(V,True);self.assertEqual(m.read_state(p)['pages'],{U:B,W:A})
    def test_race_gate(self):
        with tempfile.TemporaryDirectory() as d,patch.object(m,'snapshot',return_value={U:B}),patch.object(m,'production',side_effect=['id','other']),patch.object(m,'verify_public'),patch.object(m,'verify_url'),patch.object(m.subprocess,'check_output',return_value='commit\n'),patch.object(m,'submit') as send:
            p=Path(d)/'state.json';m.write_state(p,{'schema':1,'host':m.HOST,'pages':{U:A}})
            with self.assertRaises(RuntimeError):m.run('submit',p)
            send.assert_not_called()
    def test_cooldown_saved(self):
        with tempfile.TemporaryDirectory() as d,patch.object(m,'snapshot',return_value={U:B}),patch.object(m,'production',return_value='id'),patch.object(m,'verify_public'),patch.object(m,'verify_url'),patch.object(m.subprocess,'check_output',return_value='commit\n'),patch.object(m,'submit',side_effect=m.RateLimit(m.time.time()+7200)):
            p=Path(d)/'state.json';m.write_state(p,{'schema':1,'host':m.HOST,'pages':{U:A}})
            with self.assertRaises(m.RateLimit):m.run('submit',p)
            state=m.read_state(p);self.assertEqual(state['pages'],{U:A});self.assertGreater(state['retry_after'],m.time.time())

if __name__=='__main__': unittest.main()
