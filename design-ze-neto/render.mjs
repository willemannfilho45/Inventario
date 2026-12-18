// Exporta a arte: node render.mjs  ->  ZE-NETO-14.png (2160x2700) e ZE-NETO-14.jpg
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import path from "node:path";
const dir = path.dirname(new URL(import.meta.url).pathname);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
await page.goto("file://" + path.join(dir, "index.html"));
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(dir, "ZE-NETO-14.png") });
await page.screenshot({ path: path.join(dir, "ZE-NETO-14.jpg"), type: "jpeg", quality: 92 });
await browser.close();
console.log("ok");
