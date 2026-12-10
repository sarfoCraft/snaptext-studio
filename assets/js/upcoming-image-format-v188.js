/* Generated from upcoming-tools.js; family: image-format; regenerate via private qa/build.py. */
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
  function cleanCanvas(canvas) { canvas.width = 1; canvas.height = 1; }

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
  function writeU16LE(view, offset, value) { view.setUint16(offset, value, true); }
  function writeU32LE(view, offset, value) { view.setUint32(offset, value >>> 0, true); }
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
    let previous = null, restore = null, encoded=0;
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
          if(byte()!==0)throw Error('Invalid GIF graphic-control terminator.');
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
        const color = palette[paletteIndex]; if (!color) throw Error('Invalid GIF palette index.');
        const at = ((top + y) * width + left + x) * 4;
        composite[at] = color[0]; composite[at + 1] = color[1]; composite[at + 2] = color[2]; composite[at + 3] = 255;
      }
      if (width * height * (frames.length + 1) > 50000000) throw new Error('The GIF has too many pixels across its frames (50 million maximum).');
      setStatus('Composing GIF frame ' + (frames.length + 1) + ' of ' + limit + '…');
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      const context = canvas.getContext('2d');
      const imageData = context.createImageData(width, height); imageData.data.set(composite); context.putImageData(imageData, 0, 0);
      try {const blob=await checkedImageBlob(canvas,'image/png');if((encoded+=blob.size)>60*MB)throw Error('Encoded GIF frames exceed 60 MB.');frames.push({canvas:{width,height},blob});}finally{cleanCanvas(canvas);}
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
    const buffer = await file.arrayBuffer(), head=new Uint8Array(buffer), view=new DataView(buffer);
    if(head.length<13||!['GIF87a','GIF89a'].includes(String.fromCharCode(...head.slice(0,6))))throw Error('Invalid GIF signature or header.');
    const w=view.getUint16(6,true),h=view.getUint16(8,true);validateImageGeometry(w,h,20000000,8192);
    if ('ImageDecoder' in window) {
      const decoder = new ImageDecoder({ data: buffer, type: 'image/gif' });
      const frames=[];
      try {
        await reportDeadline(decoder.tracks.ready,15000,'GIF track decoding');
        const count = Math.min(decoder.tracks.selectedTrack?.frameCount||0, maxFrames);
        if (!count) throw new Error('No GIF frames were found.');
        let pixels=0,encoded=0;
        for (let i=0;i<count;i++) {
          setStatus('Decoding GIF frame ' + (i+1) + ' of ' + count + '…');
          const result=await reportDeadline(decoder.decode({frameIndex:i,completeFramesOnly:true}),15000,'GIF frame decoding');
          const frame=result.image, canvas=document.createElement('canvas');
          try { if(!result.complete||frame.displayWidth!==w||frame.displayHeight!==h||(pixels+=w*h)>50000000)throw Error('GIF exceeds the frame pixel limit or contains an incomplete frame.');canvas.width=w;canvas.height=h;canvas.getContext('2d').drawImage(frame,0,0);
            const blob=await checkedImageBlob(canvas,'image/png');if((encoded+=blob.size)>60*MB)throw Error('Encoded GIF frames exceed 60 MB.');frames.push({canvas:{width:w,height:h},blob});
          } finally {frame.close();cleanCanvas(canvas);}
        }
      } finally { decoder.close(); }
      return frames;
    }
    setStatus('Decoding GIF frames with the built-in fallback…');
    return await decodeGifFallback(buffer, maxFrames);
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
  function validateImageGeometry(w,h,maxPixels=40000000,maxSide=12000){
    if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w>maxSide||h>maxSide||w*h>maxPixels)throw Error('Image dimensions exceed the browser processing limit.');
  }
  async function phaseImage(file){
    checkFile(file,null,MAX_IMAGE);
    if(!/^image\//i.test(file.type)&&!/\.(png|jpe?g|webp|gif|bmp|svg|ico)$/i.test(file.name))throw Error('Choose a supported image file.');
    let blob=file;
    if(/\.svg$/i.test(file.name)||file.type==='image/svg+xml'){
      if(file.size>10*MB)throw Error('SVG exceeds the browser input limit.');
      blob=new Blob([sanitizeSvg(await file.text())],{type:'image/svg+xml'});
    }
    const url=URL.createObjectURL(blob),img=new Image();let timer;
    try{
      await new Promise((resolve,reject)=>{timer=setTimeout(()=>reject(Error('Image decoding timed out. Try a smaller image.')),15000);img.onload=resolve;img.onerror=()=>reject(Error('The browser could not open this image.'));img.src=url;});
      validateImageGeometry(img.naturalWidth,img.naturalHeight);return img;
    }catch(e){img.removeAttribute('src');throw e;}finally{clearTimeout(timer);img.onload=img.onerror=null;URL.revokeObjectURL(url);}
  }
  function newImageCanvas(w,h){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;}
  async function checkedImageBlob(canvas,mime,quality){
    const blob=await canvasBlob(canvas,mime,quality);
    if(!blob.size||blob.type!==mime)throw Error('The browser did not encode the requested image format.');
    const bytes=new Uint8Array(await blob.slice(0,12).arrayBuffer());
    const valid=mime==='image/png'?bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v):mime==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:mime==='image/webp'&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
    if(!valid)throw Error('The browser returned an invalid image format.');
    return blob;
  }
  async function imageToIco(file) {
    const img=await phaseImage(file),sizes=$('iconSizes').value==='small'?[16,32,48]:$('iconSizes').value==='large'?[32,64,128,256]:[16,32,48,64,128,256],images=[];
    try{
      for(const size of sizes){
        const canvas=newImageCanvas(size,size);
        try{const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';const scale=Math.min(size/img.naturalWidth,size/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;ctx.drawImage(img,(size-w)/2,(size-h)/2,w,h);const png=await checkedImageBlob(canvas,'image/png');images.push({size,bytes:new Uint8Array(await png.arrayBuffer())});}finally{cleanCanvas(canvas);}
      }
      download(makeIco(images),safeName(file.name)+'.ico');
      setStatus('Created ICO with '+sizes.length+' icon sizes and transparent padding.','success');
    }finally{img.removeAttribute('src');}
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
    try{return await checkedImageBlob(canvas,'image/png');}finally{cleanCanvas(canvas);}
  }
  async function icoToPng(file) {
    checkFile(file,['ico'],MAX_IMAGE);
    const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    if(bytes.length<22||view.getUint16(0,true)!==0||view.getUint16(2,true)!==1) throw new Error('This file does not contain a valid ICO directory.');
    const count=view.getUint16(4,true);if(!count||count>256||6+count*16>bytes.length)throw Error('The ICO directory is incomplete or exceeds 256 entries.');
    const entries=[];
    for(let i=0;i<count;i++){const p=6+i*16;if(p+16>bytes.length)break;entries.push({w:bytes[p]||256,h:bytes[p+1]||256,size:view.getUint32(p+8,true),offset:view.getUint32(p+12,true)});}
    if(!entries.length)throw new Error('No readable ICO image entries were found.');
    const entry=$('iconChoice').value==='first'?entries[0]:entries.reduce((best,item)=>item.w*item.h>best.w*best.h?item:best,entries[0]);
    if(entry.offset<6+count*16||entry.size<8||entry.offset+entry.size>bytes.length)throw new Error('The selected icon image is incomplete or outside the ICO file.');
    const data=bytes.slice(entry.offset,entry.offset+entry.size);
    let blob;
    if([137,80,78,71,13,10,26,10].every((v,i)=>data[i]===v)) {
      if(data.length<33||String.fromCharCode(...data.slice(12,16))!=='IHDR')throw Error('Invalid ICO PNG header.');
      const dv=new DataView(data.buffer,data.byteOffset,data.byteLength);if(dv.getUint32(8)!==13||dv.getUint32(16)!==entry.w||dv.getUint32(20)!==entry.h)throw Error('ICO PNG dimensions do not match its directory.');
      blob=new Blob([data],{type:'image/png'});const img=await phaseImage(new File([blob],'icon.png',{type:'image/png'}));try{if(img.naturalWidth!==entry.w||img.naturalHeight!==entry.h)throw Error('Invalid ICO PNG dimensions.');const canvas=newImageCanvas(entry.w,entry.h);try{canvas.getContext('2d').drawImage(img,0,0);blob=await checkedImageBlob(canvas,'image/png');}finally{cleanCanvas(canvas);}}finally{img.removeAttribute('src');}
    }
    else blob=await decodeIcoDib(data,entry);
    download(blob,safeName(file.name)+'-'+entry.w+'x'+entry.h+'.png');
  }
  function sanitizeSvg(source) {
    if (/<\s*(script|foreignObject)\b/i.test(source) || /\son[a-z]+\s*=/i.test(source) || /(?:href|src)\s*=\s*["']\s*(?:https?:|\/\/|file:|javascript:|data:text\/html)/i.test(source) || /url\(\s*["']?(?:https?:|\/\/|file:|data:text\/html)/i.test(source) || /@import\s+(?:url\(\s*)?["']?\s*(?:https?:|\/\/|file:)/i.test(source)) {
      throw new Error('This SVG contains active or external content. Remove scripts, event handlers and external resources first.');
    }
    const doc=new DOMParser().parseFromString(source,'image/svg+xml');
    if(doc.querySelector('parsererror')||!doc.documentElement||doc.documentElement.localName!=='svg'||doc.documentElement.namespaceURI!=='http://www.w3.org/2000/svg'||doc.doctype) throw new Error('The file is not valid standalone SVG markup.');
    const nodes=doc.getElementsByTagName('*');if(nodes.length>30000)throw Error('SVG contains too many elements.');
    const cssSafe=value=>!/[\\]|@import|\/\*/i.test(value)&&!Array.from(value.matchAll(/url\s*\(\s*([^)]*)\)/gi)).some(m=>!/^['"]?#[^\s'"()]+['"]?$/.test(m[1].trim()));
    for(const node of nodes){
      if(node.namespaceURI!=='http://www.w3.org/2000/svg'||/^(script|foreignobject|iframe|object|embed|animate|animatemotion|animatetransform|set)$/i.test(node.localName))throw Error('SVG contains unsupported active content.');
      if(node.localName==='style'&&!cssSafe(node.textContent))throw Error('SVG contains unsupported CSS references.');
      for(const attr of node.attributes){
        const name=attr.localName.toLowerCase(),value=attr.value.trim();
        if(name.startsWith('on')||name==='base'||((name==='href'||name==='src')&&!/^#[^\s]+$/.test(value)&&!/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(value))||(!['xmlns','href','src'].includes(name)&&/url\s*\(|@import|\\|\/\*/i.test(value)&&!cssSafe(value)))throw Error('SVG contains active or external content or unsupported references.');
      }
    }
    return new XMLSerializer().serializeToString(doc.documentElement);
  }
  async function svgToCanvas(file, width) {
    checkFile(file,['svg'],10*MB);
    const img=await phaseImage(file);let canvas;
    try{
      const w=Number(width||img.naturalWidth||1200),h=Math.max(1,Math.round(w*img.naturalHeight/img.naturalWidth));
      validateImageGeometry(w,h,20000000,8192);
      canvas=newImageCanvas(w,h);const ctx=canvas.getContext('2d');
      if(!$('transparentBg')?.checked){ctx.fillStyle=$('svgBackground')?.value||'#ffffff';ctx.fillRect(0,0,w,h);}
      ctx.drawImage(img,0,0,w,h);return canvas;
    }catch(e){if(canvas)cleanCanvas(canvas);throw e;}finally{img.removeAttribute('src');}
  }
  async function svgToPng(file) {
    const canvas=await svgToCanvas(file,$('svgWidth').value);
    try{download(await checkedImageBlob(canvas,'image/png'),safeName(file.name)+'.png');setStatus('Converted standalone SVG to '+canvas.width+' × '+canvas.height+' PNG.','success');}finally{cleanCanvas(canvas);}
  }
  async function svgToPdf(file) {
    const canvas=await svgToCanvas(file,1800);
    try{await localRasterPdf([{canvas,width:canvas.width*.5,height:canvas.height*.5}],safeName(file.name)+'.pdf');}finally{cleanCanvas(canvas);}
    setStatus('Created a PDF with a rasterized SVG image. SVG vectors are not retained as editable PDF paths.','success');
  }
  async function gifFrames(file, toPdf) {
    const frames=await extractGifFrames(file,Number($('maxFrames').value));
    if(toPdf){
      const items=frames.map(frame=>({blob:frame.blob,width:frame.canvas.width,height:frame.canvas.height}));
      await localRasterPdf(items,safeName(file.name)+'-frames.pdf');
    } else {
      await zipDownload(frames.map((frame,i)=>({name:'frame-'+String(i+1).padStart(3,'0')+'.png',data:frame.blob})),safeName(file.name)+'-frames.zip');
    }
    setStatus('Processed '+frames.length+' frame(s), up to your selected maximum. Timing and animation metadata are not included in the extracted still images.','success');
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
  async function runTool() {
    const files=getFiles(),file=files[0];
    if (slug==='svg-to-pdf') return svgToPdf(file);
    if (slug==='svg-to-png') return svgToPng(file);
    if (slug==='gif-frame-extractor') return gifFrames(file,false);
    if (slug==='gif-to-pdf') return gifFrames(file,true);
    if (slug==='image-to-ico') return imageToIco(file);
    if (slug==='ico-to-png') return icoToPng(file);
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
