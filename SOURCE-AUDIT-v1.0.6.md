# WordToPDF source audit, v1.0.6

Audit date: 1 December 2026  
Scope: static source package. This is not a production deployment, Google Search Console, PageSpeed or live advertising-account audit.

## Changes in this release

- Disabled the Monetag browser-push integration in the central configuration.
- Removed 165 Monetag push script placeholders and 44 related comments from HTML pages.
- Replaced `sw.js` with a retirement worker that unsubscribes and unregisters itself. The page controller also attempts legacy worker cleanup on revisit.
- Removed browser-notification permission prompts from the custom preference UI and retained separate advertising/analytics choices.
- Preserved existing consent-gated Adsterra banner and Hostinger affiliate placements.
- Expanded the indexable OCR PDF, PDF to Excel and PDF to Markdown pages with tool-specific steps, limitations and FAQs grounded in their implementations.
- Clarified the language choices visible in Image to Text OCR.
- Updated the Privacy Policy, advertising setup documentation, sitemap lastmod values and consent/monetization script cache keys.
- Bumped the package version to 1.0.6.

## Product limitations now explained on-page

- **OCR PDF:** 30 MB, 20 pages, English OCR, rasterized page images plus an invisible text layer. Original links, vectors, annotations and form fields are not retained. The current text layer removes characters outside basic ASCII.
- **PDF to Excel:** 30 MB, 100 pages, extracts selectable text and estimates columns from text positions. It does not reconstruct formulas, scanned pages or complex table structures.
- **PDF to Markdown:** 30 MB, 100 pages, extracts selectable text and adds page headings. Tables, images and original formatting are not reconstructed.
- **Image to Text OCR:** language choices are listed as shown in the page selector: English, English plus Urdu, Urdu, Arabic, Hindi, Spanish, French and German.

## AdSense readiness

- Monetag Browser Push is enabled as a separate opt-in. See SOURCE-AUDIT-v1.0.7.md.
- The old same-origin `/sw.js` worker is now a retirement worker. The page controller also attempts to unsubscribe and unregister the legacy worker when a visitor returns.
- Existing Adsterra banner and Hostinger affiliate placements are preserved and remain consent-gated.
- The custom first-party preference panel is not a Google-certified CMP and does not implement IAB TCF. Configure a certified CMP where required.
- `ads.txt` still needs exact seller records from the Adsterra publisher dashboard. No seller IDs have been guessed.
- No Google AdSense publisher code is installed in this package.
- Verify the live mailbox, actual creatives, account settings, traffic quality, production consent flow and tool outputs before applying.

## Multilingual status

The source remains English-only. OCR language options are product functionality, not translated website content. A staged rollout plan is included in `MULTILINGUAL-SEO-IMPLEMENTATION-v1.0.6.md`. No `hreflang` was added because no complete translated URL sets exist yet.

## Static validation results

- 206 HTML index pages plus the 404 page were inspected.
- 0 static HTML structure, title, H1 or local-link errors were found.
- 0 duplicate page titles and 0 duplicate meta descriptions were found.
- 0 malformed JSON-LD blocks were found in the checked pages.
- 0 images missing an `alt` attribute were found.
- All 206 HTML index pages have a single doctype.
- 34 JavaScript files passed `node --check`; `sw.js` also passed.
- The bundled PDF engine regression suite passed.
- 81 sitemap URLs were checked; all 81 point to existing files in the source package.
- The five updated sitemap URLs have `lastmod` set to 2026-12-01.
- 0 Monetag push script placeholders remain in the 207 HTML files.
- The three expanded indexable tool pages have unique title, meta description, Open Graph description, Twitter description and matching WebPage/SoftwareApplication JSON-LD metadata.

## What remains unverified

- Whether this package is deployed to the live domain.
- Whether the `info@wordtopdf.fun` mailbox is monitored.
- Whether legacy push subscriptions have been removed from visitors' browsers. The cleanup runs when a visitor returns; previously granted browser notification permission may remain in browser settings.
- Actual Adsterra creative behaviour, fill, refresh settings and account approval.
- Exact Adsterra seller record for `ads.txt`.
- Certified CMP account setup and live consent signalling.
- Google indexing, Search Console impressions/clicks/rankings, manual actions, country mix and Core Web Vitals.
- Full conversion quality across browsers and devices. The offline checks do not replace real sample-file tests on the deployed HTTPS site.

## Deployment recommendation

Deploy this package to a Cloudflare Pages Preview first. Test consent accept/reject/revoke, confirm no Monetag requests or notification permission prompts, inspect real Adsterra creatives, verify the Contact page and test the priority tools with non-sensitive sample files. Promote to production only after those checks pass.
