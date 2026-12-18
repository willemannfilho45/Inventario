"""Gera as camadas tratadas (duotone azul, desfoque, cartões) usadas em story.html."""
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance

OUT = "camadas"
# duotone azul SESI: sombra -> meio -> luz
STOPS = [(0.0, (4, 14, 46)), (0.45, (22, 74, 190)), (0.8, (110, 170, 245)), (1.0, (235, 245, 255))]


def duotone(im, contrast=1.15):
    rgba = im.convert("RGBA")
    a = np.array(rgba).astype(float)
    lum = (0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]) / 255
    lum = np.clip((lum - 0.5) * contrast + 0.5, 0, 1)
    out = np.zeros_like(a)
    for (p0, c0), (p1, c1) in zip(STOPS, STOPS[1:]):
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


frente = Image.open("cutouts/foto-onibus-clean.png")
costas = Image.open("cutouts/foto-quadra-clean.png")
acao = Image.open("cutouts/foto-quadra-amarela-clean.png")

# 1) retrato gigante (cabeça e peito) em duotone
retrato = frente.crop((0, 0, frente.width, int(frente.height * 0.42)))
duotone(upscale(retrato, 1250), 1.25).save(f"{OUT}/retrato-duotone.png")

# 2) arena: foto da quadra amarela inteira em duotone, levemente desfocada
arena = Image.open("assets/foto-quadra-amarela.jpg")
duotone(arena, 1.1).filter(ImageFilter.GaussianBlur(2.5)).save(f"{OUT}/arena-duotone.png")

# 3) jogador em ação: cor natural com leve correção fria e contraste
a = upscale(acao, 560)
rgb = ImageEnhance.Contrast(a.convert("RGB")).enhance(1.12)
rgb = ImageEnhance.Color(rgb).enhance(0.9)
arr = np.array(rgb).astype(float)
arr[..., 2] = np.clip(arr[..., 2] * 1.06 + 6, 0, 255)  # sombras mais azuladas
out = Image.fromarray(arr.astype(np.uint8)).convert("RGBA")
out.putalpha(a.getchannel("A"))
out.save(f"{OUT}/acao.png")

# 4) primeiro plano desfocado (jogador de costas)
fg = upscale(costas, 620)
fg = duotone(fg, 1.0)
fg.filter(ImageFilter.GaussianBlur(14)).save(f"{OUT}/costas-desfocado.png")

# 5) cartões de foto (recortes das fotos originais em duotone)
quadra = Image.open("assets/foto-quadra.jpg")  # costas, 854x1280
duotone(ImageEnhance.Brightness(quadra.crop((250, 280, 650, 700))).enhance(1.9), 1.25).resize((340, 360), Image.LANCZOS).save(f"{OUT}/card-costas.png")
onibus = Image.open("assets/foto-onibus.jpg")  # frente, 1718x2576
duotone(ImageEnhance.Brightness(onibus.crop((540, 660, 1030, 1180))).enhance(1.25), 1.2).resize((340, 363), Image.LANCZOS).save(f"{OUT}/card-rosto.png")
print("camadas prontas")
