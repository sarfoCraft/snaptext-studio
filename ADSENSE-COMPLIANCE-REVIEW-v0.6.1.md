> Historical review for v0.6.1. Superseded by `ADSENSE-APPLICATION-CHECKLIST.md` and `SOURCE-AUDIT-v1.0.6.md`. Do not use this document as the current Monetag or consent configuration.

# WordToPDF AdSense compliance review, v0.6.1

Audit date: 30 November 2026
Package: WordToPDF v0.6.1
Scope: local website source, ad markup, consent flow, placement CSS, tool-page structure, schema/static SEO checks.

## Result

The first-party ad implementation has been improved for clearer separation, consent-gated loading and lower layout-shift/accidental-click risk. This is a pre-application readiness review, not a guarantee of AdSense approval. No Google AdSense publisher code is currently installed in this package.

## Advertising inventory preserved

Compared against the v0.6.0 package:

| Item | v0.6.0 | v0.6.1 | Result |
|---|---:|---:|---|
| Adsterra in-page placements / option blocks | 24 | 24 | Preserved |
| Adsterra provider script URLs | 24 | 24 | Preserved |
| Monetag Push placeholders | 107 | 107 | Preserved |
| Hostinger affiliate placements | 32 | 32 | Preserved |
| Hostinger referral URL | 32 | 32 | Preserved |

The following core provider/consent files remain byte-identical to v0.6.0:

- `ads.txt`
- `sw.js`
- `assets/js/consent.js`
- `assets/js/monetization-config.js`
- `assets/js/monetization.js`

The VIP consent-gated method remains. Advertising tags are requested only after the visitor has explicitly allowed advertising. Browser Push requires a separate user action and browser notification permission. The existing advertising master switch remains enabled.

## First-party changes made

1. Hostinger affiliate banner no longer uses fixed positioning on ultra-wide screens. The same banner, image, referral URL, Advertisement label and affiliate disclosure remain, but the placement stays in normal document flow instead of floating over page content.
2. Known 300x250 in-page ad slots reserve their dimensions after advertising consent and before the provider creative appears. This reduces unexpected page reflow that can move content or controls under an ad.
3. Ad slots retain their `Advertisement` label and semantic section label.
4. If the provider returns no creative or the network fails, the reserved slot shows a neutral status message instead of suddenly collapsing.
5. On consent revocation, in-page ad iframes are removed and placements are hidden. Provider placeholders and IDs remain in the source for later consented loading.
6. Asset query versions were updated for the changed CSS and JavaScript files so browser caches do not keep the previous versions.

## Static audit results

- 100 unique tool pages retained.
- 11 separate SEO landing pages retained.
- 50 future tools remain in the private roadmap.
- 144 HTML files inspected.
- 24 in-page ad placements inspected.
- All 24 in-page ad placements have visible `Advertisement` labels and accessible section labels.
- No ad placement was found inside a tool workspace panel or interactive button/link.
- No first-party ad pop-up or pop-under code pattern was detected. The first-party `window.open` uses are for user-triggered print workflows.
- Advertising is opt-in gated in the first-party consent/monetization code.
- Hostinger affiliate placement no longer uses fixed positioning.
- 26 JavaScript files pass `node --check`.
- 3 CSS files parse without errors.
- 100 tool pages + 11 SEO landing pages static audit: 0 schema/SEO/link issues in the existing audit script.
- Sitemap contains 73 indexable URLs.

## External provider / account checks still required

These cannot be verified from local source files alone:

1. Adsterra: confirm in the publisher dashboard that the site's campaign uses only the intended in-page banner format. Disable Popunder, auto-redirect, forced redirects, auto-refresh, or any format that opens unsolicited tabs/windows. The remote creative/script is provider-controlled.
2. Monetag Push: the site does not request notification permission automatically. The tag is gated behind a separate user action and browser permission. Confirm provider campaign notification landing behaviour. For an AdSense review, pause the Push campaign if it opens unsolicited tabs, redirects, or behaves like a pop-up. The integration is retained in source.
3. `ads.txt`: the current file contains instructions/comments only. Add the exact seller record from the Adsterra dashboard. Do not guess publisher IDs. Add Google's seller record only when Google supplies the publisher-specific line after account setup.
4. CMP: the existing consent panel is a custom preference UI, not a Google-certified CMP/IAB TCF implementation. Configure a Google-certified CMP with IAB TCF support where required for EEA, UK and Switzerland traffic.
5. Cloudflare Preview: test real provider creatives, consent accept/reject/revoke, mobile/desktop layout and network requests. Local source inspection cannot prove what third-party scripts return at runtime.

## Google policy basis

- AdSense Program policies: https://support.google.com/adsense/answer/48182
- Ad placement policies: https://support.google.com/adsense/answer/1346295
- Confirmed Click and accidental-click guidance: https://support.google.com/adsense/answer/10025624
- Invalid traffic: https://support.google.com/adsense/answer/16737

## Verdict

The first-party implementation is better prepared for an AdSense review: ads are labelled, separated from tool controls, consent-gated, and the affiliate banner does not float over content. However, approval cannot be guaranteed until the publisher-side ad formats, actual creatives, `ads.txt`, applicable certified CMP and live Cloudflare behaviour are verified.
