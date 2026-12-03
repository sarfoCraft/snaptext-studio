# WordToPDF.fun

Static browser-based PDF, Word, image, OCR and text tools prepared for Cloudflare Pages.

## Current package, v1.0.10

- 153 unique tool pages plus 13 specialized format and task pages, 166 canonical tool-related pages in the public Tools directory.
- 97 directory pages are indexable. The 69 pages labelled Testing Preview or Limited Preview use `noindex, follow` and are excluded from the XML and HTML sitemaps until compatibility testing is complete.
- 19 individual guide articles plus the Articles index page.
- 126 canonical URLs in both `sitemap.xml` and the HTML sitemap.
- One Adsterra 300 × 250 placement on each of the 166 canonical tool pages. The homepage and five guide-page placements are also preserved.
- Adsterra and Hostinger placements remain gated behind the visitor's advertising choice. Actual Adsterra creative delivery depends on the publisher account, zone status, inventory, browser and network conditions.
- Hostinger affiliate placements are inserted on the homepage, Tools directory, tool pages and guide pages after advertising consent. The Hostinger card is hidden on narrow mobile viewports in the current layout.
- Monetag Browser Push remains a separate optional choice requiring advertising consent and browser notification permission. Monetag In-Page Push remains disabled.
- An HTML sitemap and RSS feed are included.
- Contextual related-tool links, visible FAQ sections, and matching FAQ structured data are retained.
- Search is available from the homepage and filters the All Tools directory.
- A keyboard-accessible Back to Top control is available on every page.
- Preview labels and tool limitations are retained. No claim is made that all 166 workflows have passed full browser compatibility testing.

## Deployment

1. Back up the current production branch.
2. Extract this ZIP and upload the contents of the project root to the Cloudflare Pages project root. Do not upload the ZIP itself or add another nested folder.
3. If using GitHub's browser uploader, use the numbered parts in `wordtopdf-v1.0.10-github-upload-batches.zip`. Each part contains no more than 90 project files and preserves their original relative paths. Extract each part into the same repository root.
4. Deploy to a Preview URL first.
5. Test representative files for each tool, including output integrity and downloads. Preview-labelled workflows still need their documented compatibility checks.
6. Verify ad consent, actual provider fill, redirects, robots.txt, sitemap.xml, ads.txt and mobile layouts on Preview.
7. Merge to production only after the Preview checks pass.

## Advertising limitation

A live browser check on 3 December 2026 accepted optional advertising consent on the homepage, but the existing Adsterra tag did not return a creative. The source now has a placement on every canonical tool page, but no source change can force the provider to serve inventory. Verify the active zone, domain approval and current tag in the Adsterra publisher dashboard.

The `/ads.txt` file contains comments only until the exact seller record is copied from the publisher dashboard. Do not invent a publisher ID or seller record.

## Important limitations

- Source-level checks do not prove every conversion works correctly.
- Some workflows depend on third-party CDNs. If a CDN is blocked or unavailable, the related tool will show a library-loading error.
- PDF conversion may change formatting, remove some interactive features or rasterize content. Review output files.
- OCR results need proofreading.
- Testing Preview and Limited Preview labels describe tools that still have constraints or need broader compatibility testing.
- The built-in advertising preference control is not a certified CMP or IAB TCF implementation. Configure a suitable CMP where required.

See `SOURCE-AUDIT-v1.0.10.md`, `AD-PLACEMENT-AUDIT.md`, `ADS-SETUP-GUIDE.md` and `GITHUB-UPLOAD-INSTRUCTIONS-v1.0.10.md` before deployment.
