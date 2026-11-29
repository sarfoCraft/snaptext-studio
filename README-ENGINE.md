# WordToPDF Engine v0.2.2 standalone package

Original JavaScript PDF parser/writer prototype. It has no third-party PDF conversion-library dependency and no remote conversion API.

## Browser use

```html
<script src="assets/js/wordtopdf-engine/core.js"></script>
<script>
  const bytes = WordToPDFEngine.createTextPdf('Hello from WordToPDF');
  WordToPDFEngine.downloadBytes(bytes, 'hello.pdf');
</script>
```

For BMP Unicode text, supply a licensed TrueType font as a `Uint8Array`:

```js
const fontResponse = await fetch('assets/fonts/DejaVuSans.ttf');
const fontBytes = new Uint8Array(await fontResponse.arrayBuffer());
const pdfBytes = WordToPDFEngine.createUnicodeTextPdf('السلام علیکم', fontBytes);
```

The bundled DejaVu Sans font and its license are in `assets/fonts/`.

## Tests

Requires Node.js 18+. No npm packages are required.

```bash
node engine-tests/run.js
```

Generated rewrites remove active PDF actions and prune unreferenced resources. Page-subset operations fail closed when inline-image content prevents safe resource analysis. Read `ENGINE-STATUS.md` for supported structures, safety limits and known limitations. In particular, page removal is not secure redaction and this experimental parser is not a complete PDF implementation.
