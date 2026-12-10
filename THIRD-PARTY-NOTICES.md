# WordToPDF third-party notices

The site uses pinned browser libraries and bundled vendor assets. The direct runtime inventory, pinned versions, delivery URLs, and license references are maintained in [`dependency-versions.json`](dependency-versions.json).

Important bundled notices are retained in the repository:

- [`assets/vendor/JSZip-LICENSE.md`](assets/vendor/JSZip-LICENSE.md) — JSZip 3.10.1; the project selects the MIT option.
- [`assets/vendor/pptxgenjs-LICENSE.txt`](assets/vendor/pptxgenjs-LICENSE.txt) — PptxGenJS 4.0.0.
- [`assets/vendor/invoice-qr-LICENSE.txt`](assets/vendor/invoice-qr-LICENSE.txt) — QRCode for JavaScript and its adaptation notice.
- [`assets/vendor/THIRD-PARTY-NOTICES-pdf-security.txt`](assets/vendor/THIRD-PARTY-NOTICES-pdf-security.txt) — qpdf, qpdf-wasm, @cantoo/pdf-lib, PDF.js, heic2any, UTIF.js, and html2canvas notices.
- [`assets/fonts/DejaVu-FONT-LICENSE.txt`](assets/fonts/DejaVu-FONT-LICENSE.txt) — bundled DejaVu font notice.

The dependency manifest is a direct-dependency inventory, not a complete transitive software bill of materials. Review upstream package and transitive notices whenever a pinned dependency changes. Google Fonts families are loaded remotely; check each family-specific license before copying or self-hosting font files.
