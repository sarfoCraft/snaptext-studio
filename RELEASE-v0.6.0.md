# WordToPDF v0.6.0, complete SEO and tool QA update

## Website changes
- Fixed homepage meta description and reduced repeated keyword use in the main copy.
- Reduced homepage link-text density by keeping card descriptions outside the tool-title links.
- Improved light/dark text contrast tokens, added skip navigation and accessible file-input names.
- Added responsive image sources for small tool thumbnails and the Hostinger banner; prioritized the header icon.
- Added an Editorial Policy page, `llms.txt` and native page-share buttons.
- Added Organization, WebSite, WebPage, BreadcrumbList, SoftwareApplication and Article structured data as appropriate.
- Corrected the tools directory description to say 100 unique tools.
- Regenerated sitemap.xml with 73 indexable URLs and excluded noindex pages.

## Tool fixes
- Fixed canvas context assignment for Image Blur, Image Grayscale and Image Watermark.
- Fixed Reverse Text slug matching.
- Added unique-line count to Line Counter.
- Changed Image Comparison to request one first image and one second image.
- Improved Image Compressor: if the generated file is larger than the original, it now warns and does not download a larger file.

## QA results
- 100/100 tool pages initialized in local Chromium.
- 49 unique workflows passed representative sample-file tests.
- 39 remaining non-Coming-Soon workflows still require full Cloudflare Preview tests.
- 12 Coming Soon tools remain unavailable by design.
- All JavaScript files pass syntax checks.
- Custom PDF Engine v0.2.2 regression suite passes.
- Static audit: 0 broken local links, 0 duplicate titles, 0 duplicate IDs, 0 tool-page schema errors.

## Advertising preservation
- Existing Adsterra, Monetag, Hostinger and consent-gated VIP placement method retained.
- No ad provider configuration or ad placement markup removed.
- Ad-related source files unchanged byte-for-byte.

## Remaining live checks
- Deploy to Cloudflare Preview and test the remaining 39 workflows.
- Run mobile/desktop PageSpeed and Core Web Vitals on the preview.
- Verify Brotli and HTTP/2/HTTP/3 response negotiation at Cloudflare.
- Add the exact Adsterra seller record to ads.txt and configure certified CMP where required.
