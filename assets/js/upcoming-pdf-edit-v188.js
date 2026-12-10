/* Generated from upcoming-tools.js; family: pdf-edit; regenerate via private qa/build.py. */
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
  function rgbFromHex(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) throw new Error('Enter a valid six-digit HEX colour.');
    return [parseInt(m[1].slice(0,2),16),parseInt(m[1].slice(2,4),16),parseInt(m[1].slice(4,6),16)];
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
  async function changePdfBackground(file) {
    if(!$('confirmRasterBackground').checked)throw Error('Confirm that the output is image-only before continuing.');
    const scale=Number($('renderScale').value),[r,g,b]=rgbFromHex($('bgColor').value);
    const lib=await getPdfLib(),doc=await lib.PDFDocument.create(),pdf=await openPdfJs(file,50);
    let totalPixels=0,totalBytes=0;
    try {
      for(let i=1;i<=pdf.numPages;i++){
        setStatus(`Recolouring page ${i} of ${pdf.numPages}…`);
        const page=await reportRead(pdf.getPage(i),'Page load');let canvas,task;
        try {
          const base=page.getViewport({scale:1});
          if(!Number.isFinite(base.width)||!Number.isFinite(base.height)||base.width<=0||base.height<=0||base.width>14400||base.height>14400)throw Error('Unsupported page dimensions.');
          const safeScale=Math.min(scale,Math.sqrt(12000000/(base.width*base.height)),8192/base.width,8192/base.height);
          const viewport=page.getViewport({scale:safeScale});
          const w=Math.ceil(viewport.width),h=Math.ceil(viewport.height);
          if(w<1||h<1||(totalPixels+=w*h)>60000000)throw Error('Pixel limit exceeded. Split the PDF or reduce render quality.');
          canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
          const ctx=canvas.getContext('2d',{willReadFrequently:true});
          task=page.render({canvasContext:ctx,viewport,background:'#ffffff'});
          await reportDeadline(task.promise,30000,'Rendering page');
          const img=ctx.getImageData(0,0,w,h),d=img.data;
          for(let k=0;k<d.length;k+=4)if(d[k]>245&&d[k+1]>245&&d[k+2]>245){d[k]=r;d[k+1]=g;d[k+2]=b;}
          ctx.putImageData(img,0,0);
          const blob=await reportRead(canvasBlob(canvas,'image/png'),'PNG encoding');
          if((totalBytes+=blob.size)>60*MB)throw Error('Image output limit exceeded. Reduce render quality or split the PDF.');
          const image=await doc.embedPng(new Uint8Array(await blob.arrayBuffer()));
          doc.addPage([base.width,base.height]).drawImage(image,{x:0,y:0,width:base.width,height:base.height});
        } finally {try{task?.cancel();}catch(_){} if(canvas)cleanCanvas(canvas);page.cleanup?.();}
      }
    } finally {await closeReportPdf(pdf);}
    const bytes=await doc.save();if(bytes.length>60*MB)throw Error('PDF output exceeds 60 MB. Reduce render quality or split the PDF.');
    download(new Blob([bytes],{type:'application/pdf'}),file.name.replace(/\.pdf$/i,'')+'-background.pdf');
    setStatus('Created an image-only PDF copy. Check pale graphics and text before sharing.','success');
  }
  async function makeNup(file, booklet) {
    checkFile(file,['pdf'],MAX_PDF);const lib=await getPdfLib(),source=await reportDeadline(lib.PDFDocument.load(await file.arrayBuffer()),30000,'Opening PDF'),pages=source.getPages();
    if(!pages.length||pages.length>200) throw new Error('Use a PDF with 1 to 200 pages.');
    const size=$('pageSize').value,count=booklet?2:Number($('pagesPerSheet').value);
    if(!['a4','letter'].includes(size)||![2,4,6,9,16].includes(count))throw Error('Choose a supported paper size and page layout.');
    const outputDoc=await lib.PDFDocument.create(),a4=size==='a4',paper=booklet?(a4?[841.89,595.28]:[792,612]):(a4?[595.28,841.89]:[612,792]);
    const boxes=pages.map(visiblePageBox);
    // Embed in the OUTPUT context. Crop to the source visible page box.
    const embedded=await reportDeadline(outputDoc.embedPages(pages,boxes.map(b=>({left:b.x,bottom:b.y,right:b.x+b.width,top:b.y+b.height}))),30000,'Embedding PDF pages');
    function place(sheet,index,left,bottom,cellW,cellH,pad){
      if(index>=embedded.length)return;
      const b=boxes[index],emb=embedded[index],scale=Math.min((cellW-2*pad)/b.viewWidth,(cellH-2*pad)/b.viewHeight);
      const w=b.width*scale,h=b.height*scale;
      let x=left+(cellW-b.viewWidth*scale)/2,y=bottom+(cellH-b.viewHeight*scale)/2;
      if(b.rotation===90)y+=w;
      if(b.rotation===180){x+=w;y+=h;}
      if(b.rotation===270)x+=h;
      sheet.drawPage(emb,{x,y,width:w,height:h,rotate:lib.degrees(-b.rotation)});
    }
    if(booklet){
      const total=Math.ceil(pages.length/4)*4;
      for(let s=0;s<total/4;s++){
        for(const pair of [[total-1-s*2,s*2],[s*2+1,total-2-s*2]]){
          const sheet=outputDoc.addPage(paper),half=paper[0]/2;
          pair.forEach((index,side)=>place(sheet,index,side*half,0,half,paper[1],12));
        }
        setStatus(`Preparing booklet sheet ${s+1} of ${total/4}…`);
      }
    }else{
      const cols=count===2?2:count===4?2:count===6?2:count===9?3:4,rows=Math.ceil(count/cols),margin=24,cellW=(paper[0]-margin*2)/cols,cellH=(paper[1]-margin*2)/rows;
      for(let start=0;start<embedded.length;start+=count){
        const sheet=outputDoc.addPage(paper);
        for(let k=0;k<count&&start+k<embedded.length;k++)place(sheet,start+k,margin+(k%cols)*cellW,paper[1]-margin-(Math.floor(k/cols)+1)*cellH,cellW,cellH,6);
        setStatus(`Preparing output page ${Math.floor(start/count)+1} of ${Math.ceil(embedded.length/count)}…`);
      }
    }
    const bytes=await reportDeadline(outputDoc.save(),30000,'Saving PDF');
    if(bytes.length>60*MB)throw Error('PDF output exceeds 60 MB. Split the source PDF.');
    download(new Blob([bytes],{type:'application/pdf'}),safeName(file.name)+(booklet?'-booklet':'-n-up')+'.pdf');
  }
  function visiblePageBox(page) {
    const c=page.getCropBox(),m=page.getMediaBox();
    const x=Math.max(c.x,m.x),y=Math.max(c.y,m.y),width=Math.min(c.x+c.width,m.x+m.width)-x,height=Math.min(c.y+c.height,m.y+m.height)-y;
    const rotation=((page.getRotation().angle%360)+360)%360;
    if(![x,y,width,height].every(Number.isFinite)||width<=0||height<=0||![0,90,180,270].includes(rotation))throw Error('Unsupported page geometry.');
    return {x,y,width,height,rotation,viewWidth:rotation%180?height:width,viewHeight:rotation%180?width:height};
  }
  function visualPagePoint(b,x,y) {
    if(b.rotation===90)return {x:b.x+b.width-y,y:b.y+x};
    if(b.rotation===180)return {x:b.x+b.width-x,y:b.y+b.height-y};
    if(b.rotation===270)return {x:b.x+y,y:b.y+b.height-x};
    return {x:b.x+x,y:b.y+y};
  }
  async function addHeaderFooter(file) {
    checkFile(file,['pdf'],MAX_PDF);const lib=await getPdfLib(),doc=await lib.PDFDocument.load(await file.arrayBuffer()),font=await doc.embedFont(lib.StandardFonts.Helvetica);
    const header=$('headerText').value.trim(),footer=$('footerText').value.trim(),size=Number($('fontSize').value),pages=doc.getPages();
    if(!header&&!footer)throw Error('Enter header or footer text.');
    if(header.length>500||footer.length>500)throw Error('Use up to 500 characters per header or footer.');
    if(!Number.isFinite(size)||size<6||size>24)throw Error('Use a font size from 6 to 24 points.');
    if(/[^\x20-\x7e]/.test(header+footer))throw new Error('This tool uses a standard Latin PDF font. Use basic English letters and punctuation.');
    if(!pages.length||pages.length>500)throw Error('Use a PDF with 1 to 500 pages.');
    const plans=pages.map((page,index)=>{
      const b=visiblePageBox(page),vars=s=>s.replace(/\{page\}/g,String(index+1)).replace(/\{pages\}/g,String(pages.length));
      const h=vars(header),f=vars(footer),hw=font.widthOfTextAtSize(h,size),fw=font.widthOfTextAtSize(f,size);
      const margin=18;
      if(b.viewWidth<2*margin+Math.max(hw,fw)||b.viewHeight<2*margin+size*(h&&f?2:1)+4)throw Error(`Header or footer does not fit page ${index+1}. Shorten the text or reduce font size.`);
      return {page,b,h,f,fw,margin};
    });
    for(const {page,b,h,f,fw,margin} of plans){
      const opts={size,font,color:lib.rgb(.15,.15,.15),rotate:lib.degrees(b.rotation)};
      if(h)page.drawText(h,{...opts,...visualPagePoint(b,margin,b.viewHeight-margin-size)});
      if(f)page.drawText(f,{...opts,...visualPagePoint(b,(b.viewWidth-fw)/2,margin)});
    }
    download(new Blob([await doc.save()],{type:'application/pdf'}),file.name.replace(/\.pdf$/i,'')+'-header-footer.pdf');
  }
  async function addPageBorder(file) {
    checkFile(file,['pdf'],MAX_PDF);const lib=await getPdfLib(),doc=await lib.PDFDocument.load(await file.arrayBuffer()),[r,g,b]=rgbFromHex($('borderColor').value);
    const width=Number($('borderWidth').value),margin=Number($('borderMargin').value),inset=margin+width/2,pages=doc.getPages();
    if(!Number.isFinite(width)||width<.5||width>12||!Number.isFinite(margin)||margin<0||margin>100)throw Error('Check border width and margin.');
    if(!pages.length||pages.length>500)throw Error('Use a PDF with 1 to 500 pages.');
    const boxes=pages.map((page,index)=>{const box=visiblePageBox(page);if(box.width<=2*margin+2*width||box.height<=2*margin+2*width)throw Error(`Border does not fit page ${index+1}. Reduce the margin or width.`);return box;});
    pages.forEach((page,i)=>{const b=boxes[i];page.drawRectangle({x:b.x+inset,y:b.y+inset,width:b.width-2*inset,height:b.height-2*inset,borderColor:lib.rgb(r/255,g/255,b/255),borderWidth:width,borderOpacity:1});});
    download(new Blob([await doc.save()],{type:'application/pdf'}),file.name.replace(/\.pdf$/i,'')+'-border.pdf');
  }
  async function editPageLabels(file) {
    checkFile(file,['pdf'],MAX_PDF);const lib=await getPdfLib(),doc=await lib.PDFDocument.load(await file.arrayBuffer()),pages=doc.getPages();
    const start=Number($('startPage').value),num=Number($('startNumber').value),style=$('labelStyle').value,prefix=$('labelPrefix').value;
    if(!Number.isInteger(start)||start<1||start>pages.length)throw new Error('Start page must be within this PDF.');
    if(!Number.isInteger(num)||num<1||num>9999||!['D','R','r','A','a'].includes(style)||prefix.length>200)throw Error('Check the numbering style, starting number and prefix.');
    if(doc.catalog.has(lib.PDFName.of('PageLabels'))&&!$('replacePageLabels').checked)throw Error('This PDF already has page labels. Confirm replacement to continue.');
    const ctx=doc.context,defaultLabel=ctx.obj({S:lib.PDFName.of('D'),St:lib.PDFNumber.of(1)}),target={S:lib.PDFName.of(style),St:lib.PDFNumber.of(num)};
    if(prefix)target.P=lib.PDFHexString.fromText(prefix);
    const nums=start===1?ctx.obj([lib.PDFNumber.of(0),ctx.obj(target)]):ctx.obj([lib.PDFNumber.of(0),defaultLabel,lib.PDFNumber.of(start-1),ctx.obj(target)]);
    const tree=ctx.register(ctx.obj({Nums:nums}));
    doc.catalog.set(lib.PDFName.of('PageLabels'),tree);
    download(new Blob([await doc.save()],{type:'application/pdf'}),file.name.replace(/\.pdf$/i,'')+'-page-labels.pdf');
  }
  async function editBookmarks(file) {
    checkFile(file,['pdf'],MAX_PDF);const lib=await getPdfLib(),doc=await lib.PDFDocument.load(await file.arrayBuffer()),pages=doc.getPages();
    const lines=$('bookmarkTitles').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),pageText=$('bookmarkPages').value.trim();
    if(!lines.length||lines.length>500||lines.some(title=>title.length>300)||pageText.length>4000)throw Error('Use 1–500 bookmark titles, up to 300 characters each.');
    if(doc.catalog.has(lib.PDFName.of('Outlines'))&&!$('replaceBookmarks').checked)throw Error('This PDF already has bookmarks. Confirm replacement to continue.');
    // Limit range expansion to the number of titles to avoid huge allocations.
    const pageNumbers=[];
    if(pageText){for(const part of pageText.split(',')){const m=/^(\d+)(?:\s*-\s*(\d+))?$/.exec(part.trim());if(!m)throw Error('Use page numbers or ranges such as 2, 4-6.');const a=Number(m[1]),b=Number(m[2]||m[1]);if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<1||b<a||b>pages.length)throw Error('Every bookmark page must be within this PDF.');if(pageNumbers.length+b-a+1>lines.length)throw Error('Provide one page number for each bookmark title.');for(let n=a;n<=b;n++)pageNumbers.push(n-1);}}else lines.forEach((_,i)=>pageNumbers.push(i));
    if(pageNumbers.length!==lines.length)throw new Error('Provide one page number for each non-empty bookmark title, or leave page numbers blank.');
    const items=lines.map((title,i)=>({title,page:pageNumbers[i]}));
    if(items.some(item=>item.page<0||item.page>=pages.length))throw new Error('Every bookmark page must be within this PDF.');
    if(!items.length)throw new Error('Enter at least one bookmark title.');
    const ctx=doc.context,rootDict=ctx.obj({Type:lib.PDFName.of('Outlines')}),rootRef=ctx.register(rootDict),refs=[];
    items.forEach(item=>{
      const dict=ctx.obj({Title:lib.PDFHexString.fromText(item.title),Parent:rootRef,Dest:ctx.obj([pages[item.page].ref,lib.PDFName.of('Fit')])});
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
  async function addPdfAttachments(file, extras) {
    checkFile(file,['pdf'],MAX_PDF);
    if(!extras.length||extras.length>200)throw Error('Choose 1 to 200 attachment files.');
    if(extras.reduce((sum,item)=>sum+item.size,0)>50*MB)throw Error('Keep the combined attachment size under 50 MB.');
    if(extras.some(item=>item.size>20*MB))throw Error('Each attachment must be 20 MB or smaller.');
    const names=uniqueArchiveNames(extras.map(item=>({name:item.name,item})));
    const lib=await getPdfLib(),doc=await reportDeadline(lib.PDFDocument.load(await file.arrayBuffer()),30000,'Opening PDF');
    // Refuse existing embedded-file trees rather than risk silent name collisions or replacement.
    const nameTree=doc.catalog.lookupMaybe(lib.PDFName.of('Names'),lib.PDFDict);
    if(nameTree?.has(lib.PDFName.of('EmbeddedFiles')))throw Error('This PDF already contains embedded attachments. Use a copy without existing attachments to avoid replacing them.');
    for(let i=0;i<names.length;i++){
      const {name,item}=names[i];setStatus(`Attaching file ${i+1} of ${names.length}…`);
      await reportRead(doc.attach(await item.arrayBuffer(),name,{mimeType:item.type||'application/octet-stream',description:'Added with WordToPDF'}),'Embedding attachment');
    }
    const bytes=await reportDeadline(doc.save(),30000,'Saving PDF');
    if(bytes.length>100*MB)throw Error('PDF output exceeds 100 MB. Use fewer attachments.');
    download(new Blob([bytes],{type:'application/pdf'}),safeName(file.name)+'-with-attachments.pdf');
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
    if (slug==='pdf-booklet-maker') return makeNup(file,true);
    if (slug==='n-up-pdf-maker') return makeNup(file,false);
    if (slug==='pdf-header-and-footer') return addHeaderFooter(file);
    if (slug==='pdf-page-background-changer') return changePdfBackground(file);
    if (slug==='pdf-page-border') return addPageBorder(file);
    if (slug==='pdf-bookmark-editor') return editBookmarks(file);
    if (slug==='add-attachments-to-pdf') return addPdfAttachments(file,Array.from($('upExtra').files||[]));
    if (slug==='pdf-page-label-editor') return editPageLabels(file);
    if (slug==='pdf-page-duplicator') return duplicatePages(file);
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
