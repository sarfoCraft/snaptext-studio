# WordToPDF.fun v1.2.3 — Production hardening and keyword tools

Release date: 12 December 2026

## Production fixes

- The ratings Pages Function now reads POST bodies as a bounded stream with a 2 KB maximum. It rejects oversized bodies even when `Content-Length` is absent or not trustworthy.
- The PDF.js production audit now calls `task.destroy()` on the PDF loading task rather than calling a non-existent `destroy()` method on the document proxy.
- The strict CSP explicitly permits `https://static.cloudflareinsights.com` for Cloudflare Web Analytics. No `unsafe-inline` or `unsafe-eval` permission was added.
- `/sw.js` now sends `Cache-Control: no-store, max-age=0, must-revalidate`, `Pragma: no-cache` and `Expires: 0`.
- The production audit checks live `robots.txt`, XML sitemap validity and uniqueness, sitemap/catalog membership, canonical URLs and `noindex` directives for all tool pages.
- Per-route functional smoke results now record HTTP status, final URL, H1 count, controls, canonical, robots directive and explicit failure reasons.
- Global CSP diagnostics remain separate from functional page status so one global analytics warning cannot be counted as 218 broken tools.
- PageSpeed 429/5xx or unavailable CrUX field data remain warnings rather than being misreported as site failures.

## New working tools

### PDF to CSV Converter — `/pdf-to-csv/`

- Uses the site's pinned PDF.js ESM runtime to extract selectable text positions.
- Estimates rows and columns and downloads UTF-8 CSV.
- Quotes and escapes CSV cells; formula-looking text is prefixed to reduce spreadsheet formula-injection risk.
- Limit: 30 MB and 60 pages. Scanned pages require OCR first; complex tables, merged cells and formulas are not reconstructed.
- The former placeholder `/pdf-table-extractor/` route now redirects to the new canonical page.

### QFX to PDF Converter — `/qfx-to-pdf/`

- Parses common QFX/OFX SGML/XML transaction records in the browser.
- Creates a readable PDF report with transaction dates, types, descriptions, amounts and credit/debit/net totals.
- Masks account identifiers to the last four characters.
- Limit: 5 MB and 10,000 valid transaction records.
- Does not connect to a bank, request credentials, validate transactions or create an official bank statement.

## SEO and answer-engine improvements

- Updated primary metadata, H1s, descriptions and visible answer-first copy for Word to PDF, PDF to Word, Remove PDF Pages, PNG to PDF, PDF Metadata Remover & Editor, Images to PDF and Split PDF.
- Added visible FAQs and matching FAQPage JSON-LD for these pages.
- Added new canonical, indexable pages with unique metadata, SoftwareApplication/WebApplication schema, FAQPage schema, breadcrumb updates, related-tool links, page illustrations, directory icons and page-specific social preview images.
- Current source inventory: 218 canonical tool pages, 312 HTML files and 299 XML sitemap URLs.
- `robots.txt` remains unchanged because it already permits public crawling, blocks only `/api/` and declares the canonical sitemap.
- The SEMrush export contains 200 phrases, but only 12 directly match the current PDF/document-tool product intent. The other terms are largely official records, books, music, manuals, health-related downloads, school resources and unrelated queries. They are documented as excluded or requiring separate localization/content strategy; they were not turned into thin converter pages.
- The Spanish query `convertir de png a pdf` maps to the existing PNG-to-PDF tool. A full Spanish landing page is deferred until the tool UI, privacy/help copy and FAQs receive native-language review.

## Database update

If anonymous ratings are configured in Cloudflare D1, apply `migrations/0002_add_keyword_tools.sql` once to add the `pdf-to-csv` and `qfx-to-pdf` slugs to the existing allowlist.

## Required Cloudflare actions

1. Set Browser Cache TTL to **Respect Existing Headers**, or create a specific `/sw.js` cache exception that respects the origin header.
2. Purge `/sw.js` after deployment and verify its live `Cache-Control` response header.
3. Add a suitable WAF rate-limit rule for `/api/tool-ratings` to reduce automated rating abuse.
4. Confirm the `DB` D1 binding and `RATING_HASH_SECRET` secret if ratings are enabled.
5. Rerun the production-readiness workflow against the deployed site.

## Verification boundary

The source-level tests can verify local files and fixtures. They cannot prove the live Cloudflare settings, production D1 binding, Search Console indexing decisions, user Core Web Vitals or full output correctness for every tool. The two new tools have parser/serialization unit tests, but full browser-download fixtures remain pending. The 218-page smoke test is an initialization and indexability check, not a substitute for tool-specific output fixtures.
