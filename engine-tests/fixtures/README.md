# PDF parser fixtures

These compact fixtures were generated specifically to test WordToPDF Engine's PDF parser. They are test inputs, not production documents.

- `xref-stream-object-stream.pdf`: xref stream with type-2 entries and a Flate-compressed object stream.
- `xref-stream-predictor.pdf`: xref stream using FlateDecode and PNG Up predictor 15.
- `xref-stream-tiff-predictor.pdf`: xref stream using FlateDecode and TIFF horizontal predictor 2.
- `hybrid-xref-stream.pdf`: classic xref table with a supplemental `/XRefStm`.
- `incremental-xref-stream.pdf`: new xref-stream revision linked to an older classic xref table through `/Prev`.

Additional v0.2.1 fixtures: `indirect-length.pdf` verifies indirect stream lengths even when the stream data contains the word endstream; `ascii85-content.pdf` and `runlength-content.pdf` verify common filters; `outline-secret-page.pdf` verifies that page-subset rewrites remove catalog outline references to discarded pages. `generate-extra-fixtures.py` documents how these fixtures were created.

Additional v0.2.2 fixtures: `active-javascript-action.pdf` verifies that merge/rotate/page-subset rewrites drop JavaScript open actions; `shared-unused-resource-secret.pdf` verifies unused shared Form XObject resources are pruned when a page is removed; `ascii85-z-limit.pdf` and `asciihex-limit.pdf` verify output caps are checked before decoder buffer growth.
