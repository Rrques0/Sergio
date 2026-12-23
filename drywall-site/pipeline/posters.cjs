/* eslint-disable @typescript-eslint/no-require-imports -- plain Node script */
// Photographs the live home-page scene for the first paint and for visitors who turn motion off.
//   node pipeline/posters.cjs <address of a running site>        → public/img/story/*.webp (needs python3 + Pillow)
const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const { mkdirSync } = require("node:fs");
const path = require("node:path");
const base = (process.argv[2] || "http://127.0.0.1:3200").replace(/\/$/, "");
const only = process.argv.slice(3);
const out = path.join(__dirname, "..", "public", "img", "story");
const tmp = path.join(__dirname, "out", "posters");
mkdirSync(out, { recursive: true });
mkdirSync(tmp, { recursive: true });
const SHOTS = [
  { name: "hero-dark", w: 1920, h: 1080, p: 0, dark: true },
  { name: "hero-dark-phone", w: 430, h: 932, d: 1.5, phone: true, p: 0, dark: true },
  { name: "hero-lit", w: 1920, h: 1080, p: 0 },
  { name: "hero-lit-phone", w: 430, h: 932, d: 1.5, phone: true, p: 0 },
  { name: "seam", w: 1600, h: 900, p: 0.262 },
  { name: "apart", w: 1600, h: 900, p: 0.74, center: true },
];
(async () => {
  const run = async (s) => {
    const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
    const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.d || 1, isMobile: !!s.phone, hasTouch: !!s.phone });
    if (s.dark) await ctx.addInitScript(() => Object.defineProperty(document, "hidden", { get: () => true })); // the light only comes on by itself in a visible tab
    const page = await ctx.newPage();
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => { const c = document.querySelector("#hero canvas"); return c && c.dataset.calls; }, null, { timeout: 90000 });
    await page.addStyleTag({ content: "header, nextjs-portal, #hero ~ *, #hero > div > *:not(:has(canvas)), [class*=fixed]{visibility:hidden!important} #hero > div > *:has(canvas){opacity:1!important}" });
    if (!s.dark) await page.evaluate((p) => { const el = document.querySelector("#hero"); const y = el.getBoundingClientRect().top + scrollY; scrollTo({ top: y + Math.max(p, 0.014) * (el.offsetHeight - innerHeight), behavior: "instant" }); }, s.p);
    await page.waitForTimeout(s.dark ? 3000 : 7000);
    const png = path.join(tmp, s.name + ".png");
    await page.screenshot({ path: png });
    await browser.close();
    execFileSync("python3", ["-c", "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=82,method=6)", png, path.join(out, s.name + ".webp")]);
    console.log(s.name);
  };
  const todo = SHOTS.filter((s) => !only.length || only.includes(s.name));
  for (let i = 0; i < todo.length; i += 2) await Promise.all(todo.slice(i, i + 2).map(run));
})();
