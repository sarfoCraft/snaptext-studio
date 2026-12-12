# Sports & Measurement Tools Release

Added 21 dedicated tool pages plus the /measurement-tools/ hub. Shared browser-side calculator engine: assets/js/measurement-tools.js. Styles: assets/css/measurement-tools.css.

## Sports tools
- Pentathlon score calculator, general pentathlon calculator and single-event pentathlon points calculator.
- 100m wind conversion and track wind calculator.
- Men’s D1 800m recruiting benchmark checker.

Pentathlon scoring uses IAAF combined-events equations: track P=a*(b-T)^c, jumps P=a*(M-b)^c with M in cm, throws P=a*(D-b)^c with D in metres; each event score is floored. Source tables are the IAAF Combined Events Scoring Tables (2001 edition, reprinted 2016), with event formats cross-checked against USATF and World Athletics rules. These are reference calculations, not official meet certification.

Wind tools implement World Athletics 2026 measurement periods and wind reading rounding. The +2.0 m/s threshold is described only as a World Record ratification rule for eligible outdoor events, not a universal race-time adjustment. No wind-corrected 100m time is invented.

D1 800m benchmark values (1:47.14 top; 1:58.49 low) are attributed to NCSA’s general recruiting guide updated 2026-07-02. They are not official NCAA qualification cutoffs or guarantees.

## Unit conversion tools
- kg/lb, inches/mm, inches/cm, reference charts, fluid ounces/mL, metric mass units, density-based mass/volume, acres/sq ft, Spanish, Arabic, Hebrew and Chinese localized converters.
- Mass-to-volume requires a user-entered density. No universal mg-to-cc or g-to-cc conversion is assumed.
- US and imperial fluid ounces and gallons are selectable and explicitly distinguished.

## Keyword handling
Repeated exact keyword rows are grouped to the same calculator page. `kg to pls` is treated as a likely typo for `kg to lbs`. `g hl` is ambiguous; the mass-to-volume tool can calculate g to hL only when density is supplied, but the phrase itself should be validated before a standalone SEO page is considered.

## Files changed
- 21 tool pages in root or locale folders
- /measurement-tools/ hub
- assets/js/measurement-tools.js
- assets/css/measurement-tools.css
- 42 SVG illustration/icon files
- tools/index.html, index.html, sitemap/index.html, sitemap.xml
- measurement keyword map CSV and JSON

## Deployment
Upload the patch to the existing feature branch. Run JavaScript syntax checks and browser tests, then inspect the preview deployment before merging to main. No live deployment was performed by this build.
