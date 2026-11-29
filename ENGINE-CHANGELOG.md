# Changelog

## v0.2.2

- Added active-content sanitization to merge, rotate and page-subset rewrites. Generated documents drop catalog open actions, additional actions, JavaScript/action dictionaries, embedded-file hooks and other active action keys.
- Added per-page resource analysis for page-subset rewrites. Shared resource dictionaries are copied per retained page and unused named resources are pruned, preventing an unselected page's unused Form XObjects from being retained through a shared resource dictionary. Inline-image content whose resource usage cannot be analyzed fails closed instead of returning a potentially incomplete subset.
- Reworked ASCII85 and ASCIIHex decoders to enforce output caps before growing output buffers. ASCII85 `z` shorthand is now checked before writing four bytes.
- Counted predictor output allocations in the decoded-data budget, including same-length TIFF predictor buffers.
- Added merge input-count/aggregate-size limits and split output-count/aggregate-size limits. Split and remove now reuse one parsed document rather than reparsing the source for each page.
- Added regression fixtures for active JavaScript actions, shared unused XObject resources and bounded ASCII85/ASCIIHex output.

## v0.2.1

- Fixed ordinary indirect stream `/Length` resolution and removed unsafe `endstream` substring scanning fallback.
- Added ASCII85Decode, ASCIIHexDecode and RunLengthDecode filters.
- Added pre-read File/Blob size checks, per-stream decoded limits and aggregate decoded-data budgets.
- Added reachability-based object pruning to merge, select, remove and rotate rewrites. Removed page-only objects are no longer retained as orphaned content.
- Added TrueType font embedding and BMP Unicode text generation, including ActualText mappings and basic Arabic/Urdu shaping using the bundled licensed DejaVu Sans font.
- Unsupported WinAnsi characters now return an explicit font-required error instead of silently being replaced with `?`.
- Added regression fixtures for indirect stream lengths, ASCII85, RunLength, hidden-page object pruning, file pre-read limits and Unicode output.
- Updated Engine Lab and compatibility notes.

## v0.2.0

- Added xref streams, hybrid references, incremental xref chains, compressed object streams and Flate predictors.
- Added parser, writer, merge, select, remove and rotate prototype operations.
