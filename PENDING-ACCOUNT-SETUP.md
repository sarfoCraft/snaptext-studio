# Account-specific tasks before production

- [ ] Copy the exact Adsterra seller record from the publisher dashboard into `/ads.txt`.
- [ ] Configure a Google-certified CMP / IAB TCF integration if personalized ads or target-region rules require it.
- [ ] Download exact pinned CDN assets, compute SHA-384 hashes and add SRI, or self-host reviewed vendor copies.
- [ ] Review Monetag's provider-hosted `sw.js` behaviour and terms. Keep push disabled unless you explicitly trust and want this dependency.
- [ ] Test consent accept/reject/revoke flows, banner layout and ad requests in desktop and mobile browsers.
- [ ] Before an AdSense review, set `enabled: false` in `assets/js/monetization-config.js`, deploy to a preview, and confirm no Adsterra/Monetag/Hostinger requests appear in DevTools Network.
- [ ] Verify the final build on a Cloudflare Pages preview before merging to production.
