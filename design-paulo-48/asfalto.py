"""Estende o asfalto até a borda de baixo: troca a faixa branca e a grama do fim de
camadas/foto-baixo.jpg (linhas 905+) pelo asfalto logo acima, espelhado, e salva
camadas/foto-baixo-asfalto.jpg (as logos ficam direto no asfalto)."""
import numpy as np
from PIL import Image

im = Image.open("camadas/foto-baixo.jpg").convert("RGB")
a = np.asarray(im).astype(np.float32)
y0 = 905
h = a.shape[0] - y0
espelho = a[y0 - h:y0][::-1]
out = a.copy()
out[y0:] = espelho
# costura suave de 6 linhas
for i in range(6):
    t = (i + 1) / 7
    out[y0 - 3 + i] = a[y0 - 3 + i] * (1 - t) + out[y0 - 3 + i] * t if i >= 3 else out[y0 - 3 + i]
Image.fromarray(out.clip(0, 255).astype(np.uint8)).save("camadas/foto-baixo-asfalto.jpg", quality=95)
