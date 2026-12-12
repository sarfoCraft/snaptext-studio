# WordToPDF.fun v1.2.4 — Calculator quality, professional positioning and AdSense readiness

## Source changes
- 21 sports and measurement calculators are discoverable in the homepage search catalogue and measurement category hub.
- Blank numeric fields now produce validation messages instead of being interpreted as zero.
- Pentathlon generated form markup uses separate labels and avoids nested label elements. User-entered performance text is HTML-escaped before display.
- Inches reference charts de-duplicate special examples that also appear in the whole-number range.
- Homepage, About, Terms and Privacy content now describe the complete product scope and calculator limitations.
- Measurement category has a dedicated 1200×630 social preview image.
- Search catalogue and workflow coverage include 239 tool pages. Static and production audits expect 536 HTML files and 325 sitemap URLs.
- GitHub workflows run the new measurement calculator regression suite and use v1.2.4 artifact names.

## AdSense status
Google AdSense remains disabled. The publisher verification meta tag and ads.txt line are present in source, but the live ads.txt response and account status must be verified in AdSense. The existing first-party preference panel is not a Google-certified CMP and does not implement IAB TCF. Do not enable ads until the account's site review, Privacy & messaging/CMP setup, privacy disclosures and live ad-placement tests are complete.

## Deployment notes
Use the existing feature branch `fix/v1.2.3-production-seo` for continuity. Deploy a preview first, run GitHub Actions, verify the live routes and headers, and merge only after checks pass. Cloudflare Pages and AdSense account actions cannot be performed by this source package.
