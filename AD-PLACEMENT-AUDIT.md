# WordToPDF advertising placement audit

## Current configuration

- **Adsterra:** one 300 × 250 display banner on the homepage and selected tool and guide pages (19 pages total).
- **Monetag Push Notifications:** enabled, zone 12374210, on 31 canonical HTML pages.
- **Monetag In-Page Push:** disabled. The homepage in-page push loader has been removed.
- **Service worker:** the Monetag-only root `/sw.js` file is restored. The controller attempts to unsubscribe and unregister its registration when Push or all ads are disabled.
- **Hostinger affiliate:** retained on selected pages for larger screens, but hidden on mobile to avoid stacking multiple ads.
- The custom 404 page remains free of ad and push tags.

## Mobile homepage placement

1. At viewport widths of 640 px and below, the single homepage Adsterra banner moves into the tool-card list after **Document Scanner** and before **QR Code Generator**.
2. The banner remains hidden until the Adsterra loader inserts an iframe. If no iframe appears within 20 seconds, the empty placement is removed.
3. The Hostinger affiliate card is hidden on mobile.
4. Monetag In-Page Push is not loaded. Browser Push is enabled and may display a permission prompt or notifications outside the page; provider-hosted behaviour must be tested.
5. The current Adsterra zone is configured as a 300 × 250 iframe. CSS positions it inline but cannot convert the creative to the short native/adaptive format shown in the user's reference. For that exact horizontal native appearance, use the Native Banner code supplied by Adsterra or the approved Google AdSense in-feed/adaptive code after approval. Do not invent publisher or slot IDs.

## Desktop placement

- Existing desktop placement order is preserved.
- Hostinger affiliate placements remain available on the larger screens where their layout rules allow them.
- Adsterra placements remain separate from upload, conversion, progress and download controls.

## Ad-free review mode

All Adsterra, Monetag and Hostinger affiliate placements use `assets/js/monetization-config.js`.

Set `enabled: false` before an AdSense review, deploy that version to a preview, and verify in browser DevTools Network that no advertising-provider requests are made. The controller also attempts to unsubscribe and unregister the matching `/sw.js` registration. Google Analytics is separate. This switch is not a consent-management platform.

## Owner checks

- Add the exact Adsterra seller record to `/ads.txt` from the publisher dashboard. Do not guess IDs.
- Review consent requirements for visitor regions and configure a suitable CMP where required.
- Verify actual ad fill and creative behaviour in a real browser. The source package cannot verify publisher-account approval or the ad creative returned by the provider.
- Never click your own ads or use artificial traffic.
