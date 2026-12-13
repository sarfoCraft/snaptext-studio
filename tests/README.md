# WordToPDF v1.2.4 test suite

## Quality Checks workflow

The **WordToPDF Quality Checks** workflow runs on pushes to `main` and `fix/**`, pull requests targeting `main`, and manual dispatch when available. It runs source checks, all three tool-page smoke shards, engine regression, representative browser workflows, ratings tests, QFX parser tests, CSV serialization tests, CSP/dependency checks and the static release audit.

## Production Readiness workflow

After the release is deployed, open **GitHub Actions → WordToPDF Production Readiness → Run workflow** and enter the deployed URL (default: `https://wordtopdf.fun`). The live audit checks Cloudflare response headers, the strict CSP, service-worker caching, live robots.txt and sitemap integrity, all 218 tool-page initializations, canonical/indexability, invoice draft persistence, PDF.js and Mammoth fixture conversions, and PageSpeed Insights metrics.

PageSpeed API rate limits or missing CrUX field data are reported as warnings. A global CSP violation is reported separately and does not mark every tool page as functionally broken. Each tool-page result includes its HTTP status, final URL, H1/control counts, canonical, robots directive and explicit failure reasons.

## Run locally

```bash
python -m pip install -r tests/requirements.txt
node tests/engine-regression.cjs .
python tests/tool-page-smoke.py . 0 3
python tests/tool-page-smoke.py . 1 3
python tests/tool-page-smoke.py . 2 3
python tests/representative-tool-regression.py .
python tests/sanitizer-test.py
python tests/tool-ratings-widget-test.py .
node tests/ratings-api-test.mjs
node tests/qfx-parser-test.cjs
node tests/csv-export-test.cjs
python tests/new-keyword-tools-browser-test.py
python tests/csp-and-dependency-test.py
python tests/release-static-audit.py .
```

**Coverage distinction:** The 218-page suite verifies initialization and visible controls, not every conversion output. `workflow-coverage.csv` records which tools still need their own input fixture and expected-output assertion. The QFX parser and CSV serializer have unit tests, but full browser-download fixtures remain pending.


The v1.2.4 workflow also runs `python tests/measurement-tools-regression.py` to verify all 21 sports and measurement calculator pages, representative outputs, empty-input validation and chart/label regressions.

The v1.2.4 home-search regression test verifies the 239-entry catalogue and Unicode searches for English, Spanish, Arabic, Hebrew and Chinese calculator names.


The v1.2.4 workflow also runs `python tests/measurement-tools-regression.py` to verify all 21 sports and measurement calculator pages, representative outputs, empty-input validation and chart/label regressions.
