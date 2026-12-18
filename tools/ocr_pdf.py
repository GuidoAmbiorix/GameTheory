# OCR de PDFs escaneados: renderiza cada página con PyMuPDF y la lee con Tesseract.
import sys, fitz, pytesseract
from PIL import Image
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
src, out = sys.argv[1], sys.argv[2]
a = int(sys.argv[3]) if len(sys.argv) > 3 else 0
doc = fitz.open(src); b = int(sys.argv[4]) if len(sys.argv) > 4 else len(doc)
with open(out, 'w' if a == 0 else 'a', encoding='utf-8') as f:
    for i in range(a, b):
        pix = doc[i].get_pixmap(dpi=200)
        img = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
        f.write(f"=== p{i} ===\n" + pytesseract.image_to_string(img, lang='eng') + "\n"); f.flush()
        print(i, end=' ', flush=True)
