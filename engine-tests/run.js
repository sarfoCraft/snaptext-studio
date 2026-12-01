'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Engine = require('../assets/js/wordtopdf-engine/core.js');

(async () => {
  const one = Engine.createTextPdf('WordToPDF Engine test page one.\nOriginal JavaScript PDF writer.');
  const two = Engine.createTextPdf('Second source PDF.');
  assert.ok(one.length > 300, 'writer should return PDF bytes');
  const oneInfo = await Engine.inspect(one);
  assert.equal(oneInfo.pageCount, 1);
  assert.equal(oneInfo.engineVersion, '0.2.4');
  const oneText = await Engine.extractText(one);
  assert.match(oneText[0].text, /WordToPDF Engine test page one/);

  const merged = await Engine.merge([one, two]);
  const mergedInfo = await Engine.inspect(merged);
  assert.equal(mergedInfo.pageCount, 2);
  const mergedText = await Engine.extractText(merged);
  assert.match(mergedText[0].text, /page one/);
  assert.match(mergedText[1].text, /Second source PDF/);

  const splitFiles = await Engine.split(merged);
  assert.equal(splitFiles.length, 2, 'split should return one PDF per page');
  assert.equal((await Engine.inspect(splitFiles[0].bytes)).pageCount, 1);

  const secondOnly = await Engine.selectPages(merged, [2]);
  assert.equal((await Engine.inspect(secondOnly)).pageCount, 1);
  assert.match((await Engine.extractText(secondOnly))[0].text, /Second source PDF/);

  const withoutFirst = await Engine.removePages(merged, [1]);
  assert.equal((await Engine.inspect(withoutFirst)).pageCount, 1);
  assert.match((await Engine.extractText(withoutFirst))[0].text, /Second source PDF/);

  const rotated = await Engine.rotatePages(merged, 90, [1]);
  const rotatedDoc = await Engine.parse(rotated);
  assert.equal(rotatedDoc.pages[0].dict.get('Rotate'), 90);
  assert.equal(rotatedDoc.pages[1].dict.get('Rotate'), undefined);

  const manyLines = Array.from({ length: 120 }, (_, i) => 'Line ' + (i + 1) + ' in a multi-page writer test.').join('\n');
  const multi = Engine.createTextPdf(manyLines);
  assert.ok((await Engine.inspect(multi)).pageCount > 1, 'writer should paginate long text');

  const blobParsed = await Engine.inspect(new Blob([one], { type: 'application/pdf' }));
  assert.equal(blobParsed.pageCount, 1, 'Blob input should be accepted');

  const fixtureDir = path.join(__dirname, 'fixtures');
  const readFixture = name => new Uint8Array(fs.readFileSync(path.join(fixtureDir, name)));

  // Security regression: removed pages must be physically absent, not merely hidden from the page tree.
  const publicPage = Engine.createTextPdf('PUBLIC PAGE CONTENT');
  const secretPage = Engine.createTextPdf('CONFIDENTIAL SECRET PAGE CONTENT');
  const withSecret = await Engine.merge([publicPage, secretPage]);
  const removedSecret = await Engine.removePages(withSecret, [2]);
  const removedRaw = Buffer.from(removedSecret).toString('latin1');
  assert.equal((await Engine.inspect(removedSecret)).pageCount, 1);
  assert.ok(!removedRaw.includes('CONFIDENTIAL SECRET PAGE CONTENT'), 'removed page stream must not remain in output bytes');
  assert.match((await Engine.extractText(removedSecret))[0].text, /PUBLIC PAGE CONTENT/);

  const outlineFixture = readFixture('outline-secret-page.pdf');
  const outlineRemoved = await Engine.removePages(outlineFixture, [2]);
  const outlineRemovedRaw = Buffer.from(outlineRemoved).toString('latin1');
  assert.ok(!((await Engine.extractText(outlineRemoved)).map(p => p.text).join(' ')).includes('OUTLINE SECRET PAGE'), 'page content referenced only by removed-page outline must be pruned');
  const outlineRemovedDoc = await Engine.parse(outlineRemoved);
  assert.equal(outlineRemovedDoc.getObject(outlineRemovedDoc.trailer.get('Root')).has('Outlines'), false, 'page-specific outline data must be dropped from page-subset output');

  const sharedResourceFixture = readFixture('shared-unused-resource-secret.pdf');
  const sharedResourceRemoved = await Engine.removePages(sharedResourceFixture, [2]);
  const sharedResourceRaw = Buffer.from(sharedResourceRemoved).toString('latin1');
  assert.equal((await Engine.inspect(sharedResourceRemoved)).pageCount, 1);
  assert.ok(!sharedResourceRaw.includes('HIDDEN RESOURCE SECRET'), 'unused shared XObject resources from a removed page must be pruned');
  assert.match((await Engine.extractText(sharedResourceRemoved))[0].text, /PUBLIC PAGE CONTENT/);

  const activeActionFixture = readFixture('active-javascript-action.pdf');
  for (const output of [await Engine.merge([activeActionFixture, one]), await Engine.rotatePages(activeActionFixture, 90), await Engine.selectPages(activeActionFixture, [1])]) {
    const raw = Buffer.from(output).toString('latin1');
    assert.ok(!raw.includes('/OpenAction'), 'generated PDFs must not retain catalog open actions');
    assert.ok(!raw.includes('/JavaScript'), 'generated PDFs must not retain JavaScript action dictionaries');
    assert.ok(!raw.includes('/AA'), 'generated PDFs must not retain additional actions');
  }

  const ascii85Limit = await Engine.parse(readFixture('ascii85-z-limit.pdf'), { maxStreamBytes: 3 });
  await assert.rejects(() => ascii85Limit.extractText(), e => e.code === 'PDF_DECODED_STREAM_TOO_LARGE');
  const asciiHexLimit = await Engine.parse(readFixture('asciihex-limit.pdf'), { maxStreamBytes: 3 });
  await assert.rejects(() => asciiHexLimit.extractText(), e => e.code === 'PDF_DECODED_STREAM_TOO_LARGE');

  const annotationFixture = readFixture('annotation-secret-page.pdf');
  const annotationRemoved = await Engine.selectPages(annotationFixture, [1]);
  assert.ok(!((await Engine.extractText(annotationRemoved)).map(p => p.text).join(' ')).includes('ANNOTATION SECRET PAGE'), 'page-bound annotation references must not retain a discarded page');
  const annotationDoc = await Engine.parse(annotationRemoved);
  const selectedPageRef = annotationDoc.pages[0].ref;
  assert.equal(annotationDoc.getObject(selectedPageRef).has('Annots'), false, 'page-subset output must drop annotations until destination references can be remapped');

  // Indirect stream length must be resolved from its referenced integer object.
  const indirectLength = readFixture('indirect-length.pdf');
  assert.match((await Engine.extractText(indirectLength))[0].text, /Indirect Length and endstream inside content/);

  // Common ASCII85 and RunLength filters must decode without scanning for endstream text.
  const ascii85 = readFixture('ascii85-content.pdf');
  assert.match((await Engine.extractText(ascii85))[0].text, /ASCII85 Decode works/);
  const runLength = readFixture('runlength-content.pdf');
  assert.match((await Engine.extractText(runLength))[0].text, /RunLength Decode works/);

  const asciiHex = readFixture('asciihex-content.pdf');
  assert.match((await Engine.extractText(asciiHex))[0].text, /ASCIIHex Decode works/);
  const boundedRunLength = await Engine.parse(readFixture('runlength-expansion.pdf'), { maxStreamBytes: 10 });
  await assert.rejects(() => boundedRunLength.extractText(), e => e.code === 'PDF_DECODED_STREAM_TOO_LARGE');
  await assert.rejects(() => Engine.parse(readFixture('xref-stream-predictor.pdf'), { maxDecodedBytes: 1 }), e => e.code === 'PDF_DECODED_TOTAL_TOO_LARGE');
  assert.throws(() => Engine.createTextPdf('Urdu text: السلام علیکم'), e => e.code === 'PDF_FONT_REQUIRED');

  // The file size check must happen before reading a Blob's bytes.
  const oversizedBlob = { size: 1024 * 1024, arrayBuffer() { throw new Error('must not read oversized blob'); } };
  await assert.rejects(() => Engine.parse(oversizedBlob, { maxBytes: 100 }), e => e.code === 'PDF_FILE_TOO_LARGE');

  // Unicode generation embeds the licensed local DejaVu Sans font.
  const fontBytes = new Uint8Array(fs.readFileSync(path.join(__dirname, '../assets/fonts/DejaVuSans.ttf')));
  const unicodePdf = Engine.createUnicodeTextPdf(`Hello WordToPDF\nالسلام علیکم\nاردو PDF ٹیسٹ`, fontBytes);
  const unicodeInfo = await Engine.inspect(unicodePdf);
  assert.equal(unicodeInfo.pageCount, 1);
  const unicodeText = (await Engine.extractText(unicodePdf))[0].text;
  assert.match(unicodeText, /Hello WordToPDF/);
  assert.match(unicodeText, /السلام علیکم/);
  assert.match(unicodeText, /اردو PDF ٹیسٹ/);


  for (const [name, expectedType] of [
    ['xref-stream-object-stream.pdf', 'stream'],
    ['xref-stream-predictor.pdf', 'stream'],
    ['xref-stream-tiff-predictor.pdf', 'stream'],
    ['hybrid-xref-stream.pdf', 'hybrid'],
    ['incremental-xref-stream.pdf', 'stream']
  ]) {
    const fixture = readFixture(name);
    const info = await Engine.inspect(fixture);
    assert.equal(info.pageCount, 1, name + ' should expose its compressed or incremental page tree');
    assert.equal(info.xrefType, expectedType, name + ' should report its cross-reference format');
    const text = await Engine.extractText(fixture);
    assert.ok(text[0].text.length > 0, name + ' should extract page text');
  }
  const streamFixture = readFixture('xref-stream-object-stream.pdf');
  const streamInfo = await Engine.inspect(streamFixture);
  assert.equal(streamInfo.compressedObjectCount, 3, 'object-stream entries should be decoded');
  assert.match((await Engine.extractText(streamFixture))[0].text, /Xref stream and object stream support works/);
  const hybridText = await Engine.extractText(readFixture('hybrid-xref-stream.pdf'));
  assert.match(hybridText[0].text, /Hybrid xref stream works/);
  const incrementalInfo = await Engine.inspect(readFixture('incremental-xref-stream.pdf'));
  assert.equal(incrementalInfo.metadata.Title, 'Incremental xref stream title', 'newest xref-stream trailer should be followed through /Prev');
  const mergedStream = await Engine.merge([streamFixture, one]);
  assert.equal((await Engine.inspect(mergedStream)).pageCount, 2, 'xref-stream PDFs should be mergeable');

  const out = path.join(__dirname, 'fixtures');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'engine-sample.pdf'), one);
  fs.writeFileSync(path.join(out, 'engine-merged-sample.pdf'), merged);
  fs.writeFileSync(path.join(out, 'engine-rotated-sample.pdf'), rotated);
  console.log('PASS: classic/xref-stream/hybrid/incremental parsing, object streams, predictors, bounded Flate/ASCII85/ASCIIHex/RunLength decoding, indirect stream lengths, Unicode Arabic/Urdu PDF generation, merge/select/split/remove/rotate, active-action sanitization, shared-resource pruning, Blob and pre-read size limits.');
  console.log('Generated fixtures in engine-tests/fixtures/.');
})().catch(error => { console.error('FAIL:', error.code || error.name, error.message); process.exit(1); });
