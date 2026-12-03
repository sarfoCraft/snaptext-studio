# WordToPDF advertising placement audit, v1.0.10

Audit date: 3 December 2026

## Current placements

- **Adsterra:** one 300 × 250 banner placement is present on each of the 166 canonical tool pages. This release retains the 18 existing tool-page placements and adds 148 placements to tool pages that previously had none.
- **Other Adsterra placements:** the homepage and five guide pages retain their existing placements. Total source placements: 172 (166 tools, one homepage, five guide pages).
- **Hostinger affiliate:** the existing site controller inserts the affiliate placement on the homepage, Tools directory, all canonical tool pages, and guide pages after advertising consent. The existing responsive CSS hides the Hostinger card on narrow mobile viewports.
- **Monetag Browser Push:** the existing optional browser-push integration is preserved on pages that contain its placeholder. It loads only after advertising consent, a separate visitor action to enable browser notifications, and browser-level notification permission. The `Allow optional services` button alone does not enable push.
- **Monetag In-Page Push:** disabled.
- **Google AdSense:** not installed in this source package.
- **Consent:** advertising tags remain blocked until the visitor allows advertising. Rejecting advertising prevents the optional advertising tags from loading.

## Provider delivery warning

A live browser check on 3 December 2026 accepted optional advertising consent on the homepage. The Adsterra slot displayed `Advertisement could not be loaded.` No Adsterra creative was delivered in that test. The source package preserves the existing Adsterra zone key and loader URL, but source code cannot force an ad network to serve inventory.

After deployment, verify the Adsterra zone is active, the domain is approved in the publisher dashboard, the supplied tag is current, and no browser privacy tool or network filter blocks the request. Do not replace the zone key with a guessed value.

## ads.txt

The root `/ads.txt` contains comments only because the exact authorized seller record was not supplied. Add the record exactly as shown in the Adsterra publisher dashboard. Do not invent publisher IDs, seller IDs, account types, or certification IDs. Add Google's seller record only if Google provides the exact line and AdSense is installed.

## Layout and user experience

- Each canonical tool page has one inline Adsterra slot. The slot is hidden until advertising is allowed and the provider inserts a creative.
- The existing controller reserves a 300 × 250 space while an ad loads, reports no-fill or network errors, and does not cover file inputs, conversion controls, progress, or downloads.
- The Hostinger affiliate placement remains a separate, clearly labelled affiliate promotion with a disclosure and `sponsored nofollow` link attributes.
- The custom 404 page remains free of ad placements.
- No automatic browser notification prompt is triggered by the general advertising-consent button.

## Owner checks

1. Add the exact Adsterra seller record to `/ads.txt`.
2. Verify the Adsterra zone and live creative delivery in the publisher dashboard after deployment.
3. Check one desktop and one mobile viewport on a production-like preview. Confirm ad content does not overlap upload, convert, progress, or download controls.
4. Confirm rejecting advertising prevents Adsterra and Hostinger advertising requests.
5. Confirm the separate Monetag browser-push action is not triggered by the general advertising-consent button.
6. Configure a certified CMP / IAB TCF solution where required for the target regions and ad types.
7. Never click your own ads or use bots, incentives, or artificial traffic.

This report describes source configuration and one live observation. It does not certify publisher approval, guaranteed ad fill, legal compliance, or completion of every tool workflow test.
