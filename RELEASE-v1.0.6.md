# WordToPDF release v1.0.6

Date: 1 December 2026

## Changes
- Disabled the Monetag browser-push advertising integration.
- Removed 165 page-level Monetag push placeholders and their old comments.
- Replaced the old third-party push worker source with a self-retiring cleanup worker. The page monetization controller also unsubscribes and unregisters the matching legacy worker when it detects it.
- Simplified the preference UI to separate advertising and analytics choices. The UI no longer requests browser notification permission.
- Preserved Adsterra banner and Hostinger affiliate placements, including their existing opt-in loading behaviour.
- Expanded OCR PDF, PDF to Excel and PDF to Markdown content using the actual tool limits and output behaviour in this source build.
- Clarified the available Image to Text OCR language choices.
- Updated the Privacy Policy to match the disabled push integration.
- Updated sitemap lastmod for changed indexable pages and bumped consent/monetization script cache keys.

## Important limitations
- The first-party preference panel is not a Google-certified CMP and does not implement IAB TCF.
- `ads.txt` still requires exact authorised seller data from the Adsterra publisher dashboard.
- The live site must be deployed and tested. This source package does not change the production domain by itself.
- Existing browser push permissions may remain in browser settings until users revoke them. The updated site attempts to remove the old subscription and worker on revisit.
- No Google AdSense publisher code is installed and no approval is implied.

## Validation
Static HTML, link, sitemap, JavaScript and PDF engine checks are recorded in `SOURCE-AUDIT-v1.0.6.md` after release validation.
