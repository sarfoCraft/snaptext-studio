# WordToPDF release v1.0.10

Date: 3 December 2026

## Advertising coverage

- Added one Adsterra 300 × 250 placement to every canonical tool page in the public Tools directory.
- Retained all 18 existing canonical tool-page placements and added 148 new tool-page placements.
- Preserved the homepage and five guide-page Adsterra placements.
- Kept the existing Adsterra zone key and loader URL. No publisher ID or seller record was invented.
- Preserved the Hostinger affiliate placement controller and consent gate.
- Preserved Monetag Browser Push as a separate opt-in requiring browser notification permission. Monetag In-Page Push remains disabled.
- Updated the Privacy Policy, advertising audit and setup guide to describe the actual configuration.

## SEO readiness

- Marked all 69 directory pages labelled Testing Preview or Limited Preview as `noindex, follow`.
- Removed those 69 preview pages from both XML and HTML sitemaps until their real-file and browser compatibility checks are complete.
- Corrected the Tools directory copy so its indexation statements match the page metadata.
- The package now has 126 canonical sitemap URLs, 97 indexable tool-related pages and 69 preview-labelled tool pages excluded from indexing.

## GitHub upload preparation

- Added upload instructions.
- Created a companion upload-batch archive with numbered ZIP parts, each containing no more than 90 project files and preserving original relative paths.
- No directory contains more than 90 immediate files.

## Known external dependency

A live browser check on 3 December 2026 accepted advertising consent on the homepage, but the existing Adsterra slot displayed `Advertisement could not be loaded.` The new placements are configured in source, but actual creative delivery must be verified against the active publisher zone and domain approval in the Adsterra dashboard.

The root `ads.txt` still contains comments only because the exact authorized seller record was not supplied.

## Scope and limitations

This is a source package only. It has not been pushed to GitHub or deployed to Cloudflare Pages. The 69 preview-labelled workflows remain unverified for full browser compatibility. No claim is made that every tool workflow has passed production testing.
