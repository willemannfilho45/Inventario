/**
 * ============================================================
 *  CONFIGURAÇÃO DO VÍDEO — 2F DESIGN (Instagram Reels)
 * ============================================================
 *  Troque aqui cores, textos, narração e tempos.
 *  Todos os tempos estão em SEGUNDOS (o código converte para frames).
 *
 *  Depois de mudar textos de narração, rode:  npm run voice
 *  Depois de mudar a trilha:                   npm run music
 *  Para renderizar o MP4:                      npm run render
 *
 *  Este arquivo não pode importar nada: ele também é lido pelos
 *  scripts de áudio (Python/Node).
 */

export const CONFIG = {
  video: {
    width: 1080,
    height: 1920,
    fps: 30,
    durationInSeconds: 18,
    outputName: "2F-Design-reels.mp4",
  },

  colors: {
    navy: "#121A2E",
    navyDeep: "#0B1120", // marinho mais escuro (vinhetas, sombras)
    navySoft: "#1C2742", // marinho mais claro (cartões sobre o fundo)
    gold: "#D9A23A",
    goldLight: "#F0C772",
    offWhite: "#F7F5EF",
    muted: "#8A93A6", // cinza-azulado para a loja "apagada"
    alert: "#E0543F", // vermelho da placa FECHADO
    success: "#3BB273", // verde das notificações de pedido
  },

  fonts: {
    title: "Fraunces",
    body: "Inter",
  },

  brand: {
    name2F: "2F",
    nameDesign: "design",
    slogan: "Sua loja a um clique do cliente.",
  },

  /** Tempos de cada cena (início e fim, em segundos). */
  scenes: {
    hook: { start: 0, end: 5 },
    split: { start: 5, end: 8.8 },
    services: { start: 8.8, end: 13.4 },
    final: { start: 13.4, end: 18 },
  },

  /** Duração (s) das transições entre cenas. */
  transitionSeconds: 0.45,

  texts: {
    hookTitle: "Sua loja não aparece na internet?",
    hookSign: "FECHADO",
    splitLeftLabel: "Sua loja",
    splitRightLabel: "Concorrente",
    splitEmpty: "0 pedidos hoje",
    notification: "Novo pedido!",
    notificationDetails: ["2x Pizza Grande", "1x Combo Burger", "3x Açaí 500ml", "1x Kit Presente"],
    services: [
      { label: "SITES", start: 8.8, end: 10.3 },
      { label: "CARDÁPIOS DIGITAIS", start: 10.3, end: 11.5 },
      { label: "ARTES", start: 11.5, end: 13.4 },
    ],
  },

  /**
   * Narração.
   * provider "elevenlabs": usa as tomadas já geradas no ElevenLabs (voz Pedro Oliveira,
   *   modelo eleven_v4, com marcações de emoção). Arquivos em assets/voice-elevenlabs,
   *   dados em scripts/elevenlabs_takes.json. Prepare com:  npm run voice
   * provider "edge-tts": gera de graça com pt-BR-AntonioNeural (npm run voice:edge),
   *   acelerando a fala para caber entre `start` e `end`.
   * `start` = segundo em que cada fala começa no vídeo.
   * `tempo` = velocidade aplicada às falas do ElevenLabs (1 = natural; 1.08 = 8% mais rápido).
   */
  narration: {
    provider: "elevenlabs",
    tempo: 1.08,
    edgeVoice: "pt-BR-AntonioNeural",
    lines: [
      {
        id: "hook",
        text: "Sua loja ainda não aparece na internet? Então ela tá perdendo cliente agora.",
        start: 0.1,
        end: 4.95,
        pitch: "+0Hz",
        minRate: 0,
      },
      {
        id: "split",
        text: "Enquanto isso, o concorrente vende pelo celular.",
        start: 5.1,
        end: 8.7,
        pitch: "+0Hz",
        minRate: 0,
      },
      {
        id: "services",
        text: "A gente cria seu site, cardápio digital e artes que chamam atenção.",
        start: 8.9,
        end: 13.3,
        pitch: "+0Hz",
        minRate: 0,
      },
      {
        id: "final",
        text: "2F Design. Sua loja a um clique do cliente.",
        start: 13.55,
        end: 17.6,
        pitch: "-4Hz",
        minRate: -5,
      },
    ],
  },

  audio: {
    voiceVolume: 1,
    musicVolume: 0.2, // trilha ~20% por baixo da voz
    musicFadeOutSeconds: 2,
    sfxVolume: 0.3, // whooshes de transição
    clickVolume: 0.7,
    /** O clique toca no início desta palavra da última fala. */
    clickWord: "cliente",
  },
} as const;

export type Config = typeof CONFIG;
