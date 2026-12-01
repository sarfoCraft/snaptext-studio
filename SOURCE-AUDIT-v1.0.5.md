> Historical audit for v1.0.5. The current source audit is `SOURCE-AUDIT-v1.0.6.md`.

# WordToPDF source audit, v1.0.5

Audit date: 1 December 2026  
Scope: uploaded static source package and public pages retrievable from wordtopdf.fun. This is not a Google Search Console audit or a full live conversion test.

## Source cleanup completed

- Normalized the leading `<!DOCTYPE html>` declaration on 204 HTML pages and collapsed repeated declarations on the 134 pages that previously had duplicates. All 206 HTML index pages now have exactly one doctype.
- Updated the package version to 1.0.5.
- Replaced stale inventory counts in README.md and PROJECT-COUNTS.md with counts measured from this package.

## Verified technical and on-page inventory

- 206 HTML index pages.
- 153 unique tool pages linked from the Tools directory.
- 13 additional SEO landing pages.
- 19 individual guide articles, plus the Articles index.
- 81 URLs in sitemap.xml. All 81 are indexable and correspond to existing pages in the source package.
- 81 indexable pages have a title, meta description, canonical URL and exactly one H1.
- No duplicate title or meta description was found among the 206 HTML pages.
- No malformed JSON-LD blocks were found in the checked pages.
- No images missing an alt attribute were found.
- 34 JavaScript files passed `node --check`.
- The bundled PDF engine regression suite passed.
- 0 broken local links or missing sitemap targets were found in the static source check.
- 12 legacy `/tools/` aliases have noindex and canonicalize to their root-level destinations.
- 125 pages are noindex, including 112 tool pages, 12 legacy aliases and Engine Lab.
- The sitemap is not a guarantee of Google indexing.

## SEO content opportunity

The 54 indexable tool/landing pages include 41 directory tools and 13 additional landing pages. In the 54 pages, 45 have 250 words or fewer of supporting tool-page copy, and 35 have 150 words or fewer. Word count is not a Google ranking requirement. The concern is whether each page provides enough unique, accurate and useful information compared with competing results.

Prioritize the pages that matter commercially and add genuinely useful, tool-specific information: accepted formats, exact limits, workflow steps, what the output preserves or changes, privacy details, limitations, examples and FAQs based on real user questions. Do not mass-generate repetitive text or pad pages to reach an arbitrary word count.

## Tool functionality status

The previous offline smoke-test file covered 166 tool-related pages:
- 64 sample workflows produced a sample output or success state.
- 74 workflows could not be completed because external libraries/CDNs were unavailable in the test environment.
- 15 were inconclusive.
- 13 returned validation messages or required user interaction/fixtures that the harness did not supply.

These results are not a production pass rate. Some "errors" were expected input validation or unsupported browser features. The external PDF.js, PDF-Lib, Tesseract, Mammoth and QRCode dependencies must be tested on the live HTTPS Preview with real sample files. Verify output integrity, not just the success message. Keep preview labels until this is complete.

## AdSense readiness

Do not apply yet based on the current source review.

Items requiring owner-side confirmation:
1. The source contains Adsterra banner placements and Monetag browser Push integration. Confirm all actual creatives and campaigns do not create pop-unders, unwanted redirects, auto-refresh or misleading click areas. Google disallows pop-unders and ads that interfere with navigation.
2. The source `ads.txt` contains comments only. Add exact seller records from the provider dashboard; never guess publisher IDs. Add Google's line only when Google provides it.
3. The preference UI is a custom control, not a Google-certified CMP/IAB TCF solution. Configure an appropriate certified CMP for regions where Google requires it.
4. Verify the real publisher account settings, site ownership, traffic quality and actual ad behaviour.
5. Check every indexable page for original content, functional tools, clear navigation and a useful experience. The 22 Testing Preview labels and any unverified workflows should be reviewed before application.
6. The ZIP's Contact page and Privacy Policy include `info@wordtopdf.fun`; the currently retrievable production Contact page still displays a placeholder asking the owner to publish an email. Deploy and verify the current source, and confirm that this mailbox is monitored.

Other ad networks are not automatically disallowed by AdSense. The risk depends on their formats, creatives, landing behaviour and whether they violate Google's policies. Consider disabling intrusive formats during review, but do not change monetization configuration without checking the publisher dashboards and consent requirements.

Google's AdSense guidance emphasizes unique, relevant content and clear navigation. Approval cannot be guaranteed by a source audit.

## Google Search update

Google's Search Status Dashboard announced the December 2026 core update on 24 November 2026. It is a broad ranking update, not a PDF-tool-specific penalty. Do not make panic changes. Wait until Google marks the rollout complete and allow at least a week of post-rollout data before diagnosing traffic changes in Search Console.

## What cannot be verified from the ZIP

- Whether Google has indexed the sitemap URLs or applied a manual action.
- Search impressions, clicks, rankings, CTR, query intent or country mix.
- Live Core Web Vitals and PageSpeed scores.
- Real third-party ad creatives and publisher dashboard configuration.
- Whether all 153 tool workflows work on production browsers and devices.
- Competitor ranking gaps and backlink profiles.

For the next phase, provide 3-5 competitor URLs and, if available, Search Console exports for Performance, Pages/Indexing and Core Web Vitals.
