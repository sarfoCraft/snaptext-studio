# WordToPDF v1.0.11 — 5 December 2026

## Changes
- Removed noindex from 69 canonical tools based on the owner’s statement that the tools now work. All 166 canonical tool URLs are eligible for indexing. Preserved scope/browser limitations, legacy redirects, 404 and Engine Lab noindex.
- XML and HTML sitemaps: 126 → 205 URLs. 10 new practical guides, 6 existing guides expanded, reciprocal tool links where applicable, RSS updated. No fabricated screenshots or test claims.
- Added Google ads.txt publisher record (verified against provided screenshot and existing meta tag). No Adsterra seller record supplied. AdSense script is not activated pending approval and certified CMP setup.
- Paused Adsterra, Hostinger affiliate controller and Monetag push through monetization config. Removed notification permission request, retired old worker, updated privacy notice and cache-busted scripts. Retained provider placeholders for later deliberate reactivation. Static ad wrappers are also hidden using the wtd-review-ad-pause style; remove this style only when deliberately restoring ads.
- Static check: 219 HTML files, zero missing same-origin href/src assets in checked tags, all sitemap canonicals match, all sitemap URLs have no noindex, all JSON-LD parses. Existing Node PDF engine test suite passed; the modified consent/config and worker scripts passed Node syntax checks. Existing external library dependencies and individual browser workflows were not end-to-end tested.

## Google Search Console report (export 5 Dec; latest data 30 Nov)
70 indexed / 59 not indexed: 56 noindex, 1 404, 1 redirect, 1 crawled not indexed. Export has counts only, not affected URLs. A legitimate redirect and a true missing URL may be expected; do not redirect to unrelated pages. Inspect the exact URL in Search Console before changing either. Google decides indexing.

## Deployment (Cloudflare Pages / Git)
1. Back up current production or create a Git branch. Extract archive at repository root. Commit/preview and deploy the contents, not the ZIP itself.
2. Verify production /ads.txt, /robots.txt, /sitemap.xml, newly indexable tools, guides, real 404 response, canonical and header values. Check mobile/desktop conversions and ensure ads and push do not load.
3. In Google Search Console submit https://wordtopdf.fun/sitemap.xml; validate the noindex issue after deployment and inspect priority URLs. Export actual affected URLs for the 404, redirect and crawled-not-indexed rows to investigate them individually.
4. Complete Google-certified CMP in AdSense Privacy & messaging before serving ads in relevant regions. Enable Google ads only after approval and consent configuration. The current site ownership verification is retained. No direct deployment or GSC actions performed.
