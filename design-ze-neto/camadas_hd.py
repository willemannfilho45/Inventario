"""Gera as camadas do story em alta resolução (2x, igual à exportação) a partir das fotos
ampliadas por IA em cutouts-hd/ (ver upscale_ia.py). Rodar depois de corrigir_retrato.py."""
import os
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance

OUT = "camadas"
E = float(os.environ.get("ESCALA", 3))  # escala da exportação (camadas em E x o tamanho CSS)
MONO = [(0.0, (5, 7, 12)), (0.45, (56, 64, 80)), (0.8, (168, 178, 196)), (1.0, (242, 245, 250))]
AZUL = [(0.0, (4, 14, 46)), (0.45, (22, 74, 190)), (0.8, (110, 170, 245)), (1.0, (235, 245, 255))]
VERDE = [(0.0, (2, 14, 11)), (0.45, (10, 92, 62)), (0.8, (84, 205, 146)), (1.0, (232, 255, 242))]
TEXTURA = 0.5  # quanto da foto original (ampliada) volta por cima da versão IA
GRAO = 3.0     # grão fino de foto, para tirar o aspecto liso da IA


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


def hd(ia_path, orig, size, textura=None):
    """versão IA no tamanho final, com um pouco da textura da foto original"""
    ia = Image.open(ia_path).convert("RGBA").resize(size, Image.LANCZOS)
    org = orig.convert("RGBA").resize(size, Image.LANCZOS)
    out = Image.blend(ia, org, TEXTURA if textura is None else textura)
    arr = np.asarray(out).astype(np.float32)
    rng = np.random.default_rng(14)
    ruido = ImageFilter.GaussianBlur(0.6)
    n = np.asarray(Image.fromarray((rng.normal(128, GRAO * 4, arr.shape[:2])).clip(0, 255).astype(np.uint8)).filter(ruido)).astype(np.float32) - 128
    arr[..., :3] = (arr[..., :3] + n[..., None] * (GRAO / 4)).clip(0, 255)
    out = Image.fromarray(arr.astype(np.uint8), "RGBA")
    out.putalpha(ia.getchannel("A"))
    return out


def tamanho(path, largura=None, altura=None):
    w, h = Image.open(path).size
    return (largura, round(h * largura / w)) if largura else (round(w * altura / h), altura)


def tom_natural(im, contraste, cor):
    rgb = ImageEnhance.Contrast(im.convert("RGB")).enhance(contraste)
    rgb = ImageEnhance.Color(rgb).enhance(cor)
    arr = np.array(rgb).astype(float)
    arr[..., 2] = np.clip(arr[..., 2] * 1.05 + 4, 0, 255)  # sombras levemente frias
    out = Image.fromarray(arr.astype(np.uint8)).convert("RGBA")
    out.putalpha(im.getchannel("A"))
    return out


# retrato grande (CSS 1040 px de largura -> 2080 px), alfa já corrigido (cabelo/orelha)
frente = Image.open("cutouts/foto-onibus-clean.png")
ret_src = frente.crop((0, 0, frente.width, int(frente.height * 0.42)))
size = tamanho("cutouts-hd/retrato.png", largura=round(1040 * E))
ret = hd("cutouts-hd/retrato.png", ret_src, size)
ret.putalpha(Image.open(f"{OUT}/retrato-duotone.png").getchannel("A").resize(size, Image.LANCZOS))
tom_natural(ret, 1.25, 0.75).save(f"{OUT}/retrato-natural.png")

# jogador em ação (CSS 1120 px de altura -> 2240 px)
acao_src = Image.open("cutouts/foto-quadra-amarela-clean.png")
# rosto pequeno: a IA inventa demais, então aqui vale mais a foto original
acao = hd("cutouts-hd/foto-quadra-amarela-clean.png", acao_src, tamanho("cutouts-hd/foto-quadra-amarela-clean.png", altura=round(1120 * E)), textura=0.8)
tom_natural(acao, 1.12, 0.9).save(f"{OUT}/acao.png")

# figura de costas em verde (CSS 860 px -> 1720 px)
costas_src = Image.open("cutouts/foto-quadra-clean.png")
costas = hd("cutouts-hd/foto-quadra-clean.png", costas_src, tamanho("cutouts-hd/foto-quadra-clean.png", largura=round(860 * E)))
duotone(costas, VERDE, 1.2).save(f"{OUT}/costas-gigante-verde.png")

# piso (CSS 1494.5 px -> 2989 px) e arena (CSS 1080 -> 2160, desfocada)
quadra_src = Image.open("assets/foto-quadra-amarela.jpg")
piso = hd("cutouts-hd/foto-quadra-amarela.jpg", quadra_src, tamanho("cutouts-hd/foto-quadra-amarela.jpg", largura=round(1494.5 * E)))
duotone(piso, MONO, 1.2).convert("RGB").save(f"{OUT}/piso-mono.jpg", quality=92)
arena = Image.open("cutouts-hd/foto-quadra-amarela.jpg").resize(tamanho("cutouts-hd/foto-quadra-amarela.jpg", largura=round(1080 * E)), Image.LANCZOS)
duotone(arena, MONO, 1.1).filter(ImageFilter.GaussianBlur(5)).convert("RGB").save(f"{OUT}/arena-mono.jpg", quality=90)
# versões azuis do fundo (variação "fundo azul" do story)
duotone(piso, AZUL, 1.2).convert("RGB").save(f"{OUT}/piso-azul.jpg", quality=92)
duotone(arena, AZUL, 1.1).filter(ImageFilter.GaussianBlur(5)).convert("RGB").save(f"{OUT}/arena-azul.jpg", quality=90)
print("camadas HD prontas")
