/* eslint-disable @typescript-eslint/no-require-imports -- plain Node script */
/**
 * Renders stills of the live night map (posters, city pictures) with the map's own engine in headless Chromium.
 *   node scripts/map-stills.cjs <out dir> [name:slug|all:width:height ...]
 * Default set: poster 2:1, poster-phone 4:5, and one picture per city. Writes .webp (needs sharp, which Next ships with).
 */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const { buildSync } = require(process.env.ESBUILD || "esbuild");
const sharp = require("sharp");

const cities = JSON.parse(fs.readFileSync(path.join(root, "src/components/map/metro.json"), "utf8")).cities;
const out = process.argv[2] || path.join(root, "public/img/map");
const jobs = process.argv.length > 3 ? process.argv.slice(3) : ["poster:all:1920:960", "poster-phone:all:960:1200", ...cities.map((c) => `${c.slug}:${c.slug}:1600:800`)];

(async () => {
  const js = buildSync({ entryPoints: [path.join(root, "src/components/map/engine.ts")], bundle: true, write: false, format: "iife", globalName: "M", tsconfig: path.join(root, "tsconfig.json") }).outputFiles[0].text;
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 900)));
  await page.route("http://map.local/**", (r) => (r.request().url().endsWith(".gz") ? r.fulfill({ body: fs.readFileSync(path.join(root, "public/map/tulsa.bin.gz")), contentType: "application/octet-stream" }) : r.fulfill({ body: "<!doctype html><body style='margin:0;background:#000'>", contentType: "text/html" })));
  await page.goto("http://map.local/");
  await page.addScriptTag({ content: js });
  await page.evaluate(async () => { window.pack = await window.M.loadPack("/tulsa.bin.gz"); });
  fs.mkdirSync(out, { recursive: true });
  for (const job of jobs) {
    const [name, slug, w, h, lit] = job.split(":");
    const t0 = Date.now();
    const data = await page.evaluate(([slug, w, h, lit]) => {
      const c = document.createElement("canvas"); c.style.cssText = `width:${w / 1.5}px;height:${h / 1.5}px`; document.body.replaceChildren(c);
      const e = new window.M.MapEngine(c, window.pack, lit || (slug === "all" ? "broken-arrow" : slug)); e.focus = slug === "all" ? null : slug; e.resize(w / 1.5, h / 1.5, 1.5); e.run = 5200; e.draw(); const d = c.toDataURL("image/png"); e.dispose(); return d;
    }, [slug, +w, +h, lit]);
    const png = Buffer.from(data.split(",")[1], "base64");
    const img = await sharp(png).webp({ quality: 82, effort: 6 }).toFile(path.join(out, `${name}.webp`));
    console.log(name, `${w}x${h}`, Math.round(img.size / 1024), "KB", ((Date.now() - t0) / 1000).toFixed(1) + "s");
  }
  await browser.close();
})();
