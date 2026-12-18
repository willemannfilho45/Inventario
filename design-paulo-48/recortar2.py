"""Foto nova do piloto (assets/foto-piloto-2.jpg): recorte da área do piloto (240,0,1000,860),
ampliado 4x com Real-ESRGAN (../design-ze-neto/upscale_ia.py -> argumento 1) e máscara do
rembg birefnet-portrait (feita no recorte em tamanho original, camadas/piloto2-mascara-birefnet.png),
ampliada para o tamanho 4x. Mantém só o maior pedaço (tira as pessoas do fundo).
Uso: python3 recortar2.py piloto2-4x.png  ->  camadas/piloto2-recorte.png"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

rgb = Image.open(sys.argv[1]).convert("RGB")
a = Image.open("camadas/piloto2-mascara-birefnet.png").getchannel("A").resize(rgb.size, Image.LANCZOS)
a = np.asarray(a)
lab, n = ndimage.label(a > 40)
if n > 1:
    maior = 1 + np.argmax(ndimage.sum(np.ones_like(a), lab, range(1, n + 1)))
    a = np.where(ndimage.binary_dilation(lab == maior, iterations=3), a, 0).astype(np.uint8)
out = rgb.convert("RGBA"); out.putalpha(Image.fromarray(a))
out.save("camadas/piloto2-recorte.png"); print(out.size)
