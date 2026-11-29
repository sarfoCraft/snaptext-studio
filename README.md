# WordToPDF.fun

A static, browser-based document tools website for PDF, Word, OCR and image workflows.

## Hosting target

This package is prepared for **Cloudflare Pages**.

- Framework preset: None
- Build command: leave blank
- Build output directory: `.`
- Production branch: keep the branch already configured in your Cloudflare Pages project
- Custom domain: manage `wordtopdf.fun` in the Cloudflare Pages project settings

Do not change the existing Cloudflare build settings unless your project currently uses a different working configuration.

## Included

- 40 tool pages: 32 implemented tool pages and 8 informational Coming Soon pages.
- Homepage, tools directory, articles and guides, About, Contact, Privacy Policy and Terms pages.
- SEO titles, descriptions, canonical URLs, Open Graph metadata, Schema.org JSON-LD, `robots.txt`, `sitemap.xml`, Cloudflare `_redirects` and `_headers`.
- Coming Soon pages are `noindex,follow` until their functionality and useful content are ready.
- Adsterra banner placeholders on selected pages and Hostinger affiliate placements, both held until advertising opt-in.
- Monetag browser Push is gated behind advertising opt-in, a separate notification choice and granted browser permission. In-Page Push is disabled.
- Google Analytics is loaded on the homepage only after separate analytics opt-in.
- The basic preference control is first-party and is not a Google-certified CMP or IAB TCF implementation.

## Safe deployment workflow

1. Create a backup branch in GitHub before replacing files.
2. Extract this ZIP on your computer.
3. Copy the **contents** of the extracted folder into the repository root. Do not upload the ZIP itself or create an extra nested folder.
4. Commit the changes to a separate testing branch first.
5. Let Cloudflare Pages create a preview deployment.
6. Test redirects, all 40 tool pages, articles, consent choices, ads and mobile layout on the preview.
7. Merge into the configured production branch only after the preview passes.

See `DEPLOYMENT-CHECKLIST.txt` for the full checklist.

## Tool limitations

- **Word to PDF:** accepts DOCX files. It prepares browser-rendered HTML and opens the print dialog. The visitor must choose **Save as PDF**. Older DOC files are not supported, and complex layouts may differ.
- **PDF to Word:** extracts selectable text and uses OCR for scanned pages. Complex formatting and layout may not be preserved.
- **Compress PDF:** rasterises pages, which can make text non-selectable and may not reduce every file.
- **PDF to Images:** exports PNG pages.
- **Background Remover:** works best with plain, single-colour backgrounds. It is not general AI subject segmentation.
- **Document Scanner:** currently crops a document image before OCR. It is not a multi-page camera scanner or a scan-to-PDF workflow.
- **OCR:** recognition can contain errors. Review names, numbers and important text.
- Files are processed in the browser by the supplied runtime. This static build does not include a server-side upload service, user accounts, database or cloud file storage.

## Advertising and privacy

- The central monetization switch is `assets/js/monetization-config.js`. Set `enabled: false` before an AdSense review, deploy to a preview, and verify that no Adsterra, Monetag or Hostinger requests are made.
- Adsterra and Hostinger placements are not loaded or shown until the visitor allows advertising.
- Monetag Push also requires a separate notification opt-in and browser permission. The root `/sw.js` still imports provider-hosted code; keep push disabled if you do not want that dependency.
- Google Analytics is separate from the advertising switch and loads only after the visitor separately allows analytics.
- The built-in consent panel is a basic first-party preference gate, not a certified CMP. Configure a Google-certified CMP / IAB TCF integration where required before serving personalized ads.
- `ads.txt` contains comments only. Add the exact seller line from the Adsterra publisher dashboard. Do not guess publisher IDs or use an ad zone ID as a seller ID.
- External CDN script versions are pinned and have `crossorigin`/`no-referrer`, but SRI hashes are not yet included. Add verified SHA-384 hashes or self-host reviewed copies before production hardening.
- Actual ad serving, approval, fill rate and account-level settings must be checked in the publisher dashboards.

## Custom PDF engine

The repository includes **WordToPDF Engine v0.2.2**, an original JavaScript parser/writer prototype at `/engine-lab/`. It supports selected PDF structures, filters, basic text extraction, page operations, active-action sanitization, shared-resource pruning and BMP Unicode text generation with the included licensed DejaVu Sans font.

The custom engine is experimental and is not wired into the production converters. It is not a complete ISO 32000 implementation. Page removal is not secure redaction and page-subset operations may drop annotations, forms, outlines and other structures that cannot yet be safely remapped. Read `ENGINE-STATUS.md` before testing.

Run the dependency-free Node test suite with Node.js 18+:

```bash
node engine-tests/run.js
```

## Audit and remaining owner tasks

- `AUDIT-FIXES-v0.2.2.md` records the latest security fixes and checks. `PERFORMANCE-OPTIMIZATION-v0.2.2.md` records lazy-loading, caching and local performance measurements.
- `PENDING-ACCOUNT-SETUP.md` lists the account-specific tasks that source code cannot complete, including the exact ads.txt seller record, certified CMP configuration, SRI and live browser checks.
- This package has not been deployed to your Cloudflare Pages production project. Preview, live browser testing and PageSpeed Insights are still required. Static source measurements are not a substitute for field Core Web Vitals.
