"""Logo F4 Brazilian Championship recortada da arte Race Week de Interlagos
(assets/referencia-race-week-2.jpg, recorte 762,268,864,330), ampliada 4x com Real-ESRGAN
e convertida em logo branca com transparência (alfa pelo canal vermelho: o fundo é verde-azulado).
Uso: python3 logo_f4.py f4-4x.png  ->  camadas/logo-f4.png"""
import sys
import numpy as np
from PIL import Image, ImageFilter

a = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(np.float32)
alfa = np.clip((a[..., 0] - 150) / 70, 0, 1)
m = Image.fromarray((alfa * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
out = Image.new("RGBA", m.size, (255, 255, 255, 0)); out.putalpha(m)
out = out.crop(out.getbbox())
out.save("camadas/logo-f4.png"); print(out.size)
