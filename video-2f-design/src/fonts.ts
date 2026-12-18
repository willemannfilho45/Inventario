import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
import { CONFIG } from "./config";

// Fontes do Google Fonts (Fraunces e Inter) servidas localmente a partir de public/fonts,
// para que a renderização não dependa da internet.
const faces: { family: string; file: string; weight: string; style?: string }[] = [
  { family: CONFIG.fonts.title, file: "fraunces-latin-600-normal.woff2", weight: "600" },
  { family: CONFIG.fonts.title, file: "fraunces-latin-700-normal.woff2", weight: "700" },
  { family: CONFIG.fonts.title, file: "fraunces-latin-600-italic.woff2", weight: "600", style: "italic" },
  { family: CONFIG.fonts.body, file: "inter-latin-400-normal.woff2", weight: "400" },
  { family: CONFIG.fonts.body, file: "inter-latin-500-normal.woff2", weight: "500" },
  { family: CONFIG.fonts.body, file: "inter-latin-600-normal.woff2", weight: "600" },
  { family: CONFIG.fonts.body, file: "inter-latin-700-normal.woff2", weight: "700" },
  { family: CONFIG.fonts.body, file: "inter-latin-800-normal.woff2", weight: "800" },
];

for (const f of faces) {
  loadFont({ family: f.family, url: staticFile(`fonts/${f.file}`), weight: f.weight, style: f.style ?? "normal" });
}

export const TITLE = `"${CONFIG.fonts.title}", serif`;
export const BODY = `"${CONFIG.fonts.body}", sans-serif`;
