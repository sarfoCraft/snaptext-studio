# WordToPDF release v1.0.8

Date: 1 December 2026

## Audit-driven improvements

- Corrected audited page titles and meta descriptions that were too long or too short.
- Completed Open Graph and Twitter card metadata across the HTML pages.
- Added visible FAQs and matching FAQPage JSON-LD to the homepage and 15 core tool pages.
- Added SiteNavigationElement schema and a verified support email to Organization structured data.
- Added an HTML sitemap and an RSS feed for published guides.
- Added a transparent Editorial Team page and linked it from article bylines and footers.
- Expanded the About page with service scope, file-processing details, limitations, and correction contact.
- Added contextual related-tool links to root-level tool pages to improve internal discovery.
- Added homepage tool search, query-aware directory filtering, and a Back to Top control.
- Added meaningful image alt text, lazy loading for non-critical images, and responsive logo sources.
- Corrected the 22 actual heading-level skips found in the source.
- Added preconnect for the Google Fonts file origin on pages that load Google Fonts. Those font requests already specify `display=swap`.
- Added cache headers for legacy root-level assets and tool icons.

## Monetization preservation

- Adsterra banner placements remain in the package.
- Hostinger affiliate placements remain in the package.
- Monetag Browser Push zone 12374210 remains restored on the 165 pages that previously contained it.
- Monetag In-Page Push remains disabled.
- No advertising master switch was disabled.

## Items deliberately not fabricated or changed

- No phone number, physical address, parent-company legal name, social profile, award, testimonial, office/team photograph, or DMCA badge was invented. Supply verified details before publishing those signals.
- No meta keywords were added because they are not a meaningful Google ranking signal.
- No hreflang tags were added because there are no corresponding translated page URLs in this package. Add hreflang only when real translated pages are published and linked both ways.
- Existing noindex directives were preserved. The XML sitemap contains indexable URLs only.
- Affiliate links remain `sponsored nofollow`; do not remove those attributes from paid placements.
- HTTP/2 is negotiated at the Cloudflare edge, not forced by static HTML.
- CSS/JavaScript minification and DOM reduction were not forced because the supplied speed audit already reports 98 mobile and 100 desktop; avoid risky bundling without a build/test pipeline.

## Deployment status

This is an updated source package only. It has not been pushed to GitHub or deployed to Cloudflare Pages. Deploy to a non-production Preview first, test file conversions and ad consent, then promote after review.
