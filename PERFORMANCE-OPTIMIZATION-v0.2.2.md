# WordToPDF v0.2.2 performance notes

## Changes
- Mammoth, PDF.js, pdf-lib, Tesseract.js, docx, Cropper.js, QRCode, JSZip and PptxGenJS are loaded only when the visitor starts a tool that needs them.
- The homepage no longer downloads Mammoth during initial page load.
- PDF.js/pdf-lib/Tesseract/JSZip dependencies on expanded tool pages are lazy-loaded on first use.
- The custom PDF page tools lazy-load PDF.js, pdf-lib and JSZip when the user clicks Run.
- Hostinger banner images use lazy loading and low fetch priority. Existing ad placements, Adsterra key, Monetag zone, Hostinger affiliate link and enabled monetization switch are retained.
- Ad placements and provider placeholders are kept in the DOM when consent is denied or an ad network times out. Provider scripts are loaded only after consent; on revoke, loaded tags are removed where possible, ad iframes are cleared and the Monetag worker/subscription is unregistered. A running third-party script cannot be retroactively un-executed, so this is best-effort revocation.
- Hostinger affiliate CSS is fetched only after advertising consent; its pre-consent hidden rule is included in the main stylesheet.
- First-party JS URLs are versioned and static JS/vendor/font assets receive long-lived immutable caching. HTML stays revalidated.
- Brand icon and tool thumbnails now use WebP assets. The old 118,915-byte icon PNG and 159,812-byte thumbnail PNG set were replaced by 5,348-byte and 40,722-byte WebP assets respectively, an 83.5% combined reduction in those images.

## Local static measurements
- The homepage's first-party critical resources are approximately 44.7 KB combined when gzip-compressed (HTML, main CSS, consent/config/monetization/analytics JS, runtime.js and site.js), excluding images and optional ad-provider traffic.
- The initial homepage HTML no longer includes Mammoth or other heavy conversion libraries. PDF.js, pdf-lib, Tesseract.js, JSZip, docx, Cropper.js, QRCode and PptxGenJS are requested only when a visitor starts a relevant tool.
- The affiliate stylesheet is no longer render-blocking on pages where the visitor has not opted into advertising.
- A local Node.js benchmark split a 42-page generated PDF in 47.1 ms on v0.2.2 versus 97.5 ms on v0.2.1 in the same environment (about 52% faster). This is a small synthetic server-side benchmark, not a browser/mobile performance guarantee.

## Measurement limitations
A full Lighthouse/PageSpeed Insights and live Cloudflare test has not been completed in this environment. The browser runtime blocks local navigation, so no verified LCP, INP, CLS, TTFB or mobile network waterfall is available. Run PageSpeed Insights against the deployed preview and production URLs after deployment. Ad-provider response times and fill can change real-world performance after a visitor consents to advertising.
