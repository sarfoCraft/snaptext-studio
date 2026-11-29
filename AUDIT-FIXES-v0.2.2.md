# WordToPDF v0.2.2 security, ads and performance update

## PDF engine fixes
- Merge, rotate, select, remove and split output sanitization removes `/OpenAction`, `/A`, `/AA`, JavaScript actions, launch actions, embedded-file hooks and other active action keys.
- Page-subset operations clone page resource dictionaries and remove named resources not referenced by retained page content. Inline-image content that cannot be analyzed safely fails closed.
- ASCII85 and ASCIIHex decoders check decoded output limits before allocation/growth; ASCII85 `z` shorthand is capped.
- Flate predictor allocations are counted in aggregate decoded-data budgets.
- Merge input count and combined size are capped. Split output count and aggregate size are capped. Split and remove reuse a single parsed document.

## Website and advertising
- Existing Adsterra ad slots and keys, Monetag Push zone, Hostinger affiliate placements and monetization settings were retained. Counts verified: 24 Adsterra placements, 24 Adsterra options, 36 Monetag Push placeholders and 60 monetization placeholders across the HTML files.
- `assets/js/monetization-config.js` remains `enabled: true`, `monetagPush: true`, `monetagInPagePush: false`.
- Provider scripts load only after the visitor's advertising consent. Ad placeholders and page placements are retained when consent is denied or the network has no fill. On revoke, loaded provider tags are removed where possible, ad iframes are cleared and the Monetag service worker/subscription is unregistered. A third-party script that has already executed cannot be retroactively un-executed, so this is best-effort revocation.
- Hostinger banner image loading is lazy, and its stylesheet is loaded after advertising consent rather than blocking initial rendering.

## Speed changes and measurements
- Mammoth, PDF.js, pdf-lib, Tesseract.js, docx, Cropper.js, QRCode, JSZip and PptxGenJS are lazy-loaded only when a relevant tool is used.
- Brand icon and tool thumbnails were converted to WebP, reducing combined referenced image bytes from 278,727 to 46,070 (83.5%).
- Versioned first-party JS/vendor assets receive immutable caching; HTML is revalidated.
- Homepage critical first-party resources total approximately 44.7 KB gzip-compressed, excluding images and optional ad-provider traffic.
- Synthetic Node split benchmark: 42-page sample, v0.2.1 97.5 ms, v0.2.2 47.1 ms in the same environment. This is not a mobile/browser Core Web Vitals score.

## Static checks
- 72 HTML pages.
- 50 sitemap URLs.
- 8 Coming Soon pages remain `noindex` and outside the sitemap.
- 0 broken local references.
- 0 duplicate HTML IDs.
- Engine regression suite passes in both website and standalone packages.
- First-party JavaScript syntax checks pass.

## Still requires owner/deployment action
- Add the exact Adsterra seller record to `ads.txt` from the publisher dashboard; no seller ID was invented.
- Configure a Google-certified CMP/IAB TCF provider where required. The built-in consent panel is not certified.
- Add verified SRI hashes or self-host reviewed copies of external CDN libraries. Exact CDN bytes could not be fetched in this environment, so hashes were not guessed.
- Deploy to Cloudflare preview and run desktop/mobile interaction tests plus PageSpeed Insights/Lighthouse. No live LCP, INP, CLS or TTFB claim is made.
