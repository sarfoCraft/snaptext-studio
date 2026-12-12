(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const file = $("qfxFile");
  const button = $("qfxRun");
  const status = $("qfxStatus");
  if (!file || !button || !status) return;

  const MAX_BYTES = 5 * 1024 * 1024;
  let busy = false;
  const say = (message, error = false) => {
    status.textContent = message;
    status.dataset.state = error ? "error" : "normal";
  };
  const update = () => {
    button.disabled = busy || !file.files || !file.files.length;
  };
  file.addEventListener("change", () => {
    say(file.files?.length ? "File selected. Convert it to create a PDF report." : "Choose a QFX or OFX file to begin.");
    update();
  });
  update();

  function safeText(value, max = 500) {
    return String(value ?? "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\x20-\x7e\u00a0-\u00ff]/g, "?")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max);
  }

  function wrap(text, font, size, maxWidth) {
    const words = safeText(text, 500).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const word of words) {
      const candidate = line ? line + " " + word : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth || !line) {
        line = candidate;
      } else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines.length ? lines : [""];
  }

  function money(value, currency) {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return "—";
    if (/^[A-Z]{3}$/.test(currency)) {
      try {
        return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
      } catch (_) {}
    }
    return amount.toFixed(2) + (currency && currency !== "Not specified" ? " " + currency : "");
  }

  function maskAccount(accountId) {
    const digits = String(accountId || "").replace(/\s/g, "");
    if (!digits) return "Not supplied";
    return "Ending in " + digits.slice(-4).padStart(4, "*");
  }

  async function loadPdfLib() {
    if (!window.WordToPDFLibraries?.load) throw new Error("The PDF library loader is unavailable. Reload the page and try again.");
    const lib = await window.WordToPDFLibraries.load("PDFLib", "https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js");
    if (!lib?.PDFDocument || !lib?.StandardFonts) throw new Error("The PDF library did not initialize.");
    return lib;
  }

  async function createStatementPdf(statement) {
    const lib = await loadPdfLib();
    const doc = await lib.PDFDocument.create();
    doc.setTitle("QFX to PDF Statement Report");
    doc.setSubject("Locally generated transaction report from a QFX or OFX file");
    doc.setCreator("WordToPDF QFX to PDF Converter");
    const regular = await doc.embedFont(lib.StandardFonts.Helvetica);
    const bold = await doc.embedFont(lib.StandardFonts.HelveticaBold);
    const W = 595.28, H = 841.89, margin = 38;
    const navy = lib.rgb(0.09, 0.18, 0.34);
    const blue = lib.rgb(0.15, 0.36, 0.70);
    const muted = lib.rgb(0.36, 0.41, 0.49);
    const line = lib.rgb(0.85, 0.88, 0.92);
    const pale = lib.rgb(0.94, 0.96, 0.99);
    const green = lib.rgb(0.08, 0.45, 0.30);
    const red = lib.rgb(0.70, 0.20, 0.22);
    const pages = [];
    let page, y;

    function newPage() {
      page = doc.addPage([W, H]);
      pages.push(page);
      page.drawRectangle({ x: 0, y: H - 112, width: W, height: 112, color: navy });
      page.drawText("WordToPDF", { x: margin, y: H - 43, size: 10, font: bold, color: lib.rgb(0.78, 0.86, 0.98) });
      page.drawText("QFX to PDF statement report", { x: margin, y: H - 75, size: 20, font: bold, color: lib.rgb(1, 1, 1) });
      page.drawText("Readable export from a QFX / OFX file — not a bank-issued statement", { x: margin, y: H - 94, size: 8, font: regular, color: lib.rgb(0.85, 0.90, 0.98) });
      y = H - 138;
    }

    function drawSummary() {
      const account = "Account: " + maskAccount(statement.accountId);
      const period = "Period: " + statement.startDate + " to " + statement.endDate;
      const bank = statement.bankId ? "Bank ID: " + safeText(statement.bankId, 40) : "";
      const type = statement.accountType ? "Type: " + safeText(statement.accountType, 40) : "";
      page.drawText(account, { x: margin, y, size: 9, font: bold, color: navy });
      page.drawText(period, { x: margin + 220, y, size: 8, font: regular, color: muted });
      y -= 17;
      page.drawText([bank, type, "Currency: " + statement.currency, "Transactions: " + statement.transactionCount].filter(Boolean).join("   |   "), { x: margin, y, size: 8, font: regular, color: muted, maxWidth: W - margin * 2 });
      y -= 24;
      const boxes = [
        ["Credits", money(statement.credits, statement.currency), green],
        ["Debits", money(statement.debits, statement.currency), red],
        ["Net change", money(statement.net, statement.currency), navy]
      ];
      const gap = 10, boxW = (W - margin * 2 - gap * 2) / 3;
      boxes.forEach((item, i) => {
        const x = margin + i * (boxW + gap);
        page.drawRectangle({ x, y: y - 40, width: boxW, height: 40, color: pale, borderColor: line, borderWidth: 0.7 });
        page.drawText(item[0], { x: x + 9, y: y - 14, size: 8, font: regular, color: muted });
        page.drawText(item[1], { x: x + 9, y: y - 30, size: 10, font: bold, color: item[2] });
      });
      y -= 58;
    }

    function tableHeader() {
      page.drawRectangle({ x: margin, y: y - 19, width: W - margin * 2, height: 21, color: blue });
      page.drawText("Date", { x: margin + 7, y: y - 12, size: 8, font: bold, color: lib.rgb(1, 1, 1) });
      page.drawText("Type", { x: margin + 83, y: y - 12, size: 8, font: bold, color: lib.rgb(1, 1, 1) });
      page.drawText("Description", { x: margin + 145, y: y - 12, size: 8, font: bold, color: lib.rgb(1, 1, 1) });
      page.drawText("Amount", { x: W - margin - 84, y: y - 12, size: 8, font: bold, color: lib.rgb(1, 1, 1) });
      y -= 28;
    }

    newPage();
    drawSummary();
    tableHeader();

    for (let i = 0; i < statement.transactions.length; i++) {
      const tx = statement.transactions[i];
      const descriptionLines = wrap(tx.description, regular, 7.5, 252).slice(0, 2);
      const rowHeight = Math.max(28, descriptionLines.length * 10 + 10);
      if (y - rowHeight < 55) {
        newPage();
        tableHeader();
      }
      const rowTop = y;
      page.drawLine({ start: { x: margin, y: rowTop - rowHeight + 2 }, end: { x: W - margin, y: rowTop - rowHeight + 2 }, thickness: 0.5, color: line });
      page.drawText(safeText(tx.date, 20), { x: margin + 7, y: rowTop - 14, size: 7.5, font: regular, color: navy });
      page.drawText(safeText(tx.type, 18), { x: margin + 83, y: rowTop - 14, size: 7.2, font: regular, color: muted });
      descriptionLines.forEach((text, j) => page.drawText(text, { x: margin + 145, y: rowTop - 14 - j * 10, size: 7.5, font: regular, color: navy }));
      const amountText = money(tx.amount, statement.currency);
      const amountWidth = regular.widthOfTextAtSize(safeText(amountText, 40), 7.5);
      page.drawText(safeText(amountText, 40), { x: W - margin - 7 - Math.min(amountWidth, 88), y: rowTop - 14, size: 7.5, font: regular, color: tx.amount < 0 ? red : green });
      y -= rowHeight;
    }

    if (y < 112) {
      newPage();
    }
    y -= 8;
    page.drawRectangle({ x: margin, y: y - 42, width: W - margin * 2, height: 42, color: pale, borderColor: line, borderWidth: 0.7 });
    page.drawText("Review note", { x: margin + 10, y: y - 15, size: 8, font: bold, color: navy });
    page.drawText("Compare dates, amounts and descriptions with the original statement before relying on this export.", { x: margin + 10, y: y - 29, size: 7.5, font: regular, color: muted, maxWidth: W - margin * 2 - 20 });

    pages.forEach((p, i) => {
      p.drawText("Generated locally by WordToPDF · Page " + (i + 1) + " of " + pages.length, {
        x: margin, y: 22, size: 7, font: regular, color: muted
      });
    });
    return await doc.save({ useObjectStreams: true });
  }

  button.addEventListener("click", async () => {
    if (busy || !file.files?.length) return;
    const selected = file.files[0];
    if (!selected.size || selected.size > MAX_BYTES) {
      say("Choose a non-empty QFX or OFX file no larger than 5 MB.", true);
      return;
    }
    if (!/\.(qfx|ofx)$/i.test(selected.name)) {
      say("Choose a .qfx or .ofx statement file.", true);
      return;
    }
    busy = true;
    update();
    file.disabled = true;
    button.textContent = "Preparing PDF…";
    say("Reading the statement in your browser…");
    try {
      const text = await selected.text();
      const statement = window.WordToPDFQFX?.parse(text);
      if (!statement) throw new Error("The QFX parser is unavailable. Reload the page and try again.");
      say("Found " + statement.transactionCount + " transactions. Creating the PDF report…");
      const bytes = await createStatementPdf(statement);
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const stem = selected.name.replace(/\.(qfx|ofx)$/i, "").replace(/[^\p{L}\p{N}._-]/gu, "_").slice(0, 70) || "statement";
      anchor.href = url;
      anchor.download = stem + "-statement-report.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      say("PDF report created. Check the downloaded transactions against your original statement before sharing.");
    } catch (error) {
      say(error?.message || "The statement could not be converted. Check the file and try again.", true);
    } finally {
      busy = false;
      file.disabled = false;
      button.textContent = "Convert QFX to PDF";
      update();
    }
  });
})();
