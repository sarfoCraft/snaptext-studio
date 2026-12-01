# WordToPDF source audit, v1.0.7

Audit date: 1 December 2026  
Scope: static source package. This is not a production deployment, Google Search Console, PageSpeed or live advertising-account audit.

## Monetization status

- The monetization master switch is `enabled: true`.
- Adsterra banner placements are preserved and load only after advertising consent.
- Hostinger affiliate placements are preserved and remain consent-gated.
- Monetag Browser Push zone 12374210 is restored on all 165 HTML pages that contained it in v1.0.5. This patch restored 121 missing page tags into the v1.0.7 package.
- Monetag Browser Push is separately opt-in. The browser permission request is only initiated after the visitor clicks the separate Browser Push control in Ad Choices / Settings.
- Monetag In-Page Push remains disabled.
- Rejecting advertising blocks optional advertising tags. Rejecting Browser Push or declining browser permission does not disable the Adsterra banner placements when advertising consent is granted.
- The restored provider worker is the provider integration used by this Browser Push zone. It is not registered manually by the site's own code.

## Google AdSense considerations

Google permits other publisher ads on a site that also carries Google ads when the site's implementation complies with policy. However, Google prohibits AdSense on sites that contain or trigger pop-unders, and requires publishers to prevent ad networks or affiliates from causing unwanted redirects or interfering with navigation. Review actual provider campaigns and landing behaviour before applying or adding AdSense.

Official policy references:
- https://support.google.com/adsense/answer/48182
- https://support.google.com/adsense/answer/1346295

Browser Push is not automatically equivalent to a pop-under, but the provider's campaign behaviour must be reviewed. If a campaign triggers pop-unders, forced redirects, downloads or misleading clicks, disable that campaign or format rather than risking the entire site's monetization.

## Consent and privacy

- Advertising consent and analytics consent are separate.
- Browser Push requires an additional explicit choice and browser notification permission.
- The preference UI is not a Google-certified CMP and does not implement IAB TCF. Configure a certified CMP where required for Google advertising.
- Review the Privacy Policy against the actual providers, scripts, data collection and regions served.

## Other v1.0.6 source improvements retained

- Expanded OCR PDF, PDF to Excel and PDF to Markdown content using the actual tool limits and output behaviour.
- Clarified the Image to Text OCR language options.
- Updated selected sitemap lastmod values and cache keys.
- Retained source metadata and static SEO cleanups from v1.0.6.

## ads.txt and AdSense setup

- `ads.txt` still needs the exact authorised seller record from the Adsterra publisher dashboard. No IDs have been guessed.
- No Google AdSense publisher code is installed and no approval is implied.

## What remains unverified

- Whether this package is deployed to the live domain.
- Actual Adsterra and Monetag fill, creatives, campaign behaviour and earnings.
- Whether all users see the correct consent controls across browsers.
- Live conversion quality across browsers and devices.
- Google indexing, Search Console performance, manual actions and Core Web Vitals.

## Deployment recommendation

Deploy to a Cloudflare Pages Preview first. Test advertising consent accept/reject/revoke, separate Browser Push opt-in, browser notification permission, push unsubscribe, Adsterra creatives, Monetag campaign behaviour, Contact page and priority tools. Promote to production only after these checks pass.
