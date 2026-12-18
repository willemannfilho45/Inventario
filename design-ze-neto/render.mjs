// Exporta uma arte:  node render.mjs [arquivo.html] [nome-saida]
//   node render.mjs                         -> ZE-NETO-14.png/.jpg (versão verde)
//   node render.mjs index-azul.html ZE-NETO-14-azul
//   node render.mjs story.html ZE-NETO-14-story 1920   (formato Stories)
//   node render.mjs story.html ZE-NETO-14-story-3x 1920 3   (escala 3x: 3240x5760)
//   node render.mjs "story.html#azul" ZE-NETO-14-story-azul 1920 3   (variações: #azul, #azul-sem-dobras, #sem-dobras)
//   node render.mjs feed.html ZE-NETO-14-feed 1440 2   (post do feed 3:4, 1080x1440)
import { createRequire } from "node:module";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const dir = path.dirname(new URL(import.meta.url).pathname);
const html = process.argv[2] ?? "index.html";
const name = process.argv[3] ?? "ZE-NETO-14";
const browser = await chromium.launch();
const height = Number(process.argv[4] ?? 1350);
const page = await browser.newPage({ viewport: { width: 1080, height }, deviceScaleFactor: Number(process.argv[5] ?? 2) });
const [arquivo, hash] = html.split("#");
await page.goto("file://" + path.join(dir, arquivo) + (hash ? "#" + hash : ""));
await page.evaluate(() => Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))));
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(dir, `${name}.png`) });
await page.screenshot({ path: path.join(dir, `${name}.jpg`), type: "jpeg", quality: 95 });
await browser.close();
console.log("ok", name);
