# Vídeo Reels — 2F Design (Remotion)

Vídeo vertical 1080×1920, 30 fps, 18 s, MP4 (H.264 + AAC).
Narração: ElevenLabs (voz "Pedro Oliveira – Alegre, Carisma", modelo eleven_v4).
**Arquivo final:** `2F-Design-reels.mp4` (nesta pasta).

## Onde mudar as coisas
Tudo o que você vai querer trocar fica em **`src/config.ts`**:
cores, fontes, textos na tela, slogan, tempos das cenas, textos e janelas da narração, volumes.

## Comandos
```bash
npm install
pip install edge-tts numpy scipy   # para gerar áudio

npm run voice       # prepara a narração do ElevenLabs (recorte, velocidade `tempo`, volume)
npm run voice:edge  # alternativa grátis: gera com edge-tts (pt-BR-AntonioNeural)
npm run music    # gera a trilha e os efeitos (whoosh, clique) por código
npm run stills -- 1 5 9 11 15   # frames de conferência em out/stills/
npm run studio   # pré-visualização interativa
npm run render   # renderiza out/2F-Design-reels.mp4
```
As tomadas do ElevenLabs estão em `assets/voice-elevenlabs/` e os textos/tempos de cada
palavra em `scripts/elevenlabs_takes.json`. Para trocar uma fala, gere a nova tomada no
ElevenLabs, substitua o mp3 e as palavras nesse JSON e rode `npm run voice`
(para usar o edge-tts, rode `npm run voice:edge`).
Os tempos das cenas (`scenes`) e o início de cada fala (`narration.lines[].start`) ficam em `src/config.ts`
(o clique final é sincronizado automaticamente com a palavra "cliente").

## Estrutura
- `src/config.ts` — configuração (cores, textos, tempos, áudio)
- `src/Reels.tsx` — monta as cenas e o áudio
- `src/scenes/` — Hook (gancho), Split (tela dividida), Services (sites/cardápios/artes), Final (logo + slogan)
- `src/components/` — Logo (SVG 2F), Storefront, Phone, Cursor, Pill
- `scripts/` — geração de voz, trilha e frames de conferência
- `public/fonts` — Fraunces e Inter (Google Fonts, via @fontsource) servidas localmente
