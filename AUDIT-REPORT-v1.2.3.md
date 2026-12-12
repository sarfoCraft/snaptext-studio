# WordToPDF.fun v1.2.3 — Source Audit Report

Audit date: 2026-12-12

## Source-level SEO findings

| Check | Result |
|---|---:|
| XML sitemap URLs | 298 |
| Unique sitemap URLs | 298 |
| Duplicate sitemap URLs | 0 |
| Missing local sitemap targets | 0 |
| Canonical mismatches | 0 |
| Noindex pages inside sitemap | 0 |
| Canonical tool pages | 217 |
| Articles | 70 |
| Other indexable pages | 11 |
| Intentional legacy aliases excluded | 12 |

`robots.txt` allows general crawling, explicitly allows OAI-SearchBot, disallows `/api/` and declares the canonical XML sitemap. The 12 old `/tools/` routes are intentionally `noindex, follow` and canonicalize to their replacement routes.

These are source checks, not evidence that Google has indexed all 298 URLs. Google Search Console is required to see actual discovered, crawled and indexed counts.

## GitHub Actions failure diagnosis

The supplied 10 December production log shows the Pages build/deployment workflow succeeded, while the separate production-readiness audit failed. The log reports 217 failed route-smoke rows, but does not include their per-route failure reasons. It records a Cloudflare Web Analytics CSP violation, and the v1.2.2 smoke predicate included CSP violations in each page's functional pass/fail result. A repeated analytics CSP violation could therefore mark many otherwise functioning pages as failed. The same log separately confirms zero uncaught JavaScript errors, zero failed same-origin JavaScript requests and 12/12 passing invoice-persistence tests. The 217 red rows must not be treated as proof that 217 converters are broken. v1.2.3 separates functional page smoke from the global CSP check and records per-route failure reasons, final URLs, controls and canonical/indexability details.

The other confirmed failures were `/sw.js` served with a four-hour browser cache and the PDF.js test calling `destroy()` on the wrong object. The two PageSpeed Insights 429 responses were warnings, not failure conditions.

## Changes in v1.2.3

- Added `static.cloudflareinsights.com` to the strict CSP script allowlist.
- Changed `/sw.js` to `no-store`; Cloudflare dashboard Browser Cache TTL still needs to respect origin headers.
- Fixed PDF.js loading-task cleanup in the live audit.
- Added bounded streaming reads for rating API POST bodies.
- Added live robots.txt, sitemap and canonical/indexability checks.
- Added retry/backoff for PageSpeed 429/5xx errors.
- Added push/PR quality checks and a Search Console indexing checklist.

## Local verification performed for this patch

| Test | Result in this session |
|---|---:|
| Static release / SEO / security audit | 46/46 passed |
| JavaScript syntax | 71 files, 0 failures |
| Invoice and PDF engine regression | 35/35 passed |
| Representative browser workflows | 8/8 passed |
| CSP inline-script and enforcement fixture | 7/7 script hashes passed; Cloudflare beacon fixture passed |
| Ratings widget browser test | Passed |
| Ratings API unit test, including oversized streaming body | Passed |
| HTML sanitization | 2/2 passed |
| Tool-page initialization shard 0 | 73/73 passed |

The other two tool-page shards and the live production audit were not rerun in this local environment. The new GitHub Quality Checks workflow runs all three shards on GitHub; the separate Production Readiness workflow checks the deployed site.

## Remaining external verification

1. Deploy the updated source through Cloudflare Pages Git integration.
2. Set Browser Cache TTL to Respect Existing Headers or create a `/sw.js` exception, then purge `/sw.js`.
3. Add the Free-plan WAF rate-limiting rule described in the release notes.
4. Confirm the D1 binding and `RATING_HASH_SECRET` if ratings are enabled.
5. Rerun the production-readiness workflow.
6. Review Google Search Console Page Indexing and URL Inspection.
7. Complete individual conversion-output regression fixtures for the 210 tools still marked pending in `tests/workflow-coverage.csv`.
