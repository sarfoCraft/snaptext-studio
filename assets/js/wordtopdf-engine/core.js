/*
 * WordToPDF Engine v0.2.4
 * Original JavaScript PDF parser, text reader, writer and page operations.
 * No third-party conversion libraries or remote conversion APIs are used.
 *
 * Supports classic xref tables, xref streams, hybrid references, compressed
 * object streams, ordinary indirect objects, and direct page-tree structures.
 * Not yet supported: encrypted PDFs,
 * digital-signature preservation, complex CMaps, and every PDF filter/predictor.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.WordToPDFEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VERSION = '0.2.4';
  const INHERITABLE_PAGE_KEYS = ['Resources', 'MediaBox', 'CropBox', 'Rotate', 'BleedBox', 'TrimBox', 'ArtBox', 'UserUnit'];

  class EngineError extends Error {
    constructor(message, code) { super(message); this.name = 'WordToPDFEngineError'; this.code = code || 'PDF_ENGINE_ERROR'; }
  }
  class PDFName { constructor(value) { this.value = value; } }
  class PDFRef { constructor(id, gen) { this.id = id; this.gen = gen || 0; } }
  class PDFString { constructor(bytes) { this.bytes = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes || []); } }
  class PDFWord { constructor(value) { this.value = value; } }
  class PDFDict {
    constructor(entries) { this.map = new Map(entries || []); }
    get(key) { return this.map.get(key); }
    set(key, value) { this.map.set(key, value); return this; }
    has(key) { return this.map.has(key); }
    delete(key) { return this.map.delete(key); }
    entries() { return this.map.entries(); }
  }
  class PDFStream {
    constructor(dict, bytes) { this.dict = dict; this.bytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0); }
  }

  function latin1(bytes) {
    let out = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      const part = bytes.subarray(i, Math.min(bytes.length, i + chunk));
      out += String.fromCharCode.apply(null, part);
    }
    return out;
  }
  function latin1Bytes(text) {
    const out = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i) & 255;
    return out;
  }
  function concatBytes(parts) {
    const total = parts.reduce((n, p) => n + p.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (const part of parts) { out.set(part, offset); offset += part.length; }
    return out;
  }
  function isWhite(code) { return code === 0 || code === 9 || code === 10 || code === 12 || code === 13 || code === 32; }
  function isDelimiter(code) { return isWhite(code) || '()<>[]{}/%'.includes(String.fromCharCode(code)); }
  function skipLine(text, pos) { while (pos < text.length && text[pos] !== '\n' && text[pos] !== '\r') pos++; if (text[pos] === '\r' && text[pos + 1] === '\n') return pos + 2; return pos + 1; }

  class ValueParser {
    constructor(text, pos) { this.text = text; this.pos = pos || 0; }
    skip() {
      while (this.pos < this.text.length) {
        const c = this.text.charCodeAt(this.pos);
        if (isWhite(c)) { this.pos++; continue; }
        if (this.text[this.pos] === '%') { this.pos = skipLine(this.text, this.pos); continue; }
        break;
      }
    }
    readName() {
      this.pos++;
      let value = '';
      while (this.pos < this.text.length && !isDelimiter(this.text.charCodeAt(this.pos))) {
        if (this.text[this.pos] === '#' && /^[0-9a-f]{2}$/i.test(this.text.slice(this.pos + 1, this.pos + 3))) {
          value += String.fromCharCode(parseInt(this.text.slice(this.pos + 1, this.pos + 3), 16)); this.pos += 3;
        } else value += this.text[this.pos++];
      }
      return new PDFName(value);
    }
    readLiteralString() {
      this.pos++;
      let depth = 1;
      const bytes = [];
      while (this.pos < this.text.length && depth > 0) {
        let c = this.text.charCodeAt(this.pos++);
        if (c === 92) {
          if (this.pos >= this.text.length) break;
          const e = this.text.charCodeAt(this.pos++);
          if (e === 110) c = 10;
          else if (e === 114) c = 13;
          else if (e === 116) c = 9;
          else if (e === 98) c = 8;
          else if (e === 102) c = 12;
          else if (e === 10) continue;
          else if (e === 13) { if (this.text.charCodeAt(this.pos) === 10) this.pos++; continue; }
          else if (e >= 48 && e <= 55) {
            let oct = String.fromCharCode(e);
            for (let n = 0; n < 2 && this.pos < this.text.length && /[0-7]/.test(this.text[this.pos]); n++) oct += this.text[this.pos++];
            c = parseInt(oct, 8) & 255;
          } else c = e;
          bytes.push(c & 255); continue;
        }
        if (c === 40) { depth++; bytes.push(c); continue; }
        if (c === 41) { depth--; if (depth > 0) bytes.push(c); continue; }
        bytes.push(c & 255);
      }
      if (depth !== 0) throw new EngineError('A PDF text string is not closed correctly.', 'PDF_PARSE_STRING');
      return new PDFString(Uint8Array.from(bytes));
    }
    readHexString() {
      this.pos++;
      let hex = '';
      while (this.pos < this.text.length && this.text[this.pos] !== '>') {
        const c = this.text[this.pos++];
        if (!/\s/.test(c)) { if (!/[0-9a-f]/i.test(c)) throw new EngineError('Invalid hexadecimal PDF string.', 'PDF_PARSE_HEX'); hex += c; }
      }
      if (this.text[this.pos] !== '>') throw new EngineError('A hexadecimal PDF string is not closed.', 'PDF_PARSE_HEX');
      this.pos++;
      if (hex.length % 2) hex += '0';
      const bytes = new Uint8Array(hex.length / 2);
      for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      return new PDFString(bytes);
    }
    readArray(depth) {
      if ((depth || 0) > 100) throw new EngineError('PDF array nesting exceeds the safety limit.', 'PDF_PARSE_DEPTH');
      this.pos++;
      const arr = [];
      while (true) {
        this.skip();
        if (this.pos >= this.text.length) throw new EngineError('An array in the PDF is not closed.', 'PDF_PARSE_ARRAY');
        if (this.text[this.pos] === ']') { this.pos++; return arr; }
        arr.push(this.readValue((depth || 0) + 1));
      }
    }
    readDict(depth) {
      if ((depth || 0) > 100) throw new EngineError('PDF dictionary nesting exceeds the safety limit.', 'PDF_PARSE_DEPTH');
      this.pos += 2;
      const dict = new PDFDict();
      while (true) {
        this.skip();
        if (this.text.slice(this.pos, this.pos + 2) === '>>') { this.pos += 2; return dict; }
        if (this.pos >= this.text.length) throw new EngineError('A dictionary in the PDF is not closed.', 'PDF_PARSE_DICT');
        if (this.text[this.pos] !== '/') throw new EngineError('Expected a PDF dictionary key.', 'PDF_PARSE_DICT_KEY');
        const key = this.readName().value;
        const value = this.readValue((depth || 0) + 1);
        dict.set(key, value);
      }
    }
    readNumberOrWord() {
      const start = this.pos;
      while (this.pos < this.text.length && !isDelimiter(this.text.charCodeAt(this.pos))) this.pos++;
      const token = this.text.slice(start, this.pos);
      if (!token) throw new EngineError('Unexpected token while parsing the PDF.', 'PDF_PARSE_TOKEN');
      if (token === 'true') return true;
      if (token === 'false') return false;
      if (token === 'null') return null;
      if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(token)) {
        const number = Number(token);
        if (Number.isInteger(number)) {
          const save = this.pos;
          this.skip();
          const m = /^(\d+)\s+R\b/.exec(this.text.slice(this.pos));
          if (m) { this.pos += m[0].length; return new PDFRef(number, Number(m[1])); }
          this.pos = save;
        }
        return number;
      }
      return new PDFWord(token);
    }
    readValue(depth) {
      if ((depth || 0) > 100) throw new EngineError('PDF object nesting exceeds the safety limit.', 'PDF_PARSE_DEPTH');
      this.skip();
      const c = this.text[this.pos];
      if (c === '/') return this.readName();
      if (c === '(') return this.readLiteralString();
      if (c === '[') return this.readArray(depth || 0);
      if (this.text.slice(this.pos, this.pos + 2) === '<<') return this.readDict(depth || 0);
      if (c === '<') return this.readHexString();
      return this.readNumberOrWord();
    }
  }

  function nameIs(value, name) { return value instanceof PDFName && value.value === name; }
  function refKey(ref) { return ref.id + ':' + ref.gen; }
  function getRef(value) { return value instanceof PDFRef ? value : null; }
  function dictGetName(dict, key) { const value = dict && dict.get(key); return value instanceof PDFName ? value.value : null; }
  function resolveNumber(value, objects) {
    if (typeof value === 'number') return value;
    if (value instanceof PDFRef) {
      const obj = objects.get(value.id);
      if (obj && typeof obj.value === 'number') return obj.value;
    }
    return null;
  }

  class PDFParser {
    constructor(input, options) {
      this.options = options || {};
      if (!(input instanceof Uint8Array)) input = new Uint8Array(input);
      const maxBytes = Number.isSafeInteger(this.options.maxBytes) && this.options.maxBytes > 0 ? this.options.maxBytes : 100 * 1024 * 1024;
      if (input.byteLength > maxBytes) throw new EngineError('The PDF exceeds the configured file-size safety limit.', 'PDF_FILE_TOO_LARGE');
      this.bytes = input;
      // The parser keeps a byte-preserving string index for offsets. Keep the
      // default input cap explicit because this representation adds memory use.
      this.text = latin1(input);
      this.decodeBudget = {
        total: 0,
        maxTotal: Number.isSafeInteger(this.options.maxDecodedBytes) && this.options.maxDecodedBytes > 0 ? this.options.maxDecodedBytes : 256 * 1024 * 1024,
        maxStream: Number.isSafeInteger(this.options.maxStreamBytes) && this.options.maxStreamBytes > 0 ? this.options.maxStreamBytes : 64 * 1024 * 1024
      };
      this.objects = new Map();
      this.xref = new Map();
      this.trailer = null;
      this.version = null;
      this.compressedObjectCount = 0;
      this.xrefType = 'classic-table';
      this.pages = [];
      this.warnings = [];
    }
    async parse() {
      const header = /^%PDF-(\d\.\d)/.exec(this.text.slice(0, 16));
      if (!header) throw new EngineError('This file does not have a valid PDF header.', 'PDF_HEADER_INVALID');
      this.version = header[1];
      if (this.text.lastIndexOf('%%EOF') < 0) this.warnings.push('The file has no visible %%EOF marker. It may be incomplete.');
      const start = this.text.lastIndexOf('startxref');
      if (start < 0) throw new EngineError('The PDF cross-reference section could not be found.', 'PDF_XREF_MISSING');
      const offsetMatch = /startxref\s+(\d+)/.exec(this.text.slice(start));
      if (!offsetMatch) throw new EngineError('The PDF startxref offset is invalid.', 'PDF_XREF_OFFSET');
      const xrefOffset = Number(offsetMatch[1]);
      const chain = await this.readXrefChain(xrefOffset, new Set());
      this.xref = chain.entries;
      this.trailer = chain.trailer;
      this.xrefType = chain.xrefType || 'classic-table';
      if (this.trailer && this.trailer.has('Encrypt')) throw new EngineError('Encrypted PDFs are not supported by this engine version.', 'PDF_ENCRYPTED_UNSUPPORTED');
      if (this.xref.size > (this.options.maxObjects || 200000)) throw new EngineError('The PDF contains too many cross-reference entries.', 'PDF_OBJECT_LIMIT');
      for (const [id, entry] of this.xref.entries()) {
        if (entry.type !== 1 || id === 0) continue;
        this.objects.set(id, this.readIndirectObject(entry.offset, id, entry.gen));
      }
      await this.loadCompressedObjects();
      const root = this.trailer && this.trailer.get('Root');
      if (!(root instanceof PDFRef)) throw new EngineError('The PDF catalog reference is missing.', 'PDF_ROOT_MISSING');
      const catalog = this.getObject(root);
      if (!(catalog instanceof PDFDict)) throw new EngineError('The PDF catalog is invalid.', 'PDF_ROOT_INVALID');
      const pagesRef = catalog.get('Pages');
      if (!(pagesRef instanceof PDFRef)) throw new EngineError('The PDF page tree is missing.', 'PDF_PAGES_MISSING');
      this.walkPages(pagesRef, [], new Set());
      if (this.pages.length > (this.options.maxPages || 20000)) throw new EngineError('The PDF contains too many pages for this engine build.', 'PDF_PAGE_LIMIT');
      return this;
    }
    async readXrefChain(offset, seen) {
      if (seen.has(offset)) throw new EngineError('The PDF cross-reference chain contains a loop.', 'PDF_XREF_LOOP');
      if (seen.size > 50) throw new EngineError('The PDF has too many incremental cross-reference revisions.', 'PDF_XREF_CHAIN_LIMIT');
      if (!Number.isInteger(offset) || offset < 0 || offset >= this.text.length) throw new EngineError('The PDF xref offset is outside the file.', 'PDF_XREF_OFFSET');
      seen.add(offset);
      let pos = offset;
      while (pos < this.text.length && isWhite(this.text.charCodeAt(pos))) pos++;
      let entries;
      let trailer;
      let xrefType;
      if (this.text.slice(pos, pos + 4) === 'xref') {
        const classic = this.readClassicXref(pos);
        entries = classic.entries;
        trailer = classic.trailer;
        xrefType = 'classic-table';
        const hybridOffset = trailer.get('XRefStm');
        if (typeof hybridOffset === 'number') {
          const supplemental = await this.readXrefStreamAt(hybridOffset);
          // In hybrid-reference files the classic table remains authoritative
          // for ordinary/free entries; the supplemental stream supplies entries
          // such as type-2 compressed-object references omitted from that table.
          for (const [id, entry] of supplemental.entries) {
            if (!entries.has(id) || entries.get(id).type === 0) entries.set(id, entry);
          }
          xrefType = 'hybrid';
        }
      } else {
        const stream = await this.readXrefStreamAt(pos);
        entries = stream.entries;
        trailer = stream.trailer;
        xrefType = 'stream';
      }
      const prev = trailer.get('Prev');
      if (typeof prev === 'number') {
        const older = await this.readXrefChain(prev, seen);
        for (const [id, entry] of older.entries) if (!entries.has(id)) entries.set(id, entry);
        if (xrefType === 'classic-table' && older.xrefType === 'stream') xrefType = 'incremental';
      }
      return { entries, trailer, xrefType };
    }
    readClassicXref(offset) {
      let pos = offset + 4;
      const entries = new Map();
      let trailer = null;
      while (pos < this.text.length) {
        while (pos < this.text.length && isWhite(this.text.charCodeAt(pos))) pos++;
        if (this.text.slice(pos, pos + 7) === 'trailer') {
          pos += 7;
          const parser = new ValueParser(this.text, pos);
          trailer = parser.readValue();
          if (!(trailer instanceof PDFDict)) throw new EngineError('The PDF trailer dictionary is invalid.', 'PDF_TRAILER_INVALID');
          break;
        }
        const lineEnd = skipLine(this.text, pos);
        const subsection = /^(\d+)\s+(\d+)/.exec(this.text.slice(pos, lineEnd));
        if (!subsection) throw new EngineError('The PDF xref subsection is malformed.', 'PDF_XREF_SUBSECTION');
        const first = Number(subsection[1]);
        const count = Number(subsection[2]);
        if (!Number.isSafeInteger(first) || !Number.isSafeInteger(count) || count < 0 || count > (this.options.maxObjects || 200000)) throw new EngineError('A PDF xref subsection exceeds the safety limit.', 'PDF_OBJECT_LIMIT');
        pos = lineEnd;
        for (let i = 0; i < count; i++) {
          const end = skipLine(this.text, pos);
          const line = this.text.slice(pos, end);
          const m = /^\s*(\d{1,10})\s+(\d{1,5})\s+([nf])\s*/.exec(line);
          if (!m) throw new EngineError('A PDF xref entry is malformed.', 'PDF_XREF_ENTRY');
          entries.set(first + i, { offset: Number(m[1]), gen: Number(m[2]), type: m[3] === 'n' ? 1 : 0 });
          pos = end;
        }
      }
      if (!trailer) throw new EngineError('The PDF trailer could not be read.', 'PDF_TRAILER_MISSING');
      return { entries, trailer };
    }
    async readXrefStreamAt(offset) {
      if (!Number.isInteger(offset) || offset < 0 || offset >= this.text.length) throw new EngineError('The xref-stream offset is outside the file.', 'PDF_XREF_OFFSET');
      const head = /^(\d+)\s+(\d+)\s+obj\b/.exec(this.text.slice(offset, offset + 40));
      if (!head) throw new EngineError('The xref stream object header is invalid.', 'PDF_XREF_STREAM_OBJECT');
      const object = this.readIndirectObject(offset, Number(head[1]), Number(head[2]));
      if (!(object.value instanceof PDFStream) || dictGetName(object.value.dict, 'Type') !== 'XRef') throw new EngineError('The startxref offset does not point to a valid /Type /XRef stream.', 'PDF_XREF_STREAM_INVALID');
      const dict = object.value.dict;
      const widths = dict.get('W');
      if (!Array.isArray(widths) || widths.length !== 3 || widths.some(v => !Number.isInteger(v) || v < 0 || v > 8)) throw new EngineError('The xref stream /W array is invalid.', 'PDF_XREF_STREAM_WIDTHS');
      const rowWidth = widths.reduce((a, b) => a + b, 0);
      if (rowWidth < 1 || rowWidth > 24) throw new EngineError('The xref stream row width is invalid.', 'PDF_XREF_STREAM_WIDTHS');
      const size = dict.get('Size');
      if (!Number.isSafeInteger(size) || size < 1 || size > (this.options.maxObjects || 200000)) throw new EngineError('The xref stream /Size exceeds the safety limit.', 'PDF_OBJECT_LIMIT');
      let ranges = dict.get('Index');
      if (ranges === undefined) ranges = [0, size];
      if (!Array.isArray(ranges) || ranges.length % 2 !== 0) throw new EngineError('The xref stream /Index array is invalid.', 'PDF_XREF_STREAM_INDEX');
      let totalEntries = 0;
      for (let i = 0; i < ranges.length; i += 2) {
        const first = ranges[i], count = ranges[i + 1];
        if (!Number.isSafeInteger(first) || !Number.isSafeInteger(count) || first < 0 || count < 0 || first + count > size) throw new EngineError('An xref stream /Index range is invalid.', 'PDF_XREF_STREAM_INDEX');
        totalEntries += count;
      }
      if (totalEntries > (this.options.maxObjects || 200000)) throw new EngineError('The xref stream contains too many entries.', 'PDF_OBJECT_LIMIT');
      const decoded = await decodeStream(object.value, this.decodeBudget);
      if (decoded.length < totalEntries * rowWidth) throw new EngineError('The xref stream data is shorter than its declared entries.', 'PDF_XREF_STREAM_LENGTH');
      const entries = new Map();
      let cursor = 0;
      const readField = width => {
        if (width === 0) return null;
        let value = 0;
        for (let j = 0; j < width; j++) {
          value = value * 256 + decoded[cursor++];
          if (!Number.isSafeInteger(value)) throw new EngineError('An xref stream field exceeds the safe integer range.', 'PDF_XREF_STREAM_FIELD');
        }
        return value;
      };
      for (let range = 0; range < ranges.length; range += 2) {
        const first = ranges[range], count = ranges[range + 1];
        for (let i = 0; i < count; i++) {
          const type = widths[0] === 0 ? 1 : readField(widths[0]);
          const field2 = readField(widths[1]) || 0;
          const field3 = readField(widths[2]) || 0;
          if (type === 0) entries.set(first + i, { type: 0, offset: field2, gen: field3 });
          else if (type === 1) entries.set(first + i, { type: 1, offset: field2, gen: field3 });
          else if (type === 2) entries.set(first + i, { type: 2, objectStream: field2, index: field3, gen: 0 });
          else this.warnings.push('An xref stream entry used reserved type ' + type + ' for object ' + (first + i) + '.');
        }
      }
      return { entries, trailer: dict };
    }
    async loadCompressedObjects() {
      const groups = new Map();
      for (const [id, entry] of this.xref.entries()) {
        if (entry.type !== 2) continue;
        this.compressedObjectCount++;
        if (!groups.has(entry.objectStream)) groups.set(entry.objectStream, []);
        groups.get(entry.objectStream).push({ id, index: entry.index });
      }
      for (const [streamId, references] of groups.entries()) {
        const object = this.objects.get(streamId);
        if (!object || !(object.value instanceof PDFStream)) throw new EngineError('Compressed objects reference a missing or invalid object stream ' + streamId + '.', 'PDF_OBJSTM_MISSING');
        if (dictGetName(object.value.dict, 'Type') !== 'ObjStm') throw new EngineError('Object ' + streamId + ' is not a /Type /ObjStm stream.', 'PDF_OBJSTM_INVALID');
        const count = object.value.dict.get('N');
        const first = object.value.dict.get('First');
        if (!Number.isSafeInteger(count) || count < 0 || count > (this.options.maxObjects || 200000) || !Number.isSafeInteger(first) || first < 0) throw new EngineError('The object stream /N or /First value is invalid.', 'PDF_OBJSTM_HEADER');
        const decoded = await decodeStream(object.value, this.decodeBudget);
        if (first > decoded.length) throw new EngineError('The object stream /First offset exceeds its decoded data.', 'PDF_OBJSTM_HEADER');
        const headerText = latin1(decoded.subarray(0, first));
        const headerParser = new ValueParser(headerText, 0);
        const objectNumbers = [];
        const offsets = [];
        for (let i = 0; i < count; i++) {
          headerParser.skip();
          const objectNumber = headerParser.readValue();
          headerParser.skip();
          const relativeOffset = headerParser.readValue();
          if (!Number.isSafeInteger(objectNumber) || objectNumber < 1 || !Number.isSafeInteger(relativeOffset) || relativeOffset < 0) throw new EngineError('The object stream header contains an invalid object number or offset.', 'PDF_OBJSTM_HEADER');
          objectNumbers.push(objectNumber);
          offsets.push(relativeOffset);
        }
        const bodyText = latin1(decoded.subarray(first));
        const byIndex = new Map();
        for (let i = 0; i < references.length; i++) {
          const ref = references[i];
          if (!Number.isInteger(ref.index) || ref.index < 0 || ref.index >= count) throw new EngineError('An xref entry points outside object stream ' + streamId + '.', 'PDF_OBJSTM_INDEX');
          if (objectNumbers[ref.index] !== ref.id) throw new EngineError('The object stream index does not match object ' + ref.id + '.', 'PDF_OBJSTM_INDEX');
          if (byIndex.has(ref.index)) throw new EngineError('An object stream index is referenced more than once.', 'PDF_OBJSTM_INDEX');
          byIndex.set(ref.index, ref.id);
        }
        for (const [index, id] of byIndex.entries()) {
          const start = offsets[index];
          const end = index + 1 < offsets.length ? offsets[index + 1] : bodyText.length;
          if (start > end || end > bodyText.length) throw new EngineError('An object stream object offset is invalid.', 'PDF_OBJSTM_OFFSET');
          const parser = new ValueParser(bodyText, start);
          const value = parser.readValue();
          if (value instanceof PDFStream) throw new EngineError('Stream objects cannot be stored inside an object stream.', 'PDF_OBJSTM_STREAM_OBJECT');
          this.objects.set(id, { id, gen: 0, value });
        }
      }
    }
    resolveStreamLength(value, currentId, resolving) {
      if (Number.isSafeInteger(value) && value >= 0) return value;
      if (!(value instanceof PDFRef)) throw new EngineError('A PDF stream has no valid /Length value.', 'PDF_STREAM_LENGTH');
      const active = resolving || new Set();
      if (active.has(value.id) || value.id === currentId) throw new EngineError('A PDF stream /Length reference contains a cycle.', 'PDF_STREAM_LENGTH_CYCLE');
      const cached = this.objects.get(value.id);
      if (cached && cached.gen === value.gen && Number.isSafeInteger(cached.value) && cached.value >= 0) return cached.value;
      const entry = this.xref && this.xref.get(value.id);
      if (!entry || entry.type !== 1) {
        throw new EngineError('The indirect PDF stream /Length could not be resolved safely. Compressed or unavailable length objects are not supported in this context.', 'PDF_STREAM_LENGTH_UNRESOLVED');
      }
      if (entry.gen !== value.gen) throw new EngineError('The indirect PDF stream /Length generation number does not match its cross-reference entry.', 'PDF_STREAM_LENGTH_GENERATION');
      active.add(value.id);
      const lengthObject = this.readIndirectObject(entry.offset, value.id, entry.gen, active);
      active.delete(value.id);
      if (!Number.isSafeInteger(lengthObject.value) || lengthObject.value < 0) throw new EngineError('The indirect PDF stream /Length object is not a non-negative integer.', 'PDF_STREAM_LENGTH');
      this.objects.set(value.id, lengthObject);
      return lengthObject.value;
    }
    readIndirectObject(offset, expectedId, expectedGen, resolving) {
      if (!Number.isSafeInteger(offset) || offset < 0 || offset >= this.text.length) throw new EngineError('A PDF object offset is outside the file.', 'PDF_OBJECT_OFFSET');
      const head = /^(\d+)\s+(\d+)\s+obj\b/.exec(this.text.slice(offset, offset + 40));
      if (!head) throw new EngineError('Could not read PDF object ' + expectedId + ' at its xref offset.', 'PDF_OBJECT_OFFSET');
      const id = Number(head[1]);
      const gen = Number(head[2]);
      if (id !== expectedId || gen !== expectedGen) this.warnings.push('An xref entry did not match object ' + expectedId + '.');
      const parser = new ValueParser(this.text, offset + head[0].length);
      const value = parser.readValue();
      parser.skip();
      if (value instanceof PDFDict && this.text.slice(parser.pos, parser.pos + 6) === 'stream') {
        let streamStart = parser.pos + 6;
        if (this.text[streamStart] === '\r' && this.text[streamStart + 1] === '\n') streamStart += 2;
        else if (this.text[streamStart] === '\n' || this.text[streamStart] === '\r') streamStart++;
        else throw new EngineError('A PDF stream has no valid line ending.', 'PDF_STREAM_START');
        const length = this.resolveStreamLength(value.get('Length'), id, resolving);
        const streamEnd = streamStart + length;
        if (!Number.isSafeInteger(streamEnd) || streamEnd > this.bytes.length) throw new EngineError('A PDF stream /Length extends beyond the file.', 'PDF_STREAM_LENGTH_RANGE');
        let markerPos = streamEnd;
        if (this.text[markerPos] === '\r' && this.text[markerPos + 1] === '\n') markerPos += 2;
        else if (this.text[markerPos] === '\r' || this.text[markerPos] === '\n') markerPos++;
        if (this.text.slice(markerPos, markerPos + 9) !== 'endstream') {
          throw new EngineError('The declared PDF stream /Length does not end at the endstream marker.', 'PDF_STREAM_LENGTH_MISMATCH');
        }
        const streamBytes = this.bytes.slice(streamStart, streamEnd);
        return { id, gen, value: new PDFStream(value, streamBytes) };
      }
      return { id, gen, value };
    }
    getObject(refOrId) {
      const id = refOrId instanceof PDFRef ? refOrId.id : refOrId;
      const object = this.objects.get(id);
      if (!object) throw new EngineError('PDF object ' + id + ' is missing or stored in an unsupported compressed object stream.', 'PDF_OBJECT_MISSING');
      return object.value;
    }
    walkPages(ref, ancestors, seen) {
      if (ancestors.length > 100) throw new EngineError('The PDF page tree is deeper than the supported safety limit.', 'PDF_PAGE_TREE_DEPTH');
      const key = refKey(ref);
      if (seen.has(key)) throw new EngineError('The PDF page tree contains a cycle.', 'PDF_PAGE_TREE_LOOP');
      seen.add(key);
      const value = this.getObject(ref);
      const dict = value instanceof PDFStream ? value.dict : value;
      if (!(dict instanceof PDFDict)) throw new EngineError('A page-tree node is not a dictionary.', 'PDF_PAGE_TREE_INVALID');
      const type = dictGetName(dict, 'Type');
      if (type === 'Page') {
        if (this.pages.length >= (this.options.maxPages || 20000)) throw new EngineError('The PDF contains too many pages for this engine build.', 'PDF_PAGE_LIMIT');
        this.pages.push({ ref, dict, ancestors: ancestors.slice() });
      } else if (type === 'Pages' || dict.has('Kids')) {
        const kids = dict.get('Kids');
        if (!Array.isArray(kids)) throw new EngineError('A page-tree node has no valid Kids array.', 'PDF_PAGE_TREE_KIDS');
        for (const kid of kids) {
          if (!(kid instanceof PDFRef)) throw new EngineError('A page-tree child reference is invalid.', 'PDF_PAGE_TREE_CHILD');
          this.walkPages(kid, ancestors.concat([ref]), seen);
        }
      } else throw new EngineError('An unknown object was found in the page tree.', 'PDF_PAGE_TREE_TYPE');
      seen.delete(key);
    }
    inspect() {
      const infoRef = this.trailer.get('Info');
      const info = infoRef instanceof PDFRef ? this.getObject(infoRef) : null;
      const metadata = {};
      if (info instanceof PDFDict) {
        for (const key of ['Title', 'Author', 'Subject', 'Creator', 'Producer', 'CreationDate', 'ModDate']) {
          const value = info.get(key);
          if (value instanceof PDFString) metadata[key] = decodePdfString(value.bytes);
          else if (value instanceof PDFName) metadata[key] = value.value;
        }
      }
      return {
        engineVersion: VERSION,
        pdfVersion: this.version,
        pageCount: this.pages.length,
        objectCount: this.objects.size,
        fileSize: this.bytes.length,
        encrypted: false,
        xrefType: this.xrefType,
        compressedObjectCount: this.compressedObjectCount,
        metadata,
        warnings: this.warnings.slice()
      };
    }
    pageSizes() {
      const resolve = value => {
        const seen = new Set();
        while (value instanceof PDFRef) {
          if (seen.has(value.id) || seen.size >= 20) throw new EngineError('Invalid page dimension reference.', 'PDF_BOX_REFERENCE');
          seen.add(value.id); value = this.getObject(value);
        }
        return value;
      };
      const box = (value, name) => {
        const raw = resolve(value);
        if (!Array.isArray(raw) || raw.length !== 4) throw new EngineError('Invalid '+name+' rectangle.', 'PDF_BOX_INVALID');
        const a = raw.map(resolve);
        if (!a.every(Number.isFinite)) throw new EngineError('Invalid '+name+' coordinates.', 'PDF_BOX_INVALID');
        const width=Math.abs(a[2]-a[0]), height=Math.abs(a[3]-a[1]);
        if (!Number.isFinite(width) || !Number.isFinite(height) || width<=0 || height<=0) throw new EngineError('Invalid '+name+' dimensions.', 'PDF_BOX_INVALID');
        return {width,height};
      };
      return this.pages.map((page,i)=>{
        const media=box(inheritedValue(this,page,'MediaBox'),'MediaBox');
        const cropValue=inheritedValue(this,page,'CropBox');
        const crop=cropValue===undefined?media:box(cropValue,'CropBox');
        const unit=page.dict.has('UserUnit')?resolve(page.dict.get('UserUnit')):1;
        const rawRotation=inheritedValue(this,page,'Rotate');
        const rotation=rawRotation===undefined?0:resolve(rawRotation);
        if (!Number.isFinite(unit)||unit<=0||unit>75000||!Number.isSafeInteger(rotation)||rotation%90!==0) throw new EngineError('Invalid page unit or rotation.', 'PDF_BOX_INVALID');
        const dimensions=[media.width,media.height,crop.width,crop.height].map(x=>x*unit);
        if(!dimensions.every(x=>Number.isFinite(x)&&x>0&&x<=1e10))throw new EngineError('Unsupported page dimensions.', 'PDF_BOX_INVALID');
        return {page:i+1,mediaWidth:dimensions[0],mediaHeight:dimensions[1],cropWidth:dimensions[2],cropHeight:dimensions[3],userUnit:unit,rotation:((rotation%360)+360)%360};
      });
    }
    async extractText(options) {
      const opts = options || {};
      const budget = { total: 0, maxTotal: this.decodeBudget.maxTotal, maxStream: this.decodeBudget.maxStream };
      const maxPages = Math.min(this.pages.length, opts.maxPages || this.pages.length);
      const output = [];
      for (let i = 0; i < maxPages; i++) {
        const page = this.pages[i];
        const parts = [];
        for (const stream of resolvePageStreams(this, page)) {
          parts.push(latin1(await decodeStream(stream, budget)));
        }
        // Contents arrays form one logical content sequence, including BT/ET
        // and operands that may span stream boundaries.
        const pageText = extractTextOperators(parts.join('\n'));
        output.push({ page: i + 1, text: pageText.replace(/[ \t]+\n/g, '\n').trim() });
      }
      return output;
    }
  }

  function paethPredictor(a, b, c) {
    const p = a + b - c;
    const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : (pb <= pc ? b : c);
  }
  function applyPredictor(bytes, params) {
    if (!(params instanceof PDFDict)) return bytes;
    const predictor = Number(params.get('Predictor')) || 1;
    if (predictor <= 1) return bytes;
    const colors = Math.max(1, Number(params.get('Colors')) || 1);
    const columns = Math.max(1, Number(params.get('Columns')) || 1);
    const bits = Math.max(1, Number(params.get('BitsPerComponent')) || 8);
    const rowBytes = Math.ceil(colors * columns * bits / 8);
    if (!Number.isSafeInteger(rowBytes) || rowBytes < 1 || rowBytes > 64 * 1024 * 1024) throw new EngineError('The PDF predictor row size is invalid.', 'PDF_PREDICTOR_SIZE');
    if (predictor === 2) {
      if (![8, 16].includes(bits)) throw new EngineError('TIFF predictor currently supports 8-bit and 16-bit samples.', 'PDF_PREDICTOR_UNSUPPORTED');
      const bytesPerSample = bits / 8;
      const bytesPerPixel = colors * bytesPerSample;
      if (bytes.length % rowBytes !== 0) throw new EngineError('The TIFF predictor data has an incomplete row.', 'PDF_PREDICTOR_LENGTH');
      const out = bytes.slice();
      for (let row = 0; row < out.length; row += rowBytes) {
        for (let pos = bytesPerPixel; pos < rowBytes; pos += bytesPerSample) {
          if (bytesPerSample === 1) out[row + pos] = (out[row + pos] + out[row + pos - bytesPerPixel]) & 255;
          else {
            const current = (out[row + pos] << 8) | out[row + pos + 1];
            const previous = (out[row + pos - bytesPerPixel] << 8) | out[row + pos - bytesPerPixel + 1];
            const value = (current + previous) & 65535;
            out[row + pos] = value >> 8;
            out[row + pos + 1] = value & 255;
          }
        }
      }
      return out;
    }
    if (predictor < 10 || predictor > 15) throw new EngineError('PDF predictor ' + predictor + ' is not supported.', 'PDF_PREDICTOR_UNSUPPORTED');
    const bytesPerPixel = Math.max(1, Math.ceil(colors * bits / 8));
    const tagged = predictor === 15;
    const encodedRowBytes = rowBytes + (tagged ? 1 : 0);
    if (bytes.length % encodedRowBytes !== 0) throw new EngineError('The PNG predictor data has an incomplete row.', 'PDF_PREDICTOR_LENGTH');
    const rows = bytes.length / encodedRowBytes;
    const out = new Uint8Array(rows * rowBytes);
    let previous = new Uint8Array(rowBytes);
    for (let row = 0; row < rows; row++) {
      const sourceStart = row * encodedRowBytes;
      const filter = tagged ? bytes[sourceStart] : predictor - 10;
      if (filter < 0 || filter > 4) throw new EngineError('A PNG predictor row uses an invalid filter.', 'PDF_PREDICTOR_FILTER');
      const current = out.subarray(row * rowBytes, (row + 1) * rowBytes);
      const inputStart = sourceStart + (tagged ? 1 : 0);
      for (let i = 0; i < rowBytes; i++) {
        const raw = bytes[inputStart + i];
        const left = i >= bytesPerPixel ? current[i - bytesPerPixel] : 0;
        const up = previous[i] || 0;
        const upperLeft = i >= bytesPerPixel ? previous[i - bytesPerPixel] : 0;
        let value = raw;
        if (filter === 1) value += left;
        else if (filter === 2) value += up;
        else if (filter === 3) value += Math.floor((left + up) / 2);
        else if (filter === 4) value += paethPredictor(left, up, upperLeft);
        current[i] = value & 255;
      }
      previous = current.slice();
    }
    return out;
  }
  function accountDecodedBytes(budget, count, streamTotal) {
    if (!budget) return;
    if (streamTotal > budget.maxStream) throw new EngineError('A decoded PDF stream exceeds the per-stream safety limit.', 'PDF_DECODED_STREAM_TOO_LARGE');
    budget.total += count;
    if (budget.total > budget.maxTotal) throw new EngineError('The PDF exceeds the aggregate decoded-data safety limit.', 'PDF_DECODED_TOTAL_TOO_LARGE');
  }
  function decodeASCIIHex(bytes, maxOutput) {
    const limit = Number.isSafeInteger(maxOutput) && maxOutput > 0 ? maxOutput : 64 * 1024 * 1024;
    let digits = 0;
    for (const b of bytes) {
      if (b === 62) break;
      if (b === 0 || b === 9 || b === 10 || b === 12 || b === 13 || b === 32) continue;
      const ch = String.fromCharCode(b);
      if (!/[0-9a-f]/i.test(ch)) throw new EngineError('An ASCIIHexDecode stream contains an invalid character.', 'PDF_ASCIIHEX_INVALID');
      digits++;
      if (Math.ceil(digits / 2) > limit) throw new EngineError('ASCIIHexDecode output exceeds the per-stream safety limit.', 'PDF_DECODED_STREAM_TOO_LARGE');
    }
    const out = new Uint8Array(Math.ceil(digits / 2));
    let high = -1, cursor = 0;
    for (const b of bytes) {
      if (b === 62) break;
      if (b === 0 || b === 9 || b === 10 || b === 12 || b === 13 || b === 32) continue;
      const value = parseInt(String.fromCharCode(b), 16);
      if (high < 0) high = value;
      else { out[cursor++] = (high << 4) | value; high = -1; }
    }
    if (high >= 0) out[cursor] = high << 4;
    return out;
  }
  function decodeASCII85(bytes, maxOutput) {
    const limit = Number.isSafeInteger(maxOutput) && maxOutput > 0 ? maxOutput : 64 * 1024 * 1024;
    let out = new Uint8Array(Math.min(limit, Math.max(16, Math.min(bytes.length, 4096))));
    let length = 0, group = [], started = false;
    const reserve = count => {
      if (length + count > limit) throw new EngineError('ASCII85Decode output exceeds the per-stream safety limit.', 'PDF_DECODED_STREAM_TOO_LARGE');
      if (length + count <= out.length) return;
      let capacity = Math.max(16, out.length);
      while (capacity < length + count) capacity = Math.min(limit, Math.max(capacity + 1, capacity * 2));
      const grown = new Uint8Array(capacity); grown.set(out.subarray(0, length)); out = grown;
    };
    const append = values => { reserve(values.length); out.set(values, length); length += values.length; };
    const decodeGroup = (values, count) => {
      let value = 0;
      for (const digit of values) value = value * 85 + digit;
      if (value > 0xFFFFFFFF) throw new EngineError('An ASCII85Decode group exceeds 32 bits.', 'PDF_ASCII85_INVALID');
      const block = [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
      append(block.slice(0, count));
    };
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      if (b === 0 || b === 9 || b === 10 || b === 12 || b === 13 || b === 32) continue;
      if (!started && b === 60 && bytes[i + 1] === 126) { i++; started = true; continue; }
      started = true;
      if (b === 126) {
        if (bytes[i + 1] !== 62) throw new EngineError('An ASCII85Decode end marker is malformed.', 'PDF_ASCII85_INVALID');
        i++;
        if (group.length === 1) throw new EngineError('An ASCII85Decode final group cannot contain one character.', 'PDF_ASCII85_INVALID');
        if (group.length) { const original = group.length; while (group.length < 5) group.push(84); decodeGroup(group, original - 1); group = []; }
        break;
      }
      if (b === 122) {
        if (group.length) throw new EngineError('ASCII85Decode z shorthand is only valid between groups.', 'PDF_ASCII85_INVALID');
        append([0, 0, 0, 0]); continue;
      }
      if (b < 33 || b > 117) throw new EngineError('An ASCII85Decode stream contains an invalid character.', 'PDF_ASCII85_INVALID');
      group.push(b - 33);
      if (group.length === 5) { decodeGroup(group, 4); group = []; }
    }
    if (group.length) {
      if (group.length === 1) throw new EngineError('An ASCII85Decode final group cannot contain one character.', 'PDF_ASCII85_INVALID');
      const original = group.length; while (group.length < 5) group.push(84); decodeGroup(group, original - 1);
    }
    return out.slice(0, length);
  }
  function decodeRunLength(bytes, maxOutput) {
    const out = [];
    const limit = Number.isSafeInteger(maxOutput) && maxOutput > 0 ? maxOutput : 64 * 1024 * 1024;
    let pos = 0, ended = false;
    while (pos < bytes.length) {
      const length = bytes[pos++];
      if (length === 128) { ended = true; break; }
      if (length <= 127) {
        const count = length + 1;
        if (pos + count > bytes.length) throw new EngineError('A RunLengthDecode literal run is truncated.', 'PDF_RUNLENGTH_INVALID');
        if (out.length + count > limit) throw new EngineError('RunLengthDecode output exceeds the per-stream safety limit.', 'PDF_DECODED_STREAM_TOO_LARGE');
        for (let i = 0; i < count; i++) out.push(bytes[pos++]);
      } else {
        if (pos >= bytes.length) throw new EngineError('A RunLengthDecode repeat run is truncated.', 'PDF_RUNLENGTH_INVALID');
        const value = bytes[pos++], count = 257 - length;
        if (out.length + count > limit) throw new EngineError('RunLengthDecode output exceeds the per-stream safety limit.', 'PDF_DECODED_STREAM_TOO_LARGE');
        for (let i = 0; i < count; i++) out.push(value);
      }
    }
    if (!ended) throw new EngineError('A RunLengthDecode stream has no end-of-data marker.', 'PDF_RUNLENGTH_INVALID');
    return Uint8Array.from(out);
  }
  async function decodeStream(stream, budget) {
    const filter = stream.dict.get('Filter');
    const filters = filter instanceof PDFName ? [filter.value] : Array.isArray(filter) ? filter.map(v => v instanceof PDFName ? v.value : null) : [];
    const decodeParams = stream.dict.get('DecodeParms');
    let bytes = stream.bytes;
    let streamTotal = 0;
    for (let i = 0; i < filters.length; i++) {
      const f = filters[i];
      const params = Array.isArray(decodeParams) ? decodeParams[i] : decodeParams;
      if (f === 'FlateDecode' || f === 'Fl') {
        if (typeof DecompressionStream === 'undefined') throw new EngineError('This browser does not support built-in Flate decompression.', 'PDF_FLATE_UNAVAILABLE');
        try {
          const ds = new DecompressionStream('deflate');
          const writer = ds.writable.getWriter();
          const reader = ds.readable.getReader();
          const chunks = []; let total = 0;
          // Drain the readable side while writing. Waiting for writer.close()
          // before reading can deadlock browsers when the decompressed output
          // exceeds the TransformStream's internal backpressure queue.
          const consume = (async () => {
            while (true) {
              const item = await reader.read();
              if (item.done) break;
              total += item.value.length;
              accountDecodedBytes(budget, item.value.length, streamTotal + total);
              chunks.push(item.value);
            }
          })();
          try {
            // Observe both promises immediately: the reader may reject before the
            // writer finishes when a decoded-data budget is exceeded.
            await Promise.all([consume, (async () => {
              await writer.write(bytes);
              await writer.close();
            })()]);
          } catch (error) {
            try { await writer.abort(error); } catch (_) {}
            try { await reader.cancel(error); } catch (_) {}
            try { await consume; } catch (_) {}
            throw error;
          }
          streamTotal += total;
          bytes = concatBytes(chunks);
          const predictor = params instanceof PDFDict ? (Number(params.get('Predictor')) || 1) : 1;
          bytes = applyPredictor(bytes, params);
          if (predictor > 1) {
            // Predictor decoding allocates a second buffer, including TIFF
            // predictor cases where the decoded byte length is unchanged.
            streamTotal += bytes.length;
            accountDecodedBytes(budget, bytes.length, streamTotal);
          }
        } catch (error) {
          if (error instanceof EngineError) throw error;
          throw new EngineError('A Flate-compressed PDF stream could not be decoded.', 'PDF_FLATE_INVALID');
        }
      } else if (f === 'ASCII85Decode' || f === 'A85') {
        bytes = decodeASCII85(bytes, budget && budget.maxStream); streamTotal += bytes.length; accountDecodedBytes(budget, bytes.length, streamTotal);
      } else if (f === 'ASCIIHexDecode' || f === 'AHx') {
        bytes = decodeASCIIHex(bytes, budget && budget.maxStream); streamTotal += bytes.length; accountDecodedBytes(budget, bytes.length, streamTotal);
      } else if (f === 'RunLengthDecode' || f === 'RL') {
        bytes = decodeRunLength(bytes, budget && budget.maxStream); streamTotal += bytes.length; accountDecodedBytes(budget, bytes.length, streamTotal);
      } else if (f) throw new EngineError('PDF stream filter ' + f + ' is not supported by engine v0.2.3.', 'PDF_FILTER_UNSUPPORTED');
    }
    return bytes;
  }
  function decodePdfString(bytes) {
    const hasBom = bytes.length >= 2 && bytes[0] === 0xFE && bytes[1] === 0xFF;
    const evenBytesLookUtf16 = bytes.length >= 2 && bytes.length % 2 === 0 && bytes.filter((b, i) => i % 2 === 0).every(b => b === 0 || b >= 0xF0) && bytes.some((b, i) => i % 2 === 0 && (b === 0 || b >= 0xF0));
    const utf16Like = hasBom || evenBytesLookUtf16;
    if (utf16Like) {
      let out = '';
      const start = hasBom ? 2 : 0;
      for (let i = start; i + 1 < bytes.length; i += 2) out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
      // Our Type0 writer stores shaped Arabic glyphs in visual order. Restore
      // logical order for the engine's own text extraction result.
      if (/[\uFB50-\uFDFF\uFE70-\uFEFF]/.test(out)) {
        out = out.normalize ? out.normalize('NFKC') : out;
        const tokens = out.split(/(\s+)/);
        out = tokens.reverse().map(token => {
          if (!/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/u.test(token)) return token;
          const clusters=[];
          for (const ch of token) {
            if (/[\u064B-\u065F\u0670\u06D6-\u06ED]/u.test(ch) && clusters.length) clusters[clusters.length-1]+=ch;
            else clusters.push(ch);
          }
          return clusters.reverse().join('');
        }).join('');
      }
      return out;
    }
    try { return new TextDecoder('windows-1252').decode(bytes); }
    catch (_) { return latin1(bytes); }
  }
  function extractTextOperators(text) {
    const actualTextMatches = [...String(text).matchAll(/\/ActualText\s*<FEFF([0-9A-Fa-f]+)>/g)];
    if (actualTextMatches.length) {
      return actualTextMatches.map(match => {
        const hex = match[1];
        const bytes = new Uint8Array(hex.length / 2);
        for (let i=0;i<bytes.length;i++) bytes[i] = parseInt(hex.slice(i*2,i*2+2),16);
        return decodePdfString(Uint8Array.from([0xFE,0xFF,...bytes]));
      }).join('\n');
    }
    const parser = new ValueParser(text, 0);
    const stack = [];
    let out = '';
    let inText = false;
    let guard = 0;
    while (parser.pos < text.length && guard++ < 2000000) {
      parser.skip();
      if (parser.pos >= text.length) break;
      const before = parser.pos;
      let token;
      try { token = parser.readValue(); } catch (_) { parser.pos = before + 1; continue; }
      if (parser.pos <= before) { parser.pos = before + 1; continue; }
      if (token instanceof PDFWord) {
        const op = token.value;
        if (op === 'BT') { inText = true; stack.length = 0; }
        else if (op === 'ET') { inText = false; if (out && !out.endsWith('\n')) out += '\n'; stack.length = 0; }
        else if (inText && op === 'Tj') {
          const value = stack.pop(); if (value instanceof PDFString) out += decodePdfString(value.bytes);
        } else if (inText && op === 'TJ') {
          const value = stack.pop(); if (Array.isArray(value)) for (const part of value) if (part instanceof PDFString) out += decodePdfString(part.bytes);
        } else if (inText && (op === "'" || op === '"')) {
          const value = stack.pop(); if (value instanceof PDFString) out += '\n' + decodePdfString(value.bytes);
        } else if (inText && (op === 'T*' || op === 'Td' || op === 'TD')) {
          if (out && !out.endsWith('\n')) out += '\n';
          if (op !== 'T*') stack.length = 0;
        } else if (stack.length > 80) stack.splice(0, stack.length - 40);
      } else stack.push(token);
    }
    return out;
  }

  function cloneValue(value, remap) {
    if (value instanceof PDFRef) {
      const mapped = remap.get(value.id);
      if (mapped === undefined) throw new EngineError('A PDF object reference points to a compressed or missing object (' + value.id + ').', 'PDF_OBJECT_STREAM_UNSUPPORTED');
      return new PDFRef(mapped, 0);
    }
    if (value instanceof PDFName) return new PDFName(value.value);
    if (value instanceof PDFString) return new PDFString(value.bytes.slice());
    if (value instanceof PDFWord) return new PDFWord(value.value);
    if (Array.isArray(value)) return value.map(v => cloneValue(v, remap));
    if (value instanceof PDFDict) { const d = new PDFDict(); for (const [k, v] of value.entries()) d.set(k, cloneValue(v, remap)); return d; }
    if (value instanceof PDFStream) return new PDFStream(cloneValue(value.dict, remap), value.bytes.slice());
    return value;
  }
  function setStreamLength(value) {
    if (value instanceof PDFStream) value.dict.set('Length', value.bytes.length);
    return value;
  }
  function serializeName(name) { return '/' + String(name).replace(/[^\x21-\x7E]|[()<>\[\]{}\/%#]/g, ch => '#' + ch.charCodeAt(0).toString(16).padStart(2, '0')); }
  function serializeString(value) { let hex = ''; for (const b of value.bytes) hex += b.toString(16).padStart(2, '0'); return '<' + hex + '>'; }
  function serializeValue(value) {
    if (value === null) return 'null';
    if (value instanceof PDFName) return serializeName(value.value);
    if (value instanceof PDFRef) return value.id + ' ' + value.gen + ' R';
    if (value instanceof PDFString) return serializeString(value);
    if (value instanceof PDFWord) return value.value;
    if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '0';
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    if (Array.isArray(value)) return '[' + value.map(serializeValue).join(' ') + ']';
    if (value instanceof PDFDict) {
      const parts = [];
      for (const [k, v] of value.entries()) parts.push(serializeName(k) + ' ' + serializeValue(v));
      return '<< ' + parts.join(' ') + ' >>';
    }
    throw new EngineError('Cannot serialize an unsupported PDF value.', 'PDF_SERIALIZE_VALUE');
  }
  function writePdf(objects, trailer, version) {
    let maxId = 0; for (const id of objects.keys()) if (id > maxId) maxId = id;
    const chunks = [latin1Bytes('%PDF-' + (version || '1.7') + '\n%\xE2\xE3\xCF\xD3\n')];
    const offsets = new Array(maxId + 1).fill(0);
    let offset = chunks[0].length;
    for (let id = 1; id <= maxId; id++) {
      const obj = objects.get(id);
      if (!obj) continue;
      offsets[id] = offset;
      const head = latin1Bytes(id + ' ' + (obj.gen || 0) + ' obj\n');
      chunks.push(head); offset += head.length;
      let body;
      if (obj.value instanceof PDFStream) {
        setStreamLength(obj.value);
        const dictBytes = latin1Bytes(serializeValue(obj.value.dict) + '\nstream\n');
        const tail = latin1Bytes('\nendstream\nendobj\n');
        chunks.push(dictBytes, obj.value.bytes, tail);
        offset += dictBytes.length + obj.value.bytes.length + tail.length;
      } else {
        body = latin1Bytes(serializeValue(obj.value) + '\nendobj\n');
        chunks.push(body); offset += body.length;
      }
    }
    const xrefOffset = offset;
    let xref = 'xref\n0 ' + (maxId + 1) + '\n0000000000 65535 f \n';
    for (let id = 1; id <= maxId; id++) {
      const obj = objects.get(id);
      if (!obj) xref += '0000000000 00000 f \n';
      else xref += String(offsets[id]).padStart(10, '0') + ' ' + String(obj.gen || 0).padStart(5, '0') + ' n \n';
    }
    const trailerDict = new PDFDict();
    trailerDict.set('Size', maxId + 1);
    trailerDict.set('Root', trailer.Root);
    if (trailer.Info) trailerDict.set('Info', trailer.Info);
    xref += 'trailer\n' + serializeValue(trailerDict) + '\nstartxref\n' + xrefOffset + '\n%%EOF\n';
    chunks.push(latin1Bytes(xref));
    return concatBytes(chunks);
  }

  function remapObjects(parser, nextId) {
    const remap = new Map();
    let id = nextId || 1;
    for (const oldId of parser.objects.keys()) remap.set(oldId, id++);
    const objects = new Map();
    for (const [oldId, object] of parser.objects.entries()) {
      const newId = remap.get(oldId);
      objects.set(newId, { id: newId, gen: 0, value: cloneValue(object.value, remap) });
    }
    return { objects, remap, nextId: id };
  }
  function collectValueRefs(value, refs, depth) {
    if ((depth || 0) > 200) throw new EngineError('The PDF object graph is too deeply nested to rewrite safely.', 'PDF_OBJECT_GRAPH_DEPTH');
    if (value instanceof PDFRef) { refs.push(value.id); return; }
    if (value instanceof PDFStream) { collectValueRefs(value.dict, refs, (depth||0)+1); return; }
    if (value instanceof PDFDict) { for (const [, child] of value.entries()) collectValueRefs(child, refs, (depth||0)+1); return; }
    if (Array.isArray(value)) for (const child of value) collectValueRefs(child, refs, (depth||0)+1);
  }
  function pruneUnreachableObjects(objects, rootRefs) {
    const keep = new Set(), queue = [];
    for (const ref of rootRefs || []) if (ref instanceof PDFRef) queue.push(ref.id);
    while (queue.length) {
      const id = queue.pop();
      if (keep.has(id)) continue;
      const object = objects.get(id);
      if (!object) continue;
      keep.add(id);
      const refs=[]; collectValueRefs(object.value, refs, 0);
      for (const refId of refs) if (!keep.has(refId)) queue.push(refId);
      if (keep.size > 250000) throw new EngineError('The rewritten PDF object graph exceeds the safety limit.', 'PDF_OBJECT_GRAPH_LIMIT');
    }
    const pruned = new Map();
    for (const [id, object] of objects.entries()) if (keep.has(id)) pruned.set(id, object);
    return pruned;
  }
  function setCatalogPages(objects, catalogRef, pagesRef) {
    const catalogObject = objects.get(catalogRef.id);
    if (!catalogObject || !(catalogObject.value instanceof PDFDict)) throw new EngineError('The PDF catalog cannot be updated safely.', 'PDF_CATALOG_INVALID');
    catalogObject.value.set('Pages', pagesRef);
    return catalogRef;
  }
  function stripPageLinkedCatalogFeatures(objects, catalogRef) {
    const catalogObject = objects.get(catalogRef.id);
    if (!catalogObject || !(catalogObject.value instanceof PDFDict)) throw new EngineError('The PDF catalog cannot be sanitized safely.', 'PDF_CATALOG_INVALID');
    // These catalog entries can retain references to pages that were removed,
    // or carry page-bound forms, destinations, scripts, attachments or metadata.
    // They are intentionally dropped from page-subset outputs until the engine
    // can rewrite each feature's internal references correctly.
    for (const key of ['Outlines','OpenAction','AA','Threads','PageLabels','Dests','Names','StructTreeRoot','AcroForm','Perms','Metadata','PieceInfo','Collection','AF']) catalogObject.value.delete(key);
    return catalogRef;
  }

  const UNSAFE_PDF_KEYS = new Set([
    'A','AA','OpenAction','JS','JavaScript','Launch','RichMedia','EmbeddedFiles','EF','AF','XFA',
    'SubmitForm','ImportData','GoToR','GoToE','Rendition','Sound','Movie','3DD','Next'
  ]);
  const UNSAFE_ACTION_TYPES = new Set(['JavaScript','Launch','SubmitForm','ImportData','GoToR','GoToE','Rendition','Sound','Movie','Hide','ResetForm','Named']);
  const UNSAFE_ANNOTATION_TYPES = new Set(['FileAttachment','RichMedia','3D','Movie','Sound','Screen']);
  function sanitizePdfValue(value, depth) {
    if ((depth || 0) > 200) throw new EngineError('The PDF object graph is too deeply nested to sanitize safely.', 'PDF_SANITIZE_DEPTH');
    if (value instanceof PDFStream) { sanitizePdfValue(value.dict, (depth || 0) + 1); return value; }
    if (value instanceof PDFDict) {
      const subtype = dictGetName(value, 'Subtype');
      if (subtype && UNSAFE_ANNOTATION_TYPES.has(subtype)) return null;
      const actionType = dictGetName(value, 'S');
      if (actionType && UNSAFE_ACTION_TYPES.has(actionType)) return null;
      for (const key of UNSAFE_PDF_KEYS) value.delete(key);
      for (const [key, child] of Array.from(value.entries())) {
        const clean = sanitizePdfValue(child, (depth || 0) + 1);
        if (clean === null) value.delete(key); else value.set(key, clean);
      }
      return value;
    }
    if (Array.isArray(value)) {
      const clean = [];
      for (const child of value) { const item = sanitizePdfValue(child, (depth || 0) + 1); if (item !== null) clean.push(item); }
      return clean;
    }
    return value;
  }
  function sanitizeGeneratedDocument(objects, catalogRef) {
    for (const object of objects.values()) object.value = sanitizePdfValue(object.value, 0);
    stripPageLinkedCatalogFeatures(objects, catalogRef);
    return objects;
  }
  function clonePreservingRefs(value, depth) {
    if ((depth || 0) > 200) throw new EngineError('A page resource dictionary is too deeply nested.', 'PDF_RESOURCE_DEPTH');
    if (value instanceof PDFRef) return value;
    if (value instanceof PDFName) return new PDFName(value.value);
    if (value instanceof PDFString) return new PDFString(value.bytes.slice());
    if (value instanceof PDFWord) return new PDFWord(value.value);
    if (value instanceof PDFStream) return new PDFStream(clonePreservingRefs(value.dict, (depth || 0) + 1), value.bytes.slice());
    if (Array.isArray(value)) return value.map(item => clonePreservingRefs(item, (depth || 0) + 1));
    if (value instanceof PDFDict) { const copy = new PDFDict(); for (const [key, item] of value.entries()) copy.set(key, clonePreservingRefs(item, (depth || 0) + 1)); return copy; }
    return value;
  }
  function collectContentResourceUsage(text) {
    const parser = new ValueParser(text, 0);
    const operands = [];
    const usage = new Map([
      ['Font', new Set()], ['XObject', new Set()], ['ExtGState', new Set()], ['ColorSpace', new Set()],
      ['Pattern', new Set()], ['Properties', new Set()], ['Shading', new Set()]
    ]);
    const operators = { Tf:'Font', Do:'XObject', gs:'ExtGState', CS:'ColorSpace', cs:'ColorSpace', SCN:'Pattern', scn:'Pattern', sh:'Shading', BDC:'Properties', DP:'Properties' };
    let guard = 0;
    while (parser.pos < text.length && guard++ < 2000000) {
      parser.skip(); if (parser.pos >= text.length) break;
      const before = parser.pos;
      if (text.slice(parser.pos, parser.pos + 2) === 'BI' && (parser.pos + 2 === text.length || isDelimiter(text.charCodeAt(parser.pos + 2)))) {
        // Inline images can carry named color-space references in their inline dictionary.
        // Fail closed rather than incorrectly stripping a resource used by an inline image.
        return null;
      }
      let token;
      try { token = parser.readValue(); } catch (error) { throw new EngineError('A page content stream could not be analyzed for shared resources.', 'PDF_PAGE_CONTENT_ANALYSIS'); }
      if (parser.pos <= before) throw new EngineError('A page content stream contains an invalid token.', 'PDF_PAGE_CONTENT_ANALYSIS');
      if (token instanceof PDFWord) {
        const category = operators[token.value];
        if (category) {
          for (let i = operands.length - 1; i >= 0; i--) {
            if (operands[i] instanceof PDFName) { usage.get(category).add(operands[i].value); break; }
          }
        }
        operands.length = 0;
      } else operands.push(token);
      if (operands.length > 1000) operands.splice(0, operands.length - 100);
    }
    if (guard >= 2000000) throw new EngineError('A page content stream exceeds the resource-analysis token limit.', 'PDF_PAGE_CONTENT_LIMIT');
    return usage;
  }
  // /Contents may be a single stream, a direct array of stream references,
  // or an indirect reference to such an array. Never silently drop malformed
  // entries: resource pruning depends on seeing all content operators.
  function resolvePageStreams(doc, page) {
    const raw = page.dict.get('Contents');
    if (raw == null) return [];
    const value = raw instanceof PDFRef ? doc.getObject(raw) : raw;
    if (value instanceof PDFStream) return [value];
    if (!Array.isArray(value)) throw new EngineError('A PDF page has an invalid Contents entry.', 'PDF_PAGE_CONTENTS_INVALID');
    return value.map(ref => {
      if (!(ref instanceof PDFRef)) throw new EngineError('A PDF page Contents array contains an invalid stream reference.', 'PDF_PAGE_CONTENTS_INVALID');
      const stream = doc.getObject(ref);
      if (!(stream instanceof PDFStream)) throw new EngineError('A PDF page Contents array contains a non-stream object.', 'PDF_PAGE_CONTENTS_INVALID');
      return stream;
    });
  }
  async function pruneSelectedPageResources(doc, page, pageObject, objects) {
    const parts = [];
    const budget = { total: 0, maxTotal: doc.decodeBudget.maxTotal, maxStream: doc.decodeBudget.maxStream };
    for (const stream of resolvePageStreams(doc, page)) {
      parts.push(latin1(await decodeStream(stream, budget)));
    }
    const contentText = parts.join('\n');
    const usage = collectContentResourceUsage(contentText);
    if (!usage) throw new EngineError('This page uses inline images whose resource references cannot yet be safely pruned. The page selection was stopped to avoid retaining hidden page resources.', 'PDF_PAGE_RESOURCE_ANALYSIS_UNSUPPORTED');
    let resourceValue = pageObject.value.get('Resources');
    if (resourceValue instanceof PDFRef) {
      const resourceObject = objects.get(resourceValue.id);
      if (!resourceObject || !(resourceObject.value instanceof PDFDict)) throw new EngineError('The selected page resource dictionary is missing or invalid.', 'PDF_PAGE_RESOURCES_INVALID');
      resourceValue = resourceObject.value;
    }
    if (!(resourceValue instanceof PDFDict)) return;
    const pageResources = clonePreservingRefs(resourceValue);
    const categories = ['Font','XObject','ExtGState','ColorSpace','Pattern','Properties','Shading'];
    for (const category of categories) {
      const value = pageResources.get(category);
      if (value === undefined) continue;
      let categoryDict = value;
      if (value instanceof PDFRef) {
        const object = objects.get(value.id);
        if (!object || !(object.value instanceof PDFDict)) throw new EngineError('A page resource category is missing or invalid.', 'PDF_PAGE_RESOURCES_INVALID');
        categoryDict = object.value;
      }
      if (!(categoryDict instanceof PDFDict)) continue;
      const used = usage.get(category);
      const filtered = new PDFDict();
      for (const [name, item] of categoryDict.entries()) if (used.has(name)) filtered.set(name, clonePreservingRefs(item));
      const resourceId = maxObjectId(objects) + 1;
      objects.set(resourceId, { id: resourceId, gen: 0, value: filtered });
      pageResources.set(category, new PDFRef(resourceId, 0));
    }
    // ProcSet is harmless, but unknown categories are not retained in a subset output.
    for (const [key] of Array.from(pageResources.entries())) if (!categories.includes(key) && key !== 'ProcSet') pageResources.delete(key);
    pageObject.value.set('Resources', pageResources);
  }

  function getCatalogAndPages(parser) {
    const rootRef = parser.trailer.get('Root');
    const catalog = parser.getObject(rootRef);
    const pagesRef = catalog.get('Pages');
    const pagesDict = parser.getObject(pagesRef);
    return { rootRef, catalog, pagesRef, pagesDict };
  }
  function maxObjectId(objects) { let max = 0; for (const id of objects.keys()) if (id > max) max = id; return max; }
  function newCatalog(objects, pagesRef) {
    const catalogId = maxObjectId(objects) + 1;
    objects.set(catalogId, { id: catalogId, gen: 0, value: new PDFDict([['Type', new PDFName('Catalog')], ['Pages', pagesRef]]) });
    return new PDFRef(catalogId, 0);
  }
  function newPagesRoot(objects, kids, count) {
    const id = maxObjectId(objects) + 1;
    objects.set(id, { id, gen: 0, value: new PDFDict([['Type', new PDFName('Pages')], ['Kids', kids], ['Count', count]]) });
    return new PDFRef(id, 0);
  }
  function inheritedValue(parser, page, key) {
    if (page.dict.has(key)) return page.dict.get(key);
    for (let i = page.ancestors.length - 1; i >= 0; i--) {
      const dict = parser.getObject(page.ancestors[i]);
      if (dict instanceof PDFDict && dict.has(key)) return dict.get(key);
    }
    return undefined;
  }

  async function parse(input, options) {
    const opts = options || {};
    const maxBytes = Number.isSafeInteger(opts.maxBytes) && opts.maxBytes > 0 ? opts.maxBytes : 100 * 1024 * 1024;
    let bytes = input;
    if (input && typeof input.arrayBuffer === 'function' && Number.isFinite(input.size) && input.size > maxBytes) {
      throw new EngineError('The PDF exceeds the configured file-size safety limit.', 'PDF_FILE_TOO_LARGE');
    }
    if (input instanceof ArrayBuffer) bytes = new Uint8Array(input);
    else if (ArrayBuffer.isView(input) && !(input instanceof Uint8Array)) bytes = new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    else if (!(input instanceof Uint8Array) && input && typeof input.arrayBuffer === 'function') bytes = new Uint8Array(await input.arrayBuffer());
    if (!(bytes instanceof Uint8Array)) throw new EngineError('Provide a PDF File, Blob, ArrayBuffer or Uint8Array.', 'PDF_INPUT_TYPE');
    if (bytes.byteLength > maxBytes) throw new EngineError('The PDF exceeds the configured file-size safety limit.', 'PDF_FILE_TOO_LARGE');
    return new PDFParser(bytes, opts).parse();
  }
  async function inspect(input) { const doc = await parse(input); return doc.inspect(); }
  async function extractText(input, options) { const doc = await parse(input); return doc.extractText(options); }

  const ARABIC_FORMS = {"1649":{"isolated":64336,"final":64337},"1659":{"isolated":64338,"final":64339,"initial":64340,"medial":64341},"1662":{"isolated":64342,"final":64343,"initial":64344,"medial":64345},"1664":{"isolated":64346,"final":64347,"initial":64348,"medial":64349},"1658":{"isolated":64350,"final":64351,"initial":64352,"medial":64353},"1663":{"isolated":64354,"final":64355,"initial":64356,"medial":64357},"1657":{"isolated":64358,"final":64359,"initial":64360,"medial":64361},"1700":{"isolated":64362,"final":64363,"initial":64364,"medial":64365},"1702":{"isolated":64366,"final":64367,"initial":64368,"medial":64369},"1668":{"isolated":64370,"final":64371,"initial":64372,"medial":64373},"1667":{"isolated":64374,"final":64375,"initial":64376,"medial":64377},"1670":{"isolated":64378,"final":64379,"initial":64380,"medial":64381},"1671":{"isolated":64382,"final":64383,"initial":64384,"medial":64385},"1677":{"isolated":64386,"final":64387},"1676":{"isolated":64388,"final":64389},"1678":{"isolated":64390,"final":64391},"1672":{"isolated":64392,"final":64393},"1688":{"isolated":64394,"final":64395},"1681":{"isolated":64396,"final":64397},"1705":{"isolated":64398,"final":64399,"initial":64400,"medial":64401},"1711":{"isolated":64402,"final":64403,"initial":64404,"medial":64405},"1715":{"isolated":64406,"final":64407,"initial":64408,"medial":64409},"1713":{"isolated":64410,"final":64411,"initial":64412,"medial":64413},"1722":{"isolated":64414,"final":64415},"1723":{"isolated":64416,"final":64417,"initial":64418,"medial":64419},"1728":{"isolated":64420,"final":64421},"1729":{"isolated":64422,"final":64423,"initial":64424,"medial":64425},"1726":{"isolated":64426,"final":64427,"initial":64428,"medial":64429},"1746":{"isolated":64430,"final":64431},"1747":{"isolated":64432,"final":64433},"1709":{"isolated":64467,"final":64468,"initial":64469,"medial":64470},"1735":{"isolated":64471,"final":64472},"1734":{"isolated":64473,"final":64474},"1736":{"isolated":64475,"final":64476},"1655":{"isolated":64477},"1739":{"isolated":64478,"final":64479},"1733":{"isolated":64480,"final":64481},"1737":{"isolated":64482,"final":64483},"1744":{"isolated":64484,"final":64485,"initial":64486,"medial":64487},"1609":{"initial":64488,"medial":64489,"isolated":65263,"final":65264},"1740":{"isolated":64508,"final":64509,"initial":64510,"medial":64511},"1569":{"isolated":65152},"1570":{"isolated":65153,"final":65154},"1571":{"isolated":65155,"final":65156},"1572":{"isolated":65157,"final":65158},"1573":{"isolated":65159,"final":65160},"1574":{"isolated":65161,"final":65162,"initial":65163,"medial":65164},"1575":{"isolated":65165,"final":65166},"1576":{"isolated":65167,"final":65168,"initial":65169,"medial":65170},"1577":{"isolated":65171,"final":65172},"1578":{"isolated":65173,"final":65174,"initial":65175,"medial":65176},"1579":{"isolated":65177,"final":65178,"initial":65179,"medial":65180},"1580":{"isolated":65181,"final":65182,"initial":65183,"medial":65184},"1581":{"isolated":65185,"final":65186,"initial":65187,"medial":65188},"1582":{"isolated":65189,"final":65190,"initial":65191,"medial":65192},"1583":{"isolated":65193,"final":65194},"1584":{"isolated":65195,"final":65196},"1585":{"isolated":65197,"final":65198},"1586":{"isolated":65199,"final":65200},"1587":{"isolated":65201,"final":65202,"initial":65203,"medial":65204},"1588":{"isolated":65205,"final":65206,"initial":65207,"medial":65208},"1589":{"isolated":65209,"final":65210,"initial":65211,"medial":65212},"1590":{"isolated":65213,"final":65214,"initial":65215,"medial":65216},"1591":{"isolated":65217,"final":65218,"initial":65219,"medial":65220},"1592":{"isolated":65221,"final":65222,"initial":65223,"medial":65224},"1593":{"isolated":65225,"final":65226,"initial":65227,"medial":65228},"1594":{"isolated":65229,"final":65230,"initial":65231,"medial":65232},"1601":{"isolated":65233,"final":65234,"initial":65235,"medial":65236},"1602":{"isolated":65237,"final":65238,"initial":65239,"medial":65240},"1603":{"isolated":65241,"final":65242,"initial":65243,"medial":65244},"1604":{"isolated":65245,"final":65246,"initial":65247,"medial":65248},"1605":{"isolated":65249,"final":65250,"initial":65251,"medial":65252},"1606":{"isolated":65253,"final":65254,"initial":65255,"medial":65256},"1607":{"isolated":65257,"final":65258,"initial":65259,"medial":65260},"1608":{"isolated":65261,"final":65262},"1610":{"isolated":65265,"final":65266,"initial":65267,"medial":65268}};
  const ARABIC_PRESENTATION_TO_BASE = (() => {
    const reverse = Object.create(null);
    for (const [base, forms] of Object.entries(ARABIC_FORMS)) for (const cp of Object.values(forms)) reverse[cp] = Number(base);
    return reverse;
  })();
  function shapeArabicVisual(text) {
    const chars = Array.from(String(text));
    const cps = chars.map(ch => ch.codePointAt(0));
    const isMark = cp => /[\u064B-\u065F\u0670\u06D6-\u06ED]/u.test(String.fromCodePoint(cp));
    const formsFor = cp => ARABIC_FORMS[String(cp)] || null;
    const prevLetter = i => { for (let j=i-1;j>=0;j--) { if (isMark(cps[j])) continue; return j; } return -1; };
    const nextLetter = i => { for (let j=i+1;j<cps.length;j++) { if (isMark(cps[j])) continue; return j; } return -1; };
    const shaped = cps.map((cp, i) => {
      const f = formsFor(cp); if (!f) return cp;
      const pi = prevLetter(i), ni = nextLetter(i);
      const pf = pi >= 0 ? formsFor(cps[pi]) : null;
      const nf = ni >= 0 ? formsFor(cps[ni]) : null;
      const joinsPrev = !!(pf && (pf.initial || pf.medial) && (f.final || f.medial));
      const joinsNext = !!(nf && (f.initial || f.medial) && (nf.final || nf.medial));
      if (joinsPrev && joinsNext && f.medial) return f.medial;
      if (joinsPrev && f.final) return f.final;
      if (joinsNext && f.initial) return f.initial;
      return f.isolated || cp;
    });
    // Use a simple RTL paragraph model: reverse token order, reverse Arabic
    // grapheme clusters within Arabic tokens, and leave LTR tokens untouched.
    // This covers common single-line Arabic/Urdu labels, not the full Unicode
    // Bidirectional Algorithm for complex mixed-direction paragraphs.
    const hasArabic = cps.some(cp => /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u.test(String.fromCodePoint(cp)));
    if (!hasArabic) return chars.join('');
    const tokens = shaped.map(cp => String.fromCodePoint(cp)).join('').split(/(\s+)/);
    return tokens.reverse().map(token => {
      if (!/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u.test(token)) return token;
      const clusters=[];
      for (const ch of token) {
        const cp=ch.codePointAt(0);
        if (isMark(cp) && clusters.length) clusters[clusters.length-1] += ch;
        else clusters.push(ch);
      }
      return clusters.reverse().join('');
    }).join('');
  }
  function parseTrueTypeFont(input) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    if (bytes.byteLength > 20 * 1024 * 1024) throw new EngineError('The embedded TrueType font exceeds the 20 MB safety limit.', 'PDF_FONT_TOO_LARGE');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const u16 = o => view.getUint16(o, false), i16 = o => view.getInt16(o, false), u32 = o => view.getUint32(o, false);
    if (bytes.length < 128 || u32(0) !== 0x00010000) throw new EngineError('The embedded font must be a TrueType sfnt font.', 'PDF_FONT_FORMAT');
    const numTables = u16(4), tables = Object.create(null);
    for (let i=0;i<numTables;i++) {
      const p=12+i*16, tag=String.fromCharCode(bytes[p],bytes[p+1],bytes[p+2],bytes[p+3]);
      const offset=u32(p+8), length=u32(p+12);
      if (offset+length>bytes.length) throw new EngineError('The embedded font has an invalid table directory.', 'PDF_FONT_TABLE');
      tables[tag]={offset,length};
    }
    for (const tag of ['head','hhea','maxp','hmtx','cmap']) if (!tables[tag]) throw new EngineError('The embedded font is missing its '+tag+' table.', 'PDF_FONT_TABLE');
    const head=tables.head.offset, hhea=tables.hhea.offset, maxp=tables.maxp.offset;
    const unitsPerEm=u16(head+18), numGlyphs=u16(maxp+4), numMetrics=u16(hhea+34), ascent=i16(hhea+4), descent=i16(hhea+6);
    const bbox=[i16(head+36),i16(head+38),i16(head+40),i16(head+42)].map(v=>Math.round(v*1000/unitsPerEm));
    const hmtx=tables.hmtx.offset, advances=[]; let last=0;
    for (let i=0;i<numMetrics;i++) { last=u16(hmtx+i*4); advances.push(last); }
    for (let i=numMetrics;i<numGlyphs;i++) advances.push(last);
    const cmapOffset=tables.cmap.offset, cmapCount=u16(cmapOffset+2); let cmap12=null,cmap4=null;
    for (let i=0;i<cmapCount;i++) {
      const p=cmapOffset+4+i*8, platform=u16(p), encoding=u16(p+2), off=cmapOffset+u32(p+4), format=u16(off);
      if (format===12 && (platform===3 || platform===0)) cmap12=off;
      if (format===4 && (platform===3 || platform===0) && !cmap4) cmap4=off;
    }
    function glyphIndex(cp) {
      if (cmap12 && cp<=0x10FFFF) {
        const groups=u32(cmap12+12); let lo=0,hi=groups-1;
        while(lo<=hi){const mid=(lo+hi)>>1,p=cmap12+16+mid*12,start=u32(p),end=u32(p+4);if(cp<start)hi=mid-1;else if(cp>end)lo=mid+1;else return u32(p+8)+(cp-start);}
      }
      if (cmap4 && cp<=0xFFFF) {
        const segCount=u16(cmap4+6)/2, endBase=cmap4+14, startBase=endBase+segCount*2+2, deltaBase=startBase+segCount*2, rangeBase=deltaBase+segCount*2;
        for(let i=0;i<segCount;i++){
          const end=u16(endBase+i*2),start=u16(startBase+i*2); if(cp<start||cp>end)continue;
          const delta=i16(deltaBase+i*2),range=u16(rangeBase+i*2);
          if(range===0)return (cp+delta)&0xFFFF;
          const address=rangeBase+i*2+range+(cp-start)*2;
          if(address+2>bytes.length)return 0;
          const gid=u16(address); return gid ? (gid+delta)&0xFFFF : 0;
        }
      }
      return 0;
    }
    return {bytes,unitsPerEm,numGlyphs,ascent,descent,bbox,advances,glyphIndex,width(cp){const gid=glyphIndex(cp);return gid<advances.length?Math.round(advances[gid]*1000/unitsPerEm):0;}};
  }
  function utf16beHex(text) {
    let out='';
    for (const ch of String(text)) {
      const cp=ch.codePointAt(0);
      if(cp>0xFFFF) throw new EngineError('This custom font writer currently supports BMP Unicode characters only. Emoji and supplementary-plane characters are not yet supported.', 'PDF_FONT_SUPPLEMENTARY_UNSUPPORTED');
      out += cp.toString(16).padStart(4,'0').toUpperCase();
    }
    return '<'+out+'>';
  }
  function utf16beActualTextHex(text) {
    const value = utf16beHex(text);
    return '<FEFF' + value.slice(1, -1) + '>';
  }
  function makeToUnicodeCMap(codepoints) {
    const entries = codepoints.filter(cp=>cp!==0xFEFF).map(cp=>{
      const base=ARABIC_PRESENTATION_TO_BASE[cp] || cp;
      return '<'+cp.toString(16).padStart(4,'0').toUpperCase()+'> <'+base.toString(16).padStart(4,'0').toUpperCase()+'>';
    });
    const chunks=[];
    for(let i=0;i<entries.length;i+=100) chunks.push(entries.slice(i,i+100));
    let body='';
    for(const chunk of chunks) body+=chunk.length+' beginbfchar\n'+chunk.join('\n')+'\nendbfchar\n';
    const cmap='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /WordToPDF-UTF16 def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'+body+'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n';
    return latin1Bytes(cmap);
  }
  function createUnicodeTextPdf(text, fontBytes, options) {
    const opts=options||{}, font=parseTrueTypeFont(fontBytes);
    const pageWidth=Number(opts.width)>100?Number(opts.width):612;
    const pageHeight=Number(opts.height)>100?Number(opts.height):792;
    const fontSize=Math.max(7,Math.min(24,Number(opts.fontSize)||11));
    const margin=Math.max(24,Math.min(100,Number(opts.margin)||50));
    const sourceLines=String(text==null?'':text).replace(/\r\n?/g,'\n').split('\n');
    const maxChars=Math.max(30,Math.floor((pageWidth-margin*2)/(fontSize*.55)));
    const lines=[];
    for(const source of sourceLines){
      if(!source){lines.push('');continue;}
      let line='';
      for(const word of source.split(/\s+/)){
        const candidate=line?line+' '+word:word;
        if(Array.from(candidate).length>maxChars && line){lines.push(line);line=word;}else line=candidate;
      }
      lines.push(line);
    }
    const leading=fontSize*1.5, maxLines=Math.max(1,Math.floor((pageHeight-margin*2)/leading));
    const pages=[];for(let i=0;i<lines.length;i+=maxLines)pages.push(lines.slice(i,i+maxLines));if(!pages.length)pages.push(['']);
    const shapedLines=pages.map(pg=>pg.map(shapeArabicVisual));
    const used=new Set();
    for(const line of lines)for(const ch of line)used.add(ch.codePointAt(0));
    for(const pg of shapedLines)for(const line of pg)for(const ch of line)used.add(ch.codePointAt(0));
    const codepoints=[...used].sort((a,b)=>a-b);
    for(const cp of codepoints){if(cp===0xFEFF)continue;if(cp>0xFFFF)throw new EngineError('Supplementary Unicode characters are not supported by this font writer yet.','PDF_FONT_SUPPLEMENTARY_UNSUPPORTED');if(!font.glyphIndex(cp))throw new EngineError('The selected font does not contain glyph U+'+cp.toString(16).toUpperCase()+'. Choose a font with the required language coverage.','PDF_FONT_GLYPH_MISSING');}
    const objects=new Map(); let id=1;
    const catalogId=id++, pagesRootId=id++;
    const pageIds=pages.map(()=>id++), contentIds=pages.map(()=>id++);
    const fontFileId=id++, descriptorId=id++, cidMapId=id++, cidFontId=id++, toUnicodeId=id++, type0Id=id++;
    objects.set(catalogId,{id:catalogId,gen:0,value:new PDFDict([['Type',new PDFName('Catalog')],['Pages',new PDFRef(pagesRootId,0)]])});
    objects.set(pagesRootId,{id:pagesRootId,gen:0,value:new PDFDict([['Type',new PDFName('Pages')],['Kids',pageIds.map(x=>new PDFRef(x,0))],['Count',pages.length]])});
    for(let i=0;i<pages.length;i++){
      objects.set(pageIds[i],{id:pageIds[i],gen:0,value:new PDFDict([['Type',new PDFName('Page')],['Parent',new PDFRef(pagesRootId,0)],['MediaBox',[0,0,pageWidth,pageHeight]],['Resources',new PDFDict([['Font',new PDFDict([['F1',new PDFRef(type0Id,0)]])]])],['Contents',new PDFRef(contentIds[i],0)]])});
      let content='BT\n/F1 '+fontSize+' Tf\n'+margin+' '+(pageHeight-margin-fontSize)+' Td\n'+leading+' TL\n';
      for(let j=0;j<pages[i].length;j++){
        if(j)content+='T*\n';
        content+='/Span << /ActualText '+utf16beActualTextHex(pages[i][j])+' >> BDC\n';
        content+=utf16beHex(shapedLines[i][j])+' Tj\nEMC\n';
      }
      content+='ET\n';
      const streamBytes=latin1Bytes(content);
      objects.set(contentIds[i],{id:contentIds[i],gen:0,value:new PDFStream(new PDFDict([['Length',streamBytes.length]]),streamBytes)});
    }
    const cidMap=new Uint8Array(65536*2);
    const widths=[];
    for(const cp of codepoints){
      const gid=font.glyphIndex(cp);cidMap[cp*2]=(gid>>8)&255;cidMap[cp*2+1]=gid&255;
      widths.push(cp,[font.width(cp)]);
    }
    objects.set(fontFileId,{id:fontFileId,gen:0,value:new PDFStream(new PDFDict([['Length',font.bytes.length],['Length1',font.bytes.length]]),font.bytes.slice())});
    objects.set(descriptorId,{id:descriptorId,gen:0,value:new PDFDict([['Type',new PDFName('FontDescriptor')],['FontName',new PDFName('WordToPDFNotoArabic')],['Flags',32],['FontBBox',font.bbox],['ItalicAngle',0],['Ascent',Math.round(font.ascent*1000/font.unitsPerEm)],['Descent',Math.round(font.descent*1000/font.unitsPerEm)],['CapHeight',Math.round(font.ascent*1000/font.unitsPerEm)],['StemV',80],['FontFile2',new PDFRef(fontFileId,0)]])});
    objects.set(cidMapId,{id:cidMapId,gen:0,value:new PDFStream(new PDFDict([['Length',cidMap.length]]),cidMap)});
    objects.set(cidFontId,{id:cidFontId,gen:0,value:new PDFDict([['Type',new PDFName('Font')],['Subtype',new PDFName('CIDFontType2')],['BaseFont',new PDFName('WordToPDFNotoArabic')],['CIDSystemInfo',new PDFDict([['Registry',new PDFString(latin1Bytes('Adobe'))],['Ordering',new PDFString(latin1Bytes('Identity'))],['Supplement',0]])],['FontDescriptor',new PDFRef(descriptorId,0)],['DW',1000],['W',widths],['CIDToGIDMap',new PDFRef(cidMapId,0)]])});
    const toUnicodeBytes=makeToUnicodeCMap(codepoints);
    objects.set(toUnicodeId,{id:toUnicodeId,gen:0,value:new PDFStream(new PDFDict([['Length',toUnicodeBytes.length]]),toUnicodeBytes)});
    objects.set(type0Id,{id:type0Id,gen:0,value:new PDFDict([['Type',new PDFName('Font')],['Subtype',new PDFName('Type0')],['BaseFont',new PDFName('WordToPDFNotoArabic')],['Encoding',new PDFName('Identity-H')],['DescendantFonts',[new PDFRef(cidFontId,0)]],['ToUnicode',new PDFRef(toUnicodeId,0)]])});
    return writePdf(objects,{Root:new PDFRef(catalogId,0)},'1.7');
  }

  function createTextPdf(text, options) {
    const opts = options || {};
    const inputText = String(text == null ? '' : text);
    if (opts.fontBytes) return createUnicodeTextPdf(inputText, opts.fontBytes, opts);
    if (Array.from(inputText).some(ch => ch.codePointAt(0) > 255)) {
      throw new EngineError('This text contains characters outside the built-in WinAnsi font. Supply a licensed embedded TrueType font using the fontBytes option to preserve the text.', 'PDF_FONT_REQUIRED');
    }
    const pageWidth = Number(opts.width) > 100 ? Number(opts.width) : 612;
    const pageHeight = Number(opts.height) > 100 ? Number(opts.height) : 792;
    const fontSize = Math.max(7, Math.min(24, Number(opts.fontSize) || 11));
    const margin = Math.max(24, Math.min(100, Number(opts.margin) || 50));
    const maxChars = Math.max(35, Math.floor((pageWidth - margin * 2) / (fontSize * 0.52)));
    const sourceLines = String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n');
    const lines = [];
    for (const source of sourceLines) {
      if (!source) { lines.push(''); continue; }
      let line = '';
      for (const word of source.split(/\s+/)) {
        const candidate = line ? line + ' ' + word : word;
        if (candidate.length > maxChars && line) { lines.push(line); line = word; }
        else line = candidate;
      }
      lines.push(line);
    }
    const leading = fontSize * 1.45;
    const maxLines = Math.max(1, Math.floor((pageHeight - margin * 2) / leading));
    const pages = [];
    for (let i = 0; i < lines.length; i += maxLines) pages.push(lines.slice(i, i + maxLines));
    if (!pages.length) pages.push(['']);
    const objects = new Map();
    const pageIds = pages.map((_, i) => 3 + i * 2);
    const fontId = 3 + pages.length * 2;
    objects.set(1, { id: 1, gen: 0, value: new PDFDict([['Type', new PDFName('Catalog')], ['Pages', new PDFRef(2, 0)]]) });
    objects.set(2, { id: 2, gen: 0, value: new PDFDict([['Type', new PDFName('Pages')], ['Kids', pageIds.map(id => new PDFRef(id, 0))], ['Count', pages.length]]) });
    pages.forEach((pageLines, index) => {
      const pageId = pageIds[index];
      const contentId = pageId + 1;
      objects.set(pageId, { id: pageId, gen: 0, value: new PDFDict([
        ['Type', new PDFName('Page')], ['Parent', new PDFRef(2, 0)], ['MediaBox', [0, 0, pageWidth, pageHeight]],
        ['Resources', new PDFDict([['Font', new PDFDict([['F1', new PDFRef(fontId, 0)]])]])], ['Contents', new PDFRef(contentId, 0)]
      ]) });
      let stream = 'BT\n/F1 ' + fontSize + ' Tf\n' + margin + ' ' + (pageHeight - margin - fontSize) + ' Td\n' + leading + ' TL\n';
      for (let i = 0; i < pageLines.length; i++) {
        if (i) stream += 'T*\n';
        stream += '(' + escapePdfLiteral(pageLines[i]) + ') Tj\n';
      }
      stream += 'ET\n';
      const streamBytes = latin1Bytes(stream);
      objects.set(contentId, { id: contentId, gen: 0, value: new PDFStream(new PDFDict([['Length', streamBytes.length]]), streamBytes) });
    });
    objects.set(fontId, { id: fontId, gen: 0, value: new PDFDict([['Type', new PDFName('Font')], ['Subtype', new PDFName('Type1')], ['BaseFont', new PDFName('Helvetica')], ['Encoding', new PDFName('WinAnsiEncoding')]]) });
    return writePdf(objects, { Root: new PDFRef(1, 0) }, '1.4');
  }
  function escapePdfLiteral(text) {
    let out = '';
    for (const ch of String(text)) {
      const code = ch.codePointAt(0);
      if (code === 40 || code === 41 || code === 92) out += '\\' + String.fromCharCode(code);
      else if (code < 32 || code > 255) out += '?';
      else if (code < 40 || code > 126) out += '\\' + code.toString(8).padStart(3, '0');
      else out += ch;
    }
    return out;
  }

  async function merge(inputs) {
    if (!Array.isArray(inputs) || inputs.length < 2) throw new EngineError('Choose at least two PDF files to merge.', 'PDF_MERGE_INPUT');
    if (inputs.length > 20) throw new EngineError('Merge up to 20 PDF files at a time.', 'PDF_MERGE_COUNT_LIMIT');
    const totalInputBytes = inputs.reduce((sum, input) => sum + (input && Number.isFinite(input.size) ? input.size : input && input.byteLength || 0), 0);
    if (totalInputBytes > 200 * 1024 * 1024) throw new EngineError('The combined merge inputs exceed the 200 MB safety limit.', 'PDF_MERGE_INPUT_TOO_LARGE');
    const docs = [];
    for (const input of inputs) docs.push(await parse(input));
    const objects = new Map();
    const pagesRoots = [];
    let totalPages = 0;
    let nextId = 1;
    let firstInfo = null;
    let firstCatalogRef = null;
    for (let i = 0; i < docs.length; i++) {
      const doc = docs[i];
      const { pagesRef, rootRef } = getCatalogAndPages(doc);
      const copied = remapObjects(doc, nextId);
      if (i === 0) firstCatalogRef = new PDFRef(copied.remap.get(rootRef.id), 0);
      for (const [id, object] of copied.objects) objects.set(id, object);
      const newPagesRef = new PDFRef(copied.remap.get(pagesRef.id), 0);
      const pagesDict = objects.get(newPagesRef.id).value;
      if (!(pagesDict instanceof PDFDict)) throw new EngineError('A source page tree could not be copied.', 'PDF_MERGE_PAGETREE');
      pagesRoots.push(newPagesRef);
      pagesDict.set('Parent', new PDFRef(0, 0)); // Replaced after the combined root is allocated.
      totalPages += doc.pages.length;
      if (i === 0 && doc.trailer.get('Info') instanceof PDFRef) firstInfo = new PDFRef(copied.remap.get(doc.trailer.get('Info').id), 0);
      nextId = copied.nextId;
    }
    const pagesRootRef = newPagesRoot(objects, pagesRoots, totalPages);
    for (const ref of pagesRoots) objects.get(ref.id).value.set('Parent', pagesRootRef);
    const catalogRef = setCatalogPages(objects, firstCatalogRef, pagesRootRef);
    sanitizeGeneratedDocument(objects, catalogRef);
    const pruned = pruneUnreachableObjects(objects, [catalogRef, firstInfo]);
    return writePdf(pruned, { Root: catalogRef, Info: firstInfo }, '1.7');
  }

  async function selectPagesFromParsed(doc, pageNumbers, preserveOrder = false, blankInsert = null) {
    const wanted = Array.from(new Set((pageNumbers || []).map(Number))).filter(n => Number.isInteger(n) && n >= 1 && n <= doc.pages.length).sort((a, b) => a - b);
    const sequence = preserveOrder ? pageNumbers : wanted;
    if (preserveOrder && (!Array.isArray(sequence) || sequence.length > 200 || sequence.some(n => !Number.isInteger(n) || n < 1 || n > doc.pages.length))) throw new EngineError('Invalid page sequence or more than 200 output pages.', 'PDF_PAGE_SEQUENCE');
    if (!wanted.length) throw new EngineError('Select at least one valid page number.', 'PDF_PAGE_SELECTION');
    const copied = remapObjects(doc, 1);
    const objects = copied.objects;
    const newRootId = maxObjectId(objects) + 1;
    const newRootRef = new PDFRef(newRootId, 0);
    // Reserve the page-tree object before resource pruning allocates IDs.
    // Otherwise the first new resource dictionary and the page tree collide.
    objects.set(newRootId, { id: newRootId, gen: 0, value: new PDFDict([['Type', new PDFName('Pages')], ['Kids', []], ['Count', 0]]) });
    const kids = [];
    const pageRefs = new Map();
    for (const pageNumber of wanted) {
      const page = doc.pages[pageNumber - 1];
      const newPageRef = new PDFRef(copied.remap.get(page.ref.id), 0);
      const pageObject = objects.get(newPageRef.id);
      if (!(pageObject.value instanceof PDFDict)) throw new EngineError('A selected page object is invalid.', 'PDF_PAGE_SELECTION');
      for (const key of INHERITABLE_PAGE_KEYS) {
        if (!pageObject.value.has(key)) {
          const inherited = inheritedValue(doc, page, key);
          if (inherited !== undefined) pageObject.value.set(key, cloneValue(inherited, copied.remap));
        }
      }
      pageObject.value.set('Parent', newRootRef);
      // Remove page-bound interactive objects and rewrite the resource dictionary
      // per retained page so unused shared resources from discarded pages are pruned.
      for (const key of ['Annots','AA','Metadata','PieceInfo','StructParents','PresSteps','B','AF']) pageObject.value.delete(key);
      await pruneSelectedPageResources(doc, page, pageObject, objects);
      pageRefs.set(pageNumber, newPageRef);
    }
    const used = new Set();
    for (const n of sequence) {
      const ref = pageRefs.get(n);
      if (!used.has(n)) { kids.push(ref); used.add(n); continue; }
      const id = maxObjectId(objects) + 1;
      objects.set(id, { id, gen: 0, value: clonePreservingRefs(objects.get(ref.id).value) });
      kids.push(new PDFRef(id, 0));
    }
    if (blankInsert) {
      const reference = objects.get(pageRefs.get(Math.max(1, blankInsert.after)).id).value;
      const blankRefs = [];
      for (let i = 0; i < blankInsert.count; i++) {
        const id = maxObjectId(objects) + 1;
        const dict = new PDFDict([['Type', new PDFName('Page')], ['Parent', newRootRef], ['Resources', new PDFDict([])]]);
        for (const key of ['MediaBox', 'CropBox', 'Rotate', 'UserUnit']) if (reference.has(key)) dict.set(key, clonePreservingRefs(reference.get(key)));
        objects.set(id, {id, gen: 0, value: dict}); blankRefs.push(new PDFRef(id, 0));
      }
      kids.splice(blankInsert.after, 0, ...blankRefs);
    }
    objects.set(newRootId, { id: newRootId, gen: 0, value: new PDFDict([['Type', new PDFName('Pages')], ['Kids', kids], ['Count', kids.length]]) });
    const sourceRoot = doc.trailer.get('Root');
    const catalogRef = setCatalogPages(objects, new PDFRef(copied.remap.get(sourceRoot.id), 0), newRootRef);
    sanitizeGeneratedDocument(objects, catalogRef);
    const info = doc.trailer.get('Info') instanceof PDFRef ? new PDFRef(copied.remap.get(doc.trailer.get('Info').id), 0) : null;
    const pruned = pruneUnreachableObjects(objects, [catalogRef, info]);
    return writePdf(pruned, { Root: catalogRef, Info: info }, '1.7');
  }
  async function selectPages(input, pageNumbers, options) {
    const doc = await parse(input, options);
    return selectPagesFromParsed(doc, pageNumbers);
  }

  async function reorderPages(input, ranges, options) {
    const doc = await parse(input, options), count = doc.pages.length;
    if (typeof ranges !== 'string' || !ranges.trim() || ranges.length > 2000) throw new EngineError('Enter every page number once (up to 2,000 characters).', 'PDF_PAGE_RANGE');
    const sequence = [], seen = new Set();
    for (const part of ranges.split(',')) {
      const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part.trim());
      if (!match) throw new EngineError('Use page numbers or ranges such as 3, 1-2.', 'PDF_PAGE_RANGE');
      const a = Number(match[1]), b = Number(match[2] || match[1]);
      if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 1 || b < a || b > count) throw new EngineError('Page numbers must be between 1 and ' + count + '.', 'PDF_PAGE_RANGE');
      for (let n = a; n <= b; n++) { if (seen.has(n)) throw new EngineError('Enter each page number only once.', 'PDF_PAGE_RANGE'); seen.add(n); sequence.push(n); }
    }
    if (sequence.length !== count) throw new EngineError('Enter every page exactly once. This PDF has ' + count + ' pages.', 'PDF_PAGE_RANGE');
    return selectPagesFromParsed(doc, sequence, true);
  }

  async function insertBlankPages(input, after, count, options) {
    const doc = await parse(input, options), total = doc.pages.length;
    if (!Number.isInteger(after) || after < 0 || after > total) throw new EngineError('Insert-after page must be a whole number from 0 to ' + total + '.', 'PDF_PAGE_INSERT');
    if (!Number.isInteger(count) || count < 1 || count > 20 || total + count > 200) throw new EngineError('Choose 1 to 20 blank pages, up to 200 total pages.', 'PDF_PAGE_INSERT');
    return selectPagesFromParsed(doc, Array.from({length:total}, (_,i)=>i+1), true, {after,count});
  }

  async function duplicatePages(input, ranges, after, options) {
    const doc = await parse(input, options);
    const count = doc.pages.length;
    if (!Number.isInteger(after) || after < 0 || after > count) throw new EngineError('Insert-after page must be a whole number from 0 to ' + count + '.', 'PDF_PAGE_INSERT');
    if (typeof ranges !== 'string' || !ranges.trim() || ranges.length > 2000) throw new EngineError('Enter page numbers or ranges (up to 2,000 characters).', 'PDF_PAGE_RANGE');
    const copies = [];
    for (const part of ranges.split(',')) {
      const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part.trim());
      if (!match) throw new EngineError('Use page numbers or ranges such as 2, 4-5.', 'PDF_PAGE_RANGE');
      const a = Number(match[1]), b = Number(match[2] || match[1]);
      if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 1 || b < a || b > count) throw new EngineError('Page numbers must be between 1 and ' + count + '.', 'PDF_PAGE_RANGE');
      if (count + copies.length + b - a + 1 > 200) throw new EngineError('The result would exceed the 200-page limit.', 'PDF_PAGE_SEQUENCE');
      for (let n = a; n <= b; n++) copies.push(n);
    }
    const original = Array.from({length:count}, (_,i)=>i+1);
    return selectPagesFromParsed(doc, [...original.slice(0, after), ...copies, ...original.slice(after)], true);
  }

  async function split(input, options) {
    const doc = await parse(input, options);
    const opts = options || {};
    const maxOutputs = Math.max(1, Math.min(500, Number(opts.maxOutputs) || 100));
    const maxTotalOutputBytes = Number.isSafeInteger(opts.maxTotalOutputBytes) && opts.maxTotalOutputBytes > 0 ? opts.maxTotalOutputBytes : 200 * 1024 * 1024;
    if (doc.pages.length > maxOutputs) throw new EngineError('This split request exceeds the current ' + maxOutputs + ' output-file safety limit.', 'PDF_SPLIT_LIMIT');
    const outputs = [];
    let totalOutputBytes = 0;
    for (let i = 0; i < doc.pages.length; i++) {
      const bytes = await selectPagesFromParsed(doc, [i + 1]);
      totalOutputBytes += bytes.length;
      if (totalOutputBytes > maxTotalOutputBytes) throw new EngineError('The combined split outputs exceed the configured output-size safety limit.', 'PDF_SPLIT_OUTPUT_TOO_LARGE');
      outputs.push({ pageNumber: i + 1, bytes });
    }
    return outputs;
  }

  async function removePages(input, pageNumbers, options) {
    const doc = await parse(input, options);
    const remove = new Set((pageNumbers || []).map(Number));
    const keep = doc.pages.map((_, i) => i + 1).filter(n => !remove.has(n));
    if (!keep.length) throw new EngineError('You cannot remove every page from a PDF.', 'PDF_REMOVE_ALL_PAGES');
    return selectPagesFromParsed(doc, keep);
  }

  async function rotatePages(input, degrees, pageNumbers) {
    const doc = await parse(input);
    const rotation = Number(degrees);
    if (![90, 180, 270, -90, -180, -270].includes(rotation)) throw new EngineError('Rotation must be 90, 180 or 270 degrees (positive or negative).', 'PDF_ROTATION_VALUE');
    const selected = pageNumbers && pageNumbers.length ? new Set(pageNumbers.map(Number)) : new Set(doc.pages.map((_, i) => i + 1));
    const copied = remapObjects(doc, 1);
    for (let i = 0; i < doc.pages.length; i++) {
      if (!selected.has(i + 1)) continue;
      const page = doc.pages[i];
      const mapped = copied.remap.get(page.ref.id);
      const pageObject = copied.objects.get(mapped);
      if (!(pageObject.value instanceof PDFDict)) continue;
      let current = Number(pageObject.value.get('Rotate')) || 0;
      if (!pageObject.value.has('Rotate')) {
        for (let j = page.ancestors.length - 1; j >= 0; j--) {
          const ancestor = doc.getObject(page.ancestors[j]);
          if (ancestor instanceof PDFDict && typeof ancestor.get('Rotate') === 'number') { current = ancestor.get('Rotate'); break; }
        }
      }
      pageObject.value.set('Rotate', ((current + rotation) % 360 + 360) % 360);
    }
    const root = doc.trailer.get('Root');
    const info = doc.trailer.get('Info');
    const rootRef = new PDFRef(copied.remap.get(root.id), 0);
    const infoRef = info instanceof PDFRef ? new PDFRef(copied.remap.get(info.id), 0) : null;
    sanitizeGeneratedDocument(copied.objects, rootRef);
    const pruned = pruneUnreachableObjects(copied.objects, [rootRef, infoRef]);
    return writePdf(pruned, { Root: rootRef, Info: infoRef }, doc.version);
  }

  // Limited standard document-information editor. This is not a metadata scrubber.
  async function editDocumentInfo(input, changes) {
    const doc = await parse(input);
    const copied = remapObjects(doc, 1);
    const root = doc.trailer.get('Root');
    const rootRef = new PDFRef(copied.remap.get(root.id), 0);
    const oldInfo = doc.trailer.get('Info');
    let infoRef = oldInfo instanceof PDFRef ? new PDFRef(copied.remap.get(oldInfo.id), 0) : null;
    let info = infoRef && copied.objects.get(infoRef.id)?.value;
    if (!(info instanceof PDFDict)) {
      const id = maxObjectId(copied.objects) + 1;
      info = new PDFDict([]); infoRef = new PDFRef(id, 0);
      copied.objects.set(id, { id, gen: 0, value: info });
    }
    for (const key of ['Title', 'Author', 'Subject']) {
      if (!Object.prototype.hasOwnProperty.call(changes || {}, key)) continue;
      const text = String(changes[key]);
      if (text.length > 200) throw new EngineError('Metadata fields are limited to 200 characters.', 'PDF_INFO_LIMIT');
      if (!text) { info.delete(key); continue; }
      const bytes = new Uint8Array(2 + text.length * 2); bytes[0] = 254; bytes[1] = 255;
      for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); bytes[2 + i * 2] = c >> 8; bytes[3 + i * 2] = c & 255; }
      info.set(key, new PDFString(bytes));
    }
    sanitizeGeneratedDocument(copied.objects, rootRef);
    const pruned = pruneUnreachableObjects(copied.objects, [rootRef, infoRef]);
    return writePdf(pruned, { Root: rootRef, Info: infoRef }, doc.version);
  }

  function downloadBytes(bytes, filename, mime) {
    const blob = new Blob([bytes], { type: mime || 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename || 'wordtopdf-output.pdf';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  return Object.freeze({
    version: VERSION,
    EngineError,
    parse,
    inspect,
    extractText,
    createTextPdf,
    createUnicodeTextPdf,
    merge,
    selectPages,
    duplicatePages,
    reorderPages,
    insertBlankPages,
    split,
    removePages,
    rotatePages,
    editDocumentInfo,
    downloadBytes
  });
});
