# WordToPDF.fun — Search indexing checklist for v1.2.3

## Source-level status

- Canonical tool pages: 218.
- XML sitemap URLs: 299.
- Sitemap URLs are unique, use the canonical `https://wordtopdf.fun/` host and map to local HTML pages.
- The sitemap includes the two new tool pages and no longer includes the retired `/pdf-table-extractor/` placeholder.
- `/pdf-table-extractor/` redirects to `/pdf-to-csv/`.
- `robots.txt` allows public crawling, blocks `/api/` only, and declares `https://wordtopdf.fun/sitemap.xml`.
- Canonical tool pages use self-referencing canonical URLs and do not carry `noindex`.

These are source-level checks. They do not prove that Google has crawled or indexed every URL.

## Google Search Console checks

1. Open the verified Domain property for `wordtopdf.fun` (or the HTTPS URL-prefix property).
2. Open **Indexing → Sitemaps**. Confirm `https://wordtopdf.fun/sitemap.xml` reports Success and note the discovered URL count.
3. Open **Indexing → Pages** and export the report. Review examples and counts for:
   - Indexed
   - Discovered – currently not indexed
   - Crawled – currently not indexed
   - Duplicate, Google chose different canonical
   - Alternate page with proper canonical
   - Page with redirect
   - Excluded by `noindex`
   - Blocked by robots.txt
4. Treat the old `/pdf-table-extractor/` URL as an intentional redirect, not an indexing error.
5. Inspect the homepage, `/tools/`, `/word-to-pdf/`, `/pdf-to-word/`, `/remove-pdf-pages/`, `/png-to-pdf/`, `/pdf-to-csv/` and `/qfx-to-pdf/` with URL Inspection.
6. Check **Page fetch**, **Indexing allowed?**, **User-declared canonical** and **Google-selected canonical**.
7. If a canonical page is Discovered – currently not indexed, improve internal discovery and assess whether the page satisfies a distinct user need.
8. If a canonical page is Crawled – currently not indexed, review originality, usefulness, tool functionality, overlap and page quality. Do not add repetitive copy merely to increase word count.
9. Fix conflicting canonical/redirect/internal-link signals before requesting indexing.
10. After a material fix, use **Test Live URL** and request indexing for a small set of priority pages. Do not repeatedly submit every URL.

## New-page QA

- `/pdf-to-csv/`: test a digitally generated PDF with a simple table; compare downloaded CSV rows, quoting, negative values and formulas against the source.
- `/qfx-to-pdf/`: test a non-sensitive sample QFX/OFX file; compare transaction count, dates, amounts and totals. Confirm account ID masking and that the generated report is labelled as user-generated, not bank-issued.

## AEO / GEO content checklist

- Put the direct answer and supported file formats near the top of each page.
- State limits and known failure cases precisely.
- Use descriptive H1/H2 headings and visible question/answer content.
- Keep FAQPage and SoftwareApplication JSON-LD aligned with the visible page.
- Use clear image alt text and page-specific social preview images.
- Link related tools contextually without creating repetitive doorway pages.
- Do not invent ratings, author credentials, search-volume values or third-party endorsements.
