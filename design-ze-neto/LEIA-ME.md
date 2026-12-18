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

## Alta qualidade (super-resolução por IA)
As fotos originais são pequenas (o jogador em ação tem 303×640 px), então eram ampliadas 3–4× e ficavam borradas.
- `upscale_ia.py`: amplia 4× com Real-ESRGAN x4plus (ONNX, via onnxruntime). O modelo não está no repositório:
  baixe `real-esrgan-x4plus-128.onnx` de huggingface.co/latentdivergence/realesrgan-x4plus-onnx e aponte `ESRGAN_ONNX` para ele.
- `cutouts-hd/`: fotos ampliadas (retrato, jogador em ação, foto de costas, foto da quadra).
- `camadas_hd.py`: gera as camadas finais já no tamanho de exportação (2×), misturando 20% da foto original para manter a textura da pele.
Ordem: `preparar_camadas.py` → `corrigir_retrato.py` → `camadas_verde.py` → `camadas_ref.py` → `camadas_hd.py` → `node render.mjs story.html ZE-NETO-14-story 1920`.
- `papel_amassado.py`: textura sutil de papel amassado do fundo (facetas de Voronoi em 3 escalas), aplicada em modo hard-light a 32%; as dobras marcadas em branco (efeito gasto/rasgado) ficam em `camadas/papel-dobras.png`, a 38%.

## Variações do story
`story.html` aceita variações pelo #hash do endereço (as fotos do Zé Neto não mudam de cor):
- `node render.mjs "story.html#azul" ZE-NETO-14-story-azul 1920 3` → fundo azul com dobras
- `node render.mjs "story.html#azul-sem-dobras" ZE-NETO-14-story-azul-sem-dobras 1920 3` → fundo azul sem dobras
- `#sem-dobras` → fundo escuro sem dobras

## Post do feed 3:4 (1080x1440)
- `feed.html`: a mesma composição do story num "palco" escalado 0,8; fundo e vinheta ocupam a arte inteira. Com papel amassado e dobras; sem a luz verde atrás do SESI (pedido do cliente). ZÉ e 14 deslocados para continuarem sangrando pelas bordas.
- Papel/dobras próprios do feed: `FEED=1 python3 papel_amassado.py` (mesma densidade de dobras do story, sem dobras na foto de costas).
- Exportar: `node render.mjs feed.html ZE-NETO-14-feed 1440 2` → `ZE-NETO-14-feed.png/.jpg` (2160x2880) e `ZE-NETO-14-feed-1080.png` (1080x1440).
