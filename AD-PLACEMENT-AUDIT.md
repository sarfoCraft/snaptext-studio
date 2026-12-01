# WordToPDF advertising placement audit, v1.0.6

## Current configuration

- **Adsterra:** existing 300 × 250 display banner placeholders remain on selected pages. The provider tag is not loaded until the visitor allows advertising.
- **Hostinger affiliate:** static and dynamically inserted placements are hidden until advertising opt-in. Mobile layout rules continue to hide the affiliate card where applicable.
- **Monetag Push:** disabled in the central configuration and removed from page HTML. The updated page controller attempts to unsubscribe and unregister the old same-origin `/sw.js` worker on revisit.
- **Monetag In-Page Push:** disabled.
- **Service worker:** `/sw.js` is now a retirement worker. It does not import provider code, subscribe users, display notifications or cache site files. It attempts to unsubscribe any existing push subscription and unregister itself.
- **Custom 404 page:** remains free of ad placement and push tags.

## Mobile homepage placement

1. At viewport widths of 640 px and below, the single homepage Adsterra banner is positioned in the tool-card list after **Document Scanner** and before **QR Code Generator**.
2. The banner remains hidden until the visitor opts in and the Adsterra loader inserts an iframe. If no iframe appears within 30 seconds, the placement remains empty and does not cover tool controls.
3. The Hostinger affiliate card is hidden on mobile and remains hidden until advertising opt-in.
4. No browser-push tag should load and the site should not request notification permission in this release.
5. The current Adsterra zone is a 300 × 250 iframe. CSS cannot convert it to a short native/adaptive creative. Use an approved Native Banner snippet or approved AdSense in-feed/adaptive code from the provider account. Do not invent publisher or slot IDs.

## Ad-free review mode

All Adsterra and Hostinger placements use `assets/js/monetization-config.js`.

Set `enabled: false` before an AdSense review, deploy to a preview, and verify in browser DevTools Network that no Adsterra or Hostinger requests are made. The controller attempts to unsubscribe and unregister the matching `/sw.js` registration. Google Analytics is separate and still requires separate analytics consent. This switch and the built-in preference panel are not a certified CMP.

## Owner checks

- Add the exact Adsterra seller record to `/ads.txt` from the publisher dashboard. Do not guess IDs.
- Configure a certified CMP / IAB TCF solution where required for the target regions and ad types.
- Verify actual ad fill and creative behaviour in a real browser. Source code cannot verify publisher-account approval or the ad creative returned by the provider.
- Confirm the mailbox listed on the Contact page is monitored.
- Never click your own ads or use artificial traffic.

## Release note

Version 1.0.6 disables the previous browser-push ad integration. Existing Adsterra banner placements and Hostinger affiliate placements are preserved. No new ad placements were added in this release.
