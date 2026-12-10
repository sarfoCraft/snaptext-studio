/* Generated from upcoming-tools.js; family: pdf-raster; regenerate via private qa/build.py. */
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
  async function openPdfJs(file, maxPages) {
    checkFile(file, ['pdf'], MAX_PDF);
    const lib = await getPdfJs();
    const task = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, useSystemFonts: true });
    try {
      const doc = await reportDeadline(task.promise, 30000, 'Opening PDF');
      if (!doc.numPages || doc.numPages > (maxPages || 120)) throw new Error('Use a PDF with 1 to ' + (maxPages || 120) + ' pages.');
      return doc;
    } catch(error) { try { await reportDeadline(Promise.resolve(task.destroy()),5000,'PDF cleanup'); } catch(_) {} throw error; }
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
  function cleanCanvas(canvas) { canvas.width = 1; canvas.height = 1; }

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
  function makeTiff(canvas) {
    const w=canvas.width,h=canvas.height,src=canvasPixels(canvas).data;
    const rgbLength=w*h*3;
    const entries=10, ifdOffset=8, bitsOffset=ifdOffset+2+entries*12+4, pixelOffset=bitsOffset+6, buffer=new ArrayBuffer(pixelOffset+rgbLength), out=new Uint8Array(buffer), view=new DataView(buffer);
    out[0]=0x49;out[1]=0x49;writeU16LE(view,2,42);writeU32LE(view,4,ifdOffset);writeU16LE(view,ifdOffset,entries);
    const tags=[
      [256,4,1,w],[257,4,1,h],[258,3,3,bitsOffset],[259,3,1,1],[262,3,1,2],
      [273,4,1,pixelOffset],[277,3,1,3],[278,4,1,h],[279,4,1,rgbLength],[284,3,1,1]
    ];
    tags.forEach((t,i)=>{const p=ifdOffset+2+i*12;writeU16LE(view,p,t[0]);writeU16LE(view,p+2,t[1]);writeU32LE(view,p+4,t[2]);if(t[1]===3&&t[2]===1)writeU16LE(view,p+8,t[3]);else writeU32LE(view,p+8,t[3]);});
    writeU32LE(view,ifdOffset+2+entries*12,0);writeU16LE(view,bitsOffset,8);writeU16LE(view,bitsOffset+2,8);writeU16LE(view,bitsOffset+4,8);for(let i=0,j=pixelOffset;i<src.length;i+=4){out[j++]=src[i];out[j++]=src[i+1];out[j++]=src[i+2];}
    return new Blob([buffer],{type:'image/tiff'});
  }


  async function visitRasterPages(file, scale, visit) {
    if(!Number.isFinite(scale)||scale<1||scale>2.5)throw Error('Use a render scale from 1 to 2.5.');
    checkFile(file,['pdf'],MAX_PDF);
    const header=new TextDecoder().decode(await file.slice(0,1024).arrayBuffer());
    if(!/%PDF-[0-9]\.[0-9]/.test(header))throw Error('The file does not contain a valid PDF header.');
    const pdf=await openPdfJs(file,40);let totalPixels=0,reduced=0;
    try {
      for(let i=1;i<=pdf.numPages;i++){
        setStatus(`Rendering page ${i} of ${pdf.numPages}…`);
        const page=await reportRead(pdf.getPage(i),'Page load');let canvas,task;
        try {
          const base=page.getViewport({scale:1});
          if(![base.width,base.height].every(n=>Number.isFinite(n)&&n>0&&n<=14400))throw Error('Unsupported page dimensions.');
          const safeScale=Math.min(scale,Math.sqrt(11500000/(base.width*base.height)),8191/base.width,8191/base.height);
          if(safeScale<scale-0.000001)reduced++;
          const viewport=page.getViewport({scale:safeScale}),w=Math.ceil(viewport.width),h=Math.ceil(viewport.height);
          if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w>8192||h>8192||w*h>12000000||(totalPixels+=w*h)>60000000)throw Error('Pixel limit exceeded. Split the PDF or reduce render quality.');
          canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
          const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas rendering unavailable.');
          task=page.render({canvasContext:ctx,viewport,background:'#ffffff'});
          await reportDeadline(task.promise,30000,'Rendering page');
          // Composite transparent pixels over white before dropping alpha or converting colour.
          ctx.save();ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);ctx.restore();
          setStatus(`Encoding page ${i} of ${pdf.numPages}…`);
          await visit(canvas,base,i);
        } finally {try{task?.cancel();}catch(_){} if(canvas)cleanCanvas(canvas);try{page.cleanup?.();}catch(_){} }
      }
    } finally {await closeReportPdf(pdf);}
    return reduced;
  }
  async function rasterImageBlob(canvas,mime,quality){
    const blob=await reportRead(canvasBlob(canvas,mime,quality),'Image encoding');
    if(!blob.size||blob.type!==mime)throw Error('The browser could not encode '+mime.split('/')[1].toUpperCase()+'. Try another supported browser.');
    return blob;
  }
  function reducedResolutionNote(count){return count?' Resolution was reduced on '+count+' large page(s) to fit the browser limits.':'';}
  async function renderPdfImages(file, format) {
    const scale=Number($('renderScale')?.value||1.5),files=[];let totalBytes=0;
    const quality=Number($('webpQuality')?.value||90)/100;
    if(format==='webp'&&(!Number.isFinite(quality)||quality<.1||quality>1))throw Error('Choose WebP quality between 10 and 100 percent.');
    const reduced=await visitRasterPages(file,scale,async(canvas,base,i)=>{
      let blob,ext=format;
      if(format==='svg'){
        const png=await rasterImageBlob(canvas,'image/png');
        if(png.size>40*MB)throw Error('SVG image exceeds the browser output limit.');
        const b64=bytesToBase64(new Uint8Array(await png.arrayBuffer()));
        const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}"><image width="${canvas.width}" height="${canvas.height}" xlink:href="data:image/png;base64,${b64}"/></svg>`;
        blob=new Blob([svg],{type:'image/svg+xml'});
      }else if(format==='tiff')blob=makeTiff(canvas);
      else if(format==='bmp')blob=canvasToBmp(canvas);
      else if(format==='webp'){
        blob=await rasterImageBlob(canvas,'image/webp',quality);
        const bytes=new Uint8Array(await blob.slice(0,12).arrayBuffer());
        if(bytes.length<12||String.fromCharCode(...bytes.slice(0,4))!=='RIFF'||String.fromCharCode(...bytes.slice(8,12))!=='WEBP')throw Error('Invalid WebP output.');
      }else throw Error('Unsupported image format.');
      if(!blob.size||(totalBytes+=blob.size)>60*MB)throw Error('Image output exceeds 60 MB. Split the PDF or reduce render quality.');
      files.push({name:`page-${String(i).padStart(3,'0')}.${ext}`,data:blob});
    });
    if(files.length===1)download(files[0].data,files[0].name);
    else {
      setStatus('Preparing image archive…');
      const Zip=await getZip(),zip=new Zip();
      for(const item of files)zip.file(item.name,item.data);
      const blob=await reportDeadline(zip.generateAsync({type:'blob',compression:['bmp','tiff'].includes(format)?'DEFLATE':'STORE',compressionOptions:{level:3}}),30000,'Creating ZIP');
      if(blob.size>61*MB)throw Error('ZIP output exceeds the browser limit.');
      download(blob,safeName(file.name)+'-'+format+'-pages.zip');
    }
    setStatus('Created '+files.length+' '+format.toUpperCase()+' image(s).'+reducedResolutionNote(reduced),'success');
  }
  async function rasterPdf(file, mode) {
    if(!$('confirmRasterColor').checked)throw Error('Confirm that the output is image-only before continuing.');
    const scale=Number($('renderScale')?.value||1.5),threshold=Number($('threshold')?.value||160);
    if(mode==='bw'&&(!Number.isInteger(threshold)||threshold<1||threshold>254))throw Error('Choose a threshold between 1 and 254.');
    const lib=await getPdfLib(),doc=await lib.PDFDocument.create();let totalBytes=0;
    const reduced=await visitRasterPages(file,scale,async(canvas,base)=>{
      const ctx=canvas.getContext('2d',{willReadFrequently:true}),img=ctx.getImageData(0,0,canvas.width,canvas.height),d=img.data;
      for(let i=0;i<d.length;i+=4){
        const gray=Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);
        const value=mode==='bw'?(gray>=threshold?255:0):gray;
        d[i]=d[i+1]=d[i+2]=value;d[i+3]=255;
      }
      ctx.putImageData(img,0,0);
      const blob=await rasterImageBlob(canvas,'image/png');
      if((totalBytes+=blob.size)>60*MB)throw Error('Image output exceeds 60 MB. Split the PDF or reduce render quality.');
      const image=await reportRead(doc.embedPng(new Uint8Array(await blob.arrayBuffer())),'Embedding page image');
      doc.addPage([base.width,base.height]).drawImage(image,{x:0,y:0,width:base.width,height:base.height});
    });
    setStatus('Saving image-only PDF…');
    const bytes=await reportDeadline(doc.save(),30000,'Saving PDF');
    if(!bytes.length||bytes.length>60*MB)throw Error('PDF output is empty or exceeds 60 MB.');
    download(new Blob([bytes],{type:'application/pdf'}),safeName(file.name)+'-'+(mode==='bw'?'black-white':'gray')+'.pdf');
    setStatus('Created an image-only PDF. Keep your original and review the output.'+reducedResolutionNote(reduced),'success');
  }
  async function flattenPdf(file) {
    if(!$('confirmFlatten').checked)throw Error('Confirm that the output is image-only before continuing.');
    const scale=Number($('renderScale').value);
    if(!Number.isFinite(scale)||scale<1||scale>2.5)throw Error('Use a render scale from 1 to 2.5.');
    const lib=await getPdfLib(),doc=await lib.PDFDocument.create(),pdf=await openPdfJs(file,35);
    let totalPixels=0,totalBytes=0;
    try {
      for(let i=1;i<=pdf.numPages;i++){
        setStatus(`Flattening page ${i} of ${pdf.numPages}…`);
        const page=await reportRead(pdf.getPage(i),'Page load');let canvas,task;
        try{
          const base=page.getViewport({scale:1});
          if(![base.width,base.height].every(n=>Number.isFinite(n)&&n>0&&n<=14400))throw Error('Unsupported page dimensions.');
          const safeScale=Math.min(scale,Math.sqrt(12000000/(base.width*base.height)),8192/base.width,8192/base.height);
          const viewport=page.getViewport({scale:safeScale}),w=Math.ceil(viewport.width),h=Math.ceil(viewport.height);
          if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w>8192||h>8192||(totalPixels+=w*h)>60000000)throw Error('Pixel limit exceeded. Split the PDF or reduce render quality.');
          canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
          const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas rendering unavailable.');
          task=page.render({canvasContext:ctx,viewport,background:'#ffffff'});
          await reportDeadline(task.promise,30000,'Rendering page');
          const blob=await reportRead(canvasBlob(canvas,'image/png'),'PNG encoding');
          if((totalBytes+=blob.size)>60*MB)throw Error('Image output limit exceeded. Split the PDF or reduce render quality.');
          const image=await reportRead(doc.embedPng(new Uint8Array(await blob.arrayBuffer())),'Embedding page image');
          doc.addPage([base.width,base.height]).drawImage(image,{x:0,y:0,width:base.width,height:base.height});
        } finally {try{task?.cancel();}catch(_){} if(canvas)cleanCanvas(canvas);page.cleanup?.();}
      }
    } finally {await closeReportPdf(pdf);}
    const bytes=await reportDeadline(doc.save(),30000,'Saving PDF');
    if(bytes.length>60*MB)throw Error('PDF output exceeds 60 MB. Split the PDF or reduce render quality.');
    download(new Blob([bytes],{type:'application/pdf'}),safeName(file.name)+'-flattened.pdf');
    setStatus('Created an image-only PDF. Keep your original and check the output.','success');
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
  function reportDeadline(promise, ms, label) {
    let timer;
    return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out. Try a smaller PDF.')),ms);})]).finally(()=>clearTimeout(timer));
  }
  async function closeReportPdf(pdf) { try { await reportDeadline(Promise.resolve(pdf.destroy()),5000,'PDF cleanup'); } catch(_) {} }
  function reportRead(promise,label) { return reportDeadline(promise,15000,label); }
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
  async function runTool() {
    const files=getFiles(),file=files[0];
    if (slug==='pdf-to-svg') return renderPdfImages(file,'svg');
    if (slug==='pdf-to-tiff') return renderPdfImages(file,'tiff');
    if (slug==='pdf-to-webp') return renderPdfImages(file,'webp');
    if (slug==='pdf-to-bmp') return renderPdfImages(file,'bmp');
    if (slug==='flatten-pdf') return flattenPdf(file);
    if (slug==='pdf-to-grayscale') return rasterPdf(file,'gray');
    if (slug==='pdf-to-black-and-white') return rasterPdf(file,'bw');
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
