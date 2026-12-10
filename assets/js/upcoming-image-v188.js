/* Generated from upcoming-tools.js; family: image; regenerate via private qa/build.py. */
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
  function csvEscape(value) {
    let s = String(value ?? '');
    // Untrusted textual cells may be interpreted as spreadsheet formulas.
    // Keep actual finite numeric values numeric; quote dangerous strings.
    const unsafe = typeof value !== 'number' && /^[\s\u0000-\u001f\u007f\ufeff]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(s);
    if (unsafe) s = "'" + s;
    return unsafe || /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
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
  function setOutput(text) {
    if (!output || !resultPanel) return;
    output.value = text;
    resultPanel.hidden = false;
    output.hidden = false;
  }
  function cleanCanvas(canvas) { canvas.width = 1; canvas.height = 1; }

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
  async function stripImageMetadata(file) {
    const {canvas}=await imageToCanvas(file),mime=$('outputFormat').value;
    try{
      if(mime==='image/jpeg'){const ctx=canvas.getContext('2d');ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='source-over';}
      const blob=await canvasBlob(canvas,mime,.92),ext=mime==='image/jpeg'?'jpg':mime==='image/webp'?'webp':'png';
      if(blob.type!==mime)throw Error('This browser could not encode the selected image format. Choose PNG or JPG.');
      download(blob,safeName(file.name)+ '-clean.'+ext);
      setStatus('Re-encoded the image without carrying over its original EXIF metadata. Animation, embedded profiles and some format-specific details are not retained.','success');
    }finally{cleanCanvas(canvas);}
  }
  async function changeImageDpi(file) {
    checkFile(file,['jpg','jpeg','png'],MAX_IMAGE);
    const header=new Uint8Array(await file.slice(0,8).arrayBuffer());
    const jpeg=header[0]===255&&header[1]===216&&header[2]===255;
    const png=[137,80,78,71,13,10,26,10].every((b,i)=>header[i]===b);
    if(!jpeg&&!png)throw Error('Choose a recognizable JPG or PNG image.');
    const {canvas}=await imageToCanvas(file),dpi=Number($('dpi').value),mime=jpeg?'image/jpeg':'image/png';
    try{
      const blob=await canvasBlob(canvas,mime,.95);
      if(blob.type!==mime)throw Error('The browser did not encode the requested image format.');
      const bytes=new Uint8Array(await blob.arrayBuffer()),out=jpeg?setJpegDpi(bytes,dpi):setPngDpi(bytes,dpi);
      download(new Blob([out],{type:mime}),safeName(file.name)+'-'+dpi+'dpi.'+(jpeg?'jpg':'png'));
      setStatus('Updated print-resolution metadata to '+dpi+' DPI. Image re-encoded; pixel dimensions and image detail were not increased.','success');
    }finally{cleanCanvas(canvas);}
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
  async function splitImage(file) {
    const rows=Number($('rows').value),cols=Number($('columns').value);
    if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||cols<1||rows*cols>200)throw Error('Choose a grid with no more than 200 tiles.');
    const img=await phaseImage(file),files=[];let total=0;
    try{
      const w=img.naturalWidth,h=img.naturalHeight;if(rows>h||cols>w)throw Error('Choose fewer rows and columns than the image pixel dimensions.');
      for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
        const x=Math.round(c*w/cols),y=Math.round(r*h/rows),right=Math.round((c+1)*w/cols),bottom=Math.round((r+1)*h/rows),tile=newImageCanvas(right-x,bottom-y);
        try{tile.getContext('2d').drawImage(img,x,y,tile.width,tile.height,0,0,tile.width,tile.height);const blob=await checkedImageBlob(tile,'image/png');if((total+=blob.size)>60*MB)throw Error('Encoded tiles exceed 60 MB. Use a smaller image.');files.push({name:`tile-r${r+1}-c${c+1}.png`,data:blob});}finally{cleanCanvas(tile);}
        setStatus('Creating tile '+files.length+' of '+rows*cols+'…');
      }
      await zipDownload(files,safeName(file.name)+'-tiles.zip');setStatus('Created '+files.length+' PNG tiles in a ZIP archive.','success');
    }finally{img.removeAttribute('src');}
  }
  async function makeCollage(files) {
    if(files.length<2||files.length>30)throw Error('Choose between 2 and 30 images.');
    if(files.reduce((sum,item)=>sum+item.size,0)>100*MB)throw Error('Keep the combined image size under 100 MB.');
    const cols=Number($('columns').value),gap=Number($('gap').value),cell=500,rows=Math.ceil(files.length/cols),w=cols*cell+(cols+1)*gap,h=rows*cell+(rows+1)*gap;
    validateImageGeometry(w,h,20000000,8192);const canvas=newImageCanvas(w,h),ctx=canvas.getContext('2d');
    try{
      ctx.fillStyle=$('bgColor').value;ctx.fillRect(0,0,w,h);ctx.imageSmoothingQuality='high';
      for(let i=0;i<files.length;i++){
        setStatus('Adding image '+(i+1)+' of '+files.length+'…');const img=await phaseImage(files[i]);
        try{const col=i%cols,row=Math.floor(i/cols),x=gap+col*(cell+gap),y=gap+row*(cell+gap),scale=$('imageFit').value==='cover'?Math.max(cell/img.naturalWidth,cell/img.naturalHeight):Math.min(cell/img.naturalWidth,cell/img.naturalHeight),iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
          ctx.save();try{ctx.beginPath();ctx.rect(x,y,cell,cell);ctx.clip();ctx.drawImage(img,x+(cell-iw)/2,y+(cell-ih)/2,iw,ih);}finally{ctx.restore();}
        }finally{img.removeAttribute('src');}
      }
      const mime=$('outputFormat').value;download(await checkedImageBlob(canvas,mime,.92),'image-collage.'+(mime==='image/jpeg'?'jpg':'png'));setStatus('Created collage from '+files.length+' images.','success');
    }finally{cleanCanvas(canvas);}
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
  async function loadPickerImage(file) {
    resetPicker();const img=await phaseImage(file);let canvas;
    try{
      canvas=newImageCanvas(img.naturalWidth,img.naturalHeight);canvas.getContext('2d',{willReadFrequently:true}).drawImage(img,0,0);const picker=$('pickerCanvas'),scale=Math.min(1,900/canvas.width,900/canvas.height);
      picker.width=Math.max(1,Math.round(canvas.width*scale));picker.height=Math.max(1,Math.round(canvas.height*scale));picker.getContext('2d').drawImage(canvas,0,0,picker.width,picker.height);pickedImage=canvas;picker.hidden=false;
      setStatus('Click the image or focus it and use arrow keys to pick a colour.','success');
    }catch(e){if(canvas)cleanCanvas(canvas);resetPicker();throw e;}finally{img.removeAttribute('src');}
  }
  async function extractPalette(file) {
    const img=await phaseImage(file),scale=Math.min(1,120/img.naturalWidth,120/img.naturalHeight),sample=newImageCanvas(Math.max(1,Math.round(img.naturalWidth*scale)),Math.max(1,Math.round(img.naturalHeight*scale)));let pixels=[];
    try{const ctx=sample.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0,sample.width,sample.height);const data=ctx.getImageData(0,0,sample.width,sample.height).data;for(let i=0;i<data.length;i+=4)if(data[i+3]>=204)pixels.push([data[i],data[i+1],data[i+2]]);}finally{cleanCanvas(sample);img.removeAttribute('src');}
    if(!pixels.length)throw Error('No sufficiently opaque pixels were found.');
    const k=Number($('paletteSize').value),distance=(p,c)=>(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2,centres=[pixels[0]];
    while(centres.length<k){let farthest=null,max=0;for(const p of pixels){const d=Math.min(...centres.map(c=>distance(p,c)));if(d>max){max=d;farthest=p;}}if(!farthest)break;centres.push(farthest);}
    function assign(){const sums=centres.map(()=>[0,0,0,0]);for(const p of pixels){let best=0;for(let i=1;i<centres.length;i++)if(distance(p,centres[i])<distance(p,centres[best]))best=i;const s=sums[best];s[0]+=p[0];s[1]+=p[1];s[2]+=p[2];s[3]++;}return sums;}
    for(let iter=0;iter<10;iter++){const sums=assign();sums.forEach((s,i)=>{if(s[3])centres[i]=s.slice(0,3).map(v=>Math.round(v/s[3]));});}
    const merged=new Map();assign().forEach((s,i)=>{if(!s[3])return;const c=centres[i],hex=rgbToHex(...c),old=merged.get(hex);if(old)old.count+=s[3];else merged.set(hex,{hex,rgb:c.join(', '),count:s[3]});});
    const rows=[...merged.values()].sort((a,b)=>b.count-a.count||a.hex.localeCompare(b.hex));
    setOutput(rows.map(x=>`${x.hex}\tRGB(${x.rgb})\t${x.count} sampled pixels`).join('\n'));
    resultPanel.querySelectorAll('.upcoming-swatches').forEach(node=>node.remove());const swatches=element('div',{class:'upcoming-swatches'});
    rows.forEach(x=>{const sw=element('div',{class:'upcoming-swatch'}),chip=element('span',{class:'upcoming-swatch-chip'});chip.style.background=x.hex;sw.append(chip,element('strong',{},x.hex),element('small',{},`RGB ${x.rgb}`));swatches.append(sw);});resultPanel.append(swatches);
    textDownload(csvToText([['HEX','RGB','Sampled pixels'],...rows.map(x=>[x.hex,x.rgb,x.count])]),'image-palette.csv','text/csv;charset=utf-8');setStatus('Created '+rows.length+' palette colours from '+pixels.length+' opaque or nearly opaque sampled pixels.','success');
  }
  async function upscaleImage(file) {
    const img=await phaseImage(file);let canvas;
    try{
      const factor=Number($('scaleFactor').value),w=img.naturalWidth*factor,h=img.naturalHeight*factor;validateImageGeometry(w,h,20000000,8192);
      canvas=newImageCanvas(w,h);const ctx=canvas.getContext('2d'),mime=$('outputFormat').value;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';if(mime==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);}ctx.drawImage(img,0,0,w,h);
      const blob=await checkedImageBlob(canvas,mime,.94);download(blob,safeName(file.name)+'-'+factor+'x.'+(mime==='image/jpeg'?'jpg':mime==='image/webp'?'webp':'png'));
      setStatus('Image enlarged with standard browser resampling. This is not AI super-resolution and cannot restore missing detail.','success');
    }finally{if(canvas)cleanCanvas(canvas);img.removeAttribute('src');}
  }

  async function runTool() {
    const files=getFiles(),file=files[0];
    if (slug==='image-metadata-remover') return stripImageMetadata(file);
    if (slug==='image-dpi-changer') return changeImageDpi(file);
    if (slug==='image-splitter') return splitImage(file);
    if (slug==='image-collage-maker') return makeCollage(files);
    if (slug==='image-color-picker') return loadPickerImage(file);
    if (slug==='image-palette-extractor') return extractPalette(file);
    if (slug==='image-upscaler') return upscaleImage(file);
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
