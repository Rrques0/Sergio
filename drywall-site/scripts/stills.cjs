/* eslint-disable @typescript-eslint/no-require-imports -- plain Node script */
/**
 * Renders the still pictures that stand in for the live WebGL scenes, using each scene's own engine in headless Chromium.
 *   node scripts/stills.cjs [map] [levels] [frame] [--only=name,name] [--out=dir]
 * Run it again whenever a scene's shaders, data or opening view change. Writes .webp (sharp ships with Next).
 */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const { buildSync } = require(process.env.ESBUILD || "esbuild");
const sharp = require("sharp");

const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const only = opt("only")?.split(",");
const read = (f) => fs.readFileSync(path.join(root, f));
const cities = JSON.parse(read("src/components/map/metro.json")).cities;

// Each set: the engine file, where the pictures go, and [name, width, height, options] per picture. `draw` runs in the page.
const SETS = {
  map: {
    engine: "src/components/map/engine.ts",
    out: "public/img/map",
    jobs: [["poster", 1920, 960, { slug: "all" }], ["poster-phone", 960, 1200, { slug: "all" }], ...cities.map((c) => [c.slug, 1600, 800, { slug: c.slug }])],
    draw: async (c, w, h, { slug }) => {
      window.pack ??= await window.M.loadPack("/public/map/tulsa.bin.gz");
      const e = new window.M.MapEngine(c, window.pack, slug === "all" ? "broken-arrow" : slug);
      e.focus = slug === "all" ? null : slug;
      e.resize(w / 1.5, h / 1.5, 1.5);
      e.run = 5200;
      e.draw();
      return e;
    },
  },
  levels: {
    engine: "src/components/levels/engine.ts",
    out: "public/img/levels",
    jobs: [0, 1, 2, 3, 4, 5].flatMap((level) => [
      [`thumb${level}`, 1120, 840, { level }],
      [`look${level}`, 1120, 840, { level, finish: "raw", angle: 26, crop: { left: 150, top: 190, width: 560, height: 392 }, to: 320 }], // close-up of the bare joint, for the table
    ]),
    draw: async (c, w, h, { level, angle = 7, glossy = false, finish = "painted" }) => {
      const e = new window.M.WallEngine(c, (n) => `/public/img/levels/${n}.webp`, { level, angle, glossy, finish });
      await e.need(level);
      if (finish === "peel") await e.needPeel();
      e.resize(w, h, 1);
      e.draw();
      return e;
    },
  },
  frame: {
    engine: "src/components/frame/engine.ts",
    out: "public/img/frame",
    jobs: [
      ["frame", 2000, 1000, {}],
      ["frame-phone", 960, 960, {}],
      ["board", 1200, 1100, { board: true }],
    ],
    draw: async (c, w, h, o) => {
      const e = new window.M.FrameEngine(c, Boolean(o.board));
      e.resize(w / 1.5, h / 1.5, 1.5);
      Object.assign(e, { build: 2, hang: o.board ? 2 : 0 }, o.set);
      e.settle();
      e.draw();
      return e;
    },
  },
};

(async () => {
  const names = args.filter((a) => !a.startsWith("--"));
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  await Promise.all(
    (names.length ? names : Object.keys(SETS)).map(async (set) => {
      const { engine, out, jobs, draw } = SETS[set];
      const js = buildSync({ entryPoints: [path.join(root, engine)], bundle: true, write: false, format: "iife", globalName: "M", tsconfig: path.join(root, "tsconfig.json") }).outputFiles[0].text;
      const page = await browser.newPage();
      page.on("pageerror", (e) => console.log("ERR", set, e.message.slice(0, 900)));
      await page.route("http://stills.local/**", (r) => {
        const f = path.join(root, new URL(r.request().url()).pathname);
        return f.includes("/public/") ? r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith(".webp") ? "image/webp" : "application/octet-stream" }) : r.fulfill({ body: "<!doctype html><body style='margin:0;background:#000'>", contentType: "text/html" });
      });
      await page.goto("http://stills.local/");
      await page.addScriptTag({ content: js });
      const dir = opt("out") || path.join(root, out);
      fs.mkdirSync(dir, { recursive: true });
      for (const [name, w, h, o] of [...jobs, ...(opt("extra") ? JSON.parse(opt("extra")) : [])]) {
        if (only && !only.includes(name)) continue;
        const t0 = Date.now();
        const url = await page.evaluate(
          async ([src, w, h, o]) => {
            const c = document.createElement("canvas");
            c.style.cssText = `width:${w / 1.5}px;height:${h / 1.5}px`;
            document.body.replaceChildren(c);
            const e = await (0, eval)(`(${src})`)(c, w, h, o);
            const d = c.toDataURL("image/png");
            e.dispose();
            return d;
          },
          [draw.toString(), w, h, o],
        );
        let pic = sharp(Buffer.from(url.split(",")[1], "base64"));
        if (o.crop) pic = pic.extract(o.crop).resize(o.to);
        const img = await pic.webp({ quality: 82, effort: 6 }).toFile(path.join(dir, `${name}.webp`));
        console.log(set, name, `${img.width}x${img.height}`, Math.round(img.size / 1024), "KB", ((Date.now() - t0) / 1000).toFixed(1) + "s");
      }
    }),
  );
  await browser.close();
})();
