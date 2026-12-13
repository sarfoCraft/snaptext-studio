from pathlib import Path
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

PDFJS_MOCK = r'''
export const GlobalWorkerOptions = {};
export const AnnotationMode = { ENABLE: 1 };
export function getDocument() {
  return { promise: Promise.resolve({
    numPages: 1,
    async getPage() {
      return {
        async getTextContent() {
          return { items: [
            { str: "Date", transform: [1,0,0,1,20,700], width: 30 },
            { str: "Amount", transform: [1,0,0,1,210,700], width: 45 },
            { str: "2026-12-01", transform: [1,0,0,1,20,680], width: 60 },
            { str: "-12.50", transform: [1,0,0,1,210,680], width: 35 }
          ] };
        },
        getViewport() { return { convertToViewportPoint(x,y) { return [x,792-y]; } }; },
        cleanup() {}
      };
    }
  }) };
}
'''

PDFLIB_MOCK = r'''
window.__qfxDrawnText = [];
const font = { widthOfTextAtSize(text,size) { return String(text).length * size * 0.48; } };
const page = {
  drawRectangle() {},
  drawLine() {},
  drawText(text) { window.__qfxDrawnText.push(String(text)); }
};
const doc = {
  setTitle() {}, setSubject() {}, setCreator() {},
  async embedFont() { return font; },
  addPage() { return page; },
  async save() { return new Uint8Array([37,80,68,70,45,49,46,52]); }
};
window.PDFLib = {
  PDFDocument: { async create() { return doc; } },
  StandardFonts: { Helvetica: "Helvetica", HelveticaBold: "Helvetica-Bold" },
  rgb(r,g,b) { return {r,g,b}; }
};
'''

def main():
    with sync_playwright() as p:
        launch_args = {"args": ["--no-sandbox", "--disable-dev-shm-usage"]}
        if os.environ.get("CHROMIUM_EXECUTABLE"):
            launch_args["executable_path"] = os.environ["CHROMIUM_EXECUTABLE"]
        browser = p.chromium.launch(**launch_args)
        context = browser.new_context(accept_downloads=True)
        page = context.new_page()

        page.route("https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.mjs",
                   lambda route: route.fulfill(status=200, content_type="application/javascript",
                                               headers={"access-control-allow-origin":"*"}, body=PDFJS_MOCK))
        page.set_content('''<!doctype html><html><body data-expanded-tool="pdf-to-csv">
          <input id="expandedFile" type="file" accept="application/pdf">
          <button id="expandedRun" type="button">Convert PDF to CSV</button>
          <div id="expandedStatus" role="status"></div>
        </body></html>''')
        page.add_script_tag(content=(ROOT / "assets/js/dependency-loader.js").read_text())
        page.add_script_tag(content=(ROOT / "assets/js/csv-export.js").read_text())
        page.add_script_tag(content=(ROOT / "assets/js/expanded-tools.js").read_text())
        page.locator("#expandedFile").set_input_files({
            "name": "sample.pdf", "mimeType": "application/pdf",
            "buffer": b"%PDF-1.4\nmock PDF fixture\n"
        })
        with page.expect_download(timeout=15000) as info:
            page.locator("#expandedRun").click()
        download = info.value
        data = Path(download.path()).read_bytes()
        assert data.startswith(b"\xef\xbb\xbf"), "CSV download should include a UTF-8 BOM."
        csv_text = data.decode("utf-8-sig")
        assert "Date" in csv_text and "Amount" in csv_text and "2026-12-01" in csv_text and "-12.50" in csv_text, csv_text
        print("PASS PDF to CSV browser flow: PDF.js extraction wiring, CSV download and table values.")

        page = context.new_page()
        page.route("https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js",
                   lambda route: route.fulfill(status=200, content_type="application/javascript", body=PDFLIB_MOCK))
        page.set_content('''<!doctype html><html><body>
          <input id="qfxFile" type="file" accept=".qfx,.ofx">
          <button id="qfxRun" type="button" disabled>Convert QFX to PDF</button>
          <div id="qfxStatus" role="status"></div>
        </body></html>''')
        page.add_script_tag(content=(ROOT / "assets/js/dependency-loader.js").read_text())
        page.add_script_tag(content=(ROOT / "assets/js/qfx-parser.js").read_text())
        page.add_script_tag(content=(ROOT / "assets/js/qfx-to-pdf.js").read_text())
        qfx = (ROOT / "tests/fixtures/sample-statement.qfx").read_text(encoding="utf-8")
        page.locator("#qfxFile").set_input_files({
            "name": "sample-statement.qfx", "mimeType": "application/x-ofx",
            "buffer": qfx.encode("utf-8")
        })
        with page.expect_download(timeout=15000) as info:
            page.locator("#qfxRun").click()
        download = info.value
        data = Path(download.path()).read_bytes()
        assert data.startswith(b"%PDF-"), "QFX converter should produce a PDF download."
        drawn = page.evaluate("window.__qfxDrawnText || []")
        joined = " ".join(drawn)
        assert "Ending in 3456" in joined, joined
        assert "1234567890123456" not in joined, "Full account number must not appear in the generated report."
        assert "1250.00" in joined or "1,250.00" in joined, joined
        print("PASS QFX to PDF browser flow: local statement parsing, PDF download and account-number masking.")
        browser.close()

if __name__ == "__main__":
    main()
