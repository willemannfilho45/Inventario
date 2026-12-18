// Gera frames de conferência em out/stills/ (ex.: node scripts/stills.mjs 1 5 9 11 15)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const seconds = process.argv.slice(2).map(Number);
const times = seconds.length ? seconds : [1, 5, 9, 11, 15];

const browserExecutable = [process.env.REMOTION_BROWSER, "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell"].find((p) => p && fs.existsSync(p)) ?? null;
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "Reels", browserExecutable });
fs.mkdirSync(path.join(root, "out/stills"), { recursive: true });
for (const s of times) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(s * composition.fps));
  const output = path.join(root, `out/stills/frame-${String(s).replace(".", "_")}s.png`);
  await renderStill({ serveUrl, composition, frame, output, imageFormat: "png", browserExecutable });
  console.log("ok", output);
}
