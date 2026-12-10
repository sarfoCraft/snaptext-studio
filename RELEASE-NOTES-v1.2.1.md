# WordToPDF.fun v1.2.1 — Reliability, CSP and Dependency Inventory

Release date: 2026-12-09

## Fixed

- Fixed Node regression-test root-path handling by resolving both the project root and QA output path to absolute paths. The GitHub workflow command `node tests/engine-regression.cjs .` now resolves project modules correctly.
- Added a pinned Python test requirements file and configured pip caching against that manifest, removing the setup-python cache-manifest failure.
- Updated the production workflow artifact label to v1.2.1.
- Corrected the privacy policy to explain that the local analytics helper is included on the homepage and invoice-related tools, calculators and guides, while the Google Analytics tag loads only after analytics consent.
- Renamed the consent interface controls to “Privacy choices” to match the policy and the options it manages.
- Corrected BreadcrumbList IDs on the HTML sitemap and Editorial Team pages.
- Strengthened CSP with `default-src 'self'` and explicit connect, image, style, font, frame, media and manifest directives. The existing SHA-256 script allowlist, `script-src-attr 'none'`, and PDF.js worker allowlist are retained. `connect-src https:` is intentional because the Download PDF from URL tool fetches a user-entered public HTTPS PDF URL; that request remains credential-free, CORS-controlled and redirect-restricted by the application code.
- Expanded `dependency-versions.json` to inventory pinned direct runtime libraries and bundled vendor assets, including their delivery locations and license references. Added a root third-party notice index.
- Added a conservative root project rights notice. No open-source license is granted to original WordToPDF project code; third-party assets retain their own licenses.

## Coverage and verification boundaries

- The existing 217 tool-page smoke tests remain page-initialization and control-presence checks. They do not prove correct output for every tool.
- The 35 Node regression tests cover invoice calculator arithmetic, CSV handling, and the local PDF engine.
- A separate representative browser workflow suite is included in this release for eight selected calculator and invoice pages. Seven calculator pages have expected-output assertions; the invoice generator test checks preview totals and the browser print handoff, not the generated PDF bytes. Passing representative cases must not be interpreted as complete coverage of all 217 tools.
- Live CDN execution, Cloudflare edge headers, real user-browser downloads, deployed consent behaviour, and PageSpeed / Core Web Vitals still require the post-deployment GitHub Actions run.
- Tool-specific output assertions remain pending for 210 tools without an individual input fixture and expected-output assertion. The seven calculator pages with passing expected-output assertions are marked separately in the coverage matrix. The coverage matrix records this separately from page initialization.

## Run after deployment

After uploading and deploying v1.2.1, run **GitHub Actions → WordToPDF Production Readiness → Run workflow** and enter the production site URL. Review the uploaded artifact for live header, browser, dependency, storage and performance results.
