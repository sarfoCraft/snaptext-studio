/* Local QFX/OFX statement parser. No network requests or server upload. */
(function (root) {
  "use strict";

  function decodeEntities(value) {
    return String(value || "")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&apos;/gi, "'")
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(0x10ffff, Number(n))))
      .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Math.min(0x10ffff, parseInt(n, 16))));
  }

  function tagValue(source, tag) {
    const pattern = new RegExp("<" + tag + "\\b[^>]*>\\s*([\\s\\S]*?)(?=<[A-Z][A-Z0-9_]*\\b|$)", "i");
    const match = String(source || "").match(pattern);
    if (!match) return "";
    return decodeEntities(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim()).slice(0, 1000);
  }

  function parseDate(value) {
    const digits = String(value || "").match(/^(\d{4})(\d{2})(\d{2})/);
    if (!digits) return "Date not supplied";
    const year = Number(digits[1]), month = Number(digits[2]), day = Number(digits[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      return "Invalid date";
    }
    return `${digits[1]}-${digits[2]}-${digits[3]}`;
  }

  function parseQfx(input) {
    if (typeof input !== "string" || !input.trim()) throw new Error("The selected file is empty.");
    if (input.length > 5 * 1024 * 1024) throw new Error("The QFX/OFX file exceeds the 5 MB limit.");
    const source = input.replace(/^\uFEFF/, "").replace(/\r/g, "");
    if (!/<OFX\b/i.test(source) && !/OFXHEADER\s*:/i.test(source)) {
      throw new Error("This does not look like a QFX or OFX statement. Choose a valid .qfx or .ofx file.");
    }

    const blocks = [];
    const pattern = /<STMTTRN\b[^>]*>([\s\S]*?)(?:<\/STMTTRN\s*>|(?=<STMTTRN\b)|(?=<\/BANKTRANLIST\b))/gi;
    let match;
    while ((match = pattern.exec(source)) !== null) {
      blocks.push(match[1]);
      if (blocks.length > 10000) throw new Error("This statement contains more than 10,000 transactions.");
    }
    if (!blocks.length) throw new Error("No transaction records were found in this QFX/OFX file.");

    const transactions = [];
    for (const block of blocks) {
      const amountText = tagValue(block, "TRNAMT").replace(/,/g, "").trim();
      const amount = Number(amountText);
      if (!amountText || !Number.isFinite(amount)) continue;
      const name = tagValue(block, "NAME");
      const memo = tagValue(block, "MEMO");
      const description = [name, memo].filter(Boolean).join(" — ").replace(/\s+/g, " ").slice(0, 500) || "Transaction";
      transactions.push({
        date: parseDate(tagValue(block, "DTPOSTED")),
        type: tagValue(block, "TRNTYPE").toUpperCase().slice(0, 30) || "OTHER",
        description,
        amount,
        reference: tagValue(block, "FITID").slice(0, 100)
      });
    }
    if (!transactions.length) throw new Error("No valid transactions with numeric amounts were found.");

    const currencyRaw = tagValue(source, "CURDEF").toUpperCase();
    const currency = /^[A-Z]{3}$/.test(currencyRaw) ? currencyRaw : "Not specified";
    const accountId = tagValue(source, "ACCTID").replace(/\s+/g, "").slice(0, 80);
    const accountType = tagValue(source, "ACCTTYPE").slice(0, 50);
    const bankId = tagValue(source, "BANKID").slice(0, 50);
    const startDate = parseDate(tagValue(source, "DTSTART"));
    const endDate = parseDate(tagValue(source, "DTEND"));
    const credits = transactions.filter(x => x.amount > 0).reduce((sum, x) => sum + x.amount, 0);
    const debits = transactions.filter(x => x.amount < 0).reduce((sum, x) => sum + x.amount, 0);
    return {
      currency,
      accountId,
      accountType,
      bankId,
      startDate,
      endDate,
      transactions,
      transactionCount: transactions.length,
      credits,
      debits,
      net: credits + debits
    };
  }

  root.WordToPDFQFX = Object.freeze({ parse: parseQfx });
})(typeof window !== "undefined" ? window : globalThis);
