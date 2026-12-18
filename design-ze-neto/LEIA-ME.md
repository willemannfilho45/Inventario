# Arte — Zé Neto #14 (SESI Futsal)

Artes do atleta Zé Neto (#14, SESI Futsal).

- **`ZE-NETO-14-story-1080.png`** — Story 1080×1920 no nível das referências em `assets/referencias-nivel/` (`story.html`; versão 2x: `ZE-NETO-14-story.png`)
  - camadas tratadas (duotone azul, desfoque, cartões) geradas por `python3 preparar_camadas.py` em `camadas/`
  - exportar: `node render.mjs story.html ZE-NETO-14-story 1920`

- `ZE-NETO-14-azul.png` / `.jpg` — **versão azul** (cores e composição da referência azul, `index-azul.html`)
- `ZE-NETO-14.png` / `ZE-NETO-14.jpg` — versão verde (`index.html`)
- `index.html` — a arte em HTML/CSS (cores no topo, em `:root`; textos no corpo)
- `cutouts/` — jogador recortado do fundo (rembg) a partir das fotos em `assets/`
- Exportar de novo: `node render.mjs` (verde) ou `node render.mjs index-azul.html ZE-NETO-14-azul` (azul)

## Retoques do story (story.html)
- `corrigir_retrato.py`: limpa o tufo de fundo no cabelo e deixa a orelha opaca no `camadas/retrato-duotone.png` (rodar depois de `preparar_camadas.py`).
- `camadas_verde.py`: gera as versões em duotone verde-esmeralda (figura de costas gigante, cartão de costas e primeiro plano desfocado).
- O retângulo do piso usa a foto original `assets/foto-quadra-amarela.jpg`, posicionada para coincidir com o recorte do jogador (offset 311,283 na foto, escala 1,75).
- `camadas_ref.py`: camadas do layout atual no estilo pôster de luta (arena e piso em P&B frio, retrato em cor natural e em P&B, reaproveitando o alfa corrigido).
