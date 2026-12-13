#!/usr/bin/env python3
"""Build the static WordToPDF blog index, posts.json, sitemap and RSS feed.
Only JSON entries with status=published are listed or added to the sitemap/feed.
A new article must include blog/<slug>/index.html and blog/content/<slug>.json.
"""
from pathlib import Path
from datetime import datetime, timezone
from xml.etree import ElementTree as ET
import json, html, re
ROOT=Path(__file__).resolve().parents[1]
BLOG=ROOT/'blog'; CONTENT=BLOG/'content'; BASE='https://wordtopdf.fun'
TODAY=datetime.now(timezone.utc).date().isoformat()
NS={'sm':'http://www.sitemaps.org/schemas/sitemap/0.9','image':'http://www.google.com/schemas/sitemap-image/1.1'}
ET.register_namespace('',NS['sm']); ET.register_namespace('image',NS['image'])
def e(x): return html.escape(str(x or ''),quote=True)
def post_url(p): return p.get('url') or ('/blog/'+p['slug']+'/')
def load_posts():
 out=[]
 for f in sorted(CONTENT.glob('*.json')):
  if f.name.startswith('_'): continue
  p=json.loads(f.read_text(encoding='utf-8'))
  if p.get('status','draft')!='published': continue
  required=['slug','title','focus_keyword','category','excerpt','image']
  missing=[k for k in required if not p.get(k)]
  if missing: raise ValueError(f'{f.name} missing {missing}')
  page=BLOG/p['slug']/'index.html'
  if not page.exists(): raise FileNotFoundError(f'Missing article page: {page}')
  p.setdefault('published',TODAY); p.setdefault('updated',p['published']); p['url']=post_url(p)
  out.append(p)
 return sorted(out,key=lambda p:(p.get('published',''),int(p.get('row',0))),reverse=True)
def load_legacy_articles():
 legacy=[]
 for page in sorted((ROOT/'articles').glob('*/index.html')):
  raw=page.read_text(encoding='utf-8',errors='ignore')
  def strip_tags(value): return html.unescape(re.sub(r'<[^>]+>',' ',value)).replace('\n',' ').strip()
  h1=re.search(r'<h1[^>]*>(.*?)</h1>',raw,re.I|re.S); title=strip_tags(h1.group(1)) if h1 else page.parent.name.replace('-',' ').title()
  desc_match=re.search(r'<meta[^>]+name="description"[^>]+content="([^"]*)"',raw,re.I)
  if not desc_match: desc_match=re.search(r'<meta[^>]+content="([^"]*)"[^>]+name="description"',raw,re.I)
  excerpt=html.unescape(desc_match.group(1)) if desc_match else f'Practical PDF and document guide: {title}.'
  canonical=re.search(r'<link[^>]+href="([^"]+)"[^>]+rel="canonical"',raw,re.I)
  if not canonical: canonical=re.search(r'<link[^>]+rel="canonical"[^>]+href="([^"]+)"',raw,re.I)
  url=canonical.group(1) if canonical else BASE+'/'+page.parent.relative_to(ROOT).as_posix()+'/'
  meta_line=re.search(r'<p[^>]+class="article-meta"[^>]*>(.*?)</p>',raw,re.I|re.S); date_text=strip_tags(meta_line.group(1)) if meta_line else ''
  date_match=re.search(r'Published\s+([A-Za-z]+\s+\d{1,2},\s+\d{4})',date_text,re.I); published='2026-12-06'
  if date_match:
   try: published=datetime.strptime(date_match.group(1),'%B %d, %Y').date().isoformat()
   except ValueError: pass
  legacy.append({'slug':'legacy-'+page.parent.name,'url':url.replace(BASE,''),'title':title,'topic':title,'focus_keyword':title.lower(),'category':'Existing PDF Guides','excerpt':excerpt,'image':'/assets/images/wordtopdf-social-preview.png','image_alt':'WordToPDF guide: '+title,'published':published,'updated':published,'status':'published'})
 return legacy
def render_index(posts):
 categories=sorted({p['category'] for p in posts}); opts=''.join(f'<option value="{e(c)}">{e(c)}</option>' for c in categories); cards=[]
 for p in posts:
  card_url=post_url(p); search=' '.join([p['title'],p.get('topic',''),p['focus_keyword'],p['category'],p['excerpt']]).lower()
  cards.append(f"""<article class="blog-card" data-category="{e(p['category'])}" data-search="{e(search)}"><a class="blog-card-image" href="{e(card_url)}"><img src="{e(p['image'])}" alt="{e(p.get('image_alt',p['focus_keyword']))}" width="1200" height="630" loading="lazy"></a><div class="blog-card-body"><div class="blog-card-meta"><span class="blog-tag">{e(p['category'])}</span><time datetime="{e(p['published'])}">{e(p['published'])}</time></div><h2><a href="{e(card_url)}">{e(p['title'])}</a></h2><p>{e(p['excerpt'])}</p><a class="read-more" href="{e(card_url)}">Read article ↗</a></div></article>""")
 itemlist={'@context':'https://schema.org','@type':'CollectionPage','name':'WordToPDF Blog','url':BASE+'/blog/','description':'Practical PDF conversion, document handling and file workflow guides.','mainEntity':{'@type':'ItemList','numberOfItems':len(posts),'itemListElement':[{'@type':'ListItem','position':i+1,'url':BASE+post_url(p),'name':p['title']} for i,p in enumerate(posts)]}}
 return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WordToPDF Blog | PDF Conversion & Document Guides</title><meta name="description" content="Practical guides for converting, organizing, reviewing and sharing PDF and document files. Learn workflows, limitations and privacy checks."><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="{BASE}/blog/"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/cache/app.3eae8121be80383f081f.css"><link rel="stylesheet" href="/assets/blog/blog.css"><meta property="og:site_name" content="WordToPDF"><meta property="og:type" content="website"><meta property="og:title" content="WordToPDF Blog | PDF Conversion & Document Guides"><meta property="og:description" content="Practical guides for PDF conversion and document workflows."><meta property="og:url" content="{BASE}/blog/"><meta property="og:image" content="{BASE}/assets/images/wordtopdf-social-preview.png"><script type="application/ld+json">{json.dumps(itemlist,ensure_ascii=False)}</script></head><body><a class="skip-link" href="#main-content">Skip to main content</a><div class="app-shell"><header class="topbar"><a aria-label="WordToPDF home" class="brand" href="/"><span class="brand-mark"><img alt="WordToPDF logo" src="/assets/images/wordtopdf-icon.webp" width="38" height="38"></span><span class="brand-name">WordTo<span>PDF</span></span></a><div class="topbar-right"><span class="privacy-pill"><span class="privacy-dot"></span>Browser-based processing</span><a class="top-link" href="/tools/">All tools ↗</a><button aria-controls="primaryNavigation" aria-expanded="false" class="mobile-menu-toggle" id="mobileMenuToggle" type="button">Menu</button><nav aria-label="Primary navigation" class="primary-menu" id="primaryNavigation"><ul class="primary-menu-list"><li><a href="/tools/">Tools</a></li><li><a aria-current="page" href="/blog/">Blog</a></li><li><a href="/articles/">Guides</a></li><li><a href="/about/">About</a></li><li><a href="/contact/">Contact</a></li></ul></nav><button aria-label="Toggle dark mode" class="theme-toggle" id="themeToggle" title="Toggle dark mode" type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"></path></svg></button></div></header><main id="main-content" class="blog-page"><section class="blog-hero"><h1>WordToPDF Blog</h1><p>Practical guides for converting, organizing, reviewing and sharing PDF and document files. Learn what each format can and cannot do, how to check output quality, and how to protect sensitive information.</p><div class="blog-kpis"><span class="blog-kpi">{len(posts)} published guides</span><span class="blog-kpi">PDF and document workflows</span><span class="blog-kpi">Practical privacy and quality checks</span></div></section><div class="blog-controls"><label class="skip-link" for="blogSearch">Search articles</label><input id="blogSearch" type="search" placeholder="Search PDF guides and workflows..." aria-label="Search blog articles"><label class="skip-link" for="blogCategory">Filter by category</label><select id="blogCategory" aria-label="Filter by category"><option value="">All categories</option>{opts}</select></div><p class="blog-results" id="blogResultCount">Showing {len(posts)} articles</p><section class="blog-grid" aria-label="All blog articles">{''.join(cards)}</section><nav class="blog-pagination" aria-label="Blog pagination"><button id="blogPrev" type="button" disabled>Previous</button><span id="blogPageLabel" aria-live="polite">Page 1</span><button id="blogNext" type="button">Next</button></nav><div class="blog-empty" id="blogEmpty" aria-live="polite">No articles match your search. Try another keyword or category.</div><p class="blog-note">Articles explain document workflows and tool limitations. They do not replace official records, professional advice or the original source file. Review every converted document before relying on it.</p></main><footer class="footer"><a class="brand footer-brand" href="/"><span class="brand-mark"><img alt="WordToPDF logo" src="/assets/images/wordtopdf-icon.webp" width="28" height="28"></span><span class="brand-name">WordTo<span>PDF</span></span></a><p class="footer-description">Free online PDF, image and OCR tools for everyday document tasks, with browser-based processing where supported.</p><nav aria-label="Footer navigation" class="footer-links"><a href="/tools/">Tools</a><a href="/blog/">Blog</a><a href="/articles/">Guides</a><a href="/about/">About</a><a href="/contact/">Contact</a><a href="/privacy-policy/">Privacy</a><a href="/terms/">Terms</a><a href="/editorial-policy/">Editorial Policy</a><a href="/feed.xml">RSS Feed</a></nav><span class="footer-right">© 2026 WordToPDF</span></footer></div><script defer src="/assets/cache/site.00303d2145424e4706ec.js"></script><script defer src="/assets/blog/blog.js"></script></body></html>"""
def update_sitemap(posts):
 path=ROOT/'sitemap.xml'; tree=ET.parse(path); root=tree.getroot(); desired={BASE+'/blog/'}|{BASE+post_url(p) for p in posts}
 for old in list(root.findall('sm:url',NS)):
  loc=old.find('sm:loc',NS)
  if loc is not None and loc.text and loc.text.startswith(BASE+'/blog/') and loc.text not in desired: root.remove(old)
 existing={x.find('sm:loc',NS).text:x for x in root.findall('sm:url',NS) if x.find('sm:loc',NS) is not None}
 for loc,p in [('/blog/',None)]+[(post_url(x),x) for x in posts]:
  full=BASE+loc
  if full in existing:
   u=existing[full]
   lm=u.find('sm:lastmod',NS)
   if lm is None: lm=ET.SubElement(u,'{'+NS['sm']+'}lastmod')
   lm.text=(p.get('updated') or p.get('published') or TODAY) if p else TODAY
  else:
   u=ET.SubElement(root,'{'+NS['sm']+'}url'); ET.SubElement(u,'{'+NS['sm']+'}loc').text=full
   ET.SubElement(u,'{'+NS['sm']+'}lastmod').text=(p.get('updated') or p.get('published') or TODAY) if p else TODAY
   if p and p.get('image'):
    im=ET.SubElement(u,'{'+NS['image']+'}image'); ET.SubElement(im,'{'+NS['image']+'}loc').text=BASE+p['image']; ET.SubElement(im,'{'+NS['image']+'}title').text=p['title']; ET.SubElement(im,'{'+NS['image']+'}caption').text=p.get('image_alt',p['focus_keyword'])
 tree.write(path,encoding='utf-8',xml_declaration=True)
def update_feed(posts):
 path=ROOT/'feed.xml'; tree=ET.parse(path); channel=tree.getroot().find('channel')
 if channel is None: return
 for tag,value in [('title','WordToPDF Blog & Guides'),('link',BASE+'/blog/'),('description','Practical PDF conversion, document handling and file workflow guides.')]:
  node=channel.find(tag)
  if node is not None: node.text=value
 desired={BASE+post_url(p) for p in posts}
 for old in list(channel.findall('item')):
  link=old.findtext('link') or ''
  if (link.startswith(BASE+'/blog/') or link.startswith(BASE+'/articles/')) and link not in desired: channel.remove(old)
 existing={x.findtext('link'):x for x in channel.findall('item')}
 for p in posts:
  url=BASE+post_url(p)
  item=existing.get(url)
  if item is None: item=ET.SubElement(channel,'item')
  for tag,attrs in [('title',{}),('link',{}),('guid',{'isPermaLink':'true'}),('description',{}),('pubDate',{}),('category',{})]:
   if item.find(tag) is None: ET.SubElement(item,tag,attrs)
  item.find('title').text=p['title']+' | WordToPDF'; item.find('link').text=url; item.find('guid').text=url; item.find('description').text=p['excerpt']
  dt=datetime.fromisoformat(p['published']).replace(tzinfo=timezone.utc); item.find('pubDate').text=dt.strftime('%a, %d %b %Y %H:%M:%S +0000'); item.find('category').text=p['category']
 tree.write(path,encoding='utf-8',xml_declaration=True)
def main():
 posts=load_posts(); legacy=load_legacy_articles(); all_posts=posts+legacy
 for p in posts:
  if not (BLOG/p['slug']/'index.html').exists(): raise FileNotFoundError(f'Missing page for {p["slug"]}')
 (BLOG/'index.html').write_text(render_index(all_posts),encoding='utf-8')
 fields=['slug','url','title','focus_keyword','category','volume','published','updated','excerpt','image','image_alt','status']
 (BLOG/'posts.json').write_text(json.dumps([{k:p.get(k) for k in fields} for p in all_posts],ensure_ascii=False,indent=2),encoding='utf-8')
 update_sitemap(posts); update_feed(all_posts)
 print(f'Updated blog index: {len(posts)} new published posts + {len(legacy)} existing guides = {len(all_posts)} total.')
if __name__=='__main__': main()
