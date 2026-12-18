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
