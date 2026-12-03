# WordToPDF source audit, v1.0.10

Audit date: 3 December 2026

## Package inventory

- HTML files: 209
- Canonical tool pages in the public directory: 166
- Indexable tool-related pages: 97
- Preview-labelled tool pages held out of indexing: 69
- Existing noindex pages retained from v1.0.9: 14
- Total noindex HTML pages: 83
- Total indexable HTML pages: 126
- XML sitemap URLs: 126
- HTML sitemap URLs: 126
- Adsterra placements on canonical tool pages: 166
- Total Adsterra source placements: 172
- New Adsterra placements added in this release: 148
- Maximum immediate files in any directory: 83

## Advertising changes

Each of the 166 canonical tool pages now contains exactly one Adsterra 300 × 250 placement. The 18 existing canonical tool-page placements were retained; 148 placements were added. The homepage and five guide-page placements were also retained.

The existing consent gate was not bypassed. Adsterra and Hostinger placements remain blocked until the visitor allows advertising. Rejecting advertising continues to block the optional advertising tags. Hostinger affiliate placements remain dynamically inserted on the homepage, Tools directory, tool pages and guide pages after consent; the current CSS hides the Hostinger card on narrow mobile viewports.

Monetag Browser Push remains separate from general advertising consent. It requires a separate visitor action and browser notification permission. Monetag In-Page Push remains disabled.

## SEO changes

All 69 directory pages labelled Testing Preview or Limited Preview now use `noindex, follow`. They remain accessible through the Tools directory but are excluded from both sitemaps until real-file and browser compatibility checks are complete.

The directory copy was updated to match the actual robots directives. The 32 browser utility pages that are not preview-labelled remain indexable. The 12 legacy `/tools/` pages, Engine Lab page and custom 404 page retain their existing noindex status.

The XML and HTML sitemaps now contain the same 126 canonical URLs. The sitemaps exclude all preview-labelled pages and all other noindex pages.

## Static checks

- Every canonical tool page has exactly one Adsterra options block.
- The total Adsterra source placement count is 172.
- Duplicate title strings found: 0.
- Duplicate meta-description strings found: 0.
- Missing local relative `href` / `src` targets found by this static check: 0.
- No directory contains more than 90 immediate files.
- Original tool conversion code and provider zone identifiers were not replaced.

All JavaScript files passed `node --check`. The existing `node engine-tests/run.js` suite passed its supplied PDF parsing, extraction, merge, select, split, remove, rotate, sanitization, and limit tests.

## Live provider observation and outstanding owner action

A live browser check on 3 December 2026 accepted optional advertising consent on the homepage. The existing Adsterra placement displayed `Advertisement could not be loaded.` No creative was delivered during that observation. The source package cannot force an ad network to serve inventory. After deployment, verify the publisher zone is active, the domain is approved, and the current tag is correct in the Adsterra dashboard.

The root `ads.txt` contains comments only because the exact authorized seller record was not supplied. Add the exact line from the Adsterra publisher dashboard. No seller ID was guessed or invented.

## Scope limitations

This is a static source/package audit, not a full production browser test of all 166 tool workflows. Preview-labelled workflows remain unverified for broader compatibility. No GitHub repository was modified and no production deployment was performed.
