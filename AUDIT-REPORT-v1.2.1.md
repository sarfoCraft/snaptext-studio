# WordToPDF v1.2.1 — Local Audit Report

Audit date: 2026-12-09
Source: `wordtopdf-v1.2.0-github-ready.zip`
Updated release: `wordtopdf-v1.2.1-github-ready.zip`

## Result

The v1.2.1 source package passes the local release checks listed below. It is a **release candidate**, not yet a fully production-approved deployment. The live Cloudflare workflow must still be run after upload.

## Verified locally

| Check | Result |
|---|---:|
| Tool-page initialization | 217 / 217 passed |
| JavaScript syntax | 66 / 66 passed |
| Invoice calculator / CSV / PDF engine regression | 35 / 35 passed |
| Representative browser workflows | 8 / 8 passed |
| Calculator pages with expected-output assertions | 7 pages |
| HTML sanitization | 2 / 2 passed |
| CSP inline-script hash checks | 7 / 7 unique scripts passed |
| Static release consistency audit | 30 / 30 passed |
| HTML pages checked | 311 |
| Local references checked | 15,695; 0 broken |
| XML sitemap | 298 URLs; 0 missing |
| Inline event-handler attributes | 0 |

The representative browser suite verifies sales tax, VAT, invoice discounts, invoice balances, partial payments, due dates, invoice-calculator totals, and invoice-generator preview/print handoff. The invoice-generator test does not verify generated PDF bytes.

## Fixes included

- Corrected the Node regression-test path resolution used by GitHub Actions.
- Added a pinned Python test requirements file and configured pip caching against it.
- Corrected the Google Analytics privacy-policy description and aligned the consent UI with the “Privacy choices” label.
- Added explicit CSP default and resource-specific directives while retaining the hash-based script policy. HTTPS `connect-src` remains available because the site includes a user-entered public HTTPS PDF-fetch tool; application logic uses credential-free CORS fetches and rejects redirects.
- Corrected two BreadcrumbList IDs.
- Expanded the direct dependency/version/license inventory and added third-party notices.
- Added a conservative project rights notice without granting an unrequested open-source license.
- Added representative expected-output browser tests and a static release audit.

## Remaining release gates

1. **210 of 217 tools still need individual input fixtures and expected-output assertions.** The seven calculator pages with passing output assertions are marked in `tests/workflow-coverage.csv`.
2. The invoice generator has a passing preview and print-handoff check, but its generated PDF bytes still need a dedicated output fixture.
3. The live Cloudflare Pages headers, deployed consent behaviour, actual CDN availability, real-browser invoice draft persistence, PDF.js/Mammoth live CDN conversions, and PageSpeed / Core Web Vitals have not been verified from this local environment.
4. After deployment, run **GitHub Actions → WordToPDF Production Readiness → Run workflow** and inspect the v1.2.1 artifact. Do not call the site fully production-ready until that live workflow passes and the remaining tool-specific coverage is addressed.

## License decision

The root `LICENSE` file uses an All Rights Reserved notice because the owner did not specify an open-source license. If this repository is intended to be openly reusable, select an appropriate license before publishing; do not assume MIT or another permissive license. Third-party packages retain their own licenses.
