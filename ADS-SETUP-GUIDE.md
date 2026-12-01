# WordToPDF advertising setup guide, v1.0.6

## Current advertising behaviour

- Adsterra 300 × 250 banner placeholders remain on selected homepage, tool and guide pages.
- The homepage mobile placement is positioned inline between the Document Scanner and QR Code Generator cards after advertising consent.
- Static and dynamically inserted Hostinger affiliate placements are hidden until advertising consent.
- Monetag browser Push and In-Page Push are disabled. The old page-level push tags have been removed. The updated site attempts to unsubscribe and unregister the legacy `/sw.js` worker when a visitor returns.
- Google Analytics is loaded on the homepage only after separate analytics consent.

The existing Adsterra code is a 300 × 250 iframe. It cannot be turned into a short horizontal native/adaptive creative through CSS. To use that format, replace the existing provider snippet with an approved Native Banner or AdSense in-feed/adaptive snippet from the relevant account. Do not invent publisher or ad-slot IDs.

## Temporary ad-free review mode

Open `assets/js/monetization-config.js` and set:

```js
window.WordToPDFMonetizationConfig = {
  enabled: false,
  monetagPush: false,
  monetagInPagePush: false
};
```

Deploy this setting to a Cloudflare Pages preview before an AdSense review. Verify in browser DevTools Network that no Adsterra or Hostinger advertising requests load after rejecting advertising. Google Analytics is separate and remains subject to its own analytics choice. The controller attempts to remove the legacy `/sw.js` push registration.

After the review, `enabled: true` restores only the existing consent-gated Adsterra banner and Hostinger affiliate placements. Do not set `monetagPush: true` unless the browser-push integration is deliberately re-evaluated and separately approved for use.

This switch and the first-party preference UI are not a consent-management platform and do not replace region-specific consent requirements.

## ads.txt and privacy

The root `/ads.txt` file contains comments only because the exact Adsterra seller record was not supplied. Add the seller line exactly as shown in the Adsterra dashboard. Do not guess publisher IDs, seller IDs, account types or certification IDs. Add Google's seller line only when Google provides the exact record.

The Privacy Policy describes Adsterra banners and the Hostinger affiliate promotion. It also explains that the old browser-push integration is disabled and that legacy worker cleanup is attempted on revisit. This policy is not legal advice or a certified consent-management platform.

## Testing checklist

1. Extract this ZIP and copy its contents into the repository root. Do not upload the ZIP itself.
2. Deploy to a Cloudflare Pages preview before production.
3. Reject advertising and confirm no Adsterra or Hostinger advertising request is made. Separately allow advertising and confirm the relevant placements load only where expected.
4. Confirm no Monetag push tag is requested and no browser-notification permission prompt appears.
5. Confirm the old `/sw.js` registration is removed after revisiting the deployed site in a browser that previously granted push permission.
6. Confirm the Adsterra `bauval.org` request loads and an iframe is inserted when inventory is available.
7. Test one desktop and one mobile viewport. Confirm no ad covers upload, convert, progress or download controls.
8. Never click your own ads or use bots, incentives or artificial traffic.

## Consent behaviour

Advertising tags and affiliate placements are held until the visitor allows advertising. Google Analytics is separate and requires analytics consent. The built-in preference control is a basic first-party opt-in, not a Google-certified CMP or IAB TCF implementation. Configure a certified CMP before serving personalized ads where required.
