# WordToPDF.fun v1.2.0 — Dependency, CSP and Production-Gate Update

Release date: 2026-12-08

## Implemented in source

### Dependency upgrades

- Replaced PDF.js 3.11.174 classic-script references with `pdfjs-dist` 6.5.438 ESM module and matching `.mjs` worker URLs.
- Updated the shared dependency loader to import PDF.js as an ES module, expose the module as `window.pdfjsLib`, set the matching worker URL, apply a 15-second load timeout, and retry the alternate CDN host.
- Updated PDF.js fallback loaders in the advanced, expanded, expansion, PDF/A and PDF-to-JPG tools.
- Updated Mammoth browser bundle references from 1.8.0 to 1.13.1.
- Kept `externalFileAccess: false` for Mammoth and `isEvalSupported: false` at all 13 PDF.js `getDocument()` call sites.

### Hash-based script CSP

- Removed `unsafe-inline` from the enforced `script-src` policy.
- Added seven SHA-256 script hashes covering all 191 executable inline script blocks across 311 HTML files.
- Removed all inline event-handler attributes and replaced three image-tool range labels with an external event listener.
- Added `script-src-attr 'none'` and allowed the pinned PDF.js worker CDN in `worker-src`.
- Added immutable one-year caching for content-hashed `/assets/cache/*` bundles while keeping HTML, the service worker and versioned source JS revalidated.
- Kept existing frame, object, base-URI, form-action and security headers.

### Automated production gate

Added `.github/workflows/production-readiness.yml`, manually triggered after deployment. It runs:

1. JavaScript syntax checks.
2. 217 local tool-page initialization checks.
3. 35 invoice calculator / CSV / local PDF engine regression checks.
4. Document HTML sanitizer checks.
5. Strict CSP hash and dependency-loader fixture checks.
6. Live Cloudflare response-header and cache-policy checks.
7. Real browser invoice draft persistence across a full page reload.
8. Real PDF.js ESM worker PDF parsing and Mammoth DOCX conversion using included fixtures.
9. Google PageSpeed Insights mobile and desktop lab measurements, plus CrUX field metrics when available.

## Local verification completed

- 27 static audit checks passed.
- 217/217 tool pages passed local script-initialization and main-control smoke tests.
- 35/35 invoice-calculator, CSV parser and local PDF engine regression tests passed.
- 2/2 document HTML sanitizer tests passed.
- 7/7 unique inline script bodies passed the browser CSP hash fixture.
- The synthetic CSP test allowed a hash-approved inline script and approved CDN script, blocked an unapproved host, blocked an unhashed inline script and inline event handler, and allowed the configured Blob worker.
- The ESM/classic dependency loader adapter passed mocked CDN-response tests.
- 17,662 local references resolved with zero broken paths.
- 1,650 invoice template files were preserved; no existing v1.1.9 files were removed.

## Not yet verified in this environment

The execution environment blocks browser navigation to local HTTP/file origins and cannot resolve the external package registry/CDNs from the container. Therefore the following are implemented or automated but not truthfully marked as live-tested:

- Real PDF.js 6.5.438 CDN/worker conversion and real Mammoth 1.13.1 CDN conversion.
- Real browser localStorage persistence across reload.
- Live Cloudflare edge headers and deployed cache behavior.
- PageSpeed Insights / Core Web Vitals measurements.
- Full conversion-output assertions for every one of the 217 tools. The 217 local tests cover page initialization and UI presence; the live workflow repeats page smoke checks, but each tool still needs its own input fixture and expected-output assertion.

After uploading and deploying v1.2.0, run **GitHub Actions → WordToPDF Production Readiness → Run workflow**. The report will be attached as an artifact. Do not treat this build as production-approved until that live workflow passes and the 217-tool output coverage has been completed.
