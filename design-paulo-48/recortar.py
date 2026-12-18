"""Recorta o piloto (fundo removido) com rembg (isnet-general-use) e limpa resíduos."""
import numpy as np
from PIL import Image
from rembg import new_session, remove
from scipy import ndimage

sess = new_session("isnet-general-use")
im = Image.open("assets/foto-piloto.jpg").convert("RGB")
out = remove(im, session=sess)
a = np.asarray(out.getchannel("A"))
lab, n = ndimage.label(a > 40)
if n > 1:
    maior = 1 + np.argmax(ndimage.sum(np.ones_like(a), lab, range(1, n + 1)))
    a = np.where(lab == maior, a, 0).astype(np.uint8)
out.putalpha(Image.fromarray(a))
out.save("camadas/piloto-recorte.png")
print("ok", out.size)
