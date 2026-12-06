/* WordToPDF upcoming tools v0.9.0
 * Browser-side workflows for the 50 tools in the private project queue.
 * Limitations are disclosed on each tool page. No conversion server is used.
 */
(() => {
  'use strict';
  const slug = document.body.dataset.upcomingTool;
  if (!slug) return;
  const $ = id => document.getElementById(id);
  const root = $('upcomingControls');
  const status = $('upcomingStatus');
  const runButton = $('upcomingRun');
  const output = $('upcomingOutput');
  const resultPanel = $('upcomingResult');
  const MB = 1024 * 1024;
  const MAX_PDF = 30 * MB;
  const MAX_IMAGE = 25 * MB;
  const pdfjsUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const pdfWorkerUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const pdfLibUrl = 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js';
  const jszipUrl = '/assets/vendor/jszip.min.js?v=20261130-upcoming1';
  const libraries = Object.create(null);
  let busy = false;
  let pickedImage = null;

  const fileTools = new Set([
    'pdf-booklet-maker','n-up-pdf-maker','pdf-header-and-footer','pdf-page-background-changer',
    'pdf-page-border','flatten-pdf','pdf-bookmark-editor','extract-pdf-attachments',
    'add-attachments-to-pdf','pdf-link-extractor','pdf-link-checker','pdf-to-html',
    'pdf-to-epub','pdf-to-rtf','pdf-to-odt','pdf-to-svg','pdf-to-tiff','pdf-to-webp',
    'pdf-to-bmp','pdf-page-label-editor','pdf-redaction-audit','pdf-page-size-checker',
    'pdf-to-grayscale','pdf-to-black-and-white','pdf-page-duplicator',
    'pdf-reading-order-checker','pdf-accessibility-checker','pdf-table-extractor',
    'pdf-form-field-inspector','epub-to-pdf','svg-to-pdf','image-metadata-remover',
    'image-dpi-changer','image-to-ico','ico-to-png','svg-to-png','gif-frame-extractor',
    'gif-to-pdf','image-splitter','image-collage-maker','image-color-picker',
    'image-palette-extractor','image-upscaler','docx-metadata-remover','docx-to-markdown',
    'pdf-batch-rename'
  ]);
  const pdfOnly = new Set([
    'pdf-booklet-maker','n-up-pdf-maker','pdf-header-and-footer','pdf-page-background-changer',
    'pdf-page-border','flatten-pdf','pdf-bookmark-editor','extract-pdf-attachments',
    'add-attachments-to-pdf','pdf-link-extractor','pdf-link-checker','pdf-to-html',
    'pdf-to-epub','pdf-to-rtf','pdf-to-odt','pdf-to-svg','pdf-to-tiff','pdf-to-webp',
    'pdf-to-bmp','pdf-page-label-editor','pdf-redaction-audit','pdf-page-size-checker',
    'pdf-to-grayscale','pdf-to-black-and-white','pdf-page-duplicator',
    'pdf-reading-order-checker','pdf-accessibility-checker','pdf-table-extractor',
    'pdf-form-field-inspector'
  ]);
  const imageOnly = new Set([
    'image-metadata-remover','image-dpi-changer','image-to-ico','svg-to-png',
    'gif-frame-extractor','gif-to-pdf','image-splitter','image-color-picker',
    'image-palette-extractor','image-upscaler'
  ]);
  const toolNames = {
    'pdf-booklet-maker':'PDF Booklet Maker','n-up-pdf-maker':'N-up PDF Maker',
    'pdf-header-and-footer':'PDF Header and Footer','pdf-page-background-changer':'PDF Page Background Changer',
    'pdf-page-border':'PDF Page Border','flatten-pdf':'Flatten PDF','pdf-bookmark-editor':'PDF Bookmark Editor',
    'extract-pdf-attachments':'Extract PDF Attachments','add-attachments-to-pdf':'Add Attachments to PDF',
    'pdf-link-extractor':'PDF Link Extractor','pdf-link-checker':'PDF Link Checker','pdf-to-html':'PDF to HTML',
    'pdf-to-epub':'PDF to EPUB','epub-to-pdf':'EPUB to PDF','pdf-to-rtf':'PDF to RTF',
    'pdf-to-odt':'PDF to ODT','txt-to-pdf':'TXT to PDF','csv-to-pdf':'CSV to PDF',
    'markdown-to-pdf':'Markdown to PDF','pdf-to-svg':'PDF to SVG','svg-to-pdf':'SVG to PDF',
    'pdf-to-tiff':'PDF to TIFF','pdf-to-webp':'PDF to WebP','pdf-to-bmp':'PDF to BMP',
    'pdf-page-label-editor':'PDF Page Label Editor','pdf-redaction-audit':'PDF Redaction Audit',
    'pdf-batch-rename':'PDF Batch Rename','image-metadata-remover':'Image Metadata Remover',
    'image-dpi-changer':'Image DPI Changer','image-to-ico':'Image to ICO','ico-to-png':'ICO to PNG',
    'svg-to-png':'SVG to PNG','gif-frame-extractor':'GIF Frame Extractor','gif-to-pdf':'GIF to PDF',
    'image-splitter':'Image Splitter','image-collage-maker':'Image Collage Maker',
    'image-color-picker':'Image Color Picker','image-palette-extractor':'Image Palette Extractor',
    'image-upscaler':'Image Upscaler','pdf-page-size-checker':'PDF Page Size Checker',
    'pdf-to-grayscale':'PDF to Grayscale','pdf-to-black-and-white':'PDF to Black and White',
    'pdf-page-duplicator':'PDF Page Duplicator','pdf-reading-order-checker':'PDF Reading Order Checker',
    'pdf-accessibility-checker':'PDF Accessibility Checker','pdf-table-extractor':'PDF Table Extractor',
    'docx-metadata-remover':'DOCX Metadata Remover','docx-to-markdown':'DOCX to Markdown',
    'html-minifier':'HTML Minifier','pdf-form-field-inspector':'PDF Form Field Inspector'
  };

  function setStatus(message, kind) {
    if (!status) return;
    status.textContent = message;
    status.className = 'tool-status' + (kind ? ' ' + kind : '');
  }
  function element(tag, attrs, text) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([key, value]) => {
      if (key === 'class') node.className = value;
      else if (key === 'htmlFor') node.htmlFor = value;
      else if (value !== false && value != null) node.setAttribute(key, value === true ? '' : String(value));
    });
    if (text != null) node.textContent = text;
    return node;
  }
  function addField(labelText, id, type, value, options) {
    const wrap = element('label', { class: 'upcoming-field' }, labelText);
    let input;
    if (type === 'select') {
      input = element('select', { id, class: 'wtd-field' });
      (options || []).forEach(([v, label]) => input.append(element('option', { value: v }, label)));
      if (value != null) input.value = value;
    } else if (type === 'textarea') {
      input = element('textarea', { id, class: 'wtd-field', rows: (options && options.rows) || 5, placeholder: (options && options.placeholder) || '' });
      input.value = value || '';
    } else {
      input = element('input', { id, type: type || 'text', class: 'wtd-field', value: value == null ? '' : value });
      if (options) Object.entries(options).forEach(([k,v]) => { if (k !== 'rows' && k !== 'placeholder') input.setAttribute(k, v); });
    }
    wrap.append(input);
    root.append(wrap);
    return input;
  }
  function addCheck(labelText, id, checked) {
    const wrap = element('label', { class: 'upcoming-check' }, '');
    const input = element('input', { id, type: 'checkbox', checked: !!checked });
    wrap.append(input, document.createTextNode(' ' + labelText));
    root.append(wrap);
    return input;
  }
  function addFile(labelText, id, accept, multiple) {
    const wrap = element('div', { class: 'upcoming-file-wrap' });
    const label = element('label', { class: 'file-trigger', htmlFor: id }, labelText);
    const input = element('input', { id, type: 'file', accept: accept || '', multiple: !!multiple, class: 'tool-file-input' });
    const hint = element('p', { class: 'file-hint' }, multiple ? 'Select multiple files. Files are processed in this browser.' : 'Choose one file. Files are processed in this browser.');
    wrap.append(label, input, hint);
    root.append(wrap);
    input.addEventListener('change', updateRunState);
    return input;
  }
  function addTextarea(label, id, placeholder, rows) {
    return addField(label, id, 'textarea', '', { placeholder, rows: rows || 7 });
  }
  function addSelect(label, id, choices, value) {
    return addField(label, id, 'select', value, choices);
  }
  function addNumber(label, id, value, min, max, step) {
    return addField(label, id, 'number', value, { min, max, step: step || 1 });
  }
  function getFiles() {
    const input = $('upFile');
    return input ? Array.from(input.files || []) : [];
  }
  function hasRequiredInput() {
    if (slug === 'txt-to-pdf' || slug === 'markdown-to-pdf' || slug === 'html-minifier') {
      return !!$('upText') && $('upText').value.trim().length > 0;
    }
    if (slug === 'add-attachments-to-pdf') return !!$('upFile')?.files.length && !!$('upExtra')?.files.length;
    if (slug === 'image-collage-maker') return getFiles().length >= 2;
    if (slug === 'pdf-page-duplicator') return getFiles().length > 0 && !!$('duplicatePages')?.value.trim();
    if (slug === 'pdf-bookmark-editor') return getFiles().length > 0 && !!$('bookmarkTitles')?.value.trim();
    return getFiles().length > 0;
  }
  function updateRunState() {
    if (runButton) runButton.disabled = busy || !hasRequiredInput();
  }

  function buildUI() {
    const name = toolNames[slug] || 'Document Tool';
    if (slug === 'txt-to-pdf') {
      addTextarea('Paste plain text', 'upText', 'Type or paste the text you want to turn into a PDF…', 10);
      addSelect('Page size', 'pageSize', [['a4','A4'],['letter','US Letter']], 'a4');
      addSelect('Font size', 'fontSize', [['10','10 pt'],['11','11 pt'],['12','12 pt'],['14','14 pt']], '12');
    } else if (slug === 'csv-to-pdf') {
      addFile('Choose CSV file', 'upFile', '.csv,text/csv');
      addSelect('Page size', 'pageSize', [['a4','A4'],['letter','US Letter']], 'a4');
      addNumber('Maximum columns per page', 'maxColumns', 8, 2, 20, 1);
    } else if (slug === 'markdown-to-pdf') {
      addTextarea('Paste Markdown', 'upText', '# Document title\n\nWrite **Markdown** here, including headings and lists.', 10);
      addSelect('Page size', 'pageSize', [['a4','A4'],['letter','US Letter']], 'a4');
    } else if (slug === 'html-minifier') {
      addTextarea('Paste HTML source', 'upText', '<!doctype html>\n<html>\n  <body>\n    <h1>Hello world</h1>\n  </body>\n</html>', 12);
      addCheck('Preserve conditional comments', 'preserveConditional', true);
    } else if (slug === 'add-attachments-to-pdf') {
      addFile('Choose the PDF document', 'upFile', 'application/pdf,.pdf');
      addFile('Choose files to attach', 'upExtra', '', true);
    } else if (slug === 'pdf-batch-rename') {
      addFile('Choose PDF files to rename', 'upFile', 'application/pdf,.pdf', true);
      addField('Filename pattern', 'renamePattern', 'text', '{index}-{name}', { placeholder: '{index}-{name}' });
    } else if (slug === 'image-collage-maker') {
      addFile('Choose 2 or more images', 'upFile', 'image/*', true);
      addSelect('Columns', 'columns', [['2','2 columns'],['3','3 columns'],['4','4 columns']], '2');
      addNumber('Gap between images (px)', 'gap', 16, 0, 100, 1);
      addField('Background colour', 'bgColor', 'color', '#ffffff');
      addSelect('Image fit', 'imageFit', [['cover','Crop to fill cells'],['contain','Fit inside cells']], 'cover');
      addSelect('Output format', 'outputFormat', [['image/png','PNG'],['image/jpeg','JPG']], 'image/png');
    } else if (slug === 'image-splitter') {
      addFile('Choose an image', 'upFile', 'image/*');
      addNumber('Rows', 'rows', 2, 1, 20, 1);
      addNumber('Columns', 'columns', 2, 1, 20, 1);
    } else if (slug === 'image-color-picker') {
      addFile('Choose an image', 'upFile', 'image/*');
      addField('Selected colour', 'pickedColor', 'text', '#000000', { readonly: true });
      addField('RGB value', 'pickedRgb', 'text', '0, 0, 0', { readonly: true });
      addField('HSL value', 'pickedHsl', 'text', '0, 0%, 0%', { readonly: true });
    } else if (slug === 'image-palette-extractor') {
      addFile('Choose an image', 'upFile', 'image/*');
      addSelect('Palette size', 'paletteSize', [['4','4 colours'],['5','5 colours'],['6','6 colours'],['8','8 colours'],['10','10 colours']], '6');
    } else if (slug === 'image-upscaler') {
      addFile('Choose an image', 'upFile', 'image/*');
      addSelect('Upscale factor', 'scaleFactor', [['2','2×'],['3','3×'],['4','4×']], '2');
      addSelect('Output format', 'outputFormat', [['image/png','PNG'],['image/jpeg','JPG'],['image/webp','WebP']], 'image/png');
    } else if (slug === 'image-dpi-changer') {
      addFile('Choose JPG or PNG image', 'upFile', 'image/jpeg,image/png,.jpg,.jpeg,.png');
      addNumber('Print resolution (DPI)', 'dpi', 300, 72, 1200, 1);
    } else if (slug === 'image-metadata-remover') {
      addFile('Choose JPG, PNG or WebP image', 'upFile', 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp');
      addSelect('Output format', 'outputFormat', [['image/png','PNG'],['image/jpeg','JPG'],['image/webp','WebP']], 'image/png');
    } else if (slug === 'image-to-ico') {
      addFile('Choose an image', 'upFile', 'image/*');
      addSelect('Icon sizes', 'iconSizes', [['common','16, 32, 48, 64, 128 and 256 px'],['small','16, 32 and 48 px'],['large','32, 64, 128 and 256 px']], 'common');
    } else if (slug === 'ico-to-png') {
      addFile('Choose an ICO file', 'upFile', '.ico,image/x-icon,image/vnd.microsoft.icon');
      addSelect('Icon image', 'iconChoice', [['largest','Largest available image'],['first','First image in file']], 'largest');
    } else if (slug === 'svg-to-png') {
      addFile('Choose an SVG file', 'upFile', '.svg,image/svg+xml');
      addNumber('Output width (px)', 'svgWidth', 1200, 16, 8000, 1);
      addField('Background colour (optional)', 'svgBackground', 'color', '#ffffff');
      addCheck('Use transparent background', 'transparentBg', true);
    } else if (slug === 'gif-frame-extractor' || slug === 'gif-to-pdf') {
      addFile('Choose an animated GIF', 'upFile', '.gif,image/gif');
      addNumber('Maximum frames to process', 'maxFrames', 100, 1, 100, 1);
    } else if (slug === 'epub-to-pdf') {
      addFile('Choose an EPUB book', 'upFile', '.epub,application/epub+zip');
      addSelect('Page size', 'pageSize', [['a4','A4'],['letter','US Letter']], 'a4');
    } else if (slug === 'svg-to-pdf') {
      addFile('Choose an SVG file', 'upFile', '.svg,image/svg+xml');
    } else if (slug === 'docx-metadata-remover' || slug === 'docx-to-markdown') {
      addFile('Choose a Word document', 'upFile', '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    } else if (slug === 'pdf-page-background-changer') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addField('Background colour', 'bgColor', 'color', '#f3f4f6');
      addNumber('Render quality (scale)', 'renderScale', 1.5, 1, 2.5, 0.25);
    } else if (slug === 'pdf-page-border') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addField('Border colour', 'borderColor', 'color', '#222222');
      addNumber('Border width (points)', 'borderWidth', 2, 0.5, 12, 0.5);
      addNumber('Margin from page edge (points)', 'borderMargin', 24, 0, 100, 1);
    } else if (slug === 'pdf-header-and-footer') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addField('Header text', 'headerText', 'text', '');
      addField('Footer text', 'footerText', 'text', 'Page {page} of {pages}');
      addNumber('Font size (points)', 'fontSize', 9, 6, 24, 1);
    } else if (slug === 'pdf-booklet-maker') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addSelect('Paper size', 'pageSize', [['a4','A4 landscape'],['letter','US Letter landscape']], 'a4');
    } else if (slug === 'n-up-pdf-maker') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addSelect('Pages per sheet', 'pagesPerSheet', [['2','2'],['4','4'],['6','6'],['9','9'],['16','16']], '4');
      addSelect('Paper size', 'pageSize', [['a4','A4'],['letter','US Letter']], 'a4');
    } else if (slug === 'pdf-page-label-editor') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addNumber('Start applying this label style at page', 'startPage', 1, 1, 9999, 1);
      addSelect('Numbering style', 'labelStyle', [['D','1, 2, 3'],['R','I, II, III'],['r','i, ii, iii'],['A','A, B, C'],['a','a, b, c']], 'D');
      addNumber('Starting number', 'startNumber', 1, 1, 9999, 1);
      addField('Optional prefix', 'labelPrefix', 'text', '');
    } else if (slug === 'pdf-bookmark-editor') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addTextarea('Bookmark titles, one per line', 'bookmarkTitles', 'Introduction\nChapter 1\nChapter 2\nConclusion', 7);
      addField('Page numbers (optional)', 'bookmarkPages', 'text', '', { placeholder: '1, 3, 8, 14' });
    } else if (slug === 'pdf-page-duplicator') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addField('Pages to duplicate', 'duplicatePages', 'text', '', { placeholder: 'Example: 2, 4-5' });
      addNumber('Insert duplicates after page (0 = beginning)', 'insertAfter', 0, 0, 9999, 1);
    } else if (slug === 'pdf-redaction-audit') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addCheck('Include selectable-text overlap checks', 'checkTextOverlap', true);
    } else if (slug === 'pdf-link-checker') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addNumber('Maximum links to check', 'maxLinks', 30, 1, 100, 1);
    } else if (slug === 'pdf-to-grayscale' || slug === 'pdf-to-black-and-white') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addNumber('Render quality (scale)', 'renderScale', 1.5, 1, 2.5, 0.25);
      if (slug === 'pdf-to-black-and-white') addNumber('Black and white threshold', 'threshold', 160, 1, 254, 1);
    } else if (slug === 'pdf-to-svg' || slug === 'pdf-to-tiff' || slug === 'pdf-to-webp' || slug === 'pdf-to-bmp') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addNumber('Render quality (scale)', 'renderScale', 1.5, 1, 2.5, 0.25);
    } else if (slug === 'pdf-to-html' || slug === 'pdf-to-epub' || slug === 'pdf-to-rtf' || slug === 'pdf-to-odt' ||
               slug === 'pdf-link-extractor' || slug === 'extract-pdf-attachments' || slug === 'pdf-page-size-checker' ||
               slug === 'pdf-reading-order-checker' || slug === 'pdf-accessibility-checker' ||
               slug === 'pdf-table-extractor' || slug === 'pdf-form-field-inspector' || slug === 'flatten-pdf') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
    } else if (slug === 'image-splitter') {
      addFile('Choose an image', 'upFile', 'image/*');
    } else if (slug === 'pdf-batch-rename') {
      // handled above
    } else {
      const accept = slug === 'pdf-to-html' ? 'application/pdf,.pdf' : 'application/pdf,.pdf';
      addFile('Choose a file', 'upFile', accept);
    }
    if (slug === 'add-attachments-to-pdf') {
      $('upExtra').addEventListener('change', updateRunState);
    }
    if (slug === 'image-color-picker') {
      const preview = element('canvas', { id: 'pickerCanvas', class: 'upcoming-picker-canvas', hidden: true });
      root.append(preview);
      preview.addEventListener('click', event => {
        const rect = preview.getBoundingClientRect();
        const x = Math.min(preview.width - 1, Math.max(0, Math.floor((event.clientX - rect.left) * preview.width / rect.width)));
        const y = Math.min(preview.height - 1, Math.max(0, Math.floor((event.clientY - rect.top) * preview.height / rect.height)));
        if(!pickedImage)return;
        const sx=Math.min(pickedImage.width-1,Math.floor((event.clientX-rect.left)*pickedImage.width/rect.width)),sy=Math.min(pickedImage.height-1,Math.floor((event.clientY-rect.top)*pickedImage.height/rect.height));
        const pixel = pickedImage.getContext('2d').getImageData(Math.max(0,sx),Math.max(0,sy),1,1).data;
        const rgb = `rgb(${pixel[0]}, ${pixel[1]}, ${pixel[2]})`;
        $('pickedColor').value = rgbToHex(pixel[0], pixel[1], pixel[2]);
        $('pickedRgb').value = `${pixel[0]}, ${pixel[1]}, ${pixel[2]}`;
        $('pickedHsl').value = rgbToHsl(pixel[0], pixel[1], pixel[2]);
        setStatus(`Picked ${$('pickedColor').value} at pixel ${sx}, ${sy}.`, 'success');
      });
    }
    if (slug === 'html-minifier') {
      const tip = element('p', { class: 'file-hint' }, 'This conservative minifier removes ordinary HTML comments and preserves whitespace, quoted attributes and raw text. It does not rename variables or minify JavaScript/CSS.');
      root.append(tip);
    }
    if (slug === 'csv-to-pdf') {
      const tip = element('p', { class: 'file-hint' }, 'Limits: 500 data rows, 50 columns and 20 PDF pages. Cell values longer than 32 characters are shortened in the table, so keep the original CSV for full data.');
      root.append(tip);
    }
    const hint = element('p', { class: 'upcoming-limit-note' }, 'Check the supported formats and limitations on this page before using the output.');
    root.append(hint);
    runButton.disabled = !hasRequiredInput();
    root.querySelectorAll('textarea,input,select').forEach(node => node.addEventListener('input', updateRunState));
    if(slug==='image-color-picker')$('upFile').addEventListener('change',()=>{if(pickedImage)cleanCanvas(pickedImage);pickedImage=null;$('pickerCanvas').hidden=true;for(const id of ['pickedColor','pickedRgb','pickedHsl'])$(id).value='';setStatus('Load the selected image to pick a colour.');});
  }

  function updateRunState() {
    if (runButton) runButton.disabled = busy || !hasRequiredInput();
  }
  function safeName(name) {
    return (String(name || 'document').replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'document');
  }
  function checkFile(file, extensions, maxBytes) {
    if (!file || !file.size) throw new Error('Choose a non-empty file first.');
    if (file.size > (maxBytes || MAX_PDF)) throw new Error('This file is larger than the current browser limit.');
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (extensions && !extensions.includes(ext)) throw new Error('Supported formats: ' + extensions.join(', ') + '.');
    return file;
  }
  function loadScript(name, url) {
    if (window.WordToPDFLibraries) return window.WordToPDFLibraries.load(name, url);
    if (window[name]) return Promise.resolve(window[name]);
    if (libraries[name]) return libraries[name];
    libraries[name] = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.referrerPolicy = 'no-referrer';
      script.onload = () => window[name] ? resolve(window[name]) : (delete libraries[name], reject(new Error(name + ' did not initialize.')));
      script.onerror = () => { delete libraries[name]; reject(new Error('Could not load ' + name + '. Check your connection and try again.')); };
      document.head.append(script);
    });
    return libraries[name];
  }
  async function getPdfJs() {
    const lib = await loadScript('pdfjsLib', pdfjsUrl);
    lib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    return lib;
  }
  async function getPdfLib() {
    const lib = await loadScript('PDFLib', pdfLibUrl);
    return lib;
  }
  async function getZip() { return loadScript('JSZip', jszipUrl); }
  function download(blob, filename) {
    if (!(blob instanceof Blob)) blob = new Blob([blob]);
    const url = URL.createObjectURL(blob);
    const a = element('a', { href: url, download: filename });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  function textDownload(text, filename, type) {
    download(new Blob([text], { type: type || 'text/plain;charset=utf-8' }), filename);
  }
  function escHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function escXml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
  }
  function csvEscape(value) {
    let s = String(value ?? '');
    // Untrusted textual cells may be interpreted as spreadsheet formulas.
    // Keep actual finite numeric values numeric; quote dangerous strings.
    const unsafe = typeof value !== 'number' && /^[\s\u0000-\u001f\u007f\ufeff]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(s);
    if (unsafe) s = "'" + s;
    return unsafe || /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i], next = text[i + 1];
      if (quoted) {
        if (ch === '"' && next === '"') { cell += '"'; i++; }
        else if (ch === '"') quoted = false;
        else cell += ch;
      } else if (ch === '"' && !cell) quoted = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    row.push(cell.replace(/\r$/, ''));
    if (row.some(v => v !== '') || !rows.length) rows.push(row);
    return rows;
  }
  async function openPdfJs(file, maxPages) {
    checkFile(file, ['pdf'], MAX_PDF);
    const lib = await getPdfJs();
    const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, useSystemFonts: true }).promise;
    if (!doc.numPages || doc.numPages > (maxPages || 120)) { await doc.destroy(); throw new Error('Use a PDF with 1 to ' + (maxPages || 120) + ' pages.'); }
    return doc;
  }
  async function openPdfLib(file) {
    checkFile(file, ['pdf'], MAX_PDF);
    const lib = await getPdfLib();
    return lib.PDFDocument.load(await file.arrayBuffer());
  }
  async function extractPdfPagesText(pdf, progress) {
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      if (progress) setStatus('Reading text from page ' + i + ' of ' + pdf.numPages + '…');
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const items = content.items.filter(item => item.str != null);
      const text = items.map(item => item.str + (item.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
      pages.push({ page: i, text, items, viewport: page.getViewport({ scale: 1 }) });
    }
    return pages;
  }
  async function renderPdfPage(pdf, pageNumber, scale, background) {
    const page = await pdf.getPage(pageNumber);
    const base = page.getViewport({ scale: 1 });
    const desired = Number(scale || 1.5);
    const safeScale = Math.min(desired, Math.sqrt(25000000 / Math.max(1, base.width * base.height)));
    const viewport = page.getViewport({ scale: safeScale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(viewport.width));
    canvas.height = Math.max(1, Math.ceil(viewport.height));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    await page.render({ canvasContext: ctx, viewport, background: background || '#ffffff' }).promise;
    return { canvas, width: base.width, height: base.height, page };
  }
  async function renderPdfCanvases(file, scale, transform, maxPages) {
    const pdf = await openPdfJs(file, maxPages || 50);
    const canvases = [];
    try {
      for (let i = 1; i <= pdf.numPages; i++) {
        setStatus('Rendering page ' + i + ' of ' + pdf.numPages + '…');
        const rendered = await renderPdfPage(pdf, i, scale || 1.5, transform && transform.background);
        if (transform) transform(rendered.canvas, i);
        canvases.push(rendered);
      }
    } finally { await pdf.destroy(); }
    return canvases;
  }
  async function canvasesToPdf(canvases, filename) {
    const lib = await getPdfLib(), doc = await lib.PDFDocument.create();
    for (const item of canvases) {
      const bytes = new Uint8Array(await (await canvasBlob(item.canvas, 'image/png')).arrayBuffer());
      const image = await doc.embedPng(bytes);
      const page = doc.addPage([item.width, item.height]);
      page.drawImage(image, { x: 0, y: 0, width: item.width, height: item.height });
    }
    const bytes = await doc.save();
    download(new Blob([bytes], { type: 'application/pdf' }), filename);
  }
  // First-party raster export: no CDN, no parsing untrusted PDF input.
  // White backing is intentional for transparent pixels; the pages are not selectable text.
  async function localRasterPdf(items, filename) {
    if (!items.length || items.length > 300) throw new Error('Invalid PDF page count.');
    const enc = new TextEncoder(), parts = [], offsets = [0]; let length = 0, pixels = 0;
    const add = b => { if (typeof b === 'string') b = enc.encode(b); parts.push(b); length += b.length; };
    function obj(n, body, stream) {
      offsets[n] = length; add(n + ' 0 obj\n' + body);
      if (stream) { add('\nstream\n'); add(stream); add('\nendstream'); }
      add('\nendobj\n');
    }
    add('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Count ' + items.length + ' /Kids [' + items.map((_,i)=>(3+3*i)+' 0 R').join(' ') + '] >>');
    for (let i=0;i<items.length;i++) {
      const item=items[i], canvas=item.canvas, w=canvas.width,h=canvas.height;
      const W=Number(item.width),H=Number(item.height);
      if (!Number.isFinite(W)||!Number.isFinite(H)||W<=0||H<=0||W>14400||H>14400||!w||!h||w*h>20000000||(pixels+=w*h)>60000000) throw new Error('Raster PDF exceeds the supported page or pixel limit.');
      const ctx=canvas.getContext('2d');ctx.save();ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.restore();
      const bytes=new Uint8Array(await (await canvasBlob(canvas,'image/jpeg',.96)).arrayBuffer());
      if(bytes[0]!==255||bytes[1]!==216)throw new Error('JPEG encoding failed.');
      const n=3+3*i;
      obj(n,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W.toFixed(3)} ${H.toFixed(3)}] /Resources << /XObject << /Im ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`);
      obj(n+1,`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>`,bytes);
      const content=enc.encode(`q ${W.toFixed(3)} 0 0 ${H.toFixed(3)} 0 0 cm /Im Do Q\n`);
      obj(n+2,`<< /Length ${content.length} >>`,content);
      cleanCanvas(canvas);
    }
    const xref=length;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
    add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
    download(new Blob(parts,{type:'application/pdf'}),filename);
  }
  function canvasBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The browser could not encode this image.')), type || 'image/png', quality));
  }
  function csvToText(rows) {
    return rows.map(row => row.map(csvEscape).join(',')).join('\r\n');
  }
  function rgbToHex(r,g,b) { return '#' + [r,g,b].map(x => Math.round(x).toString(16).padStart(2,'0')).join('').toUpperCase(); }
  function rgbToHsl(r,g,b) {
    r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b);let h=0,s=0,l=(max+min)/2;
    if(max!==min){const d=max-min;s=l>.5?d/(2-max-min):d/(max+min);switch(max){case r:h=(g-b)/d+(g<b?6:0);break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h/=6;}
    return `${Math.round(h*360)}, ${Math.round(s*100)}%, ${Math.round(l*100)}%`;
  }
  function rgbFromHex(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) throw new Error('Enter a valid six-digit HEX colour.');
    return [parseInt(m[1].slice(0,2),16),parseInt(m[1].slice(2,4),16),parseInt(m[1].slice(4,6),16)];
  }
  function parsePageRanges(value, max) {
    const result = [];
    for (const part of String(value || '').split(',')) {
      const v = part.trim(); if (!v) continue;
      const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(v);
      if (!m) throw new Error('Use page numbers or ranges such as 2, 4-6.');
      const a = Number(m[1]), b = Number(m[2] || m[1]);
      if (a < 1 || b < a || b > max) throw new Error('Page numbers must be between 1 and ' + max + '.');
      for (let n = a; n <= b; n++) result.push(n - 1);
    }
    if (!result.length) throw new Error('Enter at least one page number.');
    return result;
  }
  function setOutput(text) {
    if (!output || !resultPanel) return;
    output.value = text;
    resultPanel.hidden = false;
    output.hidden = false;
  }
  function cleanCanvas(canvas) { canvas.width = 1; canvas.height = 1; }

  function textToBlocks(text, mode) {
    const lines = String(text || '').replace(/\r/g, '').split('\n');
    if (mode !== 'markdown') return lines.map(line => ({ text: line, type: 'p' }));
    const blocks = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) { blocks.push({ text: '', type: 'gap' }); continue; }
      const heading = /^(#{1,6})\s+(.+)$/.exec(trimmed);
      if (heading) blocks.push({ text: heading[2].replace(/[*_`]/g,''), type: 'h' + heading[1].length });
      else if (/^[-*+]\s+/.test(trimmed)) blocks.push({ text: '• ' + trimmed.replace(/^[-*+]\s+/, '').replace(/[*_`]/g,''), type: 'p' });
      else if (/^\d+[.)]\s+/.test(trimmed)) blocks.push({ text: trimmed.replace(/[*_`]/g,''), type: 'p' });
      else blocks.push({ text: trimmed.replace(/[*_`]/g,''), type: 'p' });
    }
    return blocks;
  }
  async function textToPdf(text, title, pageSize, mode) {
    const paper = pageSize === 'letter' ? [612,792] : [595.28,841.89];
    const scale = 2, width = Math.round(paper[0] * scale), height = Math.round(paper[1] * scale);
    const margin = 84, lineHeight = 30, maxWidth = width - margin * 2;
    let canvas = document.createElement('canvas'), ctx, y, pages = [];
    function newPage() {
      canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      ctx = canvas.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,width,height);
      y = margin;
      if (title) { ctx.fillStyle = '#111827'; ctx.font = 'bold 30px Arial'; ctx.fillText(title, margin, y); y += 48; }
    }
    function wrapLine(value, font) {
      ctx.font = font;
      const words = String(value).split(/\s+/), lines = []; let line = '';
      for (const word of words) {
        const next = line ? line + ' ' + word : word;
        if (ctx.measureText(next).width > maxWidth && line) { lines.push(line); line = word; }
        else line = next;
      }
      if (line || !lines.length) lines.push(line);
      return lines;
    }
    function pushPage() { if(pages.length>=25)throw new Error('Text would create more than 25 pages. Split it into smaller documents.'); pages.push(canvas); }
    newPage();
    for (const block of textToBlocks(text, mode)) {
      if (block.type === 'gap') { if(y+14+margin>height){pushPage();newPage();} y += 14; continue; }
      const heading = /^h[1-6]$/.test(block.type);
      const fontSize = heading ? Math.max(22, 34 - Number(block.type[1]) * 2) : Number($('fontSize')?.value || 12) * 2;
      const font = (heading ? 'bold ' : '') + fontSize + 'px Arial';
      const lines = wrapLine(block.text, font);
      for (const line of lines) {
        if (y + lineHeight + margin > height) { pushPage(); newPage(); }
        ctx.font = font; ctx.fillStyle = '#111827';
        ctx.fillText(line, margin, y, maxWidth); y += lineHeight;
      }
      y += heading ? 16 : 8;
    }
    pushPage();
    const canvases = pages.map(c => ({ canvas: c, width: paper[0], height: paper[1] }));
    await localRasterPdf(canvases, safeName(title || 'document') + '.pdf');
  }
  async function getImage(file) {
    checkFile(file, null, MAX_IMAGE);
    if (!/^image\//i.test(file.type) && !/\.(png|jpe?g|webp|gif|bmp|svg|ico)$/i.test(file.name)) throw new Error('Choose a supported image file.');
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = () => reject(new Error('The browser could not open this image.')); img.src = url; });
      if (img.naturalWidth * img.naturalHeight > 40000000) throw new Error('Image is too large. Use an image under 40 megapixels.');
      return img;
    } finally { URL.revokeObjectURL(url); }
  }
  async function imageToCanvas(file, maxPixels) {
    const img = await getImage(file);
    const pixels = img.naturalWidth * img.naturalHeight;
    if (pixels > (maxPixels || 40000000)) throw new Error('Image dimensions exceed the browser processing limit.');
    const canvas = document.createElement('canvas'); canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
    canvas.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0);
    return { canvas, img };
  }
  function uniqueArchiveNames(files) {
    const used = new Set();
    return files.map((item, i) => {
      let original = String(item.name || 'file-' + (i+1)).normalize('NFC')
        .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]+/g, '_').trim().replace(/^\.+|[. ]+$/g, '');
      if (!original || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(original)) original = 'file-' + (i+1) + (original ? '-' + original : '');
      const dot = original.lastIndexOf('.'), ext = dot > 0 ? Array.from(original.slice(dot)).slice(0,32).join('') : '';
      const stem = dot > 0 ? original.slice(0,dot) : original;
      let name, n=1;
      do {
        const suffix = n===1 ? '' : ' ('+n+')';
        name = Array.from(stem).slice(0,Math.max(1,180-Array.from(ext+suffix).length)).join('') + suffix + ext;
        n++;
      } while (used.has(name.toLowerCase()));
      used.add(name.toLowerCase());
      return {...item,name};
    });
  }
  async function zipDownload(files, filename) {
    const Zip = await getZip(), zip = new Zip();
    for (const item of uniqueArchiveNames(files)) zip.file(item.name, item.data);
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
    download(blob, filename);
  }
  function bytesToBase64(bytes) {
    let binary = ''; const chunk = 0x8000;
    for (let i=0; i<bytes.length; i+=chunk) binary += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i+chunk)));
    return btoa(binary);
  }
  function canvasPixels(canvas) {
    return canvas.getContext('2d', { willReadFrequently: true }).getImageData(0,0,canvas.width,canvas.height);
  }
  function writeU16LE(view, offset, value) { view.setUint16(offset, value, true); }
  function writeU32LE(view, offset, value) { view.setUint32(offset, value >>> 0, true); }
  function canvasToBmp(canvas) {
    const w = canvas.width, h = canvas.height, src = canvasPixels(canvas).data;
    const rowSize = Math.floor((w * 3 + 3) / 4) * 4, imageSize = rowSize * h, buffer = new ArrayBuffer(54 + imageSize), view = new DataView(buffer), out = new Uint8Array(buffer);
    out[0] = 0x42; out[1] = 0x4d; writeU32LE(view,2,54+imageSize); writeU32LE(view,10,54);
    writeU32LE(view,14,40); writeU32LE(view,18,w); writeU32LE(view,22,h); writeU16LE(view,26,1); writeU16LE(view,28,24); writeU32LE(view,34,imageSize);
    for (let y=0; y<h; y++) {
      const row = h - 1 - y, base = 54 + row * rowSize;
      for (let x=0; x<w; x++) { const si=(y*w+x)*4, di=base+x*3; out[di]=src[si+2]; out[di+1]=src[si+1]; out[di+2]=src[si]; }
    }
    return new Blob([buffer], { type: 'image/bmp' });
  }
  function crc32(bytes) {
    let crc = -1;
    for (const b of bytes) { crc ^= b; for (let k=0;k<8;k++) crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320); }
    return (crc ^ -1) >>> 0;
  }
  function pngChunk(type, data) {
    const name = new TextEncoder().encode(type), out = new Uint8Array(12 + data.length), view = new DataView(out.buffer);
    view.setUint32(0, data.length, false); out.set(name,4); out.set(data,8);
    const check = new Uint8Array(4 + data.length); check.set(name); check.set(data,4); view.setUint32(8+data.length, crc32(check), false);
    return out;
  }
  function setPngDpi(bytes, dpi) {
    if (bytes[0]!==137 || bytes[1]!==80 || bytes[2]!==78 || bytes[3]!==71) throw new Error('The browser did not create a valid PNG.');
    const ppm = Math.round(dpi / 0.0254), chunks = [], view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let pos=8, inserted=false;
    while (pos < bytes.length) {
      const len=view.getUint32(pos,false), type=String.fromCharCode(...bytes.subarray(pos+4,pos+8));
      if (type !== 'pHYs') {
        chunks.push(bytes.slice(pos,pos+12+len));
        if (type === 'IHDR' && !inserted) {
          const data = new Uint8Array(9), dview = new DataView(data.buffer);
          dview.setUint32(0,ppm,false); dview.setUint32(4,ppm,false); data[8]=1;
          chunks.push(pngChunk('pHYs',data)); inserted=true;
        }
      }
      pos += 12 + len;
      if (type === 'IEND') break;
    }
    const total=8+chunks.reduce((n,c)=>n+c.length,0), out=new Uint8Array(total); out.set(bytes.subarray(0,8)); let at=8;
    for (const c of chunks) { out.set(c,at); at+=c.length; }
    return out;
  }
  function setJpegDpi(bytes, dpi) {
    if (bytes[0]!==0xff || bytes[1]!==0xd8) throw new Error('The browser did not create a valid JPEG.');
    const app = new Uint8Array([0xff,0xe0,0x00,0x10,0x4a,0x46,0x49,0x46,0x00,0x01,0x02,0x01,Math.min(255,Math.max(1,Math.round(dpi/256))),0,Math.min(255,Math.max(1,Math.round(dpi/256))),0,0,0]);
    app[12] = Math.floor(Math.min(65535,dpi)/256); app[13] = Math.min(65535,dpi)%256;
    app[14] = app[12]; app[15] = app[13];
    let pos=2, has=false;
    while (pos+4 < bytes.length && bytes[pos]===0xff) {
      const marker=bytes[pos+1]; if (marker===0xda || marker===0xd9) break;
      const len=(bytes[pos+2]<<8)|bytes[pos+3];
      if (marker===0xe0 && len>=16 && bytes[pos+4]===0x4a && bytes[pos+5]===0x46) {
        const copy=bytes.slice(); copy[pos+11]=1; copy[pos+12]=app[12]; copy[pos+13]=app[13]; copy[pos+14]=app[14]; copy[pos+15]=app[15]; return copy;
      }
      pos += 2 + len;
    }
    const out=new Uint8Array(bytes.length+app.length); out.set(bytes.subarray(0,2),0); out.set(app,2); out.set(bytes.subarray(2),2+app.length); return out;
  }
  function makeIco(pngImages) {
    const header = new Uint8Array(6 + pngImages.length * 16), view = new DataView(header.buffer);
    writeU16LE(view,0,0); writeU16LE(view,2,1); writeU16LE(view,4,pngImages.length);
    let offset=header.length;
    pngImages.forEach((item,i) => {
      const p=6+i*16, size=item.size;
      header[p]=size===256?0:size; header[p+1]=size===256?0:size; header[p+2]=0; header[p+3]=0;
      writeU16LE(view,p+4,1); writeU16LE(view,p+6,32); writeU32LE(view,p+8,item.bytes.length); writeU32LE(view,p+12,offset);
      offset += item.bytes.length;
    });
    return new Blob([header,...pngImages.map(x=>x.bytes)],{type:'image/x-icon'});
  }
  function decodeGifLzw(data, minCodeSize, expected) {
    if (minCodeSize < 2 || minCodeSize > 8) throw new Error('This GIF uses an unsupported LZW code size.');
    const clearCode = 1 << minCodeSize, endCode = clearCode + 1;
    const prefix = new Int16Array(4096), suffix = new Uint8Array(4096), stack = new Uint8Array(4097);
    let nextCode = endCode + 1, codeSize = minCodeSize + 1, oldCode = -1, first = 0;
    for (let i = 0; i < clearCode; i++) suffix[i] = i;
    let bitPos = 0, outPos = 0;
    const out = new Uint8Array(expected);
    function readCode(size) {
      if (bitPos + size > data.length * 8) return -1;
      let value = 0;
      for (let i = 0; i < size; i++) value |= ((data[(bitPos + i) >> 3] >> ((bitPos + i) & 7)) & 1) << i;
      bitPos += size;
      return value;
    }
    while (outPos < expected) {
      let code = readCode(codeSize);
      if (code < 0 || code === endCode) break;
      if (code === clearCode) {
        nextCode = endCode + 1;
        codeSize = minCodeSize + 1;
        oldCode = -1;
        continue;
      }
      if (code >= nextCode && oldCode < 0) throw new Error('The GIF LZW stream is invalid.');
      const inCode = code;
      let stackSize = 0;
      if (code >= nextCode) {
        if (code !== nextCode || oldCode < 0) throw new Error('The GIF LZW dictionary is invalid.');
        stack[stackSize++] = first;
        code = oldCode;
      }
      while (code >= clearCode) {
        if (code >= nextCode || stackSize >= 4096) throw new Error('The GIF LZW dictionary is invalid.');
        stack[stackSize++] = suffix[code];
        code = prefix[code];
      }
      first = suffix[code];
      stack[stackSize++] = first;
      while (stackSize && outPos < expected) out[outPos++] = stack[--stackSize];
      if (oldCode >= 0 && nextCode < 4096) {
        prefix[nextCode] = oldCode;
        suffix[nextCode] = first;
        nextCode++;
        if (nextCode === (1 << codeSize) && codeSize < 12) codeSize++;
      }
      oldCode = inCode;
    }
    if (outPos < expected) throw new Error('The GIF frame is truncated or has invalid LZW data.');
    return out;
  }

  async function decodeGifFallback(buffer, maxFrames) {
    const bytes = new Uint8Array(buffer), view = new DataView(buffer);
    let pos = 0;
    const byte = () => { if (pos >= bytes.length) throw new Error('The GIF file is truncated.'); return bytes[pos++]; };
    const word = () => { if (pos + 2 > bytes.length) throw new Error('The GIF file is truncated.'); const value = view.getUint16(pos, true); pos += 2; return value; };
    const skipBlocks = () => { while (true) { const n = byte(); if (!n) break; pos += n; if (pos > bytes.length) throw new Error('The GIF data block is truncated.'); } };
    const readBlocks = () => { const chunks = []; let total = 0; while (true) { const n = byte(); if (!n) break; if (pos + n > bytes.length) throw new Error('The GIF data block is truncated.'); chunks.push(bytes.subarray(pos, pos + n)); total += n; pos += n; } const all = new Uint8Array(total); let offset = 0; for (const chunk of chunks) { all.set(chunk, offset); offset += chunk.length; } return all; };
    const readPalette = count => { const palette = []; for (let i = 0; i < count; i++) palette.push([byte(), byte(), byte()]); return palette; };
    const signature = String.fromCharCode(byte(), byte(), byte(), byte(), byte(), byte());
    if (signature !== 'GIF87a' && signature !== 'GIF89a') throw new Error('The selected file is not a supported GIF.');
    const width = word(), height = word(), packed = byte(), backgroundIndex = byte(); byte();
    if (!width || !height || width * height > 20000000) throw new Error('GIF dimensions are invalid or exceed 20 megapixels.');
    const hasGlobalPalette = !!(packed & 0x80), globalPaletteSize = 1 << ((packed & 0x07) + 1);
    const globalPalette = hasGlobalPalette ? readPalette(globalPaletteSize) : [];
    const backgroundColor = globalPalette[backgroundIndex] || [255, 255, 255];
    const frames = [], limit = Math.max(1, Math.min(Number(maxFrames) || 100, 100));
    let gce = { disposal: 0, transparent: false, transparentIndex: -1 };
    let composite = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) { composite[i * 4] = backgroundColor[0]; composite[i * 4 + 1] = backgroundColor[1]; composite[i * 4 + 2] = backgroundColor[2]; composite[i * 4 + 3] = 255; }
    let previous = null, restore = null;
    while (pos < bytes.length && frames.length < limit) {
      const marker = byte();
      if (marker === 0x3B) break;
      if (marker === 0x21) {
        const label = byte();
        if (label === 0xF9) {
          const size = byte();
          if (size !== 4 || pos + 5 > bytes.length) throw new Error('The GIF graphic-control extension is invalid.');
          const flags = byte(); word();
          gce = { disposal: (flags >> 2) & 7, transparent: !!(flags & 1), transparentIndex: byte() };
          byte();
        } else {
          if (label === 0xFF || label === 0x01) { const size = byte(); pos += size; }
          skipBlocks();
        }
        continue;
      }
      if (marker !== 0x2C) throw new Error('The GIF contains an unsupported block marker.');
      const left = word(), top = word(), frameWidth = word(), frameHeight = word(), imagePacked = byte();
      if (!frameWidth || !frameHeight || frameWidth * frameHeight > 20000000 || left + frameWidth > width || top + frameHeight > height) throw new Error('A GIF frame has invalid dimensions.');
      const hasLocalPalette = !!(imagePacked & 0x80), interlaced = !!(imagePacked & 0x40), localPaletteSize = 1 << ((imagePacked & 0x07) + 1);
      const palette = hasLocalPalette ? readPalette(localPaletteSize) : globalPalette;
      if (!palette.length) throw new Error('The GIF does not contain a readable color table.');
      const minCodeSize = byte(), compressed = readBlocks();
      let indices = decodeGifLzw(compressed, minCodeSize, frameWidth * frameHeight);
      if (interlaced) {
        const reordered = new Uint8Array(indices.length); let offset = 0;
        for (const [rowStart, step] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let y = rowStart; y < frameHeight; y += step) { reordered.set(indices.subarray(offset, offset + frameWidth), y * frameWidth); offset += frameWidth; }
        indices = reordered;
      }
      const backgroundAlpha = gce.transparent && gce.transparentIndex === backgroundIndex ? 0 : 255;
      if (frames.length === 0 && backgroundAlpha === 0) for (let i = 3; i < composite.length; i += 4) composite[i] = 0;
      if (previous) {
        if (previous.disposal === 2) {
          for (let y = previous.top; y < previous.top + previous.height; y++) for (let x = previous.left; x < previous.left + previous.width; x++) {
            const at = (y * width + x) * 4;
            composite[at] = backgroundColor[0]; composite[at + 1] = backgroundColor[1]; composite[at + 2] = backgroundColor[2]; composite[at + 3] = previous.backgroundAlpha;
          }
        } else if (previous.disposal === 3 && restore) composite.set(restore);
      }
      const restoreBeforeFrame = gce.disposal === 3 ? composite.slice() : null;
      for (let y = 0; y < frameHeight; y++) for (let x = 0; x < frameWidth; x++) {
        const paletteIndex = indices[y * frameWidth + x];
        if (gce.transparent && paletteIndex === gce.transparentIndex) continue;
        const color = palette[paletteIndex]; if (!color) continue;
        const at = ((top + y) * width + left + x) * 4;
        composite[at] = color[0]; composite[at + 1] = color[1]; composite[at + 2] = color[2]; composite[at + 3] = 255;
      }
      if (width * height * (frames.length + 1) > 50000000) throw new Error('The GIF has too many pixels across its frames (50 million maximum).');
      setStatus('Composing GIF frame ' + (frames.length + 1) + ' of ' + limit + '…');
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      const context = canvas.getContext('2d');
      const imageData = context.createImageData(width, height); imageData.data.set(composite); context.putImageData(imageData, 0, 0);
      const blob = await canvasBlob(canvas, 'image/png');
      frames.push({ canvas: { width, height }, blob });
      canvas.width = canvas.height = 1;
      previous = { left, top, width: frameWidth, height: frameHeight, disposal: gce.disposal, backgroundAlpha };
      restore = restoreBeforeFrame;
      gce = { disposal: 0, transparent: false, transparentIndex: -1 };
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    if (!frames.length) throw new Error('No readable GIF frames were decoded.');
    if (width * height * frames.length > 50000000) throw new Error('The GIF has too many pixels across its frames (50 million maximum).');
    return frames;
  }

  async function extractGifFrames(file, maxFrames) {
    checkFile(file,['gif'],MAX_IMAGE);
    if (!Number.isInteger(maxFrames)||maxFrames<1||maxFrames>100)throw new Error('Choose between 1 and 100 frames.');
    const buffer = await file.arrayBuffer();
    if ('ImageDecoder' in window) {
      const decoder = new ImageDecoder({ data: buffer, type: 'image/gif' });
      const frames=[];
      try {
        await decoder.tracks.ready;
        const count = Math.min(decoder.tracks.selectedTrack.frameCount, maxFrames);
        if (!count) throw new Error('No GIF frames were found.');
        let pixels=0;
        for (let i=0;i<count;i++) {
          setStatus('Decoding GIF frame ' + (i+1) + ' of ' + count + '…');
          const result=await decoder.decode({frameIndex:i});
          const frame=result.image, canvas=document.createElement('canvas');
          try { if(frame.displayWidth*frame.displayHeight>20000000||(pixels+=frame.displayWidth*frame.displayHeight)>50000000)throw new Error('GIF exceeds the frame pixel limit.');canvas.width=frame.displayWidth;canvas.height=frame.displayHeight;canvas.getContext('2d').drawImage(frame,0,0); } finally { frame.close(); }
          const blob=await canvasBlob(canvas,'image/png'); frames.push({canvas:{width:canvas.width,height:canvas.height},blob}); canvas.width=canvas.height=1;
        }
      } finally { decoder.close(); }
      return frames;
    }
    setStatus('Decoding GIF frames with the built-in fallback…');
    return await decodeGifFallback(buffer, maxFrames);
  }

  function makeTiff(canvas) {
    const w=canvas.width,h=canvas.height,src=canvasPixels(canvas).data;
    const rgb=new Uint8Array(w*h*3);
    for(let i=0,j=0;i<src.length;i+=4){rgb[j++]=src[i];rgb[j++]=src[i+1];rgb[j++]=src[i+2];}
    const entries=10, ifdOffset=8, bitsOffset=ifdOffset+2+entries*12+4, pixelOffset=bitsOffset+6, buffer=new ArrayBuffer(pixelOffset+rgb.length), out=new Uint8Array(buffer), view=new DataView(buffer);
    out[0]=0x49;out[1]=0x49;writeU16LE(view,2,42);writeU32LE(view,4,ifdOffset);writeU16LE(view,ifdOffset,entries);
    const tags=[
      [256,4,1,w],[257,4,1,h],[258,3,3,bitsOffset],[259,3,1,1],[262,3,1,2],
      [273,4,1,pixelOffset],[277,3,1,3],[278,4,1,h],[279,4,1,rgb.length],[284,3,1,1]
    ];
    tags.forEach((t,i)=>{const p=ifdOffset+2+i*12;writeU16LE(view,p,t[0]);writeU16LE(view,p+2,t[1]);writeU32LE(view,p+4,t[2]);if(t[1]===3&&t[2]===1)writeU16LE(view,p+8,t[3]);else writeU32LE(view,p+8,t[3]);});
    writeU32LE(view,ifdOffset+2+entries*12,0);writeU16LE(view,bitsOffset,8);writeU16LE(view,bitsOffset+2,8);writeU16LE(view,bitsOffset+4,8);out.set(rgb,pixelOffset);
    return new Blob([buffer],{type:'image/tiff'});
  }


  async function csvToPdf(file) {
    checkFile(file,['csv'],10*MB);
    const rows=parseCSV(await file.text()).filter(row=>row.some(cell=>String(cell).trim()!==''));
    if(!rows.length)throw new Error('The CSV file is empty.');
    if(rows.length>501)throw new Error('This preview supports up to 500 data rows per CSV. Split larger files into smaller parts.');
    const maxCols=Number($('maxColumns').value),totalCols=Math.max(...rows.map(row=>row.length));
    if(totalCols>50)throw new Error('This preview supports up to 50 columns per CSV.');
    const paper=$('pageSize').value==='letter'?[612,792]:[595.28,841.89],scale=1.5;
    const width=Math.round(paper[0]*scale),height=Math.round(paper[1]*scale),margin=56,top=60,rowH=42,cellPad=8,colsPerPage=Math.min(maxCols,Math.max(1,totalCols));
    const colGroups=[];for(let c=0;c<totalCols;c+=colsPerPage)colGroups.push([c,Math.min(totalCols,c+colsPerPage)]);
    const pages=[];let pageNo=0;
    for(const [colStart,colEnd] of colGroups){
      const cellW=(width-margin*2)/(colEnd-colStart);
      const maxRows=Math.max(1,Math.floor((height-top-margin)/rowH)-1);
      const estimatedPages=Math.ceil(Math.max(1,rows.length-1)/maxRows);
      if(colGroups.length*estimatedPages>20)throw new Error('This preview would create more than 20 PDF pages. Reduce the row count or use fewer columns per page.');
      for(let rowStart=1;rowStart<Math.max(2,rows.length);rowStart+=maxRows){
        pageNo++;
        const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
        const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
        ctx.fillStyle='#111827';ctx.font='bold 28px Arial';ctx.fillText('CSV to PDF',margin,38);
        ctx.font='14px Arial';ctx.fillStyle='#667085';ctx.fillText(`Page ${pageNo}, columns ${colStart+1}-${colEnd}`,width-margin-190,38);
        let y=top;
        for(let c=colStart;c<colEnd;c++){
          const x=margin+(c-colStart)*cellW;ctx.fillStyle='#e9e7ff';ctx.fillRect(x,y,cellW,rowH);ctx.strokeStyle='#cfd3df';ctx.strokeRect(x,y,cellW,rowH);
          ctx.fillStyle='#17172b';ctx.font='bold 13px Arial';ctx.fillText(String(rows[0]?.[c]??'').replace(/\s+/g,' ').slice(0,28),x+cellPad,y+25,cellW-cellPad*2);
        }
        y+=rowH;
        const slice=rows.slice(rowStart,rowStart+maxRows);
        slice.forEach((row,ri)=>{
          for(let c=colStart;c<colEnd;c++){
            const x=margin+(c-colStart)*cellW;ctx.strokeStyle='#d9deea';ctx.strokeRect(x,y,cellW,rowH);
            ctx.fillStyle='#172033';ctx.font='12px Arial';const value=String(row[c]??'').replace(/\s+/g,' ');
            const visible=value.length>32?value.slice(0,29)+'…':value;
            ctx.fillText(visible,x+cellPad,y+25,cellW-cellPad*2);
          }
          y+=rowH;
        });
        pages.push({canvas,width:paper[0],height:paper[1]});
      }
    }
    await localRasterPdf(pages,safeName(file.name)+'.pdf');
  }
  async function pdfToTextFormat(file, format) {
    const pdf=await openPdfJs(file,100);
    try {
      const pages=await extractPdfPagesText(pdf,true), title=safeName(file.name);
      if (!pages.some(p=>p.text.trim())) throw new Error('No selectable text was found. Scanned pages need OCR before text export.');
      for (const page of pages) if (!page.text.trim()) page.text='[No selectable text on this page; OCR required.]';
      const joined=pages.map(p=>`Page ${p.page}\n${p.text}`).join('\n\n');
      if (format==='html') {
        const body=pages.map(p=>`<section><h2>Page ${p.page}</h2><pre>${escHtml(p.text)}</pre></section>`).join('\n');
        const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escHtml(file.name)+' | PDF text export</title><style>body{font:16px/1.65 system-ui,sans-serif;max-width:900px;margin:40px auto;padding:0 20px;color:#172033}section{border-bottom:1px solid #ddd;padding:18px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}</style></head><body><h1>'+escHtml(file.name)+'</h1>'+body+'</body></html>';
        textDownload(html,title+'.html','text/html;charset=utf-8');
      } else if (format==='rtf') {
        const rtfEscape=s=>String(s).replace(/[\\{}]/g,'\\$&').replace(/\r/g,'').replace(/\n/g,'\\par\n').replace(/[^\x00-\x7f]/g,ch=>'\\u'+(ch.charCodeAt(0)>32767?ch.charCodeAt(0)-65536:ch.charCodeAt(0))+'?');
        textDownload('{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Arial;}}\\f0\\fs22 '+rtfEscape(joined)+'}',title+'.rtf','application/rtf');
      } else if (format==='odt') {
        const Zip=await getZip(),zip=new Zip();
        zip.file('mimetype','application/vnd.oasis.opendocument.text',{compression:'STORE'});
        const paras=joined.split(/\r?\n/).map(line=>'<text:p>'+escXml(line)+'</text:p>').join('');
        zip.file('META-INF/manifest.xml','<?xml version="1.0" encoding="UTF-8"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/></manifest:manifest>');
        zip.file('content.xml','<?xml version="1.0" encoding="UTF-8"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.3"><office:body><office:text>'+paras+'</office:text></office:body></office:document-content>');
        zip.file('styles.xml','<?xml version="1.0" encoding="UTF-8"?><office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.3"><office:styles/></office:document-styles>');
        const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE'});
        download(blob,title+'.odt');
      } else if (format==='epub') {
        const Zip=await getZip(),zip=new Zip(),bookTitle=file.name.replace(/\.pdf$/i,'')||'PDF export';
        zip.file('mimetype','application/epub+zip',{compression:'STORE'});
        zip.file('META-INF/container.xml','<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
        const xhtml=pages.map(p=>`<section epub:type="chapter"><h2>Page ${p.page}</h2><pre>${escHtml(p.text)}</pre></section>`).join('');
        zip.file('OEBPS/chapter.xhtml','<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>'+escXml(bookTitle)+'</title><link rel="stylesheet" href="styles.css"/></head><body><h1>'+escXml(bookTitle)+'</h1>'+xhtml+'</body></html>');
        zip.file('OEBPS/nav.xhtml','<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Contents</title></head><body><nav epub:type="toc"><h1>Contents</h1><ol><li><a href="chapter.xhtml">PDF text</a></li></ol></nav></body></html>');
        zip.file('OEBPS/styles.css','body{font-family:serif;line-height:1.5}pre{white-space:pre-wrap;overflow-wrap:anywhere}section{page-break-before:always}');
        zip.file('OEBPS/content.opf','<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">urn:wordtopdf:'+Date.now()+'</dc:identifier><dc:title>'+escXml(bookTitle)+'</dc:title><dc:language>en</dc:language></metadata><manifest><item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/><item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/><item id="css" href="styles.css" media-type="text/css"/></manifest><spine><itemref idref="chapter"/></spine></package>');
        const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE'});
        download(blob,title+'.epub');
      }
    } finally { await pdf.destroy(); }
  }
  async function epubToPdf(file) {
    checkFile(file,['epub'],MAX_PDF);
    const Zip=await getZip(),zip=await Zip.loadAsync(file);
    const container=await zip.file('META-INF/container.xml')?.async('string');
    if(!container) throw new Error('The EPUB package is missing its container.xml file.');
    const rootPath=/<rootfile[^>]+full-path=["']([^"']+)["']/i.exec(container)?.[1];
    if(!rootPath||!zip.file(rootPath)) throw new Error('Could not locate the EPUB package document.');
    const opf=await zip.file(rootPath).async('string'),parser=new DOMParser(),doc=parser.parseFromString(opf,'application/xml');
    if(doc.querySelector('parsererror')) throw new Error('The EPUB package document is not valid XML.');
    const base=rootPath.includes('/')?rootPath.slice(0,rootPath.lastIndexOf('/')+1):'';
    const items={};
    Array.from(doc.getElementsByTagNameNS('*','item')).forEach(item=>items[item.getAttribute('id')]=item.getAttribute('href'));
    const chapters=[];
    Array.from(doc.getElementsByTagNameNS('*','itemref')).forEach(ref=>{const href=items[ref.getAttribute('idref')];if(href)chapters.push(href);});
    if(!chapters.length) throw new Error('No readable chapters were listed in the EPUB spine.');
    let text='';
    for(const href of chapters){
      const path=(base+href).replace(/\/\.\//g,'/');
      const entry=zip.file(path); if(!entry) continue;
      const xhtml=await entry.async('string'),html=parser.parseFromString(xhtml,'text/html');
      html.querySelectorAll('script,style,nav').forEach(n=>n.remove());
      text += Array.from(html.body.querySelectorAll('h1,h2,h3,h4,p,li,blockquote')).map(n=>n.textContent.trim()).filter(Boolean).join('\n')+'\n\n';
    }
    if(!text.trim()) throw new Error('No readable chapter text was found in this EPUB.');
    await textToPdf(text,file.name.replace(/\.epub$/i,'')||'EPUB document',$('pageSize').value);
  }
  async function renderPdfImages(file, format) {
    const scale=Number($('renderScale')?.value||1.5),pdf=await openPdfJs(file,40),files=[];
    try {
      for(let i=1;i<=pdf.numPages;i++){
        setStatus('Rendering page '+i+' of '+pdf.numPages+'…');
        const {canvas}=await renderPdfPage(pdf,i,scale);
        let blob,ext;
        if(format==='svg'){
          const png=await canvasBlob(canvas,'image/png'),b64=bytesToBase64(new Uint8Array(await png.arrayBuffer()));
          const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}"><image width="${canvas.width}" height="${canvas.height}" xlink:href="data:image/png;base64,${b64}"/></svg>`;
          blob=new Blob([svg],{type:'image/svg+xml'});ext='svg';
        } else if(format==='tiff'){blob=makeTiff(canvas);ext='tiff';}
        else if(format==='bmp'){blob=canvasToBmp(canvas);ext='bmp';}
        else {blob=await canvasBlob(canvas,'image/webp',.9);ext='webp';}
        files.push({name:`page-${String(i).padStart(3,'0')}.${ext}`,data:blob});
        cleanCanvas(canvas);
      }
    } finally { await pdf.destroy(); }
    if(files.length===1) download(files[0].data,files[0].name);
    else await zipDownload(files, safeName(file.name)+'-'+format+'-pages.zip');
  }
  async function rasterPdf(file, mode) {
    const scale=Number($('renderScale')?.value||1.5),threshold=Number($('threshold')?.value||160);
    const canvases=await renderPdfCanvases(file,scale,(canvas)=>{
      if(mode==='background') return;
      const ctx=canvas.getContext('2d',{willReadFrequently:true}),img=ctx.getImageData(0,0,canvas.width,canvas.height),d=img.data;
      for(let i=0;i<d.length;i+=4){
        const gray=Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);
        const value=mode==='bw'?(gray>=threshold?255:0):gray;
        d[i]=d[i+1]=d[i+2]=value;d[i+3]=255;
      }
      ctx.putImageData(img,0,0);
    });
    await canvasesToPdf(canvases,file.name.replace(/\.pdf$/i,'')+'-'+(mode==='bw'?'black-white':mode)+'.pdf');
  }
  async function changePdfBackground(file) {
    const color=$('bgColor').value,scale=Number($('renderScale').value);
    const canvases=await renderPdfCanvases(file,scale,(canvas)=>{
      const ctx=canvas.getContext('2d'),img=ctx.getImageData(0,0,canvas.width,canvas.height),d=img.data,[r,g,b]=rgbFromHex(color);
      // Blend the selected page colour into pixels that are close to white.
      for(let i=0;i<d.length;i+=4){
        if(d[i]>245&&d[i+1]>245&&d[i+2]>245){d[i]=r;d[i+1]=g;d[i+2]=b;}
      }
      ctx.putImageData(img,0,0);
    });
    await canvasesToPdf(canvases,file.name.replace(/\.pdf$/i,'')+'-background.pdf');
  }
  async function flattenPdf(file) {
    const canvases=await renderPdfCanvases(file,1.5,null,35);
    await canvasesToPdf(canvases,file.name.replace(/\.pdf$/i,'')+'-flattened.pdf');
  }
  async function makeNup(file, booklet) {
    checkFile(file,['pdf'],MAX_PDF);const lib=await getPdfLib(),source=await lib.PDFDocument.load(await file.arrayBuffer()),pages=source.getPages();
    if(!pages.length||pages.length>200) throw new Error('Use a PDF with 1 to 200 pages.');
    const outputDoc=await lib.PDFDocument.create(),a4=$('pageSize')?.value!=='letter',paper=booklet?(a4?[841.89,595.28]:[792,612]):(a4?[595.28,841.89]:[612,792]);
    const pageRefs=pages.map(p=>p.ref);
    const embedded=await source.embedPages(pages);
    if(booklet){
      const total=Math.ceil(pages.length/4)*4,order=[];
      for(let s=0;s<total/4;s++){order.push([total-1-s*2,s*2]);order.push([s*2+1,total-2-s*2]);}
      for(const pair of order){
        const sheet=outputDoc.addPage(paper),half=paper[0]/2;
        pair.forEach((index,side)=>{
          if(index>=embedded.length)return;
          const emb=embedded[index],scale=Math.min((half-24)/emb.width,(paper[1]-24)/emb.height);
          const w=emb.width*scale,h=emb.height*scale,x=side*half+(half-w)/2,y=(paper[1]-h)/2;
          sheet.drawPage(emb,{x,y,width:w,height:h});
        });
      }
    } else {
      const count=Number($('pagesPerSheet').value),cols=count===2?2:count===4?2:count===6?2:count===9?3:4,rows=Math.ceil(count/cols);
      const margin=24,cellW=(paper[0]-margin*2)/cols,cellH=(paper[1]-margin*2)/rows;
      for(let start=0;start<embedded.length;start+=count){
        const sheet=outputDoc.addPage(paper);
        for(let k=0;k<count&&start+k<embedded.length;k++){
          const emb=embedded[start+k],col=k%cols,row=Math.floor(k/cols),scale=Math.min((cellW-12)/emb.width,(cellH-12)/emb.height);
          const w=emb.width*scale,h=emb.height*scale,x=margin+col*cellW+(cellW-w)/2,y=paper[1]-margin-(row+1)*cellH+(cellH-h)/2;
          sheet.drawPage(emb,{x,y,width:w,height:h});
        }
      }
    }
    const bytes=await outputDoc.save();download(new Blob([bytes],{type:'application/pdf'}),file.name.replace(/\.pdf$/i,'')+(booklet?'-booklet':'-n-up')+'.pdf');
  }
  async function addHeaderFooter(file) {
    checkFile(file,['pdf'],MAX_PDF);const lib=await getPdfLib(),doc=await lib.PDFDocument.load(await file.arrayBuffer()),font=await doc.embedFont(lib.StandardFonts.Helvetica);
    const header=$('headerText').value,footer=$('footerText').value,size=Number($('fontSize').value),pages=doc.getPages().length;
    if(/[^\x20-\x7e]/.test(header+footer))throw new Error('This preview uses a standard Latin PDF font. Use basic English letters and punctuation in header and footer text.');
    doc.getPages().forEach((page,index)=>{
      const {width,height}=page.getSize(),vars=s=>s.replace(/\{page\}/g,String(index+1)).replace(/\{pages\}/g,String(pages));
      if(header){const text=vars(header);page.drawText(text,{x:36,y:height-30,size,font,color:lib.rgb(.15,.15,.15),maxWidth:width-72});}
      if(footer){const text=vars(footer),w=font.widthOfTextAtSize(text,size);page.drawText(text,{x:(width-w)/2,y:18,size,font,color:lib.rgb(.15,.15,.15)});}
    });
    download(new Blob([await doc.save()],{type:'application/pdf'}),file.name.replace(/\.pdf$/i,'')+'-header-footer.pdf');
  }
  async function addPageBorder(file) {
    checkFile(file,['pdf'],MAX_PDF);const lib=await getPdfLib(),doc=await lib.PDFDocument.load(await file.arrayBuffer()),[r,g,b]=rgbFromHex($('borderColor').value);
    const width=Number($('borderWidth').value),margin=Number($('borderMargin').value);
    doc.getPages().forEach(page=>{
      const {width:w,height:h}=page.getSize();
      if(w<=margin*2||h<=margin*2) return;
      page.drawRectangle({x:margin,y:margin,width:w-margin*2,height:h-margin*2,borderColor:lib.rgb(r/255,g/255,b/255),borderWidth:width,color:lib.rgb(1,1,1),opacity:0,borderOpacity:1});
    });
    download(new Blob([await doc.save()],{type:'application/pdf'}),file.name.replace(/\.pdf$/i,'')+'-border.pdf');
  }
  async function editPageLabels(file) {
    checkFile(file,['pdf'],MAX_PDF);const lib=await getPdfLib(),doc=await lib.PDFDocument.load(await file.arrayBuffer()),pages=doc.getPages();
    const start=Number($('startPage').value),num=Number($('startNumber').value),style=$('labelStyle').value,prefix=$('labelPrefix').value;
    if(start<1||start>pages.length)throw new Error('Start page must be within this PDF.');
    const ctx=doc.context,defaultLabel=ctx.obj({S:lib.PDFName.of('D'),St:lib.PDFNumber.of(1)}),target={S:lib.PDFName.of(style),St:lib.PDFNumber.of(num)};
    if(prefix)target.P=lib.PDFString.of(prefix);
    const nums=start===1?ctx.obj([lib.PDFNumber.of(0),ctx.obj(target)]):ctx.obj([lib.PDFNumber.of(0),defaultLabel,lib.PDFNumber.of(start-1),ctx.obj(target)]);
    const tree=ctx.register(ctx.obj({Nums:nums}));
    doc.catalog.set(lib.PDFName.of('PageLabels'),tree);
    download(new Blob([await doc.save()],{type:'application/pdf'}),file.name.replace(/\.pdf$/i,'')+'-page-labels.pdf');
  }
  async function editBookmarks(file) {
    checkFile(file,['pdf'],MAX_PDF);const lib=await getPdfLib(),doc=await lib.PDFDocument.load(await file.arrayBuffer()),pages=doc.getPages();
    const lines=$('bookmarkTitles').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),pageText=$('bookmarkPages').value.trim();
    let pageNumbers=pageText?parsePageRanges(pageText,pages.length):lines.map((_,i)=>i);
    if(pageNumbers.length!==lines.length)throw new Error('Provide one page number for each non-empty bookmark title, or leave page numbers blank.');
    const items=lines.map((title,i)=>({title,page:pageNumbers[i]}));
    if(items.some(item=>item.page<0||item.page>=pages.length))throw new Error('Every bookmark page must be within this PDF.');
    if(!items.length)throw new Error('Enter at least one bookmark title.');
    const ctx=doc.context,rootDict=ctx.obj({Type:lib.PDFName.of('Outlines')}),rootRef=ctx.register(rootDict),refs=[];
    items.forEach(item=>{
      const dict=ctx.obj({Title:lib.PDFString.of(item.title),Parent:rootRef,Dest:ctx.obj([pages[item.page].ref,lib.PDFName.of('Fit')])});
      refs.push(ctx.register(dict));
    });
    refs.forEach((ref,i)=>{
      const dict=ctx.lookup(ref);
      if(i>0)dict.set(lib.PDFName.of('Prev'),refs[i-1]);
      if(i<refs.length-1)dict.set(lib.PDFName.of('Next'),refs[i+1]);
    });
    rootDict.set(lib.PDFName.of('First'),refs[0]);rootDict.set(lib.PDFName.of('Last'),refs[refs.length-1]);rootDict.set(lib.PDFName.of('Count'),lib.PDFNumber.of(refs.length));
    doc.catalog.set(lib.PDFName.of('Outlines'),rootRef);
    download(new Blob([await doc.save()],{type:'application/pdf'}),file.name.replace(/\.pdf$/i,'')+'-bookmarks.pdf');
  }
  async function duplicatePages(file) {
    checkFile(file,['pdf'],MAX_PDF);
    const ranges=$('duplicatePages').value,after=Number($('insertAfter').value);
    if (!Number.isInteger(after)||after<0||ranges.length>2000) throw Error('Check the insertion position and page range.');
    const bytes=await file.arrayBuffer();
    const result=await new Promise((resolve,reject)=>{
      let worker,timer;const finish=(err,value)=>{clearTimeout(timer);worker?.terminate();err?reject(err):resolve(value);};
      try{worker=new Worker('/assets/js/pdf-duplicate-worker-v162.js');timer=setTimeout(()=>finish(Error('PDF processing timed out. Try a smaller supported file.')),25000);
      worker.onmessage=({data})=>{if(!data?.ok)return finish(Error(data?.error||'PDF duplication failed.'));if(!(data.bytes instanceof ArrayBuffer)||data.bytes.byteLength<8||data.bytes.byteLength>60*MB||new TextDecoder().decode(data.bytes.slice(0,5))!=='%PDF-')return finish(Error('Invalid PDF output.'));finish(null,data.bytes);};
      worker.onerror=()=>finish(Error('Local PDF worker failed. Reload and try again.'));worker.onmessageerror=()=>finish(Error('Invalid worker response.'));worker.postMessage({bytes,ranges,after},[bytes]);}catch(e){finish(e);}
    });
    download(new Blob([result],{type:'application/pdf'}),file.name.replace(/\.pdf$/i,'')+'-duplicated.pdf');
    setStatus('Created a static page copy. Check the page sequence and appearance before sharing. Interactive features are not preserved.','success');
  }
  async function inspectPdfPageSizes(file) {
    checkFile(file,['pdf'],MAX_PDF);
    const bytes=await file.arrayBuffer();
    const pages=await new Promise((resolve,reject)=>{
      const worker=new Worker('/assets/js/pdf-size-worker-v160.js');
      let timer;
      const finish=(err,result)=>{clearTimeout(timer);worker.terminate();err?reject(err):resolve(result);};
      timer=setTimeout(()=>finish(new Error('PDF inspection timed out. Try a smaller supported file.')),20000);
      worker.onmessage=event=>{const data=event.data;if(!data?.ok||!Array.isArray(data.pages)||!data.pages.length||data.pages.length>150)finish(new Error(data?.error||'Invalid page inspection result.'));else finish(null,data.pages);};
      worker.onerror=()=>finish(new Error('The local PDF inspection worker could not load or process the file.'));
      worker.onmessageerror=()=>finish(new Error('The local PDF inspection worker returned invalid data.'));
      try{worker.postMessage(bytes,[bytes]);}catch(err){finish(err);}
    });
    const rows=[['Page','Media width (pt)','Media height (pt)','Crop width (pt)','Crop height (pt)','Media size (mm)','Media size (in)','Crop size (mm)','Crop size (in)','UserUnit','Rotation (degrees)']];
    const mm=(w,h)=>`${(w*25.4/72).toFixed(1)} × ${(h*25.4/72).toFixed(1)}`;
    const inches=(w,h)=>`${(w/72).toFixed(2)} × ${(h/72).toFixed(2)}`;
    for(const p of pages){
      const {mediaWidth:w,mediaHeight:h,cropWidth:cw,cropHeight:ch}=p;
      if(![w,h,cw,ch].every(x=>Number.isFinite(x)&&x>0)||!Number.isSafeInteger(p.page)||!Number.isFinite(p.userUnit)||!Number.isFinite(p.rotation))throw Error('Invalid page dimensions returned.');
      rows.push([p.page,w.toFixed(2),h.toFixed(2),cw.toFixed(2),ch.toFixed(2),mm(w,h),inches(w,h),mm(cw,ch),inches(cw,ch),p.userUnit,p.rotation]);
    }
    textDownload(csvToText(rows),file.name.replace(/\.pdf$/i,'')+'-page-sizes.csv','text/csv;charset=utf-8');
  }

  async function extractPdfAttachments(file) {
    const pdf=await openPdfJs(file,100);
    try {
      const attachments=await pdf.getAttachments();
      if(!attachments||!Object.keys(attachments).length) throw new Error('No embedded file attachments were found in this PDF.');
      const files=[];
      Object.entries(attachments).forEach(([key,item],i)=>{
        const name=item.filename||item.name||('attachment-'+(i+1));
        files.push({name,data:new Uint8Array(item.content)});
      });
      if (files.reduce((total,item)=>total+item.data.byteLength,0)>50*MB) throw new Error('Embedded attachments exceed the 50 MB export limit.');
      await zipDownload(files,safeName(file.name)+'-attachments.zip');
      setStatus('Extracted '+files.length+' attachment(s). Review each file before opening it.','success');
    } finally { await pdf.destroy(); }
  }
  async function addPdfAttachments(file, extras) {
    checkFile(file,['pdf'],MAX_PDF);
    const lib=await getPdfLib(),doc=await lib.PDFDocument.load(await file.arrayBuffer());
    if(!extras.length) throw new Error('Choose at least one attachment file.');
    if(extras.reduce((sum,item)=>sum+item.size,0)>50*MB) throw new Error('Keep the combined attachment size under 50 MB.');
    for(const item of extras) {
      if(item.size>20*MB) throw new Error(item.name+' is larger than 20 MB.');
      await doc.attach(await item.arrayBuffer(),item.name,{mimeType:item.type||'application/octet-stream',description:'Added with WordToPDF'});
    }
    download(new Blob([await doc.save()],{type:'application/pdf'}),file.name.replace(/\.pdf$/i,'')+'-with-attachments.pdf');
  }
  async function extractPdfLinks(file) {
    const pdf=await openPdfJs(file,100),rows=[['Page','Link text','URL','Annotation type']];
    try {
      for(let i=1;i<=pdf.numPages;i++){
        const page=await pdf.getPage(i),annotations=await page.getAnnotations({intent:'display'});
        for(const ann of annotations){
          if(ann.subtype!=='Link') continue;
          const url=ann.url||ann.unsafeUrl||ann.action?.url||'';
          if(url) rows.push([i,ann.title||ann.contents||'',url,ann.subtype]);
        }
      }
    } finally { await pdf.destroy(); }
    if(rows.length===1) throw new Error('No web links were found in the PDF annotations.');
    textDownload(csvToText(rows),file.name.replace(/\.pdf$/i,'')+'-links.csv','text/csv;charset=utf-8');
  }
  function classifyPdfLink(value) {
    let parsed;
    try { parsed = new URL(value); } catch (_) { return 'Invalid absolute URL'; }
    if (!['http:', 'https:'].includes(parsed.protocol)) return 'Unsupported URL scheme';
    if (parsed.username || parsed.password) return 'Warning: embedded credentials';
    const h=parsed.hostname.toLowerCase().replace(/\.$/,'');
    if (h.startsWith('[') || /^\d+(?:\.\d+){3}$/.test(h)) return 'Warning: IP address; network destination not verified';
    if (!h.includes('.') || /(?:^|\.)(?:localhost|local|internal|lan|home\.arpa)$/.test(h)) return 'Warning: local or private-style hostname';
    if (parsed.protocol==='http:') return 'Warning: unencrypted HTTP; reachability not tested';
    return 'HTTPS URL syntax valid; reachability not tested';
  }
  async function checkPdfLinks(file) {
    const pdf=await openPdfJs(file,100),found=[];
    try {
      for(let i=1;i<=pdf.numPages;i++){
        const page=await pdf.getPage(i),annotations=await page.getAnnotations({intent:'display'});
        annotations.filter(a=>a.subtype==='Link').forEach(a=>{
          const url=a.url||a.unsafeUrl||a.action?.url;
          if(typeof url==='string' && url) found.push({page:i,url});
        });
      }
    } finally { await pdf.destroy(); }
    const unique=Array.from(new Map(found.map(x=>[x.url,x])).values()).slice(0,Number($('maxLinks').value));
    if(!unique.length) throw new Error('No external URL annotations were found to review.');
    const rows=[['Page','URL','Local syntax review','Network status']];
    for(const item of unique) rows.push([item.page,item.url,classifyPdfLink(item.url),'Not requested']);
    textDownload(csvToText(rows),file.name.replace(/\.pdf$/i,'')+'-link-check.csv','text/csv;charset=utf-8');
    setStatus('Checked '+unique.length+' URL(s) locally. No destination was contacted; reachability is not verified.','success');
  }
  async function inspectFormFields(file) {
    const pdf=await openPdfJs(file,100),rows=[['Field name','Field type','Value','Read-only','Required']];
    try {
      let fields={};
      if(typeof pdf.getFieldObjects==='function') fields=await pdf.getFieldObjects()||{};
      if(Object.keys(fields).length){
        Object.entries(fields).forEach(([name,list])=>(list||[]).forEach(field=>{
          rows.push([name,field.type||field.fieldType||'Unknown',Array.isArray(field.value)?field.value.join('; '):field.value??'',field.readOnly?'Yes':'No',field.required?'Yes':'No']);
        }));
      } else {
        const lib=await getPdfLib(),doc=await lib.PDFDocument.load(await file.arrayBuffer()),form=doc.getForm();
        form.getFields().forEach(field=>rows.push([field.getName(),field.constructor.name,'','','']));
      }
    } finally { await pdf.destroy(); }
    if(rows.length===1) throw new Error('No supported AcroForm fields were detected. XFA forms are not inspected.');
    textDownload(csvToText(rows),file.name.replace(/\.pdf$/i,'')+'-form-fields.csv','text/csv;charset=utf-8');
  }
  async function readingOrderAudit(file) {
    const pdf=await openPdfJs(file,80),report=[];
    try {
      for(let i=1;i<=pdf.numPages;i++){
        const page=await pdf.getPage(i),content=await page.getTextContent(),items=content.items.filter(x=>x.str&&x.str.trim());
        if(!items.length){report.push(`Page ${i}: no selectable text detected.`);continue;}
        const positions=items.map((item,index)=>({index,text:item.str,x:item.transform?.[4]||0,y:item.transform?.[5]||0}));
        let inversions=0;
        for(let j=1;j<positions.length;j++){
          const a=positions[j-1],b=positions[j];
          if(b.y>a.y+4 || (Math.abs(a.y-b.y)<3 && b.x<a.x-3)) inversions++;
        }
        const columns=new Set(positions.map(p=>Math.round(p.x/40))).size;
        report.push(`Page ${i}: ${items.length} text items, ${inversions} possible reading-order jump(s), ${columns} approximate starting-position bands.`);
        if(inversions) report.push('  Review: extracted text order may not match the visual reading order.');
      }
    } finally { await pdf.destroy(); }
    textDownload(report.join('\n')+'\n\nThis is a heuristic review, not a PDF/UA or accessibility certification.',file.name.replace(/\.pdf$/i,'')+'-reading-order-report.txt');
  }
  async function accessibilityAudit(file) {
    const pdf=await openPdfJs(file,80),lines=[],meta=await pdf.getMetadata().catch(()=>({info:{}})),info=meta.info||{};
    try {
      lines.push('PDF accessibility indicators');
      lines.push('Title metadata: '+(info.Title||'Not set'));
      lines.push('Author metadata: '+(info.Author||'Not set'));
      lines.push('Language metadata: '+(info.Language||'Not exposed by the PDF reader'));
      lines.push('Tagged structure: will inspect page structure trees');
      let tagged=0,empty=0,annotations=0;
      for(let i=1;i<=pdf.numPages;i++){
        const page=await pdf.getPage(i),text=await page.getTextContent(),tree=await page.getStructTree().catch(()=>null),ann=await page.getAnnotations({intent:'display'});
        if(tree&&tree.children&&tree.children.length) tagged++;
        if(!text.items.some(x=>x.str&&x.str.trim())) empty++;
        annotations+=ann.length;
      }
      lines.push(`Pages: ${pdf.numPages}`);
      lines.push(`Pages with an exposed structure tree: ${tagged}`);
      lines.push(`Pages without selectable text: ${empty}`);
      lines.push(`Interactive annotations detected: ${annotations}`);
      lines.push('');
      lines.push('Review manually: document language, heading hierarchy, meaningful link text, alternative text for images, reading order, contrast, keyboard operation and form labels.');
      lines.push('This checker reports selected indicators only. It does not certify PDF/UA, WCAG conformance or legal accessibility compliance.');
    } finally { await pdf.destroy(); }
    textDownload(lines.join('\n'),file.name.replace(/\.pdf$/i,'')+'-accessibility-report.txt');
  }
  async function extractPdfTables(file) {
    const pdf=await openPdfJs(file,60),data=[];
    let maxColumns=0,totalItems=0;
    try {
      for(let i=1;i<=pdf.numPages;i++){
        const page=await pdf.getPage(i),content=await page.getTextContent();
        const items=content.items.filter(x=>x.str&&x.str.trim()).map(x=>({text:x.str.trim(),x:x.transform?.[4]||0,y:x.transform?.[5]||0,width:Math.max(0,Number(x.width)||0)}));
        totalItems+=items.length;
        if(totalItems>30000)throw Error('Too many text items. Extract a smaller page range first.');
        const lines=[];
        items.sort((a,b)=>b.y-a.y||a.x-b.x).forEach(item=>{
          let line=lines[lines.length-1];
          if(!line||Math.abs(line.y-item.y)>=3){line={y:item.y,items:[]};lines.push(line);}
          line.items.push(item);
        });
        lines.forEach((line,index)=>{
          line.items.sort((a,b)=>a.x-b.x);
          const cells=[];let right=null;
          for(const item of line.items){
            if(right===null||item.x-right>12)cells.push(item.text);
            else cells[cells.length-1]+=' '+item.text;
            right=Math.max(right===null?item.x:right,item.x+item.width);
          }
          if(cells.length>100)throw Error('A detected row has more than 100 cells. Extract a smaller table or review the source manually.');
          if(cells.length>1){maxColumns=Math.max(maxColumns,cells.length);data.push([i,index+1,...cells]);}
        });
      }
    } finally { await pdf.destroy(); }
    if(!data.length) throw new Error('No likely multi-column text rows were found. This tool detects text spacing, not scanned table borders.');
    if(data.length*maxColumns>500000)throw Error('The detected table is too large. Extract fewer pages.');
    const rows=[['Page','Row',...Array.from({length:maxColumns},(_,i)=>'Column '+(i+1))]];
    for(const row of data){while(row.length<maxColumns+2)row.push('');rows.push(row);}
    textDownload(csvToText(rows),file.name.replace(/\.pdf$/i,'')+'-tables.csv','text/csv;charset=utf-8');
  }

  async function redactionAudit(file) {
    const pdf=await openPdfJs(file,80),lines=['PDF redaction review',''];
    let redactAnnotations=0,overlaps=0,selectable=0;
    try {
      for(let i=1;i<=pdf.numPages;i++){
        const page=await pdf.getPage(i),viewport=page.getViewport({scale:1}),annotations=await page.getAnnotations({intent:'display'}),content=await page.getTextContent();
        const redactions=annotations.filter(a=>String(a.subtype||'').toLowerCase()==='redact'||String(a.fieldName||'').toLowerCase().includes('redact'));
        redactAnnotations+=redactions.length;
        if(content.items.some(x=>x.str&&x.str.trim())) selectable++;
        if($('checkTextOverlap').checked&&redactions.length){
          for(const ann of redactions){
            if(!ann.rect) continue;
            const rect=viewport.convertToViewportRectangle(ann.rect),left=Math.min(rect[0],rect[2]),right=Math.max(rect[0],rect[2]),top=Math.min(rect[1],rect[3]),bottom=Math.max(rect[1],rect[3]);
            for(const item of content.items){
              if(!item.str||!item.str.trim()) continue;
              const tx=viewport.convertToViewportPoint(item.transform?.[4]||0,item.transform?.[5]||0),x=tx[0],y=tx[1],w=(item.width||0),h=Math.max(2,Math.abs(item.transform?.[3]||item.transform?.[0]||10));
              if(x<right&&x+w>left&&y-h<bottom&&y>top){overlaps++;break;}
            }
          }
        }
        lines.push(`Page ${i}: ${redactions.length} explicit redaction annotation(s), ${content.items.filter(x=>x.str&&x.str.trim()).length} selectable text item(s).`);
      }
    } finally { await pdf.destroy(); }
    lines.push('',`Explicit redaction annotations detected: ${redactAnnotations}`,`Pages with selectable text: ${selectable}`,`Redaction regions with overlapping selectable text: ${overlaps}`);
    lines.push('Important: this is a heuristic audit. It may not detect black rectangles drawn as ordinary page content, hidden layers, OCR text or every PDF annotation. Do not treat a clean report as proof that sensitive content has been permanently removed. Use a trusted redaction workflow and inspect the exported file.');
    textDownload(lines.join('\n'),file.name.replace(/\.pdf$/i,'')+'-redaction-audit.txt');
  }
  async function batchRename(files) {
    if(files.length<1) throw new Error('Choose one or more PDF files.');
    if(files.reduce((sum,item)=>sum+item.size,0)>150*MB) throw new Error('Keep the combined PDF size under 150 MB.');
    const pattern=$('renamePattern').value.trim()||'{index}-{name}',Zip=await getZip(),zip=new Zip(),used=new Set(),date=new Date().toISOString().slice(0,10);
    files.forEach((file,i)=>{
      checkFile(file,['pdf'],MAX_PDF);
      let name=pattern.replace(/\{index\}/g,String(i+1).padStart(2,'0')).replace(/\{name\}/g,safeName(file.name)).replace(/\{date\}/g,date);
      name=name.replace(/[\\/:*?"<>|]+/g,'-').replace(/\.pdf$/i,'');
      let candidate=name+'.pdf',suffix=2;
      while(used.has(candidate.toLowerCase())) candidate=name+'-'+suffix+++'.pdf';
      used.add(candidate.toLowerCase());zip.file(candidate,file);
    });
    const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE'});
    download(blob,'renamed-pdf-files.zip');
  }

  async function stripImageMetadata(file) {
    const {canvas}=await imageToCanvas(file),mime=$('outputFormat').value;
    if(mime==='image/jpeg'){const ctx=canvas.getContext('2d');ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='source-over';}
    const blob=await canvasBlob(canvas,mime,.92),ext=mime==='image/jpeg'?'jpg':mime==='image/webp'?'webp':'png';
    download(blob,safeName(file.name)+ '-clean.'+ext);
    setStatus('Re-encoded the image without carrying over its original EXIF metadata. Animation, embedded profiles and some format-specific details are not retained.','success');
  }
  async function changeImageDpi(file) {
    const {canvas}=await imageToCanvas(file),dpi=Number($('dpi').value);
    let mime=file.type==='image/jpeg'?'image/jpeg':'image/png',blob=await canvasBlob(canvas,mime,.95),bytes=new Uint8Array(await blob.arrayBuffer()),out;
    if(mime==='image/jpeg') out=setJpegDpi(bytes,dpi);
    else out=setPngDpi(bytes,dpi);
    download(new Blob([out],{type:mime}),safeName(file.name)+'-'+dpi+'dpi.'+(mime==='image/jpeg'?'jpg':'png'));
    setStatus('Updated print-resolution metadata to '+dpi+' DPI. Pixel dimensions and image detail were not increased.','success');
  }
  async function imageToIco(file) {
    const {img}=await imageToCanvas(file),sizes=$('iconSizes').value==='small'?[16,32,48]:$('iconSizes').value==='large'?[32,64,128,256]:[16,32,48,64,128,256],images=[];
    for(const size of sizes){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
      const ctx=canvas.getContext('2d');ctx.clearRect(0,0,size,size);
      const scale=Math.min(size/img.naturalWidth,size/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;
      ctx.drawImage(img,(size-w)/2,(size-h)/2,w,h);
      const png=await canvasBlob(canvas,'image/png');images.push({size,bytes:new Uint8Array(await png.arrayBuffer())});
    }
    download(makeIco(images),safeName(file.name)+'.ico');
  }
  async function decodeIcoDib(data, entry) {
    if (data.length < 40) throw new Error('The selected ICO image has an incomplete DIB header.');
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const headerSize = view.getUint32(0, true);
    if (headerSize < 40 || headerSize > data.length) throw new Error('This ICO uses an unsupported DIB header.');
    const dibWidth = view.getInt32(4, true), dibHeight = view.getInt32(8, true);
    const planes = view.getUint16(12, true), bits = view.getUint16(14, true), compression = view.getUint32(16, true);
    const colorsUsed = view.getUint32(32, true);
    const width = Math.abs(dibWidth), rawHeight = Math.abs(dibHeight);
    const height = rawHeight === entry.h * 2 ? entry.h : rawHeight;
    if (!width || !height || width !== entry.w || height !== entry.h || planes !== 1 || ![24, 32].includes(bits) || compression !== 0) {
      throw new Error('This legacy ICO DIB variant is unsupported. PNG-backed entries and uncompressed 24-bit or 32-bit DIB entries are supported.');
    }
    const paletteEntries = colorsUsed || 0;
    const pixelOffset = headerSize + paletteEntries * 4;
    const rowStride = Math.floor((width * bits + 31) / 32) * 4;
    const pixelBytes = rowStride * height;
    if (pixelOffset + pixelBytes > data.length) throw new Error('The selected ICO pixel data is incomplete.');
    const maskStride = Math.floor((width + 31) / 32) * 4;
    const maskOffset = pixelOffset + pixelBytes;
    const hasMask = maskOffset + maskStride * height <= data.length;
    const imageData = new ImageData(width, height);
    let hasUsefulAlpha = false;
    for (let y = 0; y < height; y++) {
      const sourceY = dibHeight > 0 ? height - 1 - y : y;
      for (let x = 0; x < width; x++) {
        const source = pixelOffset + sourceY * rowStride + x * (bits / 8);
        const target = (y * width + x) * 4;
        imageData.data[target] = data[source + 2];
        imageData.data[target + 1] = data[source + 1];
        imageData.data[target + 2] = data[source];
        const alpha = bits === 32 ? data[source + 3] : 255;
        imageData.data[target + 3] = alpha;
        if (alpha) hasUsefulAlpha = true;
      }
    }
    if (hasMask && (bits === 24 || !hasUsefulAlpha)) {
      for (let y = 0; y < height; y++) {
        const maskY = dibHeight > 0 ? height - 1 - y : y;
        for (let x = 0; x < width; x++) {
          const maskByte = data[maskOffset + maskY * maskStride + (x >> 3)];
          if (maskByte & (0x80 >> (x & 7))) imageData.data[(y * width + x) * 4 + 3] = 0;
          else imageData.data[(y * width + x) * 4 + 3] = 255;
        }
      }
    } else if (bits === 32 && !hasUsefulAlpha) {
      for (let i = 3; i < imageData.data.length; i += 4) imageData.data[i] = 255;
    }
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    canvas.getContext('2d').putImageData(imageData, 0, 0);
    return await canvasBlob(canvas, 'image/png');
  }
  async function icoToPng(file) {
    checkFile(file,null,MAX_IMAGE);
    const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    if(bytes.length<22||view.getUint16(0,true)!==0||view.getUint16(2,true)!==1) throw new Error('This file does not contain a valid ICO directory.');
    const count=view.getUint16(4,true);if(!count)throw new Error('The ICO file contains no image entries.');
    const entries=[];
    for(let i=0;i<count;i++){const p=6+i*16;if(p+16>bytes.length)break;entries.push({w:bytes[p]||256,h:bytes[p+1]||256,size:view.getUint32(p+8,true),offset:view.getUint32(p+12,true)});}
    if(!entries.length)throw new Error('No readable ICO image entries were found.');
    const entry=$('iconChoice').value==='first'?entries[0]:entries.reduce((best,item)=>item.w*item.h>best.w*best.h?item:best,entries[0]);
    if(entry.offset<6+count*16||entry.size<8||entry.offset+entry.size>bytes.length)throw new Error('The selected icon image is incomplete or outside the ICO file.');
    const data=bytes.slice(entry.offset,entry.offset+entry.size);
    let blob;
    if(data[0]===0x89&&data[1]===0x50&&data[2]===0x4e&&data[3]===0x47) blob=new Blob([data],{type:'image/png'});
    else blob=await decodeIcoDib(data,entry);
    download(blob,safeName(file.name)+'-'+entry.w+'x'+entry.h+'.png');
  }
  function sanitizeSvg(source) {
    if (/<\s*(script|foreignObject)\b/i.test(source) || /\son[a-z]+\s*=/i.test(source) || /(?:href|src)\s*=\s*["']\s*(?:https?:|\/\/|file:|javascript:|data:text\/html)/i.test(source) || /url\(\s*["']?(?:https?:|\/\/|file:|data:text\/html)/i.test(source) || /@import\s+(?:url\(\s*)?["']?\s*(?:https?:|\/\/|file:)/i.test(source)) {
      throw new Error('This SVG contains active or external content. Remove scripts, event handlers and external resources first.');
    }
    const doc=new DOMParser().parseFromString(source,'image/svg+xml');
    if(doc.querySelector('parsererror')||!doc.documentElement||doc.documentElement.localName!=='svg') throw new Error('The file is not valid SVG markup.');
    return new XMLSerializer().serializeToString(doc.documentElement);
  }
  async function svgToCanvas(file, width) {
    checkFile(file,['svg'],10*MB);
    const source=await file.text(),safe=sanitizeSvg(source),blob=new Blob([safe],{type:'image/svg+xml'}),url=URL.createObjectURL(blob);
    try{
      const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('The SVG could not be rendered by this browser.'));img.src=url;});
      const w=Number(width||img.naturalWidth||1200),h=Math.max(1,Math.round(w*(img.naturalHeight||img.naturalWidth)/Math.max(1,img.naturalWidth)));
      if(w*h>40000000)throw new Error('The requested SVG output dimensions are too large.');
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');
      if(!$('transparentBg')?.checked){ctx.fillStyle=$('svgBackground')?.value||'#ffffff';ctx.fillRect(0,0,w,h);}
      ctx.drawImage(img,0,0,w,h);return canvas;
    }finally{URL.revokeObjectURL(url);}
  }
  async function svgToPng(file) {
    const canvas=await svgToCanvas(file,$('svgWidth').value),blob=await canvasBlob(canvas,'image/png');
    download(blob,safeName(file.name)+'.png');
  }
  async function svgToPdf(file) {
    const canvas=await svgToCanvas(file,1800);
    await localRasterPdf([{canvas,width:canvas.width*.5,height:canvas.height*.5}],safeName(file.name)+'.pdf');
    setStatus('Created a PDF with a rasterized SVG image. SVG vectors are not retained as editable PDF paths.','success');
  }
  async function gifFrames(file, toPdf) {
    const frames=await extractGifFrames(file,Number($('maxFrames').value));
    if(toPdf){
      const items=[];
      for(const frame of frames){const bitmap=await createImageBitmap(frame.blob);try{const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext('2d').drawImage(bitmap,0,0);items.push({canvas,width:canvas.width,height:canvas.height});}finally{bitmap.close();}}
      await localRasterPdf(items,safeName(file.name)+'-frames.pdf');
    } else {
      await zipDownload(frames.map((frame,i)=>({name:'frame-'+String(i+1).padStart(3,'0')+'.png',data:frame.blob})),safeName(file.name)+'-frames.zip');
    }
    setStatus('Processed '+frames.length+' frame(s). Timing and animation metadata are not included in the extracted still images.','success');
  }
  async function splitImage(file) {
    const {canvas}=await imageToCanvas(file),rows=Number($('rows').value),cols=Number($('columns').value);
    if(rows*cols>200)throw new Error('Choose a grid with no more than 200 tiles.');
    if(rows>canvas.height||cols>canvas.width)throw new Error('Choose fewer rows and columns than the image pixel dimensions.');
    const files=[];
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const x=Math.round(c*canvas.width/cols),y=Math.round(r*canvas.height/rows),right=Math.round((c+1)*canvas.width/cols),bottom=Math.round((r+1)*canvas.height/rows),tile=document.createElement('canvas');
      tile.width=right-x;tile.height=bottom-y;tile.getContext('2d').drawImage(canvas,x,y,tile.width,tile.height,0,0,tile.width,tile.height);
      files.push({name:`tile-r${r+1}-c${c+1}.png`,data:await canvasBlob(tile,'image/png')});
    }
    await zipDownload(files,safeName(file.name)+'-tiles.zip');
  }
  async function makeCollage(files) {
    if(files.length<2||files.length>30)throw new Error('Choose between 2 and 30 images.');
    if(files.reduce((sum,item)=>sum+item.size,0)>100*MB)throw new Error('Keep the combined image size under 100 MB.');
    const images=[];for(const f of files)images.push(await getImage(f));
    const cols=Number($('columns').value),gap=Number($('gap').value),cell=500,rows=Math.ceil(images.length/cols),canvas=document.createElement('canvas');
    canvas.width=cols*cell+(cols+1)*gap;canvas.height=rows*cell+(rows+1)*gap;
    if(canvas.width*canvas.height>40000000)throw new Error('The collage is too large.');
    const ctx=canvas.getContext('2d');ctx.fillStyle=$('bgColor').value;ctx.fillRect(0,0,canvas.width,canvas.height);
    images.forEach((img,i)=>{
      const col=i%cols,row=Math.floor(i/cols),x=gap+col*(cell+gap),y=gap+row*(cell+gap),scale=$('imageFit').value==='cover'?Math.max(cell/img.naturalWidth,cell/img.naturalHeight):Math.min(cell/img.naturalWidth,cell/img.naturalHeight);
      const w=img.naturalWidth*scale,h=img.naturalHeight*scale;ctx.save();ctx.beginPath();ctx.rect(x,y,cell,cell);ctx.clip();ctx.drawImage(img,x+(cell-w)/2,y+(cell-h)/2,w,h);ctx.restore();
    });
    const mime=$('outputFormat').value;download(await canvasBlob(canvas,mime,.92), 'image-collage.'+(mime==='image/jpeg'?'jpg':'png'));
  }
  async function loadPickerImage(file) {
    if(pickedImage)cleanCanvas(pickedImage);pickedImage=null;$('pickerCanvas').hidden=true;
    const {canvas}=await imageToCanvas(file);
    const picker=$('pickerCanvas'),maxW=900,scale=Math.min(1,maxW/canvas.width,900/canvas.height);
    pickedImage=canvas;
    picker.width=Math.max(1,Math.round(canvas.width*scale));picker.height=Math.max(1,Math.round(canvas.height*scale));
    picker.getContext('2d').drawImage(canvas,0,0,picker.width,picker.height);picker.hidden=false;
    setStatus('Click any point in the image to read its HEX, RGB and HSL colour values.','success');
  }
  async function extractPalette(file) {
    const {canvas}=await imageToCanvas(file),ctx=canvas.getContext('2d',{willReadFrequently:true}),w=canvas.width,h=canvas.height;
    const sample=document.createElement('canvas');sample.width=Math.min(120,w);sample.height=Math.min(120,h);sample.getContext('2d').drawImage(canvas,0,0,sample.width,sample.height);
    const data=sample.getContext('2d',{willReadFrequently:true}).getImageData(0,0,sample.width,sample.height).data,pixels=[];
    for(let i=0;i<data.length;i+=16)if(data[i+3]>200)pixels.push([data[i],data[i+1],data[i+2]]);
    const k=Number($('paletteSize').value);let centres=[];
    for(let i=0;i<k;i++)centres.push(pixels[Math.floor(i*pixels.length/k)]||[0,0,0]);
    for(let iter=0;iter<10;iter++){
      const sums=Array.from({length:k},()=>[0,0,0,0]);
      pixels.forEach(p=>{let best=0,dist=Infinity;centres.forEach((c,i)=>{const d=(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2;if(d<dist){dist=d;best=i;}});sums[best][0]+=p[0];sums[best][1]+=p[1];sums[best][2]+=p[2];sums[best][3]++;});
      centres=sums.map((s,i)=>s[3]?[Math.round(s[0]/s[3]),Math.round(s[1]/s[3]),Math.round(s[2]/s[3])]:centres[i]);
    }
    const rows=centres.map((c,i)=>({hex:rgbToHex(...c),rgb:`${c[0]}, ${c[1]}, ${c[2]}`,count:pixels.filter(p=>(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2<2500).length}));
    setOutput(rows.map(x=>`${x.hex}\tRGB(${x.rgb})\t${x.count} sampled pixels`).join('\n'));
    resultPanel.querySelectorAll('.upcoming-swatches').forEach(node=>node.remove());
    resultPanel.hidden=false;
    const swatches=element('div',{class:'upcoming-swatches'});
    rows.forEach(x=>{const sw=element('div',{class:'upcoming-swatch'});const chip=element('span',{class:'upcoming-swatch-chip'});chip.style.background=x.hex;sw.append(chip,element('strong',{},x.hex),element('small',{},`RGB ${x.rgb}`));swatches.append(sw);});
    resultPanel.append(swatches);
    textDownload(rows.map(x=>[x.hex,x.rgb,x.count].map(csvEscape).join(',')).join('\n'),'image-palette.csv','text/csv;charset=utf-8');
  }
  async function upscaleImage(file) {
    const {img}=await imageToCanvas(file),factor=Number($('scaleFactor').value),w=img.naturalWidth*factor,h=img.naturalHeight*factor;
    if(w*h>40000000||w>12000||h>12000)throw new Error('The enlarged image would exceed the browser output limit.');
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,w,h);
    const mime=$('outputFormat').value,blob=await canvasBlob(canvas,mime,.94);
    download(blob,safeName(file.name)+'-'+factor+'x.'+(mime==='image/jpeg'?'jpg':mime==='image/webp'?'webp':'png'));
    setStatus('Image enlarged with standard browser resampling. This is not AI super-resolution and cannot restore missing detail.','success');
  }

  async function docxMetadataRemove(file) {
    checkFile(file,['docx'],MAX_PDF);
    const Zip=await getZip(),zip=await Zip.loadAsync(file);
    if(Object.keys(zip.files).length>2500)throw new Error('Document has too many archive entries.');
    async function parsePart(path,required=false){
      const part=zip.file(path);if(!part){if(required)throw new Error('Required DOCX package part is missing: '+path);return null;}
      if(part._data?.uncompressedSize>20*MB)throw new Error('DOCX XML exceeds the browser processing limit.');
      const text=await part.async('string');if(text.length>20*MB)throw new Error('DOCX XML exceeds the browser processing limit.');
      const xml=new DOMParser().parseFromString(text,'application/xml');if(xml.querySelector('parsererror'))throw new Error('Invalid DOCX package XML: '+path);return xml;
    }
    const main=await parsePart('word/document.xml',true),rels=await parsePart('_rels/.rels',true),types=await parsePart('[Content_Types].xml',true);
    const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    if(main.documentElement.namespaceURI!==ns||main.documentElement.localName!=='document'||!main.getElementsByTagNameNS(ns,'body').length)throw new Error('Invalid DOCX main document.');
    if(!Array.from(types.getElementsByTagNameNS('*','Override')).some(e=>e.getAttribute('PartName')==='/word/document.xml'&&e.getAttribute('ContentType')==='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'))throw new Error('Not a standard DOCX content type.');
    const core=await parsePart('docProps/core.xml'),app=await parsePart('docProps/app.xml');
    function removeFields(xml,fields){for(const name of fields)Array.from(xml.getElementsByTagNameNS('*',name)).forEach(node=>node.remove());}
    const serializer=new XMLSerializer();
    if(core){removeFields(core,['title','subject','creator','keywords','description','lastModifiedBy','revision','created','modified','category','contentStatus','identifier','language','version','lastPrinted']);zip.file('docProps/core.xml',serializer.serializeToString(core));}
    if(app){removeFields(app,['Application','AppVersion','Company','Manager','Template','HyperlinkBase','TotalTime','Pages','Words','Characters','CharactersWithSpaces','Lines','Paragraphs']);zip.file('docProps/app.xml',serializer.serializeToString(app));}
    if(zip.file('docProps/custom.xml'))zip.remove('docProps/custom.xml');
    Array.from(rels.getElementsByTagNameNS('*','Relationship')).forEach(rel=>{if(/custom-properties$/i.test(rel.getAttribute('Type')||'')&&['docProps/custom.xml','/docProps/custom.xml'].includes(rel.getAttribute('Target')))rel.remove();});
    zip.file('_rels/.rels',serializer.serializeToString(rels));
    Array.from(types.getElementsByTagNameNS('*','Override')).forEach(node=>{if(node.getAttribute('PartName')==='/docProps/custom.xml')node.remove();});
    zip.file('[Content_Types].xml',serializer.serializeToString(types));
    const blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE'});
    download(blob,safeName(file.name)+'-metadata-cleaned.docx');
    setStatus('Removed selected package-level DOCX properties. Comments, tracked changes, embedded media metadata and personal information inside document content may remain.','success');
  }
  async function docxToMarkdown(file) {
    checkFile(file,['docx'],MAX_PDF);
    const Zip=await getZip(),zip=await Zip.loadAsync(file),entry=zip.file('word/document.xml');
    if(!entry)throw new Error('The DOCX file is missing word/document.xml.');
    const xml=await entry.async('string'),doc=new DOMParser().parseFromString(xml,'application/xml');
    if(doc.querySelector('parsererror'))throw new Error('The DOCX document XML could not be parsed.');
    const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main',body=doc.getElementsByTagNameNS(ns,'body')[0];
    if(!body)throw new Error('No main document body was found.');
    function runText(run){
      let value='';
      Array.from(run.childNodes).forEach(child=>{
        if(child.nodeType!==1)return;
        if(child.localName==='t')value+=child.textContent;
        else if(child.localName==='tab')value+='\t';
        else if(child.localName==='br'||child.localName==='cr')value+='\n';
      });
      const props=run.getElementsByTagNameNS(ns,'rPr')[0],bold=props&&props.getElementsByTagNameNS(ns,'b').length,italic=props&&props.getElementsByTagNameNS(ns,'i').length;
      if(bold)value='**'+value+'**';if(italic)value='*'+value+'*';return value;
    }
    const out=[];
    for(const child of Array.from(body.children)){
      if(child.localName==='p'){
        const pPr=child.getElementsByTagNameNS(ns,'pPr')[0],style=pPr?.getElementsByTagNameNS(ns,'pStyle')[0]?.getAttributeNS(ns,'val')||'';
        const text=Array.from(child.getElementsByTagNameNS(ns,'r')).map(runText).join('').trim();
        if(!text){out.push('');continue;}
        const heading=/Heading([1-6])/i.exec(style);
        const numbered=pPr&&pPr.getElementsByTagNameNS(ns,'numPr').length;
        out.push(heading?'#'.repeat(Number(heading[1]))+' '+text:numbered?'- '+text:text);
      } else if(child.localName==='tbl'){
        const rows=Array.from(child.getElementsByTagNameNS(ns,'tr')).map(tr=>Array.from(tr.getElementsByTagNameNS(ns,'tc')).map(tc=>Array.from(tc.getElementsByTagNameNS(ns,'t')).map(t=>t.textContent).join(' ').replace(/\s+/g,' ').trim()));
        if(rows.length){out.push('| '+rows[0].map(x=>x.replace(/\|/g,'\\|')).join(' | ')+' |');out.push('| '+rows[0].map(()=> '---').join(' | ')+' |');rows.slice(1).forEach(row=>out.push('| '+row.map(x=>x.replace(/\|/g,'\\|')).join(' | ')+' |'));out.push('');}
      }
    }
    const markdown=out.join('\n').trim();
    if(!markdown)throw new Error('No supported paragraph or table text was found.');
    textDownload(markdown,safeName(file.name)+'.md','text/markdown;charset=utf-8');
    setStatus('Converted supported DOCX headings, paragraphs, lists and tables to Markdown. Complex layout, images, fields and tracked changes are not reproduced.','success');
  }
  function minifyHtml(source, preserveConditional) {
    // Tokenize tags with quoted attributes and preserve entire raw-text blocks.
    // Never substitute placeholder strings that may already occur in user source.
    const text=String(source||'');let out='',i=0;
    const raw=new Set(['pre','textarea','script','style','title','xmp','iframe','noembed','noframes','plaintext','noscript','svg','math','template']);
    while(i<text.length){
      if(text.startsWith('<!--',i)){
        const end=text.indexOf('-->',i+4);if(end<0){out+=text.slice(i);break;}
        const comment=text.slice(i,end+3);
        if(preserveConditional&&/^(?:<!--\s*\[if|<!--\s*<!\[endif)/i.test(comment))out+=comment;
        i=end+3;continue;
      }
      if(text[i]==='<'&&/[a-zA-Z!/?]/.test(text[i+1]||'')){
        let j=i+1,quote='';for(;j<text.length;j++){const c=text[j];if(quote){if(c===quote)quote='';}else if(c==='"'||c==="'")quote=c;else if(c==='>')break;}
        if(j===text.length){out+=text.slice(i);break;}
        const tag=text.slice(i,j+1),name=/^<([a-z][a-z0-9:-]*)\b/i.exec(tag)?.[1]?.toLowerCase();
        if(name&&raw.has(name)){
          if(name==='plaintext'){out+=text.slice(i);break;}
          const close=new RegExp('</'+name+'\\s*>','ig');close.lastIndex=j+1;const match=close.exec(text);
          if(!match){out+=text.slice(i);break;}
          let end=close.lastIndex;if(['svg','math','template','noscript'].includes(name)){while(close.exec(text))end=close.lastIndex;}out+=text.slice(i,end);i=end;continue;
        }
        out+=tag;i=j+1;continue;
      }
      const next=text.indexOf('<',i+1),end=next<0?text.length:next,chunk=text.slice(i,end);
      // Keep all text-node whitespace, including CSS white-space:pre contexts.
      out+=chunk;i=end;
    }
    return out;
  }

  async function runTool() {
    const files=getFiles(),file=files[0];
    if (slug==='txt-to-pdf') { if($('upText').value.length>250000)throw new Error('Keep the text under 250,000 characters.'); return textToPdf($('upText').value,'Text document',$('pageSize').value); }
    if (slug==='markdown-to-pdf') { if($('upText').value.length>250000)throw new Error('Keep the Markdown under 250,000 characters.'); return textToPdf($('upText').value,'Markdown document',$('pageSize').value,'markdown'); }
    if (slug==='csv-to-pdf') {
      return csvToPdf(file);
    }
    if (slug==='html-minifier') {
      if($('upText').value.length>2*1024*1024)throw new Error('Keep the HTML source under 2 MB.');
      const result=minifyHtml($('upText').value,$('preserveConditional').checked);
      setOutput(result);textDownload(result,'minified.html','text/html;charset=utf-8');setStatus('HTML minified in conservative mode. Review the result in your own test environment.','success');return;
    }
    if (slug==='pdf-to-html') return pdfToTextFormat(file,'html');
    if (slug==='pdf-to-epub') return pdfToTextFormat(file,'epub');
    if (slug==='pdf-to-rtf') return pdfToTextFormat(file,'rtf');
    if (slug==='pdf-to-odt') return pdfToTextFormat(file,'odt');
    if (slug==='epub-to-pdf') return epubToPdf(file);
    if (slug==='pdf-to-svg') return renderPdfImages(file,'svg');
    if (slug==='pdf-to-tiff') return renderPdfImages(file,'tiff');
    if (slug==='pdf-to-webp') return renderPdfImages(file,'webp');
    if (slug==='pdf-to-bmp') return renderPdfImages(file,'bmp');
    if (slug==='svg-to-pdf') return svgToPdf(file);
    if (slug==='svg-to-png') return svgToPng(file);
    if (slug==='gif-frame-extractor') return gifFrames(file,false);
    if (slug==='gif-to-pdf') return gifFrames(file,true);
    if (slug==='image-metadata-remover') return stripImageMetadata(file);
    if (slug==='image-dpi-changer') return changeImageDpi(file);
    if (slug==='image-to-ico') return imageToIco(file);
    if (slug==='ico-to-png') return icoToPng(file);
    if (slug==='image-splitter') return splitImage(file);
    if (slug==='image-collage-maker') return makeCollage(files);
    if (slug==='image-color-picker') return loadPickerImage(file);
    if (slug==='image-palette-extractor') return extractPalette(file);
    if (slug==='image-upscaler') return upscaleImage(file);
    if (slug==='docx-metadata-remover') return docxMetadataRemove(file);
    if (slug==='docx-to-markdown') return docxToMarkdown(file);
    if (slug==='pdf-batch-rename') return batchRename(files);
    if (slug==='pdf-booklet-maker') return makeNup(file,true);
    if (slug==='n-up-pdf-maker') return makeNup(file,false);
    if (slug==='pdf-header-and-footer') return addHeaderFooter(file);
    if (slug==='pdf-page-background-changer') return changePdfBackground(file);
    if (slug==='pdf-page-border') return addPageBorder(file);
    if (slug==='flatten-pdf') return flattenPdf(file);
    if (slug==='pdf-bookmark-editor') return editBookmarks(file);
    if (slug==='extract-pdf-attachments') return extractPdfAttachments(file);
    if (slug==='add-attachments-to-pdf') return addPdfAttachments(file,Array.from($('upExtra').files||[]));
    if (slug==='pdf-link-extractor') return extractPdfLinks(file);
    if (slug==='pdf-link-checker') return checkPdfLinks(file);
    if (slug==='pdf-page-label-editor') return editPageLabels(file);
    if (slug==='pdf-redaction-audit') return redactionAudit(file);
    if (slug==='pdf-page-size-checker') return inspectPdfPageSizes(file);
    if (slug==='pdf-to-grayscale') return rasterPdf(file,'gray');
    if (slug==='pdf-to-black-and-white') return rasterPdf(file,'bw');
    if (slug==='pdf-page-duplicator') return duplicatePages(file);
    if (slug==='pdf-reading-order-checker') return readingOrderAudit(file);
    if (slug==='pdf-accessibility-checker') return accessibilityAudit(file);
    if (slug==='pdf-table-extractor') return extractPdfTables(file);
    if (slug==='pdf-form-field-inspector') return inspectFormFields(file);
    throw new Error('This tool is not enabled in the current build.');
  }

  buildUI();
  if (runButton) runButton.addEventListener('click', async () => {
    if (busy || !hasRequiredInput()) return;
    busy=true;updateRunState();
    root.querySelectorAll('input,select,textarea,button').forEach(node=>{if(node!==runButton)node.disabled=true;});
    setStatus('Processing in your browser…');
    if(resultPanel)resultPanel.hidden=true;
    try {
      if([...root.querySelectorAll('input[type=number]')].some(n=>!n.value.trim()||!n.checkValidity()))throw new Error('Check the numeric settings and enter values within the displayed limits.');
      await runTool();
      if(slug!=='image-color-picker'&&!status.textContent.toLowerCase().includes('complete')&&!status.textContent.toLowerCase().includes('created')&&!status.textContent.toLowerCase().includes('checked')&&!status.textContent.toLowerCase().includes('converted')&&!status.textContent.toLowerCase().includes('picked')&&!status.textContent.toLowerCase().includes('minified')) setStatus('Done. Open the downloaded file and check the result before sharing.','success');
    } catch (error) {
      setStatus(error && error.message ? error.message : 'The operation could not be completed. Try a smaller supported file.','error');
    } finally {
      busy=false;
      root.querySelectorAll('input,select,textarea,button').forEach(node=>node.disabled=false);
      updateRunState();
    }
  });
})();
