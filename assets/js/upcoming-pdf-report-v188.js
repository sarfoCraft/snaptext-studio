/* Generated from upcoming-tools.js; family: pdf-report; regenerate via private qa/build.py. */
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
  function textDownload(text, filename, type) {
    download(new Blob([text], { type: type || 'text/plain;charset=utf-8' }), filename);
  }
  function csvEscape(value) {
    let s = String(value ?? '');
    // Untrusted textual cells may be interpreted as spreadsheet formulas.
    // Keep actual finite numeric values numeric; quote dangerous strings.
    const unsafe = typeof value !== 'number' && /^[\s\u0000-\u001f\u007f\ufeff]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(s);
    if (unsafe) s = "'" + s;
    return unsafe || /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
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
  function csvToText(rows) {
    return rows.map(row => row.map(csvEscape).join(',')).join('\r\n');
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
    const pdf=await openPdfJs(file,100);let files=[];
    try {
      const attachments=await reportRead(pdf.getAttachments(),'Reading embedded attachments');
      if(!attachments||!Object.keys(attachments).length)throw Error('No embedded file attachments were found in this PDF.');
      const entries=Object.entries(attachments);
      if(entries.length>200)throw Error('This tool supports up to 200 embedded attachments.');
      let total=0;
      for(const [key,item] of entries){
        if(!item||!(item.content instanceof Uint8Array))throw Error('An embedded attachment has unavailable or invalid file data.');
        if((total+=item.content.byteLength)>50*MB)throw Error('Embedded attachments exceed the 50 MB export limit.');
        files.push({name:item.filename||item.name||key||'attachment-'+(files.length+1),data:item.content});
      }
      setStatus(`Packaging ${files.length} attachment(s)…`);
      await zipDownload(files,safeName(file.name)+'-attachments.zip');
      setStatus(`Created an archive of ${files.length} attachment(s). Review each file before opening it.`,'success');
    } finally {await closeReportPdf(pdf);}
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
  function reportDeadline(promise, ms, label) {
    let timer;
    return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out. Try a smaller PDF.')),ms);})]).finally(()=>clearTimeout(timer));
  }
  async function closeReportPdf(pdf) { try { await reportDeadline(Promise.resolve(pdf.destroy()),5000,'PDF cleanup'); } catch(_) {} }
  function reportRead(promise,label) { return reportDeadline(promise,15000,label); }
  function reportText(value) { return String(value??'').replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,1000); }
  function reportItems(content) {
    const items=content.items.filter(x=>typeof x.str==='string'&&x.str.trim());
    if(items.length>30000)throw Error('Too many text items on one page. Split the PDF into smaller sections.');
    return items;
  }
  function reportFlag(value) { return value===true?'Yes':value===false?'No':'Unknown'; }
  function reportValue(value) { return value==null?'Unknown':Array.isArray(value)?value.map(v=>String(v??'')).join('; '):typeof value==='object'?'[Complex value not exported]':String(value); }
  function finishReport(text,file,suffix,mime) {
    setOutput(text);textDownload(text,safeName(file.name)+suffix,mime);
    setStatus('Report created. Review the findings and limitations before using or sharing it.','success');
  }
  async function inspectFormFields(file) {
    const pdf=await openPdfJs(file,100),include=$('includeFieldValues').checked;
    const rows=[['Field name','Field type','Value','Read-only','Required','Source']];
    let reportChars=0;
    function appendField(row){reportChars+=row.reduce((sum,v)=>sum+String(v??'').length,0);if(reportChars>2000000)throw Error('The field report exceeds 2 million characters. Inspect a smaller PDF or omit field values.');rows.push(row);}
    try {
      if(pdf.isPureXfa)throw Error('XFA-only forms are not supported by this inspector.');
      setStatus('Inspecting form fields…');
      const fields=typeof pdf.getFieldObjects==='function'?await reportRead(pdf.getFieldObjects(),'Form field inspection'):null;
      if(fields&&Object.keys(fields).length){
        for(const [name,list] of Object.entries(fields))for(const field of (Array.isArray(list)?list:[])){
          if(!field)continue;
          if(rows.length>10000)throw Error('This report supports up to 10,000 field entries.');
          const type=field.type||field.fieldType||'Unknown';
          const privateValue=field.password===true||field.isPassword===true||/^(signature|sig|password)$/i.test(type);
          appendField([name,type,!include||privateValue?'[Omitted]':reportValue(field.value),reportFlag(field.readOnly),reportFlag(field.required),'PDF reader']);
        }
      } else {
        const lib=await getPdfLib(),doc=await reportRead(lib.PDFDocument.load(await file.arrayBuffer()),'Form fallback'),form=doc.getForm();
        if(typeof form.hasXFA==='function'&&form.hasXFA())throw Error('XFA forms are not inspected by this fallback.');
        const list=form.getFields();if(list.length>10000)throw Error('This report supports up to 10,000 field entries.');
        for(const field of list)appendField([field.getName(),field.constructor.name,include?'Unknown (fallback)':'[Omitted]',reportFlag(typeof field.isReadOnly==='function'?field.isReadOnly():undefined),reportFlag(typeof field.isRequired==='function'?field.isRequired():undefined),'AcroForm fallback']);
      }
    } finally { await closeReportPdf(pdf); }
    if(rows.length===1) throw Error('No supported AcroForm fields were detected. XFA forms are not inspected.');
    finishReport(csvToText(rows),file,'-form-fields.csv','text/csv;charset=utf-8');
  }
  function textBaseline(item,viewport) {
    const t=item.transform;
    if(!t||t.length!==6||!Array.from(t).every(Number.isFinite))return null;
    const p=viewport.convertToViewportPoint(t[4],t[5]);
    const n=Math.hypot(t[0],t[1]);if(!n)return null;
    const q=viewport.convertToViewportPoint(t[4]+t[0]/n,t[5]+t[1]/n);
    return {x:p[0],y:p[1],dx:q[0]-p[0],dy:q[1]-p[1]};
  }
  async function readingOrderAudit(file) {
    const pdf=await openPdfJs(file,80),report=['PDF reading order indicators','Visual baseline heuristic: horizontal left-to-right text only.',''];
    try {
      for(let i=1;i<=pdf.numPages;i++){
        setStatus(`Checking reading order: page ${i} of ${pdf.numPages}…`);
        const page=await reportRead(pdf.getPage(i),'Page load'),content=await reportRead(page.getTextContent(),'Text extraction'),items=reportItems(content),viewport=page.getViewport({scale:1});
        try {
          if(!items.length){report.push(`Page ${i}: no selectable text detected; reading order not assessed.`);continue;}
          let inversions=0,comparisons=0,skipped=0,previous=null;
          for(const item of items){
            const p=textBaseline(item,viewport);
            if(!p||item.dir==='rtl'||item.dir==='ttb'||p.dx<=0||Math.abs(p.dy)>Math.abs(p.dx)*.15){skipped++;previous=null;continue;}
            if(previous){comparisons++;if(p.y<previous.y-4||(Math.abs(p.y-previous.y)<3&&p.x<previous.x-3))inversions++;}
            previous=p;
          }
          report.push(`Page ${i}: ${items.length} text items, ${comparisons} comparable transitions, ${skipped} skipped items, ${inversions} possible reading-order jump(s).`);
          if(!comparisons)report.push('  Not assessed: insufficient comparable text.');
          else if(inversions)report.push('  Review: extracted text order may differ from visual order.');
          if(skipped)report.push('  Some text orientations or directions were not assessed.');
        }finally{page.cleanup?.();}
      }
    } finally { await closeReportPdf(pdf); }
    report.push('','Multi-column layouts, tables, right-to-left and rotated text need manual review. Zero jumps does not establish correct reading order. This is not a PDF/UA or accessibility certification.');
    finishReport(report.join('\n'),file,'-reading-order-report.txt');
  }
  async function accessibilityAudit(file) {
    const pdf=await openPdfJs(file,80),lines=['PDF accessibility indicators'];
    try {
      let meta=null;try{meta=await reportRead(pdf.getMetadata(),'Metadata inspection');}catch(_){}
      const info=meta?.info||{},language=info.Language||meta?.metadata?.get?.('dc:language');
      lines.push('Title metadata: '+(reportText(info.Title)||(meta?'Not reported':'Unavailable')));
      lines.push('Author metadata: '+(reportText(info.Author)||(meta?'Not reported':'Unavailable')));
      lines.push('Language metadata: '+(reportText(language)||'Not exposed by the PDF reader; verify document language manually'));
      let tagged=0,unknown=0,empty=0,links=0,widgets=0;
      for(let i=1;i<=pdf.numPages;i++){
        setStatus(`Checking accessibility: page ${i} of ${pdf.numPages}…`);
        const page=await reportRead(pdf.getPage(i),'Page load');
        try{
          const items=reportItems(await reportRead(page.getTextContent(),'Text extraction'));
          let tree=null,failed=false;
          try{if(typeof page.getStructTree!=='function')failed=true;else tree=await reportRead(page.getStructTree(),'Structure inspection');}catch(_){failed=true;}
          const ann=await reportRead(page.getAnnotations({intent:'display'}),'Annotation inspection');
          const hasTree=!!tree?.children?.length;
          if(failed)unknown++;else if(hasTree)tagged++;
          if(!items.length)empty++;
          const l=ann.filter(a=>a.subtype==='Link').length,w=ann.filter(a=>a.subtype==='Widget').length;links+=l;widgets+=w;
          lines.push(`Page ${i}: selectable text ${items.length?'detected':'not detected'}; structure ${failed?'unknown':hasTree?'exposed':'not exposed'}; ${l} link(s), ${w} form widget(s).`);
        }finally{page.cleanup?.();}
      }
      lines.push(`Pages: ${pdf.numPages}`,`Pages with an exposed structure tree: ${tagged}`,`Pages with unknown structure status: ${unknown}`,`Pages without selectable text: ${empty}`,`Link annotations detected: ${links}`,`Form widgets detected: ${widgets}`,'','Review manually: document language, heading hierarchy, meaningful link text, alternative text, reading order, contrast, keyboard operation and form labels. Blank or decorative pages may legitimately have no selectable text.','These indicators do not certify PDF/UA, WCAG or legal accessibility compliance.');
    } finally { await closeReportPdf(pdf); }
    finishReport(lines.join('\n'),file,'-accessibility-report.txt');
  }
  // Geometry is a heuristic, not semantic table recognition. Infer columns per page
  // from recurring left edges, and preserve blanks instead of shifting later cells.
  function inferTableRows(items,viewport) {
    const positioned=[];let skipped=0;
    for(const item of items){
      const t=item.transform,n=t&&Math.hypot(t[0],t[1]),w=Number(item.width);
      if(!t||t.length!==6||!Array.from(t).every(Number.isFinite)||!n||!Number.isFinite(w)||w<=0||item.dir==='rtl'||item.dir==='ttb'){skipped++;continue;}
      const a=viewport.convertToViewportPoint(t[4],t[5]),b=viewport.convertToViewportPoint(t[4]+t[0]/n*w,t[5]+t[1]/n*w);
      if(![...a,...b].every(Number.isFinite)||b[0]<=a[0]||Math.abs(b[1]-a[1])>Math.max(1,Math.abs(b[0]-a[0])*.15)){skipped++;continue;}
      positioned.push({text:item.str.trim(),x:a[0],y:a[1],right:b[0]});
    }
    const lines=[];
    positioned.sort((a,b)=>a.y-b.y||a.x-b.x).forEach(item=>{
      let line=lines[lines.length-1];
      if(!line||Math.abs(line.y-item.y)>=3){line={y:item.y,items:[]};lines.push(line);}
      line.items.push(item);
    });
    const candidates=[];
    lines.forEach((line,index)=>{
      const cells=[];let right=-Infinity;
      for(const item of line.items.sort((a,b)=>a.x-b.x)){
        if(!cells.length||item.x-right>12)cells.push({x:item.x,text:item.text});
        else cells[cells.length-1].text+=' '+item.text;
        right=Math.max(right,item.right);
      }
      if(cells.length>100)throw Error('A detected row has more than 100 cells. Extract fewer pages.');
      if(cells.length>1)candidates.push({row:index+1,cells});
    });
    // Cluster all row starts with a small tolerance. This can split right-aligned
    // values or multiple independent tables; expose that limitation in the UI.
    const anchors=[];
    for(const x of candidates.flatMap(r=>r.cells.map(c=>c.x)).sort((a,b)=>a-b)){
      if(!anchors.length||x-anchors[anchors.length-1]>8)anchors.push(x);
      if(anchors.length>100)throw Error('Too many distinct column positions. Extract a smaller table.');
    }
    return {columns:anchors.length,skipped,rows:candidates.map(r=>{
      const cells=Array(anchors.length).fill('');
      for(const cell of r.cells){let best=0;for(let j=1;j<anchors.length;j++)if(Math.abs(cell.x-anchors[j])<Math.abs(cell.x-anchors[best]))best=j;
        cells[best]+=(cells[best]?' ':'')+cell.text;
      }
      return [r.row,...cells];
    })};
  }
  async function extractPdfTables(file) {
    const pdf=await openPdfJs(file,60),data=[];let maxColumns=0,totalItems=0,totalChars=0,skipped=0;
    try {
      for(let i=1;i<=pdf.numPages;i++){
        setStatus(`Extracting likely table rows: page ${i} of ${pdf.numPages}…`);
        const page=await reportRead(pdf.getPage(i),'Page load');
        try{
          const items=reportItems(await reportRead(page.getTextContent(),'Text extraction'));
          if((totalItems+=items.length)>30000)throw Error('Too many text items. Extract fewer pages.');
          for(const item of items)if((totalChars+=item.str.length)>2000000)throw Error('Too much extracted text. Extract fewer pages.');
          const result=inferTableRows(items,page.getViewport({scale:1}));
          skipped+=result.skipped;maxColumns=Math.max(maxColumns,result.columns);
          if((data.length+result.rows.length)*Math.max(1,maxColumns)>500000)throw Error('The detected table is too large. Extract fewer pages.');
          for(const row of result.rows)data.push([i,...row]);
        }finally{page.cleanup?.();}
      }
    }finally{await closeReportPdf(pdf);}
    if(!data.length)throw Error('No likely multi-column text rows were found. Scanned, rotated-text or unsupported layouts may need manual extraction.');
    const rows=[['Page','Row',...Array.from({length:maxColumns},(_,i)=>'Column '+(i+1))]];
    for(const row of data){while(row.length<maxColumns+2)row.push('');rows.push(row);}
    textDownload(csvToText(rows),safeName(file.name)+'-tables.csv','text/csv;charset=utf-8');
    setStatus(`Created CSV with ${data.length} likely rows. ${skipped} unsupported text items skipped. Review column alignment and missing rows.`,'success');
  }
  function auditRect(rect,viewport) {
    if(!rect||rect.length!==4||!Array.from(rect).every(Number.isFinite))return null;
    const r=viewport.convertToViewportRectangle(rect);return [Math.min(r[0],r[2]),Math.min(r[1],r[3]),Math.max(r[0],r[2]),Math.max(r[1],r[3])];
  }
  function textBounds(item,viewport) {
    const t=item.transform;if(!t||t.length!==6||!Array.from(t).every(Number.isFinite)||item.dir==='ttb')return null;
    const n=Math.hypot(t[0],t[1]),h=Math.hypot(t[2],t[3]),w=Number(item.width);
    if(!n||!h||!Number.isFinite(w)||w<=0)return null;
    const x=t[4],y=t[5],dx=t[0]/n*w,dy=t[1]/n*w;
    const corners=[[x,y],[x+dx,y+dy],[x+t[2],y+t[3]],[x+dx+t[2],y+dy+t[3]]].map(p=>viewport.convertToViewportPoint(...p));
    return [Math.min(...corners.map(p=>p[0])),Math.min(...corners.map(p=>p[1])),Math.max(...corners.map(p=>p[0])),Math.max(...corners.map(p=>p[1]))];
  }
  function rectOverlap(a,b){return a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];}
  async function redactionAudit(file) {
    const pdf=await openPdfJs(file,80),lines=['PDF redaction review','Reader-exposed annotations only; not a secure-redaction verification.',''];
    const check=$('checkTextOverlap').checked;
    let redactAnnotations=0,overlaps=0,selectable=0,unassessed=0;
    try {
      for(let i=1;i<=pdf.numPages;i++){
        setStatus(`Checking redaction indicators: page ${i} of ${pdf.numPages}…`);
        const page=await reportRead(pdf.getPage(i),'Page load');
        try{
          const viewport=page.getViewport({scale:1}),annotations=await reportRead(page.getAnnotations({intent:'any'}),'Annotation inspection'),items=reportItems(await reportRead(page.getTextContent(),'Text extraction'));
          const redactions=annotations.filter(a=>String(a.subtype||'').toLowerCase()==='redact');
          redactAnnotations+=redactions.length;if(items.length)selectable++;
          let pageOverlaps=0,pageUnknown=0;
          if(check&&redactions.length){
            if(redactions.length*items.length>1000000)throw Error('Too many annotation/text comparisons. Use a smaller PDF.');
            const bounds=items.map(item=>textBounds(item,viewport)),missing=bounds.some(b=>!b);
            for(const ann of redactions){const rect=auditRect(ann.rect,viewport);if(!rect){pageUnknown++;continue;}if(bounds.some(b=>b&&rectOverlap(rect,b)))pageOverlaps++;else if(missing||!items.length)pageUnknown++;}
            overlaps+=pageOverlaps;unassessed+=pageUnknown;
          }
          lines.push(`Page ${i}: ${redactions.length} exposed redaction annotation(s), ${items.length} selectable text item(s). Overlap: ${check?(redactions.length?`${pageOverlaps} possible, ${pageUnknown} unassessed`:'no exposed regions to assess'):'not requested'}.`);
        }finally{page.cleanup?.();}
      }
    } finally { await closeReportPdf(pdf); }
    lines.push('',`Explicit redaction annotations exposed by reader: ${redactAnnotations}`,`Pages with selectable text: ${selectable}`,`Redaction regions with possible overlapping selectable text: ${check?(redactAnnotations?overlaps:'Not assessed (no exposed regions)'):'Not requested'}`,`Unassessed regions: ${check?unassessed:'Not requested'}`);
    lines.push('Important: this heuristic uses approximate text bounds. The reader may omit redaction annotations; ordinary black rectangles, hidden layers, image text, attachments and residual PDF objects are not audited. A clean or empty report is not proof of secure redaction. Do not share sensitive documents based on this report alone.');
    finishReport(lines.join('\n'),file,'-redaction-audit.txt');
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
    if (slug==='extract-pdf-attachments') return extractPdfAttachments(file);
    if (slug==='pdf-link-extractor') return extractPdfLinks(file);
    if (slug==='pdf-link-checker') return checkPdfLinks(file);
    if (slug==='pdf-redaction-audit') return redactionAudit(file);
    if (slug==='pdf-page-size-checker') return inspectPdfPageSizes(file);
    if (slug==='pdf-reading-order-checker') return readingOrderAudit(file);
    if (slug==='pdf-accessibility-checker') return accessibilityAudit(file);
    if (slug==='pdf-table-extractor') return extractPdfTables(file);
    if (slug==='pdf-form-field-inspector') return inspectFormFields(file);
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
