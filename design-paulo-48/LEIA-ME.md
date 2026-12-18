# Arte — Paulo Willemann #48 (F4 Brasil)

Pôster 1080×1350 (feed do Instagram) no estilo da referência `assets/referencia-season.png`:
piloto grande no alto, nome gigante em itálico com rastro de velocidade e o carro passando na pista embaixo.

- Fotos usadas: `assets/foto-piloto.jpg` (retrato) e `assets/foto-perfil.jpg` (carro na pista real → `camadas/faixa-carro.jpg`; há também um recorte só do carro em `camadas/carro-recorte.png`).
- Fundo atual: a própria foto de perfil (`camadas/foto-baixo.jpg`, carro perto do limite de baixo) e, no alto, a parte de cima dela ampliada e desfocada (`camadas/fundo-alto.jpg`).
- Versão anterior (não usada agora): céu com nuvens e pista borrada gerado por IA (ElevenLabs, gpt-image-2.5) → `assets/fundo-ceu-ia.png`, ampliado 4x com `../design-ze-neto/upscale_ia.py` → `camadas/fundo-ceu-4x.jpg`.
- Texto: "SEASON / COMPLETED", como na referência.
- `recortar.py`: remove o fundo do retrato (rembg, isnet-general-use) → `camadas/piloto-recorte.png`.
- `arte.html`: layout e textos. `node render.mjs arte.html PAULO-WILLEMANN-48 1350 2` exporta PNG/JPG em 2160×2700.
