# WordToPDF v0.6.1, AdSense readiness and ad placement safety

## Preserved monetization
- 24 Adsterra in-page placements and publisher keys retained.
- 32 Hostinger affiliate placements, referral URL, creative and disclosure retained.
- 107 Monetag Push placeholders and provider zone retained.
- Existing consent-gated VIP loading flow retained.
- Advertising is not globally disabled or removed.

## Ad experience and policy-risk improvements
- Hostinger affiliate banner remains visible on supported desktop pages but no longer uses fixed positioning on ultra-wide screens. It stays in normal document flow.
- Adsterra slots reserve a 300x250 area after advertising consent, before the third-party creative appears, to reduce layout reflow.
- Failed/no-fill ads display a clear status message rather than collapsing the reserved space unexpectedly.
- Ad labels and Hostinger affiliate disclosure remain present.
- Consent revoke hides in-page ad slots and removes injected ad iframes.
- Cache-busting versions updated for changed CSS and JavaScript assets.

## Verification
- 100 unique tool pages retained.
- 11 SEO landing pages retained.
- 50 upcoming tools remain tracker-only.
- 24 Adsterra option scripts and placements detected.
- 107 Monetag Push placeholders detected.
- 32 Hostinger static placement nodes detected.
- All 24 in-page ad placements have an Advertisement label.
- No first-party pop-up/pop-under ad code pattern detected.
- All local JavaScript syntax checks passed.
- Static SEO/schema audit: 0 issues, 0 broken local links, 0 duplicate titles/IDs.

## Still requires publisher account / live preview
- Insert the exact Adsterra seller record into ads.txt.
- Confirm Adsterra campaign settings have no popunder, auto-redirect or auto-refresh formats.
- Confirm Monetag Push campaigns do not use intrusive pop-ups or unwanted redirects; push requires a separate user action and browser permission in the site code.
- Configure a Google-certified CMP with IAB TCF support where required. The existing consent UI is not certified.
- Verify actual creatives, consent accept/reject/revoke and live network requests in Cloudflare Preview.
- No AdSense publisher code is present yet, so this is pre-application readiness, not a live AdSense validation.
