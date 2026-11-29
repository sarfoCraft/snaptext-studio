# WordToPDF v0.2.1 audit and fixes

## Code-level fixes included

1. **Removed-page object leakage:** `selectPages`, `removePages` and `split` now rebuild the page tree, strip catalog/page structures that may point to discarded pages, and prune all objects not reachable from the new catalog/Info roots. Page annotations, page actions, forms, outlines, destinations, names/attachments, structure trees and related metadata are dropped where their references cannot yet be remapped. Regression fixtures include a page-2 outline and a page-1 annotation that points to page 2.
2. **Indirect stream `/Length`:** ordinary xref-addressable indirect integer objects are resolved. Cyclic, invalid, compressed or unavailable references fail closed. The parser no longer searches arbitrary binary stream bytes for the text `endstream`.
3. **Stream filters:** added ASCII85Decode, ASCIIHexDecode and RunLengthDecode alongside FlateDecode. Added expansion bounds for RunLength and ASCII85 output.
4. **Memory limits:** File/Blob size is checked before calling `arrayBuffer()`. Per-stream decoded limits and an aggregate decoded-data budget are enforced.
5. **Unicode PDF generation:** non-WinAnsi text no longer silently turns into question marks. A TrueType embedding path now supports BMP Unicode and limited Arabic/Urdu joining with the included DejaVu Sans font, plus PDF ActualText mappings for logical text extraction. The font's license is included.
6. **Advertising/analytics consent:** Adsterra and Hostinger placements are held until advertising opt-in. Google Analytics is held until separate analytics opt-in. Monetag push additionally requires a separate browser-notification action and granted browser permission. Existing push workers are unsubscribed/unregistered when push is not allowed.
7. **Privacy/security headers:** privacy policy now describes the preference controls and their limits. Pinned CDN script tags have `crossorigin="anonymous"` and `referrerpolicy="no-referrer"`; ad-network scripts use `no-referrer` without forced CORS mode. Added a limited CSP with `frame-ancestors 'none'`, `object-src 'none'` and `base-uri 'self'`.

## Verification performed

- Node.js syntax checks passed for all 22 first-party JavaScript files.
- Inline JavaScript syntax checks passed for 60 blocks.
- Engine regression suite passed for classic xref, xref streams, hybrid/incremental xref, object streams, predictors, indirect stream length, ASCII85, ASCIIHex, RunLength, decoded-data limits, Blob pre-read limits, Unicode generation, merge/select/split/remove/rotate and page-object pruning.
- Independent Poppler checks (`pdfinfo`, `pdftotext`, `pdftoppm`) and PyMuPDF checks opened the generated Unicode PDF and page-subset output. Removed page text was absent from independent extraction.
- Static site check: 72 HTML pages, 0 broken local references, 0 duplicate IDs, 50 sitemap URLs with all local targets present, and consent/config/monetization scripts present in order.

## Items that cannot be completed from this source package alone

1. **`ads.txt` seller record:** the file contains comments only. The exact Adsterra seller record must be copied from the publisher dashboard. A zone ID is not a publisher ID; no seller record was guessed. Add the exact Google record only if/when AdSense provides one.
2. **Certified CMP:** the built-in first-party preference panel is a basic opt-in gate, not a Google-certified CMP and not an IAB TCF implementation. A certified CMP must be configured before personalized ads or regions requiring that framework are served.
3. **SRI for remote vendor scripts:** the current build pins CDN library versions and adds `crossorigin`/`no-referrer`, but integrity hashes were not added because the exact remote script bytes could not be fetched in this build environment. Do not invent hashes. Download the exact pinned assets, compute SHA-384 hashes, then add `integrity` attributes or self-host verified copies.
4. **Monetag worker:** `/sw.js` still imports provider-hosted code. It is no longer loaded automatically and is gated behind separate opt-in plus browser permission, but its remote implementation cannot be independently audited from this package. Disable Monetag push in the central config if you do not want that dependency.
5. **Live deployment/browser matrix:** this package has not been deployed to Cloudflare. Browser UI testing across Chrome, Firefox, Safari and mobile devices remains necessary. Chromium headless did not complete in this environment, so no claim of full browser QA is made.

## Production caution

The custom PDF engine remains experimental and is isolated in Engine Lab. It is not a complete ISO 32000 implementation and is not wired into the existing production converters. Page removal is not secure redaction. Keep original files, review outputs, and do not use this build as the sole processor for confidential or legally important documents.
