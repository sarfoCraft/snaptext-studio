# WordToPDF advertising setup guide

## Active formats

- Adsterra 300 × 250 display banners remain on selected homepage, tool and guide pages.
- On mobile homepage widths of 640 px and below, the Adsterra banner is placed inline after the Document Scanner card and before the QR Code Generator card.
- Hostinger affiliate placements remain available on larger screens and are hidden on mobile.
- Monetag browser Push Notifications (zone 12374210) are enabled on 31 canonical pages; In-Page Push is disabled. The root service worker is restored.

The existing Adsterra code is a 300 × 250 iframe. It can be positioned inline, but it cannot be turned into the short horizontal native/adaptive creative shown in the supplied reference image through CSS. To use that exact format, replace the existing provider snippet with an Adsterra Native Banner snippet or an approved Google AdSense in-feed/adaptive snippet from the relevant account. Do not invent publisher or ad-slot IDs.

## Temporary ad-free review mode

Open `assets/js/monetization-config.js` and set:

```js
window.WordToPDFMonetizationConfig = {
  enabled: false,
  monetagPush: false,
  monetagInPagePush: false
};
```

Deploy this setting to a Cloudflare Pages preview before applying for AdSense. Verify in browser DevTools Network that no Adsterra, Monetag or Hostinger advertising requests load. The controller attempts to unsubscribe and unregister the matching `/sw.js` push service worker. Google Analytics is separate and is not controlled by this switch.

After the review, set `enabled: true` and `monetagPush: true` if you want to restore the existing Adsterra, browser Push and Hostinger placements, subject to applicable consent and policy requirements. Keep `monetagInPagePush: false`.

This switch is not a consent-management platform and does not replace any consent requirements.

## ads.txt and privacy

The root `/ads.txt` file contains comments only because the exact Adsterra seller record was not supplied. Add the seller line exactly as shown in the Adsterra dashboard. Do not guess publisher IDs, seller IDs, account types or certification IDs.

The Privacy Policy describes Adsterra banners, Monetag browser Push and the Hostinger affiliate promotion. This starter policy is not legal advice or a certified consent-management platform. Check consent requirements for visitor regions and configure a suitable consent-management solution where required.

## Testing checklist

1. Extract this ZIP and copy its contents into the repository root. Do not upload the ZIP itself.
2. Deploy to a Cloudflare Pages preview before production.
3. Test the homepage at a mobile viewport (640 px wide or narrower). Confirm one inline banner appears between Document Scanner and QR Code Generator when Adsterra returns an ad.
4. Confirm the browser Push tag for zone 12374210 loads when enabled; verify no In-Page Push zone 12374409 requests or floating ad overlays. Test browser permission prompts and notification behaviour.
5. Confirm the Adsterra `bauval.org` request loads and an iframe is inserted when inventory is available.
6. Test one desktop and one mobile viewport. Confirm no ad covers upload, convert, progress or download controls.
7. Never click your own ads or use bots, incentives or artificial traffic.
