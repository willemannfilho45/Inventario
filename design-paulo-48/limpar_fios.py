"""Remove o fundo rosa/lilás que ficou preso entre os fios do rádio, perto do pescoço do piloto."""
import numpy as np
from PIL import Image, ImageFilter
im = Image.open("camadas/piloto-recorte.png")
arr = np.array(im).astype(np.int32)
r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]
# área entre o capacete, a gola e a mão (os dedos ficam acima e a mão à direita desta caixa)
reg = np.zeros(a.shape, bool); reg[1180:1320, 1290:1448] = True
lum = 0.299 * r + 0.587 * g + 0.114 * b
fundo = reg & (lum > 110) & (r > g)   # tudo que é claro e rosado; ficam os fios/cabo (escuros) e a gola (verde/amarela)
m = Image.fromarray((fundo * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.5))
m = np.asarray(m, np.float32) / 255
arr[..., 3] = (a * (1 - m)).astype(np.int32)
Image.fromarray(arr.astype(np.uint8), "RGBA").save("camadas/piloto-recorte.png")
print("ok", int(fundo.sum()), "px")
