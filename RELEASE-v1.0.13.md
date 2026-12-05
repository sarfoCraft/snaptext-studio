# WordToPDF v1.0.13 — Keyword & Topical Authority Update
Date: 2026-12-05

## Changes
- 30 new distinct English-language guides; 59 total guides.
- 17 existing guides updated with relevant questions and cross-links.
- 46 contextual question-and-answer entries across 45 tool pages. No generic FAQ filler on unrelated tools.
- All 166 existing canonical tool pages retained; tool logic, dependency scripts, ad controls, ads.txt, redirects, robots.txt and Cloudflare headers unchanged from v1.0.12.
- XML sitemap: 235 unique canonical URLs (205 previous + 30 new guides). HTML sitemap, guide listing and RSS feed updated; 59 guide cards and feed items.
- New articles contain distinct titles, descriptions, canonical URLs, Article schema, practical workflows, limitations and contextual links. Text is based on supplied keyword questions and the existing tool workspace; no independent screenshots or end-to-end evidence are claimed.

## Keyword analysis
The original export contains 1,197 rows and 787 unique normalized keyword phrases. 366 phrases map to guide URLs, 12 map directly to tool URLs (378 total across 53 distinct canonical destinations), 389 were excluded as unrelated or specific document/book lookup queries, and 20 were deferred for review, ambiguity, unsupported features or localization. For duplicate phrases, the first source row's volume, KD and CPC are retained, with occurrence count; the metrics are not summed. The supplied export does not identify a confirmed country or current SERP results. These are initial intent-based mappings, not independently verified ranking predictions. A mix of lower-KD and high-demand topics was used; not all 30 new guides have low KD. The full private keyword map and content priorities are delivered separately, not placed on the public website.

## Tests executed
- 235 unique sitemap URLs: corresponding local HTML exists, matching canonical, no noindex meta tag, local links and assets resolve, JSON-LD parses; zero issues found in these checks.
- 166 tool pages and 59 article cards, 59 RSS items confirmed.
- 787 map rows, 1,197 source occurrences, all mapped primary URLs present in sitemap.
- PDF engine regression suite passed (node engine-tests/run.js).
- Dependency fallback/retry test passed in a mock DOM (node scripts/test-dependency-loader.cjs).
- All original assets, advertising configuration, seller records and hosting headers were compared byte-for-byte and preserved.

## Limitations / deployment
This is an offline source update, not a live deployment. The previous 166-tool browser compatibility and external-library end-to-end test limitations still apply. No claim of new Google indexing, ranking or AdSense approval is made. Existing third-party ads remain temporarily paused. Before pushing production, deploy on a GitHub branch to Cloudflare Pages preview, inspect the new articles and test high-priority conversion flows. After successful production deployment, check /sitemap.xml and /ads.txt, submit sitemap in Search Console and inspect representative URLs. Google decides whether and when to index. Review the remaining deferred phrases and SERP intent before publishing further content.
