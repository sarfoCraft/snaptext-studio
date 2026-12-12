# WordToPDF.fun v1.2.3 — Production Audit, SEO Verification and API Hardening

Release date: 2026-12-12

## Fixed

- Corrected the live PDF.js production-test cleanup to destroy the PDF loading task instead of calling a missing method on the document proxy.
- Allowed the Cloudflare Web Analytics beacon host in the strict CSP without enabling `unsafe-inline` or `unsafe-eval`.
- Changed the retiring `/sw.js` worker response policy to `no-store` with zero-age revalidation directives. Cloudflare's Browser Cache TTL must also be set to Respect Existing Headers (or a specific exception must be applied) for this policy to reach browsers.
- Enforced a 2 KB streaming body limit for anonymous rating submissions, including chunked requests without a `Content-Length` header.
- Added retry/backoff for transient PageSpeed Insights rate limits. PageSpeed 429 responses remain warnings and do not masquerade as site failures.

## Added

- Live production checks for `robots.txt`, XML sitemap response, sitemap uniqueness, canonical HTTPS host and exact match to the checked-out release.
- Live canonical, indexability and sitemap-membership checks across all 217 canonical tool pages.
- Per-route production smoke failure reasons, final URL, H1/control counts and SEO details. CSP is reported as a separate global policy check so an analytics-policy warning cannot mislabel every tool as functionally broken.
- Static checks that every sitemap URL is unique, canonical, indexable and has a valid `lastmod` date.
- A separate push/pull-request quality workflow. The live production audit remains manually triggered to avoid repeatedly querying the public site and PageSpeed API on every commit.
- A Search Console indexing checklist that separates intentional exclusions from actual indexing issues.

## Confirmed SEO source status

- 298 unique sitemap URLs; zero duplicate entries.
- Zero missing local sitemap targets.
- Zero canonical mismatches or `noindex` pages in the sitemap.
- 217 canonical tool pages, 70 articles and 11 other indexable pages.
- Twelve legacy `/tools/` aliases remain intentionally `noindex, follow` and canonicalize to their replacement pages.
- `robots.txt` permits public crawling and blocks `/api/` only.

## Cloudflare dashboard action still required

The uploaded production log showed `/sw.js` returning `Cache-Control: max-age=14400` even though the repository's `_headers` rule specified no-cache. Cloudflare's default Browser Cache TTL is four hours and can override a shorter origin TTL. Set **Caching → Configuration → Browser Cache TTL** to **Respect Existing Headers**, or add a more specific exception for `/sw.js`; then purge that URL and rerun the production audit. Purging does not clear copies already stored in visitors’ browsers, so a browser that received the old four-hour TTL may retain it until expiry.

Add one Free-plan WAF rate-limiting rule for `http.request.uri.path eq "/api/tool-ratings" and not cf.client.bot`, counting by IP, with a threshold of 20 requests per 10 seconds, Block action for 10 seconds. The Free plan supports one rate-limiting rule.

## Verification boundary

The live Search Console indexing state, Cloudflare dashboard settings, D1 production binding and actual user Core Web Vitals are account-side checks. The code and local tests cannot assert those settings without access to the connected accounts.
