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
    durationInSeconds: 16,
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
    hook: { start: 0, end: 3 },
    split: { start: 3, end: 7 },
    services: { start: 7, end: 12 },
    final: { start: 12, end: 16 },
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
      { label: "SITES", start: 7.0, end: 8.55 },
      { label: "CARDÁPIOS DIGITAIS", start: 8.55, end: 10.0 },
      { label: "ARTES", start: 10.0, end: 12.0 },
    ],
  },

  /**
   * Narração (edge-tts, voz pt-BR-AntonioNeural).
   * `start`/`end` = janela em que a fala precisa caber (segundos absolutos).
   * O script `npm run voice` acelera a fala automaticamente se ela não couber.
   * `pitch` deixa a voz mais grave/firme (ex.: "-4Hz").
   * `minRate` = velocidade mínima (ex.: "-5%" = um pouco mais lenta).
   */
  narration: {
    voice: "pt-BR-AntonioNeural",
    lines: [
      {
        id: "hook",
        text: "Sua loja ainda não aparece na internet? Então ela tá perdendo cliente agora.",
        start: 0.05,
        end: 3.75,
        pitch: "+0Hz",
        minRate: 0,
      },
      {
        id: "split",
        text: "Enquanto isso, o concorrente vende pelo celular.",
        start: 3.85,
        end: 6.95,
        pitch: "+0Hz",
        minRate: 0,
      },
      {
        id: "services",
        text: "A gente cria seu site, cardápio digital e artes que chamam atenção.",
        start: 7.05,
        end: 11.9,
        pitch: "+0Hz",
        minRate: 0,
      },
      {
        id: "final",
        text: "2F Design. Sua loja a um clique do cliente.",
        start: 12.0,
        end: 15.75,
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
