import voice from "../public/audio/voice.json";
import { CONFIG } from "./config";

/** Dados gerados por `npm run voice` (duração real de cada fala e momento da palavra do clique). */
export type VoiceLine = {
  id: string;
  file: string;
  start: number;
  duration: number;
  clickAt?: number;
  words?: { text: string; t: number }[];
};
export const VOICE = voice as VoiceLine[];

const finalLine = VOICE.find((l) => l.id === "final");
/** Instante absoluto (s) do clique: início da palavra configurada em CONFIG.audio.clickWord. */
export const CLICK_TIME =
  finalLine && finalLine.clickAt !== undefined ? finalLine.start + finalLine.clickAt : CONFIG.scenes.final.end - 0.9;

/** Instante absoluto (s) em que uma palavra é dita numa fala; `fallback` se não achar. */
export function wordTime(lineId: string, word: string, fallback: number): number {
  const line = VOICE.find((l) => l.id === lineId);
  const w = line?.words?.find((x) => x.text.toLowerCase().replace(/[.,!?]/g, "") === word.toLowerCase());
  return line && w ? line.start + w.t : fallback;
}
