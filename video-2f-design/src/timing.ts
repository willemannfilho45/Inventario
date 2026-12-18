import voice from "../public/audio/voice.json";
import { CONFIG } from "./config";

/** Dados gerados por `npm run voice` (duração real de cada fala e momento da palavra do clique). */
export type VoiceLine = { id: string; file: string; start: number; duration: number; clickAt?: number };
export const VOICE = voice as VoiceLine[];

const finalLine = VOICE.find((l) => l.id === "final");
/** Instante absoluto (s) do clique: início da palavra configurada em CONFIG.audio.clickWord. */
export const CLICK_TIME =
  finalLine && finalLine.clickAt !== undefined ? finalLine.start + finalLine.clickAt : CONFIG.scenes.final.end - 0.9;
