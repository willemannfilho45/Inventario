"""Recorta a faixa de patrocinadores da arte Race Week (assets/referencia-race-week.jpg),
já ampliada 4x pelo Real-ESRGAN (../design-ze-neto/upscale_ia.py), e tira o fundo verde-escuro
por distância de cor, gerando camadas/logos.png com transparência.
Uso: python3 logos.py logos-4x.png"""
import sys
import numpy as np
from PIL import Image, ImageFilter

im = Image.open(sys.argv[1]).convert("RGB")
a = np.asarray(im).astype(np.float32)
fundo = np.array([5, 25, 18], np.float32)
d = np.sqrt(((a - fundo) ** 2).sum(-1))
alfa = np.clip((d - 28) / 50, 0, 1)
m = Image.fromarray((alfa * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
out = im.convert("RGBA"); out.putalpha(m)
out.save("camadas/logos.png")
print(out.size)
