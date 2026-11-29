# WordToPDF advertising placement audit

## Current configuration

- **Adsterra:** one 300 × 250 display banner placeholder on the homepage and selected tool/guide pages (24 placements across 24 HTML pages). The provider tag is not loaded until the visitor allows advertising.
- **Hostinger affiliate:** static and dynamically inserted placements are hidden until advertising opt-in. Mobile layout rules continue to hide the affiliate card where applicable.
- **Monetag Push:** zone 12374210 is available only after advertising consent, a separate notification opt-in and granted browser notification permission. It is not loaded automatically.
- **Monetag In-Page Push:** disabled.
- **Service worker:** root `/sw.js` still imports provider-hosted code. The site attempts to unsubscribe and unregister the matching worker when push is not allowed. Keep this feature disabled if you do not want the remote provider dependency.
- The custom 404 page remains free of ad placement and push tags.

## Mobile homepage placement

1. At viewport widths of 640 px and below, the single homepage Adsterra banner is positioned in the tool-card list after **Document Scanner** and before **QR Code Generator**.
2. The banner remains hidden until the visitor opts in and the Adsterra loader inserts an iframe. The provider placeholder is retained even when there is no fill. If no iframe appears within 30 seconds, the placement and provider markup remain in the document but stay hidden. A later consent change can retry the slot.
3. The Hostinger affiliate card is hidden on mobile and remains hidden until advertising opt-in.
4. Monetag Push does not load until the separate browser-notification opt-in and browser permission are both present.
5. The current Adsterra zone is a 300 × 250 iframe. CSS cannot convert it to a short native/adaptive creative. Use an approved Native Banner snippet or approved AdSense in-feed/adaptive code from the provider account. Do not invent publisher or slot IDs.

## Ad-free review mode

All Adsterra, Monetag and Hostinger placements use `assets/js/monetization-config.js`.

Set `enabled: false` before an AdSense review, deploy to a preview, and verify in browser DevTools Network that no Adsterra, Monetag or Hostinger requests are made. The controller attempts to unsubscribe and unregister the matching `/sw.js` registration. Google Analytics is separate and still requires separate analytics consent. This switch and the built-in preference panel are not a certified CMP.

## Owner checks

- Add the exact Adsterra seller record to `/ads.txt` from the publisher dashboard. Do not guess IDs.
- Configure a certified CMP / IAB TCF solution where required for the target regions and ad types.
- Review the provider-hosted Monetag worker code and terms before enabling browser Push.
- Verify actual ad fill and creative behaviour in a real browser. Source code cannot verify publisher-account approval or the ad creative returned by the provider.
- Never click your own ads or use artificial traffic.


## Expansion release note (2026-11-29)
- Existing Adsterra banner placements and provider key/zone markup were preserved unchanged. No additional Adsterra banner slots were added to the 28 new pages, to avoid raising ad density without a live layout review.
- Existing Monetag Push gating remains present on new pages: advertising consent, separate notification opt-in and browser permission are required by the monetization controller.
- The Hostinger affiliate placement allowlist now includes newly active tool and format pages. It remains hidden until advertising consent and is not inserted on Coming Soon pages.
- Verify actual creatives, mobile spacing and provider requests on the Cloudflare preview before production.
