# QA Report — Sports & Measurement Tools

## Build summary
- 21 dedicated calculator pages created.
- 1 category hub created at `/measurement-tools/`.
- 35 unique keyword phrases mapped from 43 supplied rows (duplicate rows grouped).
- 21 custom SVG illustrations and 21 custom SVG tool icons created.
- Shared browser-side engine: `assets/js/measurement-tools.js`.
- Shared styling: `assets/css/measurement-tools.css`.
- Root homepage, tools directory, HTML sitemap and XML sitemap updated.

## Automated checks
- JavaScript syntax: passed (`node --check`).
- 21/21 pages parsed in headless Chromium with one tool workspace each and no JavaScript page errors.
- 21/21 pages have unique H1, title and canonical URL.
- 63 JSON-LD blocks parsed successfully (SoftwareApplication, FAQPage and BreadcrumbList per tool page).
- No broken local links found in the new tool pages or category hub.
- XML sitemap contains 325 URLs and includes the hub and all new calculator routes.
- Tools directory count updated from 218 to 239 tool pages.

## Functional spot checks (headless Chromium)
- 1 kg → 2.204623 lb.
- 0.018 in → 0.4572 mm.
- 2.8 US fl oz → 82.8059 mL.
- 64 acres → 2,787,840 sq ft.
- 9 g → 9,000 mg.
- 63 g → 2.2222596 avoirdupois oz.
- 1,000 mg at density 1 g/mL → 1 cc (demonstration only; density must be supplied).
- 1:54.20 men’s 800m classified within the published general D1 recruiting range.
- Men’s indoor pentathlon sample marks produced a 3,781-point total.
- +2.03 m/s track wind reading rounded to +2.1 m/s.

## Calculation references and limitations
- Pentathlon formulas: IAAF Combined Events Scoring Tables (2001 edition, reprinted 2016); event sets cross-checked with USATF and World Athletics rules. Use official meet scoring for final results.
- Wind: World Athletics 2026 rules for measurement periods, rounding and world-record ratification threshold. Tool does not certify an official result or calculate a wind-adjusted race time.
- Men’s D1 800m: NCSA general recruiting guide (1:47.14 top / 1:58.49 low, updated 2026-07-02). Not an official NCAA qualifying standard or recruiting guarantee.
- Unit conversions: NIST and U.S. government conversion references. US and imperial fluid ounces/gallons are distinguished.
- Mass-to-volume: requires user-supplied density. No universal mg-to-cc or g-to-cc factor is assumed.
- `g hl` is ambiguous. The density-based calculator can compute grams to hectolitres if density is known; validate the query before creating a separate page.

## Deployment status
This is a local source package only. It has not been uploaded to GitHub, merged into `main`, or deployed to Cloudflare. Preview and production verification remain pending.

## v1.2.4 corrective regression
- 21/21 calculator pages pass targeted browser regression, including sample calculations and empty-input validation.
- Pentathlon event labels are no longer nested; displayed performance text is escaped.
- Inches chart special examples are de-duplicated.
- All 21 calculator routes are included in the 239-entry home search catalogue and the additive D1 ratings migration.
