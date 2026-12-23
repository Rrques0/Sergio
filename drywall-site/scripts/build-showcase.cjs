/* eslint-disable @typescript-eslint/no-require-imports -- plain Node script */
/**
 * Concept board: the ten-panel mockup layout rebuilt from live screenshots of the preview.
 * Serve preview-out at <base> first, then:
 *   node scripts/build-showcase.cjs http://127.0.0.1:3300/Sergio
 * Writes preview-out/showcase/ (index.html + img/). Needs Playwright with Chromium.
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const BASE = (process.argv[2] || "").replace(/\/$/, "");
if (!BASE) throw new Error("usage: node scripts/build-showcase.cjs <served preview base URL>");
const OUT = path.join(__dirname, "..", "preview-out", "showcase");

const PANELS = [
  { n: "01", title: "Home Page", sub: "3D scroll-exploding hero & liquid plaster intro", path: "/" },
  { n: "02", title: "Services & “Drywall Repair”", sub: "Liquid patch & 3D hand mudding", path: "/services/drywall-repair/" },
  { n: "03", title: "Finish Levels Explained", sub: "3D exploded wall GA-214 simulator", path: "/finish-levels/" },
  { n: "04", title: "Before/After Gallery", sub: "3D kinetic swipe & split", path: "/gallery/" },
  { n: "05", title: "For Builders", sub: "3D blueprint takeoff & building exploder", path: "/builders/" },
  { n: "06", title: "Service Area", sub: "3D glowing Tulsa metro map & Broken Arrow city page", path: "/service-area/" },
  { n: "07", title: "About Us", sub: "Generational team & 3D tool timeline", path: "/about/" },
  { n: "08", title: "Get a Quote", sub: "3D wall damage analyzer & form", path: "/quote/" },
  { n: "09", title: "Careers", sub: "Join our Tulsa crew", path: "/careers/" },
  { n: "10", title: "Footer", sub: "Local SEO NAP & 3D dispatch status", path: "/", footer: true },
];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const gl = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

async function shoot(browser, p, mobile) {
  const ctx = await browser.newContext(
    { reducedMotion: "reduce", ...(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: p.footer ? 750 : 1440 }, deviceScaleFactor: 0.75 }) },
  );
  const page = await ctx.newPage();
  await page.goto(BASE + p.path, { waitUntil: "networkidle" });
  if (p.footer) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  } else {
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  await page.waitForTimeout(5000);
  const file = path.join(OUT, "img", `${p.n}-${mobile ? "m" : "d"}.jpg`);
  // Reduced motion = each scene's finished still frame, so every capture is consistent.
  if (p.footer && !mobile) await page.locator("#site-footer").screenshot({ path: file, type: "jpeg", quality: 78 });
  else await page.screenshot({ path: file, type: "jpeg", quality: 78 });
  await ctx.close();
}

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, "img"), { recursive: true });
  const browser = await chromium.launch({ args: gl });
  const jobs = PANELS.flatMap((p) => [[p, false], [p, true]]);
  const worker = async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) await shoot(browser, ...j);
  };
  await Promise.all([worker(), worker(), worker(), worker()]); // four pages at a time
  await browser.close();

  const panels = PANELS.map(
    (p) => `
    <a class="panel${p.footer ? " is-footer" : ""}" href="..${p.path}${p.footer ? "#site-footer" : ""}" target="_blank" rel="noopener">
      <h2><span>${p.n}.</span> ${esc(p.title)}</h2>
      <p class="sub">${esc(p.sub)}</p>
      <div class="stage">
        <div class="browser">
          <div class="bar"><i></i><i></i><i></i><b></b></div>
          <img src="img/${p.n}-d.jpg" alt="${esc(p.title)} — desktop" loading="lazy">
        </div>
        <div class="phone"><span class="notch"></span><img src="img/${p.n}-m.jpg" alt="${esc(p.title)} — phone" loading="lazy"></div>
      </div>
    </a>`,
  ).join("");

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>The Drywall Guys — Concept Board</title>
<link rel="icon" href="../brand/favicon-64.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Saira+Semi+Condensed:wght@500;600;700;800&display=swap" rel="stylesheet">
<style>
  :root { --o: #ff5500; --bg: #121316; }
  * { box-sizing: border-box; }
  body { margin: 0; background: radial-gradient(1200px 600px at 50% -10%, #1d1f24, var(--bg)); color: #f4f2ee; font-family: "Saira Semi Condensed", system-ui, sans-serif; min-height: 100vh; }
  header { padding: clamp(20px, 3vw, 48px) clamp(16px, 2.6vw, 52px) 8px; }
  .row { display: flex; gap: 20px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
  h1 { margin: 0; font-size: clamp(22px, 2.05vw, 46px); font-weight: 700; line-height: 1.05; text-transform: uppercase; letter-spacing: .01em; }
  h1 span, h2 span { color: var(--o); }
  .tag { margin: 0; color: #b9bcc2; font-weight: 500; font-size: clamp(12px, 1.05vw, 21px); text-transform: uppercase; letter-spacing: .02em; }
  .live { flex: none; background: var(--o); color: #111; font-weight: 700; text-decoration: none; padding: 12px 20px; border-radius: 10px; font-size: 17px; box-shadow: 0 0 30px rgba(255,85,0,.35); }
  .live:hover { filter: brightness(1.08); }
  main { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: clamp(28px, 2.6vw, 52px) clamp(20px, 2vw, 40px); padding: clamp(20px, 2.4vw, 44px) clamp(16px, 2.6vw, 52px) 60px; }
  @media (max-width: 1500px) { main { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (max-width: 980px) { main { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 620px) { main { grid-template-columns: 1fr; } }
  .panel { color: inherit; text-decoration: none; display: block; }
  h2 { margin: 0; font-size: clamp(18px, 1.1vw, 25px); white-space: nowrap; font-weight: 700; text-transform: uppercase; letter-spacing: .01em; }
  .sub { margin: 2px 0 14px; color: #a9adb4; font-weight: 500; text-transform: uppercase; font-size: clamp(11px, .66vw, 15px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: .02em; }
  .stage { position: relative; padding-right: 9%; transition: transform .35s ease; }
  .panel:hover .stage { transform: translateY(-4px); }
  .browser { background: #1b1d21; border: 1px solid #2c3036; border-radius: 10px; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,.5); }
  .bar { height: 22px; display: flex; align-items: center; gap: 5px; padding: 0 9px; background: #23262b; border-bottom: 1px solid #2c3036; }
  .bar i { width: 7px; height: 7px; border-radius: 50%; background: #ff5f57; }
  .bar i:nth-child(2) { background: #febc2e; } .bar i:nth-child(3) { background: #28c840; }
  .bar b { margin-left: 10px; height: 11px; width: 38%; border-radius: 4px; background: #2f3338; }
  .browser img { display: block; width: 100%; aspect-ratio: 1280 / 1440; object-fit: cover; object-position: top; }
  .is-footer .browser img { aspect-ratio: 1280 / 750; }
  .phone { position: absolute; right: 0; top: 27%; width: 29%; aspect-ratio: 390 / 844; background: #000; border: 3px solid #3b3f46; border-radius: 16% / 7.4%; overflow: hidden; box-shadow: 0 18px 40px rgba(0,0,0,.6), 0 0 0 1px #000; }
  .is-footer .phone { top: 34%; }
  .phone img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
  .notch { position: absolute; z-index: 1; top: 2.2%; left: 50%; width: 34%; height: 3.6%; transform: translateX(-50%); background: #000; border-radius: 99px; }
  .is-footer { padding-bottom: 12%; }
  footer { padding: 0 clamp(16px, 2.6vw, 52px) 40px; color: #7e838b; font-size: 15px; }
  footer a { color: var(--o); }
</style>
</head>
<body>
<header>
  <h1><span>Vivid Sites</span> // Next-Gen Three.js &amp; WebGL Interactive Platform — The Drywall Guys (Tulsa, OK)</h1>
  <div class="row" style="margin-top:10px">
    <p class="tag">3D kinetic scroll animations • Exploding 3D building layers • Liquid plaster fluid simulation • Floating 3D tools &amp; craftsman hands • Mobile-first with sticky action bars</p>
    <a class="live" href="../" target="_blank" rel="noopener">Open the live site →</a>
  </div>
</header>
<main>${panels}
</main>
<footer>Every screen above is a live capture of the working site. Click any panel to open that page. Placeholder content is marked; forms in this preview are not connected yet.</footer>
</body>
</html>
`;
  fs.writeFileSync(path.join(OUT, "index.html"), html);
  console.log("showcase written to", OUT);
})();
