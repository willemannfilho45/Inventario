"""Textura de papel amassado (sutil) para o fundo do story.
Facetas de Voronoi em 3 escalas, cada uma com uma inclinação aleatória, iluminadas de cima à esquerda.
Gera camadas/papel-amassado.jpg: cinza médio (neutro no modo 'overlay')."""
import numpy as np
from PIL import Image, ImageFilter
from scipy.spatial import cKDTree

W, H = 1620, 2880          # 1,5x o tamanho CSS
rng = np.random.default_rng(2014)
yy, xx = np.mgrid[0:H, 0:W]
pix = np.column_stack([xx.ravel(), yy.ravel()]).astype(np.float32)
L = np.array([-0.5, -0.6, 0.62]); L /= np.linalg.norm(L)

luz = np.zeros(H * W, np.float32)
for pontos, inclinacao, peso in ((45, 0.55, 1.0), (260, 0.40, 0.7), (1400, 0.25, 0.45)):
    sementes = rng.random((pontos, 2)) * [W, H]
    _, idx = cKDTree(sementes).query(pix, workers=-1)
    nrm = np.column_stack([rng.normal(0, inclinacao, (pontos, 2)), np.ones(pontos)])
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
    luz += peso * (nrm @ L)[idx]

luz = luz.reshape(H, W)
luz = (luz - luz.mean()) / (luz.std() + 1e-6)
img = Image.fromarray(np.clip(128 + luz * 20, 0, 255).astype(np.uint8))
img.filter(ImageFilter.GaussianBlur(1.6)).save("camadas/papel-amassado.jpg", quality=90)
print("ok papel")
