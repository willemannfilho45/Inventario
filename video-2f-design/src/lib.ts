import { Easing, interpolate } from "remotion";
import { CONFIG } from "./config";

export const C = CONFIG.colors;
export const FPS = CONFIG.video.fps;
export const W = CONFIG.video.width;
export const H = CONFIG.video.height;

/** segundos -> frames */
export const sec = (s: number) => Math.round(s * FPS);

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
export const easeIn = Easing.bezier(0.7, 0, 0.84, 0);

/** Progresso 0→1 entre `start` e `start+dur` (frames), com easing. */
export const prog = (frame: number, start: number, dur: number, easing = easeOut) =>
  interpolate(frame, [start, start + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
