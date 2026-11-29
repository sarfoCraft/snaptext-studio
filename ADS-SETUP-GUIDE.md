# WordToPDF advertising setup guide

## Current advertising behaviour

- Adsterra 300 × 250 banner placeholders remain on selected homepage, tool and guide pages.
- The homepage mobile placement is positioned inline between the Document Scanner and QR Code Generator cards after advertising consent.
- Static and dynamically inserted Hostinger affiliate placements are hidden until advertising consent.
- Monetag browser Push (zone 12374210) is not loaded automatically. It requires advertising consent, a separate browser-notification action and granted browser permission. In-Page Push remains disabled.
- Google Analytics is loaded on the homepage only after separate analytics consent.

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
3. Test the homepage at a mobile viewport (640 px wide or narrower). First reject advertising and confirm no provider request. Then allow advertising and confirm one inline banner appears between Document Scanner and QR Code Generator when Adsterra returns an ad.
4. Verify browser Push does not load by default. After the visitor allows advertising, separately enables browser notifications and grants browser permission, confirm zone 12374210 can load. Verify no In-Page Push zone 12374409 requests or floating ad overlays.
5. Confirm the Adsterra `bauval.org` request loads and an iframe is inserted when inventory is available.
6. Test one desktop and one mobile viewport. Confirm no ad covers upload, convert, progress or download controls.
7. Never click your own ads or use bots, incentives or artificial traffic.


## ads.txt seller record required

The current ads.txt file intentionally contains no fabricated seller record. Copy the exact Adsterra seller line from the publisher dashboard and add it to /ads.txt before relying on ads.txt authorization. Do not derive the publisher ID from an ad zone key. The same rule applies to any future Google AdSense seller record.

## Consent behaviour

Advertising tags and affiliate placements are held until the visitor selects Allow advertising or Allow optional services. Monetag browser push additionally requires a separate opt-in and browser notification permission. The built-in preference control is a basic first-party opt-in, not a Google-certified CMP or IAB TCF implementation. Configure a certified CMP before serving personalized ads where required.
