(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const fileInput = $('protectPdfFile');
  const user = $('protectUserPassword');
  const userConfirm = $('protectUserPasswordConfirm');
  const owner = $('protectOwnerPassword');
  const ownerConfirm = $('protectOwnerPasswordConfirm');
  const run = $('protectPdfRun');
  const status = $('protectPdfStatus');
  if (!fileInput || !run || !status) return;

  function say(message, kind) {
    status.textContent = message;
    status.className = 'tool-status' + (kind ? ' ' + kind : '');
  }
  function valid() {
    const file = fileInput.files && fileInput.files[0];
    return !!file && file.size > 0 && file.size <= 50 * 1024 * 1024 &&
      user.value.length >= 8 && user.value === userConfirm.value &&
      owner.value.length >= 8 && owner.value === ownerConfirm.value;
  }
  function update() {
    run.disabled = !valid() || run.dataset.busy === 'true';
    if (valid() && run.dataset.busy !== 'true' && window.WordToPDFPdfSecurity) {
      try { window.WordToPDFPdfSecurity.validatePasswords(user.value, owner.value); if (status.dataset.passwordError === 'true') { say('Passwords are ready. Select Protect PDF to continue.'); delete status.dataset.passwordError; } } catch (error) { say(error.message, 'error'); status.dataset.passwordError = 'true'; run.disabled = true; }
    }
  }
  const controls = [fileInput, user, userConfirm, owner, ownerConfirm,
    $('protectAllowPrint'), $('protectAllowCopy'), $('protectAllowModify'), $('protectAllowAnnotate')].filter(Boolean);
  controls.forEach(node => node.addEventListener('input', update));
  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (file && file.size > 50 * 1024 * 1024) say('This tool supports PDF files up to 50 MB.', 'error');
    else say(file ? file.name + ' selected. Choose both passwords to continue.' : 'Choose a PDF to begin.');
    update();
  });
  run.addEventListener('click', async () => {
    if (!valid() || run.dataset.busy === 'true') return;
    const file = fileInput.files[0];
    try { window.WordToPDFPdfSecurity?.validatePasswords(user.value, owner.value); } catch (error) { say(error.message, 'error'); return; }
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (ext !== 'pdf' && file.type !== 'application/pdf') {
      say('Choose a PDF file.', 'error'); return;
    }
    run.dataset.busy = 'true';
    run.disabled = true;
    const previousDisabled = controls.map(node => node.disabled);
    controls.forEach(node => { node.disabled = true; });
    say('Loading the PDF encryption engine. The file stays in this browser…');
    try {
      if (!window.WordToPDFPdfSecurity) throw new Error('The PDF security worker is not available. Refresh this page and try again.');
      const permissions = {
        print: $('protectAllowPrint').checked ? 'full' : 'none',
        modify: $('protectAllowModify').checked ? 'all' : 'none',
        extract: $('protectAllowCopy').checked,
        annotate: $('protectAllowAnnotate').checked,
        form: $('protectAllowModify').checked,
        assemble: $('protectAllowModify').checked,
        modifyOther: $('protectAllowModify').checked
      };
      const result = await window.WordToPDFPdfSecurity.run('encrypt', file, {
        userPassword: user.value,
        ownerPassword: owner.value,
        permissions
      });
      const url = URL.createObjectURL(result.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name.replace(/\.pdf$/i, '') + '-protected.pdf';
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      say('AES-256 encrypted PDF created and checked with qpdf. Page count: ' + (result.pageCount || 'not reported') + '. ' + (result.warnings.length ? 'qpdf warnings: ' + result.warnings.slice(0, 2).join(' ') + ' ' : '') + 'Open it in a PDF reader and verify the password before sharing.', 'success');
      user.value = userConfirm.value = owner.value = ownerConfirm.value = '';
    } catch (error) {
      say(error && error.message ? error.message : 'The PDF could not be protected. Try another supported PDF.', 'error');
    } finally {
      controls.forEach((node, i) => { node.disabled = previousDisabled[i]; });
      run.dataset.busy = 'false';
      update();
    }
  });
  update();
})();
