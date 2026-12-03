# WordToPDF source audit, v1.0.8

Audit date: 1 December 2026
Source basis: WordToPDF v1.0.7 package plus the five user-supplied reports dated 1 December 2026.

## Static validation

- HTML files checked: 209
- XML sitemap URLs: 83
- HTML pages carrying noindex: 126 (existing directives preserved; no noindex URL is listed in sitemap.xml)
- Images checked: 718; images with empty alt text: 0
- Pages with visible FAQ blocks: 16
- Pages with related-tool sections: 178
- Pages with Back to Top control: 209
- Monetag Browser Push tags: 165
- Broken local links found by static path check: 0

## Audit findings addressed in source

- Updated 29 title tags and 35 meta descriptions against the audit's length findings.
- Added complete Twitter title, description, image, and alt metadata; synchronized Open Graph values.
- Added SiteNavigationElement structured data to the site pages.
- Added FAQPage structured data only where matching FAQ content is visible.
- Added the Editorial Team page, HTML sitemap, RSS feed, and links from footers/articles.
- Added homepage search and query-aware All Tools filtering.
- Added contextual related links across tool pages.
- Normalized internal links on the five pages flagged for broken links and replaced a Library of Congress reference that returned HTTP 403 to crawlers with the verified ISO 32000-2 standard page.
- Added useful FAQ content to key workflows to improve the information available to visitors, rather than padding every page with generic text.
- Fixed 22 actual heading-level skips detected in the package.
- Added meaningful alt text to previously empty image alternatives.
- Kept image dimensions, existing lazy-loading, modern SVG/WebP assets, and browser-first conversion flows.
- Added font-origin preconnect where Google Fonts are used; existing font requests already include display=swap.
- Added cache headers for `/assets/app.css`, `/assets/app.js`, `/assets/tool-icons-1/* and /assets/tool-icons-2/*`, `/favicon.svg`, `/feed.xml`, and `/ads.txt`.

## Findings that should not be blindly changed

- Existing noindex directives were preserved. The supplied crawl found 112 noindex URLs (126 HTML pages in the full source package); none are included in sitemap.xml. Review each page's purpose before changing indexability, and do not remove noindex globally.
- Missing meta keywords are not a meaningful Google SEO problem; Google does not use the meta keywords tag for ranking.
- Missing hreflang is expected while the site has no matching translated URL sets. Do not add fake language alternates.
- The audit's request for a phone number, physical address, parent legal entity, social profiles, team photographs, testimonials, awards, and a DMCA badge requires verified owner information. None was fabricated.
- The `/search-pdf/` URL is a PDF text-search utility, not an internal site-search results URL; its slug was preserved.
- Paid affiliate links remain marked `sponsored nofollow`.
- The source package already uses WebP/SVG for displayed images, explicit image dimensions, and lazy loading for most offscreen images.
- HTTP/2 is controlled by Cloudflare's edge. The static source cannot force a protocol for third-party origins.
- The speed report already scores 98 mobile and 100 desktop. The remaining CSS/JS savings were small, so no untested bundling/minification was applied.

## Still requires live or account-level verification

- The HTTP apex request redirected to the HTTPS apex during the live check. Confirm `www.wordtopdf.fun` DNS and its direct 301 redirect to `https://wordtopdf.fun/` in Cloudflare; the `www` hostname could not be independently verified in the browser check.
- Re-crawl the live deployment to verify the five formerly flagged legal-page link sources and the replaced ISO reference; the static source link check found 0 missing local targets.
- Re-run PageSpeed Insights after Preview deployment.
- Test every conversion workflow with representative files and check generated output integrity.
- Verify ad creatives, consent accept/reject/revoke, separate Browser Push opt-in, and campaign landing behaviour.
- Confirm Search Console indexing, manual actions, sitemap processing, and Core Web Vitals.
- This package has not been pushed to GitHub or deployed to production.
