"""Textura de papel amassado (sutil) para o fundo do story.
Facetas de Voronoi em 3 escalas, cada uma com uma inclinação aleatória, iluminadas de cima à esquerda.
Gera camadas/papel-amassado.jpg: cinza médio (neutro no modo 'overlay').
Para o post do feed 3:4 (feed.html): FEED=1 python3 papel_amassado.py
-> camadas/papel-amassado-feed.jpg e camadas/papel-dobras-feed.png (1080x1440)."""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy.spatial import cKDTree

FEED = os.environ.get("FEED") == "1"
CSS_W, CSS_H = (1080, 1440) if FEED else (1080, 1920)
SUF = "-feed" if FEED else ""
# posição/largura CSS da foto de costas em verde (no feed o palco é escalado 0,8 e deslocado 108,-60)
FIG_X, FIG_Y, FIG_W = (-196, -108, 688) if FEED else (-380, -60, 860)
W, H = CSS_W * 3 // 2, CSS_H * 3 // 2          # 1,5x o tamanho CSS
rng = np.random.default_rng(2014)
yy, xx = np.mgrid[0:H, 0:W]
pix = np.column_stack([xx.ravel(), yy.ravel()]).astype(np.float32)
L = np.array([-0.5, -0.6, 0.62]); L /= np.linalg.norm(L)

def ruido(celula, amp):
    g = rng.random((H // celula + 3, W // celula + 3)).astype(np.float32)
    big = Image.fromarray(g).resize((W + 3 * celula, H + 3 * celula), Image.BICUBIC)
    return (np.asarray(big, np.float32)[:H, :W] - 0.5) * amp

# bordas das facetas levemente tortas (vinco irregular, não reta perfeita)
torto = np.column_stack([(ruido(40, 14) + ruido(9, 4)).ravel(), (ruido(40, 14) + ruido(9, 4)).ravel()])
pix_t = pix + torto

luz = np.zeros(H * W, np.float32)
vinco = np.zeros((H, W), np.float32)
# mesma densidade de dobras por área do story (18 facetas em 1620x2880)
N18 = round(18 * W * H / (1620 * 2880))
for pontos, inclinacao, peso, marca in ((N18, 0.55, 1.0, 1.0), (140, 0.40, 0.7, 0.0), (900, 0.25, 0.45, 0.0)):
    sementes = rng.random((pontos, 2)) * [W, H]
    _, idx = cKDTree(sementes).query(pix_t, workers=-1)
    if marca:  # dobras marcadas em branco: fronteiras entre facetas
        g = idx.reshape(H, W)
        b = np.zeros((H, W), bool)
        b[:, 1:] |= g[:, 1:] != g[:, :-1]
        b[1:, :] |= g[1:, :] != g[:-1, :]
        vinco = np.maximum(vinco, b.astype(np.float32) * marca)
    nrm = np.column_stack([rng.normal(0, inclinacao, (pontos, 2)), np.ones(pontos)])
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
    luz += peso * (nrm @ L)[idx]

luz = luz.reshape(H, W)
luz = (luz - luz.mean()) / (luz.std() + 1e-6)
img = Image.fromarray(np.clip(128 + luz * 20, 0, 255).astype(np.uint8))
img.filter(ImageFilter.GaussianBlur(1.6)).save(f"camadas/papel-amassado{SUF}.jpg", quality=90)

# camada das dobras em branco "gasto/rasgado": linha falhada, com intensidade variando ao longo dela
falha = np.clip(ruido(14, 2.2) + ruido(5, 1.2) + 0.45, 0, 1)      # partes onde o branco some
v = Image.fromarray((vinco * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
alfa = np.asarray(v, np.float32) / 255 * falha
alfa = np.clip(alfa * 1.6, 0, 1) * 0.85
rgba = np.zeros((H, W, 4), np.uint8); rgba[..., :3] = 255; rgba[..., 3] = (alfa * 255).astype(np.uint8)
Image.fromarray(rgba, "RGBA").save(f"camadas/papel-dobras{SUF}.png")
print("ok papel")

# sem dobras por baixo da foto de costas em verde (CSS: left -380, top -60, largura 860,
# máscara que some entre 28% e 46% da altura) -> apaga o vinco onde a figura cobre
fig = Image.open("camadas/costas-gigante-verde.png").getchannel("A")
S = W / CSS_W
fw = round(FIG_W * S); fh = round(fig.height * fw / fig.width)
fa = np.asarray(fig.resize((fw, fh), Image.LANCZOS), np.float32) / 255
grad = np.clip((0.46 - np.linspace(0, 1, fh)) / (0.46 - 0.28), 0, 1)[:, None]
fa = fa * grad
cobre = np.zeros((H, W), np.float32)
x0, y0 = round(FIG_X * S), round(FIG_Y * S)
xs, ys = max(0, x0), max(0, y0)
xe, ye = min(W, x0 + fw), min(H, y0 + fh)
cobre[ys:ye, xs:xe] = fa[ys - y0:ye - y0, xs - x0:xe - x0]
cobre = np.asarray(Image.fromarray((cobre * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(6)), np.float32) / 255
d = np.array(Image.open(f"camadas/papel-dobras{SUF}.png"))
d[..., 3] = (d[..., 3] * (1 - cobre)).astype(np.uint8)
Image.fromarray(d, "RGBA").save(f"camadas/papel-dobras{SUF}.png")
print("ok dobras fora da figura")
