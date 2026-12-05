# WordToPDF v1.0.12 — stability and SEO preservation

Based on the supplied v1.0.11 ZIP. Changes are local source changes only, not a production deployment.

## Fixed
- Added common lazy dependency loader with same-version alternate CDN, bounded load timeout, and retry after failure for six tool engines plus PDF/A reader. Existing local JSZip remains local. Worker/ESM dependency availability is not guaranteed by this fallback.
- Fixed default tint, duotone shadow/highlight, color removal and transparency-fill colors.
- Disabled PDF.js eval in the main runtime path; existing other PDF.js getDocument calls already set isEvalSupported:false. This mitigates that code path but is not a full security audit or a library upgrade.
- Changed signature validator presentation to PDF Signature Field Inspector while keeping its existing URL. Detects PDF signature form field types rather than matching arbitrary field names. No cryptographic verification.
- Clear failed PDF/A and qpdf module import promise caches for retry (browser module-loader caching may still require page reload).
- Updated modified JS cache-busting and mutable JavaScript cache headers.
- Preserved 166 indexable tool pages, 205 sitemap entries, 29 guides, ads.txt seller ID and paused third-party ads; no new advertising activation.

## Optional Cloudflare same-origin dependency build
Set build command to `node scripts/prepare-static-vendor.mjs` and output directory to the repository root (`.`) **only if the current Pages project is a root static-site deployment**. Keep existing deployment settings otherwise. The script downloads six exact npm package versions and distributes eight library assets (including PDF.js worker and Cropper CSS) with upstream license notices; it rewrites matching URLs to the local vendor directory after all assets are prepared. It requires npm registry and tar access. It has passed JS syntax checking only, not a network-enabled build. Try in a preview deployment first; if build fails, retain existing no-build configuration and CDN fallback. QR, OCR worker/language data, HEIC, UTIF, qpdf WASM and PDF/A ESM dependencies remain remote. No external packages were bundled in this ZIP beyond those already present in v1.0.11.

## Validation and remaining limits
- Custom PDF engine regression suite passed (node engine-tests/run.js).
- JavaScript syntax checks passed for first-party asset scripts and the optional build script.
- Mock-DOM dependency test passed (node scripts/test-dependency-loader.cjs): alternate CDN and retry after total failure.
- Four image tool default controls verified in offline Chromium DOM.
- Sitemap: 205 entries, all local paths exist, no listed page has a noindex tag.
- Network restrictions prevent fetching remote libraries or executing an end-to-end Cloudflare build. The external-dependent PDF, Office, OCR and security conversions still require real-file tests in a network-enabled preview. Previous 166-tool audit classifications do not become passes merely because source changes were made. No claim that all 166 tools work.
- PDF/A, browser translation, Excel worksheet protection, Office layout fidelity and CORS limitations remain as documented. Google decides indexing; no Search Console submission or production deployment was performed.

## Deployment
1. Back up the GitHub repository and create a branch. Extract ZIP to the existing repository root, preserving .git and repository settings. Review diff and commit.
2. Use a Cloudflare Pages preview deployment, either current build setup (CDN mode) or optional build command above.
3. Smoke-test PDF conversion, merge, split, OCR and encryption with sample files; validate ads.txt, robots.txt and sitemap.xml; promote only after results are satisfactory.
4. Purge stale Cloudflare cache if necessary, then submit updated sitemap and validate relevant Search Console issues. No need to resubmit AdSense site while review is pending.
