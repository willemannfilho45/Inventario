"""Camadas para o story no estilo pôster de luta (fundo escuro, P&B + verde + cor natural).
Rodar depois de preparar_camadas.py, corrigir_retrato.py e camadas_verde.py."""
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance

OUT = "camadas"
MONO = [(0.0, (5, 7, 12)), (0.45, (56, 64, 80)), (0.8, (168, 178, 196)), (1.0, (242, 245, 250))]


def duotone(im, stops, contrast=1.15):
    a = np.array(im.convert("RGBA")).astype(float)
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
    return im.resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))


# fundo e piso em P&B frio
foto = Image.open("assets/foto-quadra-amarela.jpg")
duotone(foto, MONO, 1.1).filter(ImageFilter.GaussianBlur(2.5)).save(f"{OUT}/arena-mono.png")
duotone(foto, MONO, 1.2).save(f"{OUT}/piso-mono.png")

# retrato gigante em cor natural (levemente fria, contraste alto), com o alfa já corrigido
frente = Image.open("cutouts/foto-onibus-clean.png")
ret = upscale(frente.crop((0, 0, frente.width, int(frente.height * 0.42))), 1250)
rgb = ImageEnhance.Contrast(ret.convert("RGB")).enhance(1.25)
rgb = ImageEnhance.Color(rgb).enhance(0.75)
arr = np.array(rgb).astype(float)
arr[..., 2] = np.clip(arr[..., 2] * 1.05 + 4, 0, 255)
out = Image.fromarray(arr.astype(np.uint8)).convert("RGBA")
alfa = Image.open(f"{OUT}/retrato-duotone.png").getchannel("A")  # recorte limpo (cabelo e orelha)
out.putalpha(alfa)
out.save(f"{OUT}/retrato-natural.png")

# segundo retrato em P&B (camada do meio, como na referência)
duo = duotone(ret, MONO, 1.35)
duo.putalpha(alfa)
duo.save(f"{OUT}/retrato-mono.png")
print("camadas ref prontas")
