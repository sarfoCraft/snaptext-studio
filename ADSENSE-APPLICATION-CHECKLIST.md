# WordToPDF AdSense readiness checklist, v1.0.6

## Website source changes completed in this release
- [x] Disabled the Monetag browser-push advertising integration in the central configuration.
- [x] Removed Monetag browser-push script placeholders from the HTML pages.
- [x] Replaced the old push worker source with a retirement worker that unsubscribes and unregisters itself.
- [x] Removed the browser-notification permission prompt from the site's custom preference UI.
- [x] Kept advertising and analytics as separate preferences in the first-party control.
- [x] Kept existing Adsterra banner placements and Hostinger affiliate placements intact.
- [x] Preserved the existing consent-gated loading of optional ad and analytics tags.
- [x] Expanded original, tool-specific content on OCR PDF, PDF to Excel and PDF to Markdown.
- [x] Updated the Privacy Policy to describe the disabled push integration and legacy-worker cleanup.
- [x] Bumped cache keys for the changed consent and monetization configuration scripts.

## Owner-side and production checks still required
- [ ] Confirm that `info@wordtopdf.fun` is a monitored mailbox.
- [ ] Add the exact Adsterra seller record to `ads.txt` from the publisher dashboard. Do not guess the seller ID.
- [ ] Confirm the actual Adsterra creatives, campaigns, landing behaviour and refresh settings in the provider dashboard.
- [ ] Configure a Google-certified CMP with IAB TCF support where required for Google ads in the EEA, UK and Switzerland. The current first-party preference UI is not a certified CMP and is not a substitute for one.
- [ ] Verify the website in the Google AdSense account and complete Google's own site review requirements.
- [ ] Test consent accept, reject, separate advertising/analytics choices and revocation on the deployed HTTPS site.
- [ ] Confirm that old browser-push subscriptions have been removed after users revisit the updated site; users may also need to revoke notification permission in browser settings.
- [ ] Test all high-priority tools with real sample files on mobile and desktop. Check output integrity, not only success messages.
- [ ] Check each indexable page for useful content, correct functionality, clear navigation and accurate claims.
- [ ] Apply only after all production checks are complete. Approval is not guaranteed.

## Important boundaries
- AdSense publisher code is not installed in this source package.
- `ads.txt` must contain exact seller records supplied by the relevant publisher dashboards.
- No source-code change can verify real ad creatives, account settings, traffic quality, Google indexing or AdSense approval.
