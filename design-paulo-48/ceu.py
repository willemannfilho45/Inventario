"""Céu nublado (assets/ceu-nublado-ia.png) com curva de tons: clareia as sombras
e segura os pontos muito claros, para o céu ficar claro sem partes estouradas.
Saída: camadas/ceu-nublado.jpg"""
import numpy as np
from PIL import Image

a = np.asarray(Image.open("assets/ceu-nublado-ia.png").convert("RGB")).astype(np.float32) / 255
lum = a.mean(-1, keepdims=True)
# sombras: +35% ; altas luzes: comprime acima de 0.55 para no máximo ~0.72
alvo = np.where(lum < 0.55, lum * 1.35, 0.55 * 1.35 + (lum - 0.55) * 0.05)
alvo = np.minimum(alvo, 0.765)
out = a * (alvo / np.maximum(lum, 1e-3))
Image.fromarray((out.clip(0, 1) * 255).astype(np.uint8)).save("camadas/ceu-nublado.jpg", quality=95)
