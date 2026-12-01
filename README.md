# WordToPDF.fun

Static browser-based PDF, Word, image, OCR and text tools prepared for Cloudflare Pages.

## Current package

- Version: 1.0.8
- 153 unique tool pages in the public Tools directory.
- 13 additional SEO landing pages for major workflows.
- 19 individual guide articles.
- 83 sitemap URLs, including the HTML sitemap and editorial team page.
- An HTML sitemap and RSS feed are included.
- Contextual related-tool links, visible FAQ sections, and matching FAQ structured data are added to key workflows.
- Search is available from the homepage and filters the All Tools directory.
- A keyboard-accessible Back to Top control is available on every page.
- 22 directory tools are marked Testing Preview. Keep those labels until cross-browser production checks are complete.
- Most conversions are intended to run in the visitor's browser. Some workflows load third-party libraries from CDNs, so their availability must be verified on the deployed HTTPS site.

## Deployment

1. Back up the current production branch.
2. Extract this ZIP and upload the contents of `snaptext-studio-main` to the Cloudflare Pages project root. Do not upload the ZIP itself or add another nested folder.
3. Deploy to a Preview URL first.
4. Test representative files for every tool, including output integrity and downloads.
5. Verify ads, consent choices, redirects, robots.txt, sitemap.xml and mobile layouts on Preview.
6. Merge to production only after the Preview checks pass.

## Important limitations

- Source-level initialization and syntax checks do not prove every conversion works correctly.
- Some workflows depend on third-party CDNs. If a CDN is blocked or unavailable, the related tool will show a library-loading error.
- PDF conversion may change formatting, remove some interactive features or rasterize content. Review output files.
- OCR results need proofreading.
- Testing Preview and Limited Preview labels describe tools that still have constraints or need broader compatibility testing.

See `SOURCE-AUDIT-v1.0.7.md`, `ADSENSE-APPLICATION-CHECKLIST.md`, `ADSENSE-COMPLIANCE-REVIEW-v0.6.1.md` (historical) and `SEO-IMPLEMENTATION-NOTES.md` before deployment or monetization changes.


See `RELEASE-v1.0.8.md` and `SOURCE-AUDIT-v1.0.8.md` for the audit remediation scope and items that still require owner or Cloudflare account input.
