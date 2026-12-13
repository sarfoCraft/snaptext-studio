const fs = require("node:fs");
const vm = require("node:vm");

const parserSource = fs.readFileSync(require("node:path").join(__dirname, "../assets/js/qfx-parser.js"), "utf8");
const context = {};
vm.runInNewContext(parserSource, context);
const api = context.WordToPDFQFX;
if (!api || typeof api.parse !== "function") throw new Error("QFX parser did not expose parse().");

const sample = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
<OFX>
<BANKMSGSRSV1>
<STMTTRNRS>
<STMTRS>
<CURDEF>USD
<BANKACCTFROM>
<BANKID>021000021
<ACCTID>1234567890123456
<ACCTTYPE>CHECKING
</BANKACCTFROM>
<BANKTRANLIST>
<DTSTART>20261201000000
<DTEND>20261231235959
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20261203120000[-5:EST]
<TRNAMT>-25.50
<FITID>TX-001
<NAME>Corner Market
<MEMO>Groceries
</STMTTRN>
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20261205120000[-5:EST]
<TRNAMT>1250.00
<FITID>TX-002
<NAME>Payroll
</STMTTRN>
</BANKTRANLIST>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>`;

const result = api.parse(sample);
const assert = (condition, message) => { if (!condition) throw new Error(message); };
assert(result.transactionCount === 2, "Expected two transactions.");
assert(result.currency === "USD", "Currency was not parsed.");
assert(result.accountId === "1234567890123456", "Account ID was not parsed.");
assert(result.transactions[0].date === "2026-12-03", "First transaction date is incorrect.");
assert(result.transactions[0].amount === -25.5, "Debit amount is incorrect.");
assert(result.transactions[0].description.includes("Corner Market") && result.transactions[0].description.includes("Groceries"), "Transaction description is incomplete.");
assert(result.transactions[1].amount === 1250, "Credit amount is incorrect.");
assert(result.credits === 1250 && result.debits === -25.5 && result.net === 1224.5, "Summary totals are incorrect.");
let rejected = false;
try { api.parse("not a QFX file"); } catch (error) { rejected = true; }
assert(rejected, "Invalid QFX input should be rejected.");
console.log("PASS QFX parser: SGML fields, transactions, dates, currency, totals and invalid-input rejection.");
