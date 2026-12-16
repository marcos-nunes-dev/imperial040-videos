# Converte a logo (PDF, branco sobre preto) em PNG com fundo transparente.
# Uso: python scripts/logo-from-pdf.py <entrada.pdf> public/brand/logo.png
import sys, pymupdf as fitz
from PIL import Image, ImageOps
src, dst = sys.argv[1], sys.argv[2]
page = fitz.open(src)[0]
pix = page.get_pixmap(dpi=300)
img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
lum = ImageOps.grayscale(img)
# brilho vira transparência: preto some, branco fica
alpha = lum.point(lambda v: 0 if v < 40 else min(255, int((v - 40) * 255 / 175)))
out = Image.new("RGBA", img.size, (255, 255, 255, 0))
out.putalpha(alpha)
bbox = alpha.getbbox()
out = out.crop(bbox)
out.thumbnail((1600, 1600), Image.LANCZOS)
out.save(dst, optimize=True)
print("logo salva:", dst, out.size)
