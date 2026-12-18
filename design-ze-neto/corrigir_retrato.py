"""Retoques no recorte do retrato (camadas/retrato-duotone.png).
Rodar depois de preparar_camadas.py.
1) remove o tufo de fundo que ficou no topo do cabelo;
2) deixa a orelha esquerda opaca (estava semitransparente e o "ZÉ" aparecia através).
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

P = "camadas/retrato-duotone.png"
im = Image.open(P).convert("RGBA")
a = np.asarray(im.split()[3]).astype(np.float32) / 255

# 1) tufo no topo do cabelo: apaga acima da linha do cabelo
m = Image.new("L", im.size, 0)
ImageDraw.Draw(m).polygon([(530, 0), (625, 0), (625, 58), (600, 64), (575, 72), (548, 80), (530, 84)], fill=255)
m = np.asarray(m.filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255
a = a * (1 - m)

# 2) orelha esquerda: fecha buracos e reforça o alfa só nessa região
y0, y1, x0, x1 = 330, 540, 370, 480
reg = a[y0:y1, x0:x1]
reg = ndimage.grey_closing(reg, size=(15, 15))
reg = np.clip((reg - 0.12) * 2.2, 0, 1)
reg = ndimage.gaussian_filter(reg, 1.2)
# transição suave nas bordas da região
w = np.ones_like(reg)
f = 12
ramp = np.linspace(0, 1, f)
w[:f] *= ramp[:, None]; w[-f:] *= ramp[::-1][:, None]
w[:, -f:] *= ramp[::-1][None, :]
a[y0:y1, x0:x1] = np.maximum(a[y0:y1, x0:x1], reg * w)

im.putalpha(Image.fromarray((a * 255).clip(0, 255).astype(np.uint8)))
im.save(P)
print("ok", P)
