# WordToPDF v1.0.14 — Security hardening

Based on v1.0.13 (SHA-256 04ccba01cf5f12aae2004e1e7ac26d9301529f2d5d5e0190afc325eccb4ac01c).

- Applied the official CVE-2024-4367 workaround (`isEvalSupported: false`) to `assets/app.js` and `pdf-to-jpg/tool.js`. All 10 identified PDF.js getDocument calls now have the setting. Advisory: https://github.com/mozilla/pdf.js/security/advisories/GHSA-wgrm-67xf-hhpq.
- PDF.js remains 3.11.174; this is a mitigation, not a library upgrade. Registry DNS access failed; migration to supported PDF.js needs network-enabled compatibility tests.
- Cache-busted the changed scripts in 13 HTML files.
- Added enforced CSP form-action self and a separate report-only script allowlist for preview evaluation. Report-only is diagnostic, not a script-blocking control; no remote report collection is configured. Existing inline scripts and third-party dependencies prevent a fully strict enforced policy without testing.
- Excluded 23 development-only files (engine-tests directory and dependency-loader test script) from the production archive. Original v1.0.13 retains the tests. If deploying over an existing repository, explicitly delete those old paths before redeploying.
- Preserved 166 tools, 59 guides, 235 sitemap URLs, all ad and consent settings, ads.txt, redirects, robots.txt and feed. Third-party ads remain paused.

## Validation
- PDF engine regression suite passed before test fixtures were excluded.
- Dependency loader fallback/retry mock test passed.
- 36 non-vendored JS/MJS/CJS files passed node --check before test exclusions.
- All 235 sitemap URLs exist, match their canonical and have no noindex meta tag. Sitemap, guide HTML and ad-related files byte-identical to the previous release.

## Limitations
No live deployment, live CDN or full browser end-to-end tests, external dependency security scan, or dedicated antivirus scan performed. VirusTotal results for the previous archive do not certify this new archive. Test preview deployment and scan the new ZIP before production.
