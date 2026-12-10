# WordToPDF.fun v1.2.2 — CSP Test Fixes, Anonymous Ratings and Indexability

Release date: 2026-12-10

## Fixed

- Replaced CSP-sensitive Playwright `wait_for_function()` checks in the CSP fixture and live invoice persistence audit. The tests now use browser-side value polling or locator-based assertions that do not rely on injecting a page function blocked by the strict Content Security Policy.
- Added a CSP-safe wait for the Blob worker enforcement fixture.
- Added SoftwareApplication/WebApplication JSON-LD to the 12 tool pages that were missing it.
- Added a static indexability audit for all 217 canonical tool pages, including canonical URL, noindex, sitemap inclusion and application schema checks.

## Added

- Added a five-star anonymous rating widget to all 217 canonical tool pages. Visitors do not need to sign in. Ratings are stored per anonymous browser ID and can be updated from the same browser.
- Added a Cloudflare Pages Function endpoint backed by D1, with HMAC-hashed browser IDs, rating validation, known-tool validation and one rating record per browser ID per tool.
- Added the D1 migration and seed list for the 217 approved tool slugs.
- Added matching aggregate rating data to SoftwareApplication/WebApplication JSON-LD only after genuine ratings are returned by the API.
- Added a Playwright widget test using a mocked API and a Node unit test for the Pages Function, including HMAC-only visitor storage, validation, anonymous updates and noindex API responses.

## Cloudflare setup required for live ratings

The rating UI is included in the ZIP, but rating submission remains unavailable until a Cloudflare D1 database is created, `migrations/0001_tool_ratings.sql` is applied, a D1 binding named `DB` is added to the Pages project, and the `RATING_HASH_SECRET` secret is configured. Deploy through Cloudflare Pages Git integration so the root `functions/` directory is deployed. See the README for exact setup steps.

## SEO / AEO / GEO findings

- All 217 canonical tool pages are indexable in the package: each has a unique title and description, one H1, a canonical URL, and a sitemap entry.
- The 12 duplicate `/tools/` versions remain `noindex` and canonicalize to their primary tool URL; this is intentional duplicate control.
- `robots.txt` permits general crawling and explicitly permits OAI-SearchBot.
- Technical indexability is good, but ranking and AI citations are not guaranteed. Content depth remains the main improvement opportunity: many tool pages have short main content, and most do not contain a dedicated FAQ section.

## Verification boundaries

- The anonymous rating widget is tested against a mocked API in the local browser suite. The real D1 API requires Cloudflare configuration and a live deployment test.
- One rating per browser ID is not the same as one rating per human; a visitor can reset browser storage or use another browser.
- The 217-page smoke suite verifies page initialization and UI presence, not full conversion output for every tool. Tool-specific output assertions remain pending for 210 tools.
- Cloudflare edge headers, deployed CSP, D1 writes, real CDN behaviour, PageSpeed and Core Web Vitals still require the post-deployment GitHub Actions run.
