/* Safe UTF-8 CSV serialization for browser exports. */
(function (root) {
  "use strict";
  function protectCell(value) {
    const text = String(value ?? "");
    const trimmed = text.replace(/^[\t\r ]+/, "");
    const formulaLike = /^[=+@]/.test(trimmed) ||
      (/^-/.test(trimmed) && !/^-?\d+(?:\.\d+)?$/.test(trimmed));
    return formulaLike ? "'" + text : text;
  }
  function toCsv(rows) {
    if (!Array.isArray(rows)) throw new TypeError("CSV rows must be an array.");
    if (rows.length > 100000) throw new RangeError("CSV export exceeds 100,000 rows.");
    return "\uFEFF" + rows.map((row) => {
      if (!Array.isArray(row)) throw new TypeError("Each CSV row must be an array.");
      return row.map((value) => {
        const text = protectCell(value);
        return '"' + text.replace(/"/g, '""') + '"';
      }).join(",");
    }).join("\r\n") + "\r\n";
  }
  root.WTDCsv = Object.freeze({ toCsv });
})(typeof window !== "undefined" ? window : globalThis);
