# WordToPDF release v1.0.7

Date: 1 December 2026

## Monetization correction

This release preserves the site's existing monetization channels rather than disabling ads.

- Adsterra banner placements remain enabled and consent-gated.
- Hostinger affiliate placements remain preserved and consent-gated.
- Monetag Browser Push (zone 12374210) is restored as a separate, optional opt-in.
- Browser notification permission is requested only after the visitor explicitly clicks the separate Browser Push option in Ad Choices / Settings.
- Monetag In-Page Push remains disabled.
- The main monetization switch remains `enabled: true`.
- Visitors can reject advertising or separately decline browser notifications.

## Other retained v1.0.6 improvements

- Retains the v1.0.6 tool-page content and metadata updates.
- Retains the v1.0.6 privacy, sitemap and static SEO cleanup.
- Keeps the current Adsterra banner placements and affiliate placements.

## Important limitations

- Restoring a provider integration does not guarantee ad fill or revenue. Earnings depend on provider approval, traffic, geography, consent rates, campaign demand and account settings.
- Review the actual Monetag campaigns and landing behaviour. Do not run campaigns that create pop-unders, unwanted redirects, forced downloads or misleading clicks.
- Google AdSense policies prohibit placing AdSense on sites that contain or trigger pop-unders, and prohibit ad networks/affiliates from redirecting users to unwanted sites or interfering with navigation.
- The custom preference panel is not a Google-certified CMP and does not implement IAB TCF.
- `ads.txt` still needs the exact authorised seller record from the Adsterra publisher dashboard. Do not guess IDs.
- No AdSense publisher code is installed and no approval is implied.
- This source package has not been deployed to production. Test on a Cloudflare Pages Preview first.

## Validation scope

This is a source-package update. Static checks must be repeated against the final ZIP; live ad delivery and conversion workflows still require browser testing on the deployed HTTPS Preview.
