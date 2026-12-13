# WordToPDF.fun v1.2.3 — Source audit and release verification

Audit date: 12 December 2026  
Source: user-uploaded `snaptext-studio-main_2.zip` and `semrush-export-200.xlsx`

## Release summary

The uploaded source was updated from v1.2.2 to v1.2.3. The release includes a bounded ratings API body reader, production-audit corrections, live SEO/indexability checks, two keyword-driven tools, new SVG/PNG assets, and updated metadata/FAQs for the matching existing pages.

### Website inventory after changes

| Measure | Result |
|---|---:|
| Canonical tool pages | 218 |
| HTML files | 313 |
| XML sitemap URLs | 299 |
| Duplicate sitemap URLs | 0 |
| Missing local sitemap targets | 0 |
| Canonical mismatches in sitemap | 0 |
| Noindex pages in sitemap | 0 |
| Broken local HTML/asset/download references | 0 |
| Local references checked | 16,168 |

`robots.txt` was retained because the source already allows public crawling, blocks `/api/` only, permits OAI-SearchBot and declares the canonical sitemap. The old `/pdf-table-extractor/` placeholder was removed from the catalog and sitemap and now redirects to `/pdf-to-csv/`.

## Confirmed code fixes

1. `functions/api/tool-ratings.js` now enforces a 2 KB streaming request-body limit. The function does not use unbounded `request.text()` and rejects oversized bodies even when `Content-Length` is missing.
2. The PDF.js production-audit integration now destroys the PDF loading task with `task.destroy()`, not the document proxy.
3. `_headers` permits the Cloudflare Web Analytics beacon host while retaining the strict script policy; no `unsafe-inline` or `unsafe-eval` was added.
4. `/sw.js` now sends `no-store`, zero-age cache headers. Cloudflare Browser Cache TTL must still be set to Respect Existing Headers or a specific `/sw.js` exception.
5. The live production audit checks `robots.txt`, XML sitemap integrity, sitemap/catalog membership, canonical URLs and noindex directives.
6. Per-route smoke failures include final URL, HTTP status, H1/control counts, canonical, robots directive and explicit failure reasons. Global CSP errors are reported separately and no longer mark every tool as functionally broken.

## New tools

### PDF to CSV — `/pdf-to-csv/`

- Uses PDF.js text-position extraction for selectable text.
- Estimates rows and columns and downloads UTF-8 CSV.
- Escapes CSV quotes and commas and prefixes formula-looking text cells to reduce spreadsheet formula-injection risk.
- Limits: 30 MB and 60 pages. Scanned PDFs need OCR; complex tables, merged cells, formulas, images and styling are not reconstructed.
- Replaces the former PDF Table Extractor placeholder.

### QFX to PDF — `/qfx-to-pdf/`

- Parses common QFX/OFX SGML/XML transaction records locally in the browser.
- Creates a readable PDF report with transaction dates, descriptions, amounts and credit/debit/net totals.
- Masks the account identifier to the last four characters.
- Limits: 5 MB and 10,000 valid transaction records.
- Does not connect to a bank, request credentials, validate transactions or produce an official bank statement.

Both new tools have dedicated canonical pages, visible FAQs, FAQPage and SoftwareApplication/WebApplication structured data, breadcrumb metadata, internal links, SVG illustrations, directory icons and unique social-preview PNGs.

## Keyword research findings

The uploaded SEMrush workbook contains 200 keyword rows. Twelve directly match PDF/document-tool intent. These map to seven existing pages and two new tools. The phrase `pdf to dcox` is treated as a misspelling of PDF to DOCX, not a separate page. The Spanish phrase `convertir de png a pdf` maps to the PNG-to-PDF tool, but a fully localized Spanish landing page is deferred until the interface, support copy and FAQs receive native-language review.

The remaining 188 queries are primarily government/public-record lookups, product manuals, books/music, health resources, education worksheets, forms/printables and unrelated searches. They were excluded from this tool build rather than turned into thin or misleading converter pages.

The SEMrush export shows KD% = 0 for all 200 rows, Related % = 0, and blank Relevance and Trend fields. It does not identify the geographic database or provide question-frequency/People Also Ask data. Those metrics must not be treated as verified ranking difficulty, country-level volume or FAQ frequency. The separate keyword workbook records the classifications, page mapping, titles, descriptions and suggested FAQ questions.

## Local verification results

| Test | Result |
|---|---|
| Static release / SEO audit | 49/49 passed |
| JavaScript syntax | 74 files checked, 0 failures |
| Tool-page initialization | 218/218 passed across 3 shards |
| PDF and invoice engine regression | 35/35 passed |
| Representative browser workflows | 8/8 passed |
| HTML sanitization | 2/2 passed |
| Anonymous ratings widget | Passed |
| Ratings API unit test | Passed, including oversized streaming body |
| QFX/OFX parser unit test | Passed |
| CSV serialization test | Passed |
| New keyword-tools browser flow | 2/2 passed using mocked PDF.js/PDF-Lib CDN modules |
| CSP inline script hashes | 7/7 passed |
| Cloudflare beacon CSP fixture | Passed |
| PDF.js/Mammoth dependency-loader fixture | Passed |

### Testing limitations

- The new browser test verifies page wiring, generated download flow and account masking using mocked PDF.js/PDF-Lib modules. It does not replace a full end-to-end test against the real external CDN libraries.
- `tests/workflow-coverage.csv` marks only seven calculator pages as having dedicated expected-output fixtures. The other 211 tools still need individual conversion-output fixtures before the entire catalogue can be called fully regression-tested.
- The live production audit was not run because v1.2.3 has not yet been deployed to Cloudflare Pages.
- Live Cloudflare cache/WAF settings, D1 binding and secret, Google Search Console indexing decisions, PageSpeed/Core Web Vitals and production URL responses remain external verification tasks.

## Required actions after GitHub/Cloudflare deployment

1. Deploy the release through Cloudflare Pages Git integration.
2. Set Browser Cache TTL to Respect Existing Headers or create a `/sw.js` exception; purge `/sw.js` and verify the live response.
3. Apply `migrations/0002_add_keyword_tools.sql` once if ratings use the existing D1 database.
4. Confirm the D1 binding is named `DB` and `RATING_HASH_SECRET` is configured as a secret.
5. Add a suitable WAF rate-limit rule for `/api/tool-ratings`.
6. Run **GitHub Actions → WordToPDF Production Readiness** against `https://wordtopdf.fun`.
7. Review the live `tool-page-smoke.csv`, robots/sitemap checks and production audit artifact.
8. Export Search Console **Indexing → Pages** and inspect priority URLs before requesting indexing.
