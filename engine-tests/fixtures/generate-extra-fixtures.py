from pathlib import Path
import base64
OUT=Path(__file__).parent

def make_pdf(objects, trailer_root=1):
    chunks=[b'%PDF-1.7\n%\xe2\xe3\xcf\xd3\n']
    offsets=[0]
    for i,body in enumerate(objects,1):
        offsets.append(sum(len(x) for x in chunks))
        chunks.append(f'{i} 0 obj\n'.encode()+body+b'\nendobj\n')
    xref=sum(len(x) for x in chunks)
    out=b''.join(chunks)
    out+=f'xref\n0 {len(objects)+1}\n0000000000 65535 f \n'.encode()
    for off in offsets[1:]: out+=f'{off:010d} 00000 n \n'.encode()
    out+=f'trailer\n<< /Size {len(objects)+1} /Root {trailer_root} 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode()
    return out

# Object 4 stream references object 5 for its exact byte length.
content=b'BT\n(Indirect Length and endstream inside content) Tj\nET\n'
objects=[
 b'<< /Type /Catalog /Pages 2 0 R >>',
 b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
 b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << >> /Contents 4 0 R >>',
 b'<< /Length 5 0 R >>\nstream\n'+content+b'endstream',
 str(len(content)).encode()
]
(OUT/'indirect-length.pdf').write_bytes(make_pdf(objects))

# ASCII85 content stream; include the PDF end marker, no Adobe <~ prefix.
raw=b'BT\n(ASCII85 Decode works) Tj\nET\n'
encoded=base64.a85encode(raw, adobe=False)+b'~>'
objects=[
 b'<< /Type /Catalog /Pages 2 0 R >>',
 b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
 b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << >> /Contents 4 0 R >>',
 b'<< /Length '+str(len(encoded)).encode()+b' /Filter /ASCII85Decode >>\nstream\n'+encoded+b'\nendstream'
]
(OUT/'ascii85-content.pdf').write_bytes(make_pdf(objects))

# RunLength content stream: literal packet containing the raw operators then EOD 128.
raw=b'BT\n(RunLength Decode works) Tj\nET\n'
encoded=bytes([len(raw)-1])+raw+bytes([128])
objects=[
 b'<< /Type /Catalog /Pages 2 0 R >>',
 b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
 b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << >> /Contents 4 0 R >>',
 b'<< /Length '+str(len(encoded)).encode()+b' /Filter /RunLengthDecode >>\nstream\n'+encoded+b'\nendstream'
]
(OUT/'runlength-content.pdf').write_bytes(make_pdf(objects))

# ASCIIHex content stream.
raw=b'BT\n(ASCIIHex Decode works) Tj\nET\n'
encoded=raw.hex().encode()+b'>'
objects=[
 b'<< /Type /Catalog /Pages 2 0 R >>',
 b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
 b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << >> /Contents 4 0 R >>',
 b'<< /Length '+str(len(encoded)).encode()+b' /Filter /ASCIIHexDecode >>\nstream\n'+encoded+b'\nendstream'
]
(OUT/'asciihex-content.pdf').write_bytes(make_pdf(objects))

# A bounded expansion fixture: one RunLength repeat packet expands to 128 bytes.
encoded=bytes([129, 65, 128])
objects=[
 b'<< /Type /Catalog /Pages 2 0 R >>',
 b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
 b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << >> /Contents 4 0 R >>',
 b'<< /Length 3 /Filter /RunLengthDecode >>\nstream\n'+encoded+b'\nendstream'
]
(OUT/'runlength-expansion.pdf').write_bytes(make_pdf(objects))

# A two-page PDF with an outline pointing to page 2. Page-subset output must
# remove the page-only outline/catalog references as well as the page tree node.
try:
    from io import BytesIO
    from reportlab.pdfgen import canvas
    from pypdf import PdfReader, PdfWriter
    buf=BytesIO(); c=canvas.Canvas(buf); c.drawString(72,720,'PUBLIC PAGE'); c.showPage(); c.drawString(72,720,'OUTLINE SECRET PAGE'); c.showPage(); c.save()
    reader=PdfReader(BytesIO(buf.getvalue())); writer=PdfWriter(); writer.append_pages_from_reader(reader); writer.add_outline_item('Secret page bookmark',1)
    out=BytesIO(); writer.write(out); (OUT/'outline-secret-page.pdf').write_bytes(out.getvalue())
except Exception as exc:
    print('Optional outline fixture skipped:', exc)

# A page-1 link annotation points directly to page 2. Selecting only page 1
# must drop that annotation so its destination cannot keep page 2 reachable.
try:
    from io import BytesIO
    from reportlab.pdfgen import canvas
    from pypdf import PdfReader, PdfWriter
    from pypdf.annotations import Link
    buf=BytesIO(); c=canvas.Canvas(buf); c.drawString(72,720,'ANNOTATION PUBLIC PAGE'); c.showPage(); c.drawString(72,720,'ANNOTATION SECRET PAGE'); c.showPage(); c.save()
    reader=PdfReader(BytesIO(buf.getvalue())); writer=PdfWriter(); writer.append_pages_from_reader(reader)
    writer.add_annotation(page_number=0, annotation=Link(rect=(50,680,200,740), target_page_index=1))
    out=BytesIO(); writer.write(out); (OUT/'annotation-secret-page.pdf').write_bytes(out.getvalue())
except Exception as exc:
    print('Optional annotation fixture skipped:', exc)
