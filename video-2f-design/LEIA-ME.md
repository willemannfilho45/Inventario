# Vídeo Reels — 2F Design (Remotion)

Vídeo vertical 1080×1920, 30 fps, 16 s, MP4 (H.264 + AAC).
**Arquivo final:** `2F-Design-reels.mp4` (nesta pasta).

## Onde mudar as coisas
Tudo o que você vai querer trocar fica em **`src/config.ts`**:
cores, fontes, textos na tela, slogan, tempos das cenas, textos e janelas da narração, volumes.

## Comandos
```bash
npm install
pip install edge-tts numpy scipy   # para gerar áudio

npm run voice    # gera a narração (edge-tts, pt-BR-AntonioNeural) e ajusta a velocidade para caber
npm run music    # gera a trilha e os efeitos (whoosh, clique) por código
npm run stills -- 1 5 9 11 15   # frames de conferência em out/stills/
npm run studio   # pré-visualização interativa
npm run render   # renderiza out/2F-Design-reels.mp4
```
Depois de mudar um texto de narração, rode `npm run voice` antes de renderizar
(o clique final é sincronizado automaticamente com a palavra "cliente").

## Estrutura
- `src/config.ts` — configuração (cores, textos, tempos, áudio)
- `src/Reels.tsx` — monta as cenas e o áudio
- `src/scenes/` — Hook (gancho), Split (tela dividida), Services (sites/cardápios/artes), Final (logo + slogan)
- `src/components/` — Logo (SVG 2F), Storefront, Phone, Cursor, Pill
- `scripts/` — geração de voz, trilha e frames de conferência
- `public/fonts` — Fraunces e Inter (Google Fonts, via @fontsource) servidas localmente
