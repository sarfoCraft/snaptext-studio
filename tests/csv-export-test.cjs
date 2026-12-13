const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync("assets/js/csv-export.js", "utf8");
const context = {};
vm.runInNewContext(source, context);
const api = context.WTDCsv;
if (!api || typeof api.toCsv !== "function") throw new Error("CSV exporter did not expose toCsv().");
const output = api.toCsv([
  ["Date", "Description", "Amount"],
  ["2026-12-01", 'Market, "Main"', "-25.50"],
  ["2026-12-02", "=HYPERLINK(\"https://bad.example\")", "12.00"],
  ["2026-12-03", "+SUM(A1:A2)", "0"]
]);
const assert = (condition, message) => { if (!condition) throw new Error(message); };
assert(output.charCodeAt(0) === 0xFEFF, "CSV must include a UTF-8 BOM.");
assert(output.includes('"Market, ""Main"""'), "CSV commas and quotes must be escaped.");
assert(output.includes("\"'=HYPERLINK"), "Formula-like cells must be neutralized.");
assert(output.includes("\"'+SUM"), "Formula-like plus-prefixed cells must be neutralized.");
assert(output.includes("-25.50"), "Negative numeric values must remain numeric text.");
console.log("PASS CSV exporter: UTF-8 BOM, quote escaping and formula-injection mitigation.");
