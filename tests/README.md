# WordToPDF v1.2.2 production-readiness tests

The live audit runs after the static build has been deployed to Cloudflare Pages. Install the pinned test dependencies with `python -m pip install -r tests/requirements.txt`.

## Run locally

```bash
python -m pip install playwright==1.57.0
python -m playwright install chromium
python tests/tool-ratings-widget-test.py .
node tests/ratings-api-test.mjs
python tests/production-audit.py --site-url https://wordtopdf.fun --output production-audit-results
```

Set `PAGESPEED_API_KEY` to a Google PageSpeed Insights API key if available. The script attempts mobile and desktop Lighthouse runs without a key as well, but the API may rate-limit anonymous calls. It reports CrUX field data only when Google has enough eligible traffic data; Lighthouse lab metrics are reported separately.

## GitHub Actions

After deploying this version to Cloudflare Pages, open **Actions → WordToPDF Production Readiness → Run workflow** and enter the deployed site URL. Optionally add a repository secret named `PAGESPEED_API_KEY`.

The workflow checks Cloudflare response headers, the enforced CSP, all 217 tool-page initializations, actual invoice localStorage persistence across a real browser reload, PDF.js ESM/worker parsing of a real PDF fixture, Mammoth conversion of a real DOCX fixture, and PageSpeed Insights metrics.

**Coverage distinction:** The 217-page suite is a live page-initialization and UI smoke test. The representative browser suite checks expected outputs for selected calculator and invoice workflows. It is not a complete conversion-output regression test for every distinct tool. Each of the 217 tools still needs a tool-specific fixture and expected-output assertion before the entire conversion catalog can be called fully regression-tested.


The representative browser suite covers eight high-use workflows. Seven calculator pages have expected-output assertions. The invoice generator check validates preview totals and the print handoff, but not generated PDF bytes. A further 210 tools still need individual input fixtures and expected-output assertions.
