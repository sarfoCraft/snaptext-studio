# WordToPDF.fun

Static, browser-based document, PDF, image, OCR and text utilities prepared for Cloudflare Pages.

## Release v0.6.0

- **100 current unique tools** with their own tool pages.
- **11 separate SEO landing pages**, not counted as unique tools.
- **50 upcoming tools** remain in the private tracker only. No public pages or sitemap routes were created for them.
- Current tool status: **13 Active, 75 Testing pending, 12 Coming Soon**.
- The tools directory copy now states 100 unique tools and 11 separate SEO landing pages.
- **73 indexable URLs** are present in `sitemap.xml`; noindex/Coming Soon pages are excluded.
- All 100 tool pages initialized in the local Chromium QA harness. 49 unique workflows passed sample-file interaction tests. The remaining 39 non-Coming-Soon workflows still need full live Cloudflare Preview testing.
- 12 Coming Soon tools remain clearly labelled and noindex.
- Structured data was normalized across all 100 tools and 11 SEO landing pages.
- Homepage metadata, accessible navigation, contrast tokens, responsive image sources and content link structure were improved.
- `editorial-policy/` and `llms.txt` were added.
- Native share buttons were added to page footers; no unverified social profile URLs were invented.

## Counts

- 100 unique tool pages.
- 11 separate format-specific SEO landing pages.
- 50 future tools in the private tracker only.
- 111 current tool-related pages = 100 tools + 11 SEO landing pages.
- 161 private tracker entries = 100 tools + 11 SEO landing pages + 50 upcoming ideas.

## Hosting target

- Framework preset: None
- Build command: leave blank
- Build output directory: `.`
- Keep the production branch and existing Cloudflare Pages project settings.

## Included

- 100 unique tool pages across PDF, Word, OCR, image, text and data workflows.
- 11 separate format-specific SEO landing pages.
- Homepage, tools directory, articles, About, Contact, Privacy Policy, Terms and Editorial Policy.
- `robots.txt`, 73-URL `sitemap.xml`, Schema.org JSON-LD, Open Graph metadata, Cloudflare `_redirects` and `_headers`.
- `llms.txt` for machine-readable site discovery.
- Coming Soon pages remain noindex and excluded from the sitemap.

## QA and verification

- 100/100 tool pages initialized in local Chromium without page-level JavaScript errors.
- 49 unique tool workflows passed representative sample-file interaction tests (32 new text/image utilities, 11 image utilities, Image Converter, Background Remover, Image Compressor, Image Resizer, Excel to JPG and Delete Manual Page Breaks in Word).
- Image Compressor now avoids downloading a larger-than-original result and clearly explains when no size reduction is possible. A representative 400×300 JPEG sample compressed by 63%.
- All JavaScript files pass `node --check`.
- Custom PDF Engine v0.2.2 regression suite passes.
- Static checks: 0 broken local links, 0 duplicate titles, 0 duplicate IDs, 0 tool-page schema errors.
- 97 SoftwareApplication schema blocks cover available tools/landing pages; 14 Coming Soon entries are intentionally not marked as working applications.
- 11 guide articles have Article schema.

## Important: live verification still required

The package has not been deployed to the live Cloudflare Pages project. The 39 remaining non-Coming-Soon tool workflows need full sample-file tests in Cloudflare Preview, especially workflows using external PDF/OCR libraries. Mobile/desktop interaction and real Core Web Vitals must also be measured on the deployed preview. Do not describe all 100 tools as fully verified yet.

Cloudflare normally negotiates Brotli and HTTP/2/HTTP/3 at the edge. Confirm those response headers on the preview URL. Static source changes cannot prove live compression or protocol negotiation.

## Advertising and the existing VIP placement method

- Existing Adsterra placements, Monetag configuration, Hostinger affiliate placements, consent gates and central monetization switch are preserved.
- Counts compared against the v0.5.0 source package are unchanged: 24 Adsterra placement wrappers, 24 Adsterra option scripts, 32 Hostinger placements and 107 Monetag Push placeholders.
- `ads.txt`, `sw.js`, `consent.js`, `monetization-config.js`, `monetization.js` and Hostinger affiliate CSS are byte-for-byte unchanged.
- `ads.txt` still needs the exact seller record from the Adsterra publisher dashboard. Do not guess a seller ID.
- The existing preference panel is not a Google-certified CMP or IAB TCF implementation. Configure a certified CMP where required.

## Tool limitations

- Word to PDF accepts DOCX and opens the browser print workflow; older DOC files and complex layouts may not be preserved.
- PDF to Word extracts selectable text; complex formatting may differ. Scanned files need OCR.
- PDF compression may rasterize pages and remove selectable text, links, annotations and form fields. Target-size compression is best effort.
- PDF Signature Validator inspects signature-like fields only; it does not cryptographically validate a signature.
- Redaction, page deletion and watermarking are different operations. Review outputs before sharing sensitive files.
- OCR can contain errors. Review names, numbers and important content.
- Some tools load browser libraries from external CDNs when the user runs them. CDN availability and SRI/self-hosting still need production review.
- The custom PDF Engine is a prototype and is not yet integrated into production converters.

## Safe deployment workflow

1. Back up the existing GitHub production branch.
2. Extract this ZIP and copy its contents into the repository root. Do not upload the ZIP itself or create an extra nested folder.
3. Push to a separate testing branch.
4. Open the Cloudflare Pages Preview URL.
5. Test the 39 remaining workflows, 12 Coming Soon labels, all consent choices, ad placements, redirects and mobile layouts.
6. Verify no ad-provider requests load before the relevant consent. Then opt in and verify the existing ads display without covering controls.
7. Run PageSpeed Insights, Search Console URL Inspection and Google Rich Results Test.
8. Merge to production only after preview tests pass.

Run the custom PDF Engine test suite with Node.js 18+:

```bash
node engine-tests/run.js
```
