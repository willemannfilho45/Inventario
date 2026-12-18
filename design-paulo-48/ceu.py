"""Céu do fundo: parte de cima de assets/fundo-ceu-ia.png (céu azul limpo com nuvens claras,
gerado por IA), sem as palmeiras e a pista, desfocado para o fundo ficar discreto e a arte em destaque.
Saída: camadas/ceu-limpo.jpg
(Versão anterior, céu nublado: assets/ceu-nublado-ia.png.)"""
from PIL import Image, ImageFilter, ImageEnhance

im = Image.open("assets/fundo-ceu-ia.png").convert("RGB").crop((0, 0, 1280, 360))
im = im.resize((1600, 450), Image.LANCZOS).filter(ImageFilter.GaussianBlur(7))
im = ImageEnhance.Brightness(im).enhance(1.05)
im.save("camadas/ceu-limpo.jpg", quality=95)
