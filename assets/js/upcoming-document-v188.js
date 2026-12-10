/* Generated from upcoming-tools.js; family: document; regenerate via private qa/build.py. */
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
  const pdfjsUrl = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.mjs';
  const pdfWorkerUrl = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.mjs';
  const pdfLibUrl = 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js';
  const jszipUrl = '/assets/vendor/jszip.min.js?v=20261130-upcoming1';
  const libraries = Object.create(null);
  let busy = false;
  let pickedImage = null;
  let pickedX=0,pickedY=0;
  const imagePhaseTools=new Set(['image-upscaler','image-splitter','image-collage-maker','image-color-picker','image-palette-extractor','svg-to-png','image-to-ico']);
  const reportTools = new Set(['pdf-reading-order-checker','pdf-accessibility-checker','pdf-redaction-audit','pdf-form-field-inspector']);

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
      addField('Filename pattern', 'renamePattern', 'text', '{index}-{name}', { placeholder: '{index}-{name}', maxlength: 200 });
      root.append(element('p',{class:'file-hint'},'Use {index}, {name} or {date}. Up to 200 PDFs; PDF header and end marker are screened, not full document contents.'));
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
      addField('Selected colour', 'pickedColor', 'text', '', { readonly: true });
      addField('RGB value', 'pickedRgb', 'text', '', { readonly: true });
      addField('HSL value', 'pickedHsl', 'text', '', { readonly: true });
      addField('Opacity', 'pickedAlpha', 'text', '', { readonly: true });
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
      addCheck('I understand the output is image-only and pale content may also change', 'confirmRasterBackground', false);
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
    } else if (slug === 'flatten-pdf') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addCheck('I understand the output is image-only and searchable text, links, attachments and interactive features are not retained', 'confirmFlatten', false);
      addNumber('Render quality (scale)', 'renderScale', 1.5, 1, 2.5, 0.25);
    } else if (slug === 'pdf-booklet-maker') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addSelect('Paper size', 'pageSize', [['a4','A4 landscape'],['letter','US Letter landscape']], 'a4');
      root.append(element('p',{class:'file-hint'},'Page artwork is imposed on new sheets. Interactive forms, annotations, bookmarks and signatures are not preserved.'));
    } else if (slug === 'n-up-pdf-maker') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addSelect('Pages per sheet', 'pagesPerSheet', [['2','2'],['4','4'],['6','6'],['9','9'],['16','16']], '4');
      root.append(element('p',{class:'file-hint'},'Page artwork is imposed on new sheets. Interactive forms, annotations, bookmarks and signatures are not preserved.'));
      addSelect('Paper size', 'pageSize', [['a4','A4'],['letter','US Letter']], 'a4');
    } else if (slug === 'pdf-page-label-editor') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addNumber('Start applying this label style at page', 'startPage', 1, 1, 9999, 1);
      addSelect('Numbering style', 'labelStyle', [['D','1, 2, 3'],['R','I, II, III'],['r','i, ii, iii'],['A','A, B, C'],['a','a, b, c']], 'D');
      addNumber('Starting number', 'startNumber', 1, 1, 9999, 1);
      addField('Optional prefix', 'labelPrefix', 'text', '', {maxlength: 200});
      addCheck('Replace existing page labels if present (including earlier label ranges)', 'replacePageLabels', false);
    } else if (slug === 'pdf-bookmark-editor') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addTextarea('Bookmark titles, one per line', 'bookmarkTitles', 'Introduction\nChapter 1\nChapter 2\nConclusion', 7);
      addField('Page numbers (optional)', 'bookmarkPages', 'text', '', { placeholder: '1, 3, 8, 14', maxlength: 4000 });
      addCheck('Replace existing bookmarks if present (including nested bookmarks)', 'replaceBookmarks', false);
    } else if (slug === 'pdf-page-duplicator') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addField('Pages to duplicate', 'duplicatePages', 'text', '', { placeholder: 'Example: 2, 4-5' });
      addNumber('Insert duplicates after page (0 = beginning)', 'insertAfter', 0, 0, 9999, 1);
    } else if (slug === 'pdf-redaction-audit') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addCheck('Include selectable-text overlap checks', 'checkTextOverlap', true);
    } else if (slug === 'pdf-form-field-inspector') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addCheck('Include field values in the downloaded report (may contain private information)', 'includeFieldValues', false);
    } else if (slug === 'pdf-link-checker') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addNumber('Maximum links to check', 'maxLinks', 30, 1, 100, 1);
    } else if (slug === 'pdf-to-grayscale' || slug === 'pdf-to-black-and-white') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addNumber('Render quality (scale)', 'renderScale', 1.5, 1, 2.5, 0.25);
      if (slug === 'pdf-to-black-and-white') addNumber('Black and white threshold', 'threshold', 160, 1, 254, 1);
      addCheck('I understand that the new PDF contains images only, not selectable text, links or forms.', 'confirmRasterColor', false);
      root.append(element('p',{class:'file-hint'},'Up to 40 pages; large pages may render at a lower resolution. Keep the original PDF.'));
    } else if (slug === 'pdf-to-svg' || slug === 'pdf-to-tiff' || slug === 'pdf-to-webp' || slug === 'pdf-to-bmp') {
      addFile('Choose a PDF', 'upFile', 'application/pdf,.pdf');
      addNumber('Render quality (scale)', 'renderScale', 1.5, 1, 2.5, 0.25);
      if(slug==='pdf-to-webp') addNumber('WebP quality (%)','webpQuality',90,10,100,5);
      root.append(element('p',{class:'file-hint'},'Up to 40 pages. Multiple pages download as a ZIP; large pages may render at a lower resolution.'));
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
      const preview = element('canvas', { id: 'pickerCanvas', class: 'upcoming-picker-canvas', hidden: true, tabindex: '0', role: 'img', 'aria-label':'Image colour picker. Click or use arrow keys to sample source pixels.' });
      root.append(preview);
      preview.addEventListener('click', event => {
        if(!pickedImage||busy)return;
        const rect=preview.getBoundingClientRect(),style=getComputedStyle(preview),left=parseFloat(style.borderLeftWidth)+parseFloat(style.paddingLeft),top=parseFloat(style.borderTopWidth)+parseFloat(style.paddingTop),right=parseFloat(style.borderRightWidth)+parseFloat(style.paddingRight),bottom=parseFloat(style.borderBottomWidth)+parseFloat(style.paddingBottom);
        const w=rect.width-left-right,h=rect.height-top-bottom;
        if(w<=0||h<=0)return;
        pickSourcePixel(Math.floor((event.clientX-rect.left-left)*pickedImage.width/w),Math.floor((event.clientY-rect.top-top)*pickedImage.height/h));
      });
      preview.addEventListener('keydown',event=>{
        if(!pickedImage||busy||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
        event.preventDefault();const step=event.shiftKey?10:1;
        pickSourcePixel(pickedX+((event.key==='ArrowRight')-(event.key==='ArrowLeft'))*step,pickedY+((event.key==='ArrowDown')-(event.key==='ArrowUp'))*step);
      });
    }
    if(imagePhaseTools.has(slug)){
      const notes={'image-upscaler':'Standard resampling, not AI. Maximum output: 20 megapixels and 8192 pixels per side. JPG uses a white background.','image-splitter':'Up to 200 tiles; 60 MB combined encoded tile limit. Original pixel boundaries and transparency are retained.','image-collage-maker':'2–30 images, up to 100 MB combined input. Each image is decoded separately; fixed 500 px cells.','image-color-picker':'Samples original pixels, not the scaled preview. Arrow keys move 1 pixel; Shift + arrow moves 10. Fully transparent pixels have no reliable visible colour.','image-palette-extractor':'Approximate palette from up to 120 × 120 nearest-neighbour samples. Pixels below 80% opacity are ignored. Fewer colours may be returned.','svg-to-png':'Standalone SVG only; external references, active content and unsupported CSS references are rejected. Maximum 20 megapixels and 8192 pixels per side.','image-to-ico':'Preserves aspect ratio with transparent padding. PNG-encoded ICO entries.'};
      root.append(element('p',{class:'file-hint'},notes[slug]));
      status?.setAttribute('role','status');status?.setAttribute('aria-live','polite');
      root.addEventListener('change',()=>{if(!busy){if(output)output.value='';if(resultPanel){resultPanel.hidden=true;resultPanel.querySelectorAll('.upcoming-swatches').forEach(n=>n.remove());}setStatus('Input updated. Run the tool to create a fresh result.');}});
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
    if(['pdf-batch-rename','csv-to-pdf','image-dpi-changer','image-metadata-remover'].includes(slug)){
      status?.setAttribute('role','status');status?.setAttribute('aria-live','polite');
      root.addEventListener('change',()=>{if(!busy)setStatus('Input updated. Run the tool to create a new download.');});
    }
    if(reportTools.has(slug)){
      status?.setAttribute('role','status');status?.setAttribute('aria-live','polite');
      root.addEventListener('change',()=>{if(!busy){if(output)output.value='';if(resultPanel)resultPanel.hidden=true;setStatus('Input updated. Run the tool to create a fresh report.');}});
    }
    if(slug==='image-color-picker')$('upFile').addEventListener('change',resetPicker);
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
  function parseCSV(text) {
    text=text.replace(/^\uFEFF/,'');
    const rows=[];let row=[],cell='',state='start';
    function pushCell(){row.push(cell);cell='';state='start';if(row.length>50)throw Error('This preview supports up to 50 columns per CSV.');}
    function pushRow(){pushCell();if(row.some(v=>v.trim()!=='')){rows.push(row);if(rows.length>501)throw Error('This preview supports up to 500 data rows per CSV. Split larger files into smaller parts.');}row=[];}
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(state==='quoted'){
        if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++;}else state='closed';}else cell+=ch;
      }else if(ch===',')pushCell();
      else if(ch==='\r'||ch==='\n'){pushRow();if(ch==='\r'&&text[i+1]==='\n')i++;}
      else if(state==='closed')throw Error('Invalid CSV: unexpected character after a closing quote.');
      else if(ch==='"'){if(state!=='start')throw Error('Invalid CSV: quote inside an unquoted field.');state='quoted';}
      else{cell+=ch;state='plain';}
    }
    if(state==='quoted')throw Error('Invalid CSV: an opening quote is not closed.');
    if(row.length||cell||state==='closed')pushRow();
    return rows;
  }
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
      const item=items[i]; let canvas=item.canvas, bitmap;
      try {
      if(item.blob){bitmap=await createImageBitmap(item.blob);canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext('2d').drawImage(bitmap,0,0);bitmap.close();bitmap=null;}
      const w=canvas.width,h=canvas.height;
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
      } finally {if(bitmap)bitmap.close();if(canvas)cleanCanvas(canvas);}
    }
    const xref=length;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
    add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
    download(new Blob(parts,{type:'application/pdf'}),filename);
  }
  function canvasBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The browser could not encode this image.')), type || 'image/png', quality));
  }
  function rgbToHex(r,g,b) { return '#' + [r,g,b].map(x => Math.round(x).toString(16).padStart(2,'0')).join('').toUpperCase(); }
  function rgbToHsl(r,g,b) {
    r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b);let h=0,s=0,l=(max+min)/2;
    if(max!==min){const d=max-min;s=l>.5?d/(2-max-min):d/(max+min);switch(max){case r:h=(g-b)/d+(g<b?6:0);break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h/=6;}
    return `${Math.round(h*360)}, ${Math.round(s*100)}%, ${Math.round(l*100)}%`;
  }
  function setOutput(text) {
    if (!output || !resultPanel) return;
    output.value = text;
    resultPanel.hidden = false;
    output.hidden = false;
  }
  function cleanCanvas(canvas) { canvas.width = 1; canvas.height = 1; }

  function textToBlocks(text, mode) {
    const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    if (mode !== 'markdown') return lines.map(line => ({ text: line, type: 'p' }));
    const blocks = []; let fence=null;
    const inline = value => value.replace(/(`+)([^`]+)\1|\*\*([^*]+)\*\*|__([^_]+)__|(?<!\w)\*([^*\n]+)\*(?!\w)|(?<!\w)_([^_\n]+)_(?!\w)/g,(_,ticks,code,bold,under,em,em2)=>code??bold??under??em??em2??_);
    for (const line of lines) {
      const trimmed=line.trim(), mark=/^\s*(`{3,}|~{3,})(.*)$/.exec(line);
      if(fence){if(mark&&mark[1][0]===fence[0]&&mark[1].length>=fence.length&&!mark[2].trim()){fence=null;continue;}blocks.push({text:line,type:'code'});continue;}
      if(mark){fence=mark[1];continue;}
      if(!trimmed){blocks.push({text:'',type:'gap'});continue;}
      const heading=/^\s{0,3}(#{1,6})\s+(.+)$/.exec(line);
      if(heading)blocks.push({text:inline(heading[2]),type:'h'+heading[1].length});
      else if(/^[-*+]\s+/.test(trimmed))blocks.push({text:'• '+inline(trimmed.replace(/^[-*+]\s+/,'')),type:'p'});
      else blocks.push({text:inline(line),type:'p'});
    }
    return blocks;
  }
  async function textToPdf(text, title, pageSize, mode) {
    if(!String(text||'').trim())throw new Error('Enter printable text.');
    if(!['a4','letter'].includes(pageSize))throw new Error('Choose a supported page size.');
    const base=Number($('fontSize')?.value||12);
    if(![10,11,12,14].includes(base))throw new Error('Choose a supported font size.');
    const paper=pageSize==='letter'?[612,792]:[595.28,841.89],scale=2,width=Math.round(paper[0]*scale),height=Math.round(paper[1]*scale);
    const margin=84,maxWidth=width-2*margin,pages=[];let canvas,ctx,y,encoded=0,used=false;
    const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
    function newPage(){canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.textBaseline='top';y=margin;used=false;
      if(title){ctx.fillStyle='#111827';ctx.font='bold 30px Arial';ctx.fillText(title,margin,y,maxWidth);y+=48;}}
    function* wrapLine(value,font){ctx.font=font;let line='';const words=String(value).replace(/\t/g,'    ').match(/\s+|\S+/gu)||[''];
      for(const word of words){if(ctx.measureText(line+word).width<=maxWidth){line+=word;continue;}if(line){yield line;line='';}
        if(ctx.measureText(word).width<=maxWidth){line=word;continue;}
        const chars=segmenter?Array.from(segmenter.segment(word),x=>x.segment):Array.from(word);
        for(const ch of chars){if(line&&ctx.measureText(line+ch).width>maxWidth){yield line;line='';}line+=ch;}
      }yield line;}
    async function pushPage(){if(pages.length>=25)throw new Error('Text would create more than 25 pages. Split it into smaller documents.');
      const blob=await canvasBlob(canvas,'image/png');encoded+=blob.size;if(encoded>40*1024*1024)throw new Error('Text pages exceed the supported memory limit.');
      pages.push({blob,width:paper[0],height:paper[1]});cleanCanvas(canvas);canvas=null;setStatus('Preparing page '+pages.length+'…');}
    try{newPage();for(const block of textToBlocks(text,mode)){
      if(block.type==='gap'){y+=14;continue;}
      const heading=/^h[1-6]$/.test(block.type),fontSize=heading?Math.max(22,34-Number(block.type[1])*2):base*2;
      const font=(heading?'bold ':'')+fontSize+'px '+(block.type==='code'?'monospace':'Arial'),lineHeight=Math.ceil(fontSize*1.35);
      // Materialize wrapped lines before page changes so measurement uses the intended font.
      const lines=[...wrapLine(block.text,font)];
      for(const line of lines){if(y+lineHeight>height-margin){await pushPage();newPage();}ctx.font=font;ctx.fillStyle='#111827';ctx.fillText(line,margin,y);y+=lineHeight;used=true;}
      y+=heading?16:8;
    }if(used||!pages.length)await pushPage();await localRasterPdf(pages,safeName(title||'document')+'.pdf');setStatus('Created an image-based PDF. Text is not selectable.','success');}
    finally{if(canvas)cleanCanvas(canvas);pages.length=0;}
  }
  async function csvToPdf(file) {
    checkFile(file,['csv'],10*MB);
    const rows=parseCSV(await file.text());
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
    try{await localRasterPdf(pages,safeName(file.name)+'.pdf');}finally{pages.forEach(item=>cleanCanvas(item.canvas));}
  }
  async function pdfToTextFormat(file, format) {
    checkFile(file,['pdf'],MAX_PDF);
    const bytes=await file.arrayBuffer();
    const extracted=await new Promise((resolve,reject)=>{
      let worker,timer,finished=false;
      const finish=(error,value)=>{if(finished)return;finished=true;clearTimeout(timer);worker?.terminate();error?reject(error):resolve(value);};
      try {
        worker=new Worker('/assets/js/pdf-text-worker-v161.js');
        timer=setTimeout(()=>finish(new Error('PDF processing timed out. Try a smaller supported file.')),20000);
        worker.onerror=()=>finish(new Error('Local PDF worker failed. Reload and try again.'));
        worker.onmessageerror=()=>finish(new Error('Invalid PDF worker response.'));
        worker.onmessage=({data})=>{
          if(!data?.ok)return finish(new Error(data?.error||'PDF extraction failed.'));
          const pages=data.pages;
          if(!Array.isArray(pages)||!pages.length||pages.length>100||pages.some(x=>x!==null&&typeof x!=='string')||pages.every(x=>x===null)||pages.reduce((n,x)=>n+(x?.length||0),0)>250000)return finish(new Error('Invalid extraction response.'));
          finish(null,pages);
        };
        worker.postMessage(bytes,[bytes]);
      }catch(error){finish(error);}
    });
    const missing=extracted.flatMap((text,i)=>text===null?[i+1]:[]);
    // XML 1.0 cannot represent some control characters. Reject instead of corrupting a document.
    if(extracted.some(text=>text!==null&&/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/u.test(text)))throw new Error('Extracted text contains unsupported control characters.');
    const pages=extracted.map((text,i)=>({page:i+1,text:text===null?'[No readable selectable text on this page; OCR may be required.]':text})),title=safeName(file.name);
    {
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
        const Zip=await getZip(),zip=new Zip(),bookTitle=file.name.replace(/\.pdf$/i,'').replace(/[\u0000-\u001f\ufffe\uffff]/gu,' ')||'PDF export';
        zip.file('mimetype','application/epub+zip',{compression:'STORE'});
        zip.file('META-INF/container.xml','<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
        const xhtml=pages.map(p=>`<section epub:type="chapter"><h2>Page ${p.page}</h2><pre>${escHtml(p.text)}</pre></section>`).join('');
        zip.file('OEBPS/chapter.xhtml','<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>'+escXml(bookTitle)+'</title><link rel="stylesheet" href="styles.css"/></head><body><h1>'+escXml(bookTitle)+'</h1>'+xhtml+'</body></html>');
        zip.file('OEBPS/nav.xhtml','<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Contents</title></head><body><nav epub:type="toc"><h1>Contents</h1><ol><li><a href="chapter.xhtml">PDF text</a></li></ol></nav></body></html>');
        zip.file('OEBPS/styles.css','body{font-family:serif;line-height:1.5}pre{white-space:pre-wrap;overflow-wrap:anywhere}section{page-break-before:always}');
        zip.file('OEBPS/content.opf','<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">urn:wordtopdf:'+Date.now()+'</dc:identifier><dc:title>'+escXml(bookTitle)+'</dc:title><dc:language>und</dc:language><meta property="dcterms:modified">'+new Date().toISOString().replace(/\.\d{3}Z$/,'Z')+'</meta></metadata><manifest><item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/><item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/><item id="css" href="styles.css" media-type="text/css"/></manifest><spine><itemref idref="chapter"/></spine></package>');
        const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE'});
        download(blob,title+'.epub');
      }
    }
    setStatus('Conversion complete. Review extracted text against the original PDF.'+(missing.length?' No readable text on page(s): '+missing.join(', ')+'. These pages were marked in the export.':''),'success');
  }
  async function openDocumentArchive(file){
    const Zip=await getZip(),zip=await Zip.loadAsync(file),entries=Object.values(zip.files);let total=0;
    if(entries.length>2500)throw Error('Document has too many archive entries.');
    for(const entry of entries){if(entry.dir)continue;const n=entry._data?.uncompressedSize;
      if(!Number.isSafeInteger(n)||n<0||n>32*MB||(total+=n)>100*MB)throw Error('Document archive exceeds the declared expanded size limit.');
      if(entry.unsafeOriginalName&&entry.unsafeOriginalName!==entry.name)throw Error('Document contains an unsafe archive path.');
    }return zip;
  }
  async function readDocumentXml(zip,path,limit=10*MB){
    const entry=zip.file(path);if(!entry)throw Error('Required document part is missing: '+path);
    if(entry._data?.uncompressedSize>limit)throw Error('Document XML exceeds the processing limit.');
    const data=await entry.async('uint8array');if(data.length>limit)throw Error('Document XML exceeds the processing limit.');
    const text=new TextDecoder('utf-8',{fatal:true}).decode(data);if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('Document XML contains unsupported entity declarations.');
    const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.querySelector('parsererror'))throw Error('Invalid document XML: '+path);return doc;
  }
  function resolveEpubPath(base,href){
    const raw=String(href||'').split('#')[0];let path;try{path=decodeURIComponent(raw);}catch(_){throw Error('Invalid EPUB chapter path.');}
    if(!path||/^[a-z][a-z0-9+.-]*:|^\/|[\\?\x00-\x1f]/i.test(path))throw Error('Unsupported EPUB chapter path.');
    const parts=base.split('/').filter(Boolean);for(const piece of path.split('/')){if(piece==='.'||!piece)continue;if(piece==='..'){if(!parts.length)throw Error('EPUB chapter path escapes the archive.');parts.pop();}else parts.push(piece);}return parts.join('/');
  }
  async function epubToPdf(file) {
    checkFile(file,['epub'],MAX_PDF);const zip=await openDocumentArchive(file);
    const container=await readDocumentXml(zip,'META-INF/container.xml',MB);
    const rootPath=container.getElementsByTagNameNS('*','rootfile')[0]?.getAttribute('full-path');
    if(!rootPath)throw Error('Could not locate the EPUB package document.');
    const opfPath=resolveEpubPath('',rootPath),doc=await readDocumentXml(zip,opfPath,2*MB),base=opfPath.includes('/')?opfPath.slice(0,opfPath.lastIndexOf('/')):'';
    const items=new Map();for(const item of doc.getElementsByTagNameNS('*','item'))items.set(item.getAttribute('id'),item.getAttribute('href'));
    const chapters=Array.from(doc.getElementsByTagNameNS('*','itemref'));if(!chapters.length||chapters.length>300)throw Error('EPUB spine must contain 1 to 300 chapters.');
    const text=[];let length=0;
    for(const [i,ref] of chapters.entries()){
      const href=items.get(ref.getAttribute('idref'));if(!href)throw Error('EPUB spine references a missing manifest item.');
      setStatus(`Reading EPUB chapter ${i+1} of ${chapters.length}…`);
      const chapter=await readDocumentXml(zip,resolveEpubPath(base,href),4*MB),body=chapter.getElementsByTagNameNS('*','body')[0];if(!body)throw Error('EPUB chapter is missing its body.');
      for(const node of Array.from(body.getElementsByTagName('*')))if(['script','style','nav'].includes(node.localName))node.remove();
      const blocks=Array.from(body.getElementsByTagName('*')).filter(n=>/^(h[1-6]|p|li|blockquote|pre)$/i.test(n.localName)&&!Array.from(n.children).some(c=>/^(h[1-6]|p|li|blockquote|pre)$/i.test(c.localName)));
      const value=(blocks.length?blocks.map(n=>n.textContent.trim()).filter(Boolean).join('\n'):body.textContent.trim());if((length+=value.length)>250000)throw Error('EPUB text exceeds 250,000 characters. Split the book into smaller parts.');text.push(value);
    }
    if(!text.join('').trim())throw Error('No readable chapter text was found in this EPUB.');
    await textToPdf(text.join('\n\n'),file.name.replace(/\.epub$/i,'')||'EPUB document',$('pageSize').value);
    setStatus('Created a text-only raster PDF from the EPUB spine. Images and complex formatting are not retained.','success');
  }

  // Sequential page processing bounds live canvas memory and preserves visible page geometry.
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
  function textBaseline(item,viewport) {
    const t=item.transform;
    if(!t||t.length!==6||!Array.from(t).every(Number.isFinite))return null;
    const p=viewport.convertToViewportPoint(t[4],t[5]);
    const n=Math.hypot(t[0],t[1]);if(!n)return null;
    const q=viewport.convertToViewportPoint(t[4]+t[0]/n,t[5]+t[1]/n);
    return {x:p[0],y:p[1],dx:q[0]-p[0],dy:q[1]-p[1]};
  }
  async function batchRename(files) {
    if(!files.length)throw Error('Choose one or more PDF files.');
    if(files.length>200)throw Error('Choose no more than 200 PDF files per batch.');
    if(files.reduce((sum,item)=>sum+item.size,0)>150*MB)throw Error('Keep the combined PDF size under 150 MB.');
    const pattern=$('renamePattern').value.trim()||'{index}-{name}';if(pattern.length>200)throw Error('Filename pattern must be 200 characters or fewer.');const date=new Date().toISOString().slice(0,10),used=new Set(),entries=[],encoder=new TextEncoder();
    function fitName(value,limit){let result='',bytes=0;for(const ch of value){const n=encoder.encode(ch).length;if(bytes+n>limit)break;result+=ch;bytes+=n;}return result.replace(/[. ]+$/g,'');}
    for(let i=0;i<files.length;i++){
      const file=files[i];checkFile(file,['pdf'],MAX_PDF);
      const header=await file.slice(0,1024).text(),tail=await file.slice(Math.max(0,file.size-4096)).text();
      if(!/%PDF-\d\.\d\b/.test(header)||!/%%EOF[\x00\x09\x0a\x0c\x0d\x20]*$/.test(tail))throw Error('Not a recognizable complete PDF: '+file.name+'. No ZIP was created.');
      let stem=pattern.replace(/\{(index|name|date)\}/g,(_,key)=>key==='index'?String(i+1).padStart(2,'0'):key==='name'?safeName(file.name):date);
      stem=stem.normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'-').trim().replace(/\.pdf$/i,'').replace(/^[. ]+|[. ]+$/g,'')||'document';
      if(/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(stem))stem='file-'+stem;
      let candidate,n=1;
      do{const suffix=n===1?'':'-'+n;candidate=(fitName(stem,176-suffix.length)||'document')+suffix+'.pdf';n++;}while(used.has(candidate.toLowerCase()));
      used.add(candidate.toLowerCase());entries.push({name:candidate,file});
    }
    const Zip=await getZip(),zip=new Zip();
    for(const entry of entries)zip.file(entry.name,entry.file);
    const blob=await zip.generateAsync({type:'blob',compression:'STORE'},meta=>setStatus('Creating ZIP… '+Math.floor(meta.percent)+'%'));
    download(blob,'renamed-pdf-files.zip');
    setStatus('ZIP created. Original PDF bytes preserved; only filenames changed. PDF contents were not validated.','success');
  }
  function resetPicker(){
    if(pickedImage)cleanCanvas(pickedImage);pickedImage=null;pickedX=pickedY=0;const preview=$('pickerCanvas');cleanCanvas(preview);preview.hidden=true;
    for(const id of ['pickedColor','pickedRgb','pickedHsl','pickedAlpha'])$(id).value='';
  }
  function pickSourcePixel(x,y){
    pickedX=Math.max(0,Math.min(pickedImage.width-1,x));pickedY=Math.max(0,Math.min(pickedImage.height-1,y));
    const p=pickedImage.getContext('2d').getImageData(pickedX,pickedY,1,1).data;
    $('pickedAlpha').value=(p[3]/255*100).toFixed(1)+'%';$('pickedColor').value=p[3]?rgbToHex(p[0],p[1],p[2]):'';$('pickedRgb').value=p[3]?`${p[0]}, ${p[1]}, ${p[2]}`:'';$('pickedHsl').value=p[3]?rgbToHsl(p[0],p[1],p[2]):'';
    setStatus(`Picked ${p[3]?$('pickedColor').value:'fully transparent pixel'} at pixel ${pickedX}, ${pickedY}.`,'success');
  }
  async function docxMetadataRemove(file) {
    checkFile(file,['docx'],MAX_PDF);
    const zip=await openDocumentArchive(file);
    if(Object.keys(zip.files).some(n=>/^_xmlsignatures\//i.test(n)))throw Error('Digitally signed documents are not modified because rewriting invalidates signatures.');
    async function parsePart(path,required=false){
      if(!zip.file(path)&&!required)return null;return readDocumentXml(zip,path,20*MB);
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
    const zip=await openDocumentArchive(file),doc=await readDocumentXml(zip,'word/document.xml');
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
      const props=run.getElementsByTagNameNS(ns,'rPr')[0],enabled=name=>{const el=props?.getElementsByTagNameNS(ns,name)[0];return !!el&&!['0','false','off'].includes((el.getAttributeNS(ns,'val')||'').toLowerCase());};
      value=value.replace(/[\\`*_~\[\]<>]/g,'\\$&');
      if(!value.trim())return value;const mark=(enabled('b')?'**':'')+(enabled('i')?'*':'');return mark?value.replace(/^(\s*)([\s\S]*?)(\s*)$/,(_,a,b,c)=>a+mark+b+mark+c):value;
    }
    const out=[];
    for(const child of Array.from(body.children)){
      if(child.localName==='p'){
        const pPr=child.getElementsByTagNameNS(ns,'pPr')[0],style=pPr?.getElementsByTagNameNS(ns,'pStyle')[0]?.getAttributeNS(ns,'val')||'';
        const text=Array.from(child.getElementsByTagNameNS(ns,'r')).map(runText).join('').trim();
        if(!text){out.push('');continue;}
        const heading=/^Heading([1-6])$/i.exec(style);
        const numbered=pPr&&pPr.getElementsByTagNameNS(ns,'numPr').length;
        const literal=text.replace(/^([#>+-])(?=\s)|^(\d+)([.)])(?=\s)/,(_m,mark,num,punct)=>mark?'\\'+mark:num+'\\'+punct);
        if(!numbered&&out.length&&out[out.length-1]!=='')out.push('');out.push(heading?'#'.repeat(Number(heading[1]))+' '+text:numbered?'- '+text:literal);if(!numbered)out.push('');
      } else if(child.localName==='tbl'){
        const rows=Array.from(child.getElementsByTagNameNS(ns,'tr')).map(tr=>Array.from(tr.getElementsByTagNameNS(ns,'tc')).map(tc=>Array.from(tc.getElementsByTagNameNS(ns,'t')).map(t=>t.textContent).join(' ').replace(/\s+/g,' ').trim()));
        if(rows.length){if(rows.length>2000)throw Error('Table exceeds the Markdown conversion limit.');const width=Math.max(...rows.map(row=>row.length));if(!width||width>100)throw Error('Table exceeds the Markdown conversion limit.');const escapeCell=x=>x.replace(/[\\`*_~\[\]<>|]/g,'\\$&');const line=row=>'| '+Array.from({length:width},(_,i)=>escapeCell(row[i]??'')).join(' | ')+' |';out.push('',line(rows[0]),'| '+Array(width).fill('---').join(' | ')+' |');rows.slice(1).forEach(row=>out.push(line(row)));out.push('');}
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
        if(comment.slice(4,-3).includes('<!--')||comment.includes('--!>')){out+=text.slice(i);break;}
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
    if (slug==='docx-metadata-remover') return docxMetadataRemove(file);
    if (slug==='docx-to-markdown') return docxToMarkdown(file);
    if (slug==='pdf-batch-rename') return batchRename(files);
    throw new Error('This tool is not enabled in the current build.');
  }

  buildUI();
  if (runButton) runButton.addEventListener('click', async () => {
    if (busy || !hasRequiredInput()) return;
    const invalidNumber=[...root.querySelectorAll('input[type=number]')].some(n=>!n.value.trim()||!n.checkValidity());
    busy=true;updateRunState();
    root.querySelectorAll('input,select,textarea,button').forEach(node=>{if(node!==runButton)node.disabled=true;});
    setStatus('Processing in your browser…');
    if(resultPanel)resultPanel.hidden=true;
    if((reportTools.has(slug)||imagePhaseTools.has(slug))&&output)output.value='';
    if(imagePhaseTools.has(slug)&&resultPanel)resultPanel.querySelectorAll('.upcoming-swatches').forEach(n=>n.remove());
    try {
      if(invalidNumber)throw new Error('Check the numeric settings and enter values within the displayed limits.');
      await runTool();
      if(!status.classList.contains('success')&&slug!=='image-color-picker'&&!status.textContent.toLowerCase().includes('complete')&&!status.textContent.toLowerCase().includes('created')&&!status.textContent.toLowerCase().includes('checked')&&!status.textContent.toLowerCase().includes('converted')&&!status.textContent.toLowerCase().includes('picked')&&!status.textContent.toLowerCase().includes('minified')) setStatus('Done. Open the downloaded file and check the result before sharing.','success');
    } catch (error) {
      setStatus(error && error.message ? error.message : 'The operation could not be completed. Try a smaller supported file.','error');
    } finally {
      busy=false;
      root.querySelectorAll('input,select,textarea,button').forEach(node=>node.disabled=false);
      updateRunState();
    }
  });
})();
