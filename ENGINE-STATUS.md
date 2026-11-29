# WordToPDF Engine v0.2.2

This is an experimental, original JavaScript PDF parser/writer for WordToPDF.fun. It does not import a third-party PDF conversion library or call a remote conversion API. It uses the browser's built-in `DecompressionStream` for Flate decoding and can embed a separately licensed TrueType font supplied by the caller.

## Implemented in v0.2.2

- Read classic cross-reference tables, xref streams, hybrid xref references, incremental `/Prev` chains and compressed `/ObjStm` objects.
- Decode Flate, ASCII85, ASCIIHex and RunLength streams.
- Decode Flate predictors: TIFF predictor 2 for 8-bit and 16-bit samples, and PNG predictors 10-15 for byte-oriented rows.
- Resolve ordinary indirect stream `/Length` integer objects through the parsed xref table. Ambiguous, cyclic, compressed or unavailable length references fail closed with an explicit error. An indirect `/Length` needed while bootstrapping an xref stream is not yet supported.
- Enforce file-size limits before reading a Blob/File, plus per-stream and aggregate decoded-data budgets.
- Parse basic PDF objects, metadata and page trees; extract basic text operators.
- Generate basic WinAnsi text PDFs. Non-WinAnsi text no longer silently becomes question marks.
- Generate BMP Unicode text PDFs using a supplied TrueType sfnt font. The helper reads TrueType cmap/metrics, embeds the font, writes CIDToGIDMap, ToUnicode and ActualText mappings, and applies simple Arabic joining/presentation-form shaping for common Arabic and Urdu text. The included DejaVu Sans font is under the Bitstream Vera/DejaVu license; see `assets/fonts/DejaVu-FONT-LICENSE.txt`.
- Merge supported PDFs, select pages, split pages, remove pages and rotate pages.
- Rewritten outputs are pruned to objects reachable from the new catalog and Info dictionary. A regression test confirms that removed page content streams are not left as orphaned objects in the output bytes.
- Merge, rotate and page-subset outputs strip catalog open actions, additional actions, JavaScript actions, embedded-file hooks and other active action keys. This intentionally removes some interactive behavior.
- Page-subset rewrites clone resource dictionaries per retained page and prune named resources not referenced by that page's content streams. If inline-image content prevents reliable resource analysis, page selection fails closed.
- ASCII85 and ASCIIHex output caps are checked before buffer growth; Flate predictor allocations are included in decoded-data budgets.
- Merge accepts up to 20 inputs and 200 MB combined; split defaults to a maximum of 100 output files and 200 MB combined output. Split/remove reuse the parsed input document.

## Safety and compatibility limits

This is not a complete ISO 32000 implementation and is not production-certified. It rejects encrypted PDFs. It does not yet support LZW, CCITT, JBIG2, JPEG2000, all predictor bit depths, xref-stream indirect `/Length` bootstrap cases, complete font/CMap decoding, supplementary-plane Unicode/emoji in the custom writer, full Unicode Bidirectional Algorithm, complex Arabic shaping/ligatures, full page rendering, or reliable preservation of all AcroForms, annotations, outlines, embedded files, digital signatures and advanced catalog features during rewrites.

Page removal physically drops unreferenced objects associated only with removed pages, but it is not secure redaction. Text/images that remain on retained pages, metadata, attachments, signatures or external copies are not redacted. Do not use it to remove sensitive information from retained pages.

The parser uses a byte-preserving string index in addition to input bytes, so memory use is higher than file size. The default input limit is 100 MB, per-stream decoded limit is 64 MB, and aggregate decoded-data limit is 256 MB. Merge is capped at 20 files and 200 MB combined; split is capped at 100 output files and 200 MB combined output by default. These defaults can be lowered using parser options. Large files may still be unsuitable for low-memory mobile devices.

Page-subset rewrites drop catalog and page entries that may retain removed-page references, including outlines, destinations, forms, names, open actions, page labels, structure trees, annotations, page actions, attachments and catalog metadata, until those structures can be rewritten safely. This means these document features may be lost when selecting/removing pages, including annotations and form widgets on retained pages.

The included Arabic/Urdu text writer was verified with the bundled DejaVu Sans font and a limited set of sample strings. It is not a universal multilingual typesetter. Glyph coverage depends on the font. Complex mixed-direction text, ligatures, marks, and all Urdu-specific orthographic cases need broader QA. Some independent PDF text extractors may still return RTL strings in visual glyph order even though the file contains ActualText and the WordToPDF parser reads that logical text.

## Tests

Run with Node.js 18+:

```bash
node engine-tests/run.js
```

The test suite covers classic/xref-stream/hybrid/incremental PDFs, object streams, PNG/TIFF predictors, indirect stream lengths, bounded ASCII85/ASCIIHex/RunLength filters, merge/select/split/remove/rotate, active-action sanitization, shared-resource pruning, outline and annotation references, Blob pre-read limits, decoded-data caps, Unicode generation and text extraction. Test fixtures and their generator are in `engine-tests/fixtures/`.

External verification used Poppler (`pdfinfo`, `pdftotext`, `pdftoppm`) on the generated Unicode PDF and sample outputs. Browser testing across Chrome, Firefox, Safari and mobile devices is still required.

## Integration policy

The custom engine remains isolated in Engine Lab. Existing production tools still use their current libraries where configured. Do not replace production tool dependencies until each custom operation has equivalent compatibility, visual, security and regression testing.
