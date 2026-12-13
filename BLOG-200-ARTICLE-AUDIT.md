# WordToPDF corrected SEO and blog audit

**Audit date:** 12 December 2026  
**Source files:** `snaptext-studio-main` complete website ZIP and `semrush-export-200.xlsx`.

## Decision
The original 200 generated keyword pages were not safe to publish as a single indexed group. Many target unrelated search intents, and the original pages reused generic website-building instructions instead of answering what the searcher actually wanted. The corrected release keeps the original research but only indexes content that fits WordToPDF's PDF/document workflow purpose.

## Keyword results
- Source keywords reviewed: **200**
- Explicit sexual/adult-content keywords detected: **0**
- Direct WordToPDF-relevant keywords: **12**
- Existing tools/guides mapped: **9 keyword rows**
- New source-checked articles: **3**
- Unrelated/unsupported topics held in the editorial backlog: **188**
- Duplicate/variant landing pages redirected or held as noindex: **9 keyword variants**
- Existing PDF/document guides retained: **69**

The word “adults” in `free bible study lessons for adults pdf` refers to the intended audience; it is not sexual/adult content. No keyword was removed for adult content.

## Public publishing state in the corrected source
- Blog index: **72 posts** (69 existing guides + 3 new articles)
- New articles: PDF to CSV, QFX to PDF, and a Spanish PNG-to-PDF guide
- Original generated keyword records: 200 total; **3 are published** and **197 are draft/noindex** (188 unrelated topics plus 9 duplicate/variant pages)
- Blog sitemap entries: **4** (blog index + 3 new articles)
- Total XML sitemap URLs: **303**
- RSS items: **72**
- All 72 `blog/posts.json` entries have non-empty URLs
- All 197 draft pages carry `noindex,follow`; `blog/content/*` JSON files carry `X-Robots-Tag: noindex`
- Nine existing-intent keyword rows are consolidated; ten old URL variants point to canonical existing tools or guides through redirects

## New article details
1. **PDF to CSV Converter Free** — 1,285 visible words, four FAQs, a copy-ready AI prompt, source links to Mozilla PDF.js and IETF RFC 4180, and internal links to the CSV, OCR and Excel tools/guides.
2. **QFX to PDF Converter** — 1,185 visible words, four FAQs, a privacy-focused AI prompt, Quicken/Intuit source links, explicit statement that the output is not a bank-issued statement, and internal links to the QFX tool and relevant guides.
3. **Cómo convertir PNG a PDF online** — 1,059 visible words, four Spanish FAQs, a Spanish AI prompt, Adobe source links and links to the PNG/image PDF tools.

Each new article includes a unique title, meta description, canonical URL, descriptive hero-image ALT text, BlogPosting/Breadcrumb/FAQ JSON-LD, answer-first summary and contextual internal links. PAA question-frequency figures were not invented because the supplied SEMrush export contains no PAA-frequency data.

## Technical checks performed locally
- `scripts/build_blog.py` completed successfully and was run again to confirm repeatable output.
- `assets/blog/blog.js` passed `node --check`.
- `scripts/build_blog.py` passed Python compilation.
- Sitemap and RSS XML parsed successfully.
- 72 blog cards have non-empty URLs.
- 197 draft pages have `noindex,follow` and are excluded from the blog index and sitemap.
- Three new articles each have one H1, canonical, meta description, descriptive image ALT, visible FAQ content, three valid JSON-LD blocks and verified local internal links.
- Redirect destinations were checked against the supplied source tree.
- Seven draft upload batches contain no more than 90 files each.

## Important limitations
- This is a **local source-package audit**, not a live production test. No changes have been pushed to GitHub or deployed to Cloudflare.
- Cloudflare HTTP status, cache behaviour, redirects, live page rendering, Core Web Vitals and Google Search Console indexing must be checked after deployment.
- Existing conversion tools were preserved; this content patch does not claim that every tool has been independently re-certified in a production browser.
- SEMrush shows KD values as zero in this export; treat those difficulty values as unverified rather than a reliable competitive score.
- The export does not include People Also Ask frequency, so FAQ questions are editorially selected, not reported as high-frequency questions.

## Why 188 keywords are not indexed on WordToPDF
The remaining keywords mostly concern unrelated public records, local meeting minutes, school resources, books, sheet music, religious material, health topics, product manuals and other documents. A PDF converter website should not imply that it hosts those documents or publish generic “how to build a website about this PDF” pages that fail the original search intent. They remain in the workbook and editorial backlog for possible use on a more appropriate project after source and rights review.

Google Search Central warns against scaled content abuse involving large numbers of unoriginal pages created mainly to manipulate rankings. The corrected release follows its people-first guidance by keeping unrelated and repetitive pages out of Search.
