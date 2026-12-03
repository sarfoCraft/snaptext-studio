# WordToPDF advertising setup guide, v1.0.10

## Current advertising behaviour

- One Adsterra 300 × 250 banner slot is configured on each of the 166 canonical tool pages.
- The homepage and five guide pages retain their existing Adsterra slots.
- Adsterra and Hostinger placements remain blocked until the visitor allows advertising.
- Hostinger affiliate placements are inserted on the homepage, Tools directory, all canonical tool pages, and guide pages. The existing layout hides the Hostinger banner on narrow mobile viewports.
- Monetag Browser Push remains a separate optional action. It requires advertising consent, the visitor to select **Enable browser notifications**, and browser-level notification permission. The general advertising-consent button does not request notification permission.
- Monetag In-Page Push remains disabled.
- Google Analytics is separate and subject to its own analytics preference.
- Google AdSense is not installed in this source package.

## Important Adsterra delivery limitation

The existing Adsterra zone key and loader URL were preserved. A live browser check on 3 December 2026 accepted advertising consent on the homepage but the slot displayed `Advertisement could not be loaded.` The package now supplies one slot on every canonical tool page, but the provider controls whether a creative is returned.

After deployment, check the Adsterra publisher dashboard for:
- Active zone status.
- Domain approval.
- The current banner snippet and zone key.
- Any account, inventory, or traffic restrictions.

Do not guess or replace publisher identifiers.

## ads.txt

The root `/ads.txt` contains comments only because the exact Adsterra seller record was not supplied. Add the exact authorized seller line from the Adsterra publisher dashboard. Do not invent publisher IDs, seller IDs, account types, or certification IDs. Add Google's seller record only after Google provides the exact line and AdSense is installed.

## Consent behaviour

Advertising tags and affiliate placements are held until the visitor allows advertising. Rejecting advertising prevents those optional tags from loading. The built-in preference panel is a basic first-party opt-in, not a Google-certified CMP or IAB TCF implementation. Configure an appropriate certified CMP before serving personalized ads in regions where one is required.

Browser-push notifications are separate from banner advertising. Do not request notification permission automatically and do not treat general advertising consent as push consent.

## Deployment and testing checklist

1. Back up the production branch.
2. Extract the full ZIP into the repository root, or use the numbered upload batches from the companion batch archive. Do not add an extra nested project folder.
3. Deploy to a Cloudflare Pages Preview before production.
4. Accept advertising consent and check one Adsterra slot on a tool page. Confirm that the provider returns a creative.
5. Reject advertising and confirm Adsterra and Hostinger requests do not load.
6. Check one desktop and one mobile viewport. Confirm the Adsterra slot does not cover upload, conversion, progress, or download controls.
7. Test the separate browser-push preference only if you intend to use it.
8. Verify `/ads.txt`, `/robots.txt`, `/sitemap.xml`, and the HTML sitemap after deployment.
9. Never click your own ads or use artificial traffic.

This guide describes source configuration, not guaranteed network delivery or a full test of every conversion workflow.
