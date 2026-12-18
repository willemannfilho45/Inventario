"""Variações em duotone verde-esmeralda (estilo pôster de luta), usadas em story.html.
Rodar depois de preparar_camadas.py."""
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance

VERDE = [(0.0, (2, 14, 11)), (0.45, (10, 92, 62)), (0.8, (84, 205, 146)), (1.0, (232, 255, 242))]
STOPS = VERDE


def duotone(im, contrast=1.15, stops=None):
    stops = stops or STOPS
    rgba = im.convert("RGBA")
    a = np.array(rgba).astype(float)
    lum = (0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]) / 255
    lum = np.clip((lum - 0.5) * contrast + 0.5, 0, 1)
    out = np.zeros_like(a)
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        m = (lum >= p0) & (lum <= p1)
        t = ((lum - p0) / (p1 - p0))[m]
        for ch in range(3):
            out[..., ch][m] = c0[ch] + (c1[ch] - c0[ch]) * t
    out[..., 3] = a[..., 3]
    return Image.fromarray(out.astype(np.uint8))


def upscale(im, w):
    h = round(im.height * w / im.width)
    big = im.resize((w, h), Image.LANCZOS)
    return big.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))


OUT = "camadas"

costas = Image.open("cutouts/foto-quadra-clean.png")
# figura gigante de costas (como o lutador verde no canto da referência)
duotone(upscale(costas, 900), 1.2).save(f"{OUT}/costas-gigante-verde.png")
# primeiro plano desfocado em verde
duotone(upscale(costas, 620), 1.0).filter(ImageFilter.GaussianBlur(14)).save(f"{OUT}/costas-desfocado-verde.png")
# cartão de costas em verde
quadra = Image.open("assets/foto-quadra.jpg")
duotone(ImageEnhance.Brightness(quadra.crop((250, 280, 650, 700))).enhance(1.9), 1.25).resize((340, 360), Image.LANCZOS).save(f"{OUT}/card-costas-verde.png")
# piso da quadra no mesmo azul do fundo (para o retângulo sob os pés)
AZUL = [(0.0, (4, 14, 46)), (0.45, (22, 74, 190)), (0.8, (110, 170, 245)), (1.0, (235, 245, 255))]
duotone(Image.open("assets/foto-quadra-amarela.jpg"), 1.15, AZUL).save(f"{OUT}/piso-azul.png")
print("camadas verdes prontas")
