# WordToPDF.fun — v1.2.4

Browser-based PDF, document, image, OCR, invoice, sports and unit-conversion tools. The website is deployed from the repository root to Cloudflare Pages; keep the Pages build output directory set to `.` and leave the build command empty.

## v1.2.4 changes

- Added 21 sports and measurement calculator pages under the `/measurement-tools/` category.
- Added the 21 calculators to the homepage search catalogue and expanded workflow coverage from 218 to 239 tools.
- Fixed empty numeric inputs being treated as zero across measurement calculators.
- Corrected nested labels in the pentathlon event form and escaped displayed performance text.
- Removed a duplicate 18-inch reference row from the inches-to-mm/cm charts.
- Added homepage links and updated About, Terms and Privacy content to accurately describe document tools and calculators.
- Added a dedicated social preview image for the measurement calculator category.
- Updated sitemap and production audit expectations for 536 HTML pages, 325 sitemap URLs and 239 tool pages.
- Kept Google AdSense and other display advertising disabled. The basic first-party preferences are not a Google-certified CMP; configure a certified CMP and regional messages in the publisher account before activating ads.
- Updated release markers, cache-busting query strings and workflow artifact names to v1.2.4.

## Sports and measurement tools

The `/measurement-tools/` hub links to 21 dedicated calculator pages. Pentathlon scores use the cited combined-events scoring equations; wind checks display readings and applicable rule notes without inventing wind-adjusted race times; recruiting ranges are general guidance, not NCAA cutoffs. Unit converters distinguish US and imperial volume units. Mass-to-volume calculations require a density value supplied by the user.

## Google AdSense status

AdSense tags are not active in this release and `assets/js/monetization-config.js` remains disabled. The site contains its publisher verification meta tag and ads.txt seller record, but the AdSense account's approval state and live ads.txt status must be checked in the account. Before serving personalized ads in the EEA, UK or Switzerland, use a Google-certified CMP integrated with the IAB TCF. See `ADSENSE-READINESS-v1.2.4.md`. Do not turn on `enabled` until account review, CMP configuration, privacy disclosures and ad placement checks are complete.

## Deploy and test

1. Back up the repository and work on the existing feature branch `fix/v1.2.3-production-seo`; the branch name is retained for continuity.
2. Upload the v1.2.4 patch contents to the repository root, preserving folder structure. Do not upload the ZIP file itself.
3. Run the **WordToPDF Quality Checks** workflow and require all tests to pass.
4. Deploy to a Cloudflare Pages preview and verify the homepage, all 21 calculators, sitemap, robots.txt, ads.txt, privacy and terms pages.
5. Before production release, set Cloudflare Browser Cache TTL to **Respect Existing Headers**, or create a `/sw.js` exception that respects the origin header. Purge `/sw.js` after deployment.
6. Add the Free-plan WAF rate-limiting rule described in the release notes.
7. If anonymous ratings are enabled, ensure the D1 migration and binding/secret setup are complete. Never expose `RATING_HASH_SECRET` in source control.
8. Merge only after preview verification. Then run **GitHub Actions → WordToPDF Production Readiness** against `https://wordtopdf.fun`.
9. Inspect `production-audit.json` and `tool-page-smoke.csv`. In Search Console, inspect sitemap processing, Page indexing and representative URL Inspection results.
10. Check AdSense → Sites and Policy Center separately. Source code cannot confirm account approval.

## Run the local test suite

Install pinned test dependencies, then run:

```bash
python -m pip install -r tests/requirements.txt
node tests/engine-regression.cjs .
python tests/tool-page-smoke.py . 0 3
python tests/tool-page-smoke.py . 1 3
python tests/tool-page-smoke.py . 2 3
python tests/representative-tool-regression.py .
python tests/measurement-tools-regression.py
python tests/sanitizer-test.py
python tests/tool-ratings-widget-test.py .
node tests/ratings-api-test.mjs
node tests/qfx-parser-test.cjs
node tests/csv-export-test.cjs
python tests/new-keyword-tools-browser-test.py
python tests/csp-and-dependency-test.py
python tests/release-static-audit.py .
```

## Testing boundary

The 239-page smoke suite verifies page initialization, controls, canonical URLs and indexability. The measurement regression suite tests the 21 calculator pages, representative calculations, blank-input validation, chart duplication and pentathlon label markup. This is not a full conversion-output regression test for every PDF/image tool. See `tests/workflow-coverage.csv` for remaining per-tool output fixtures.

## Privacy and file processing

Many file tools and the measurement calculators run locally in the browser. Third-party libraries and analytics may make separate network requests. QFX files can contain sensitive financial information; use a trusted device and retain the original statement. The QFX PDF is a generated report, not a bank-issued document.
