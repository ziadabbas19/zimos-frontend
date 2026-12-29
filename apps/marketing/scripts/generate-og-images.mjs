/**
 * Renders the link-preview images (Open Graph / Twitter cards) into
 * public/og/: one 1200x630 PNG per locale, the home page's opening on a card.
 * The logo and the page's own title, then a customer's phone and the
 * merchant's dashboard standing on the brand's blue.
 *
 * Run by hand when the logo, the title or those two screens change, from
 * apps/marketing:
 *   node scripts/generate-og-images.mjs
 *
 * The title is read from src/content/home (Node 22.18+ runs its TypeScript as
 * it is: those files import types only). It uses the workspace's Playwright
 * Chromium (a root devDependency), which shapes Arabic properly, or the
 * Chrome on the machine with PLAYWRIGHT_CHANNEL=chrome, and loads the site's
 * typeface from Google Fonts, so it needs network access. The PNGs are
 * committed; nothing runs at build time.
 */
import { mkdir, readFile, stat } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { ar } from "../src/content/home/ar.ts";
import { en } from "../src/content/home/en.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** Chat apps leave a heavier picture out of the preview. */
const MAX_BYTES = 300 * 1024;

const cards = [
  { lang: "en", dir: "ltr", title: en.hero.title, size: 58, leading: 1.18, tracking: "-0.035em" },
  { lang: "ar", dir: "rtl", title: ar.hero.title, size: 58, leading: 1.4, tracking: "0" },
];

const data = async (file) => `data:image/${file.split(".").pop()};base64,${(await readFile(resolve(root, "public", file))).toString("base64")}`;

const html = async ({ lang, dir, title, size, leading, tracking }) => `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alexandria:wght@600&display=block">
<style>
  * { box-sizing: border-box; }
  body { margin: 0; }
  main {
    display: grid; grid-template-columns: 588px 1fr; width: 1200px; height: 630px;
    overflow: clip; background: #fff; color: #0f1a33; font-family: "Alexandria", sans-serif;
  }
  .words { display: flex; flex-direction: column; justify-content: space-between; padding: 68px 0 68px; padding-inline-start: 64px; }
  .words img { height: 74px; align-self: flex-start; }
  h1 { max-width: 456px; margin: 0; font-size: ${size}px; font-weight: 600; line-height: ${leading}; letter-spacing: ${tracking}; text-wrap: balance; }
  .stage { position: relative; background: #165dff; }
  .window, .phone { position: absolute; overflow: hidden; box-shadow: 0 30px 60px -24px rgb(9 16 34 / 0.55); }
  .window { inset-block-start: 74px; inset-inline-start: 84px; width: 880px; border-radius: 16px; background: #fff; }
  .phone { inset-block-start: 132px; inset-inline-start: -46px; width: 262px; padding: 7px; border-radius: 40px; background: #0f1a33; }
  .window img, .phone img { display: block; width: 100%; }
  .phone img { border-radius: 33px; }
</style>
</head>
<body>
  <main>
    <div class="words">
      <img src="${await data("brand/zimos-logo-light.png")}" alt="">
      <h1>${title}</h1>
    </div>
    <div class="stage">
      <div class="window"><img src="${await data(`product/home-desk-${lang}-light-1920.webp`)}" alt=""></div>
      <div class="phone"><img src="${await data(`product/product-phone-${lang}-780.webp`)}" alt=""></div>
    </div>
  </main>
</body>
</html>`;

await mkdir(resolve(root, "public/og"), { recursive: true });

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const card of cards) {
    const file = `zimos-og-${card.lang}.png`;
    await page.setContent(await html(card), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const loaded = await page.evaluate(() => [...document.fonts].some((f) => f.family.replace(/["']/g, "") === "Alexandria" && f.status === "loaded"));
    if (!loaded) throw new Error(`${file}: the font did not load`);
    const out = resolve(root, "public/og", file);
    await page.screenshot({ path: out, type: "png" });
    const { size } = await stat(out);
    if (size > MAX_BYTES) throw new Error(`${file}: ${size} bytes, over ${MAX_BYTES}`);
    console.log(`${file}: ${size} bytes`);
  }
} finally {
  await browser.close();
}
