"""Paints whole walls: peeling paint, stains, cracks, scuffs. Returns color and relief images for one surface."""
import os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from textures import spec, smooth, rgb, mix, normal_from_height, OUT

DIR = os.path.join(os.path.dirname(OUT), "walls"); os.makedirs(DIR, exist_ok=True)
PPI = 9


def crack_mask(w, h, paths, seed, width=2.0):
    """Jagged cracks with branches. paths: list of point lists in pixels."""
    rng = np.random.default_rng(seed); S = 2
    im = Image.new("L", (w * S, h * S), 0); d = ImageDraw.Draw(im)
    def walk(a, b, wd, depth):
        n = max(6, int(math.dist(a, b) / 7)); p = [np.array(a, float)]
        dirv = (np.array(b, float) - a) / n; nrm = np.array([-dirv[1], dirv[0]]) / (np.linalg.norm(dirv) + 1e-6)
        off = 0
        for i in range(1, n + 1):
            off = off * 0.86 + rng.normal(0, 3.2); p.append(np.array(a) + dirv * i + nrm * off)
            if depth < 2 and rng.random() < 0.09:
                q = p[-1] + (dirv * rng.uniform(4, 11) + nrm * rng.choice([-1, 1]) * rng.uniform(14, 46)); walk(p[-1], q, wd * 0.55, depth + 1)
        for i in range(n):
            t = i / n; k = wd * (1 - 0.65 * t) * rng.uniform(0.6, 1.3)
            d.line([tuple(p[i] * S), tuple(p[i + 1] * S)], fill=255, width=max(1, int(round(k * S))))
    for pts in paths:
        for a, b in zip(pts, pts[1:]): walk(a, b, width, 0)
    return np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255


def paint_wall(name, W, H, paint, seed=1, peel=0.0, bias=None, stains=(), cracks=(), dirt=0.0, scuff=0.0, texture=None, tex_gain=1.0, flat=False):
    """W, H in inches. bias(x, z) in 0..1 pushes damage toward parts of the wall. x from the left, z up."""
    w, h = int(W * PPI), int(H * PPI); px = 1 / PPI
    z, x = np.meshgrid(H - (np.arange(h) + 0.5) * px, (np.arange(w) + 0.5) * px, indexing="ij")
    c = np.ones((h, w, 1)) * rgb(paint)
    hg = np.zeros((h, w))
    big, mid, fine = spec(h, w, seed + 1, 1.5, 1), spec(h, w, seed + 2, 1.0, 5), spec(h, w, seed + 3, 0.35, 40)
    rough = np.full((h, w), 0.62)
    # relief of the finish itself
    if texture == "popcorn":
        a = spec(h, w, seed + 20, 0.15, 60); b2 = spec(h, w, seed + 21, 0.1, 110)
        hg += (0.1 * smooth(a, 0.0, 1.3) + 0.06 * smooth(b2, 0.4, 1.5)) * tex_gain
        c = c * (1 - 0.1 * (1 - smooth(a, -0.4, 0.7)))[..., None]
    elif texture:
        t = np.load(os.path.join(OUT, texture + "_h.npy")); n = t.shape[0]; k = n / 12.0
        ix = (x * k).astype(int) % n; iz = ((H - z) * k).astype(int) % n
        hg += t[iz, ix] * tex_gain
    else:
        hg += 0.0012 * mid * (0 if flat else 1) + 0.0004 * fine
    if dirt:
        c = mix(c, rgb("#8c7a5d"), np.clip(smooth(big + 0.5 * mid, -0.4, 2.6) * 0.55 * dirt, 0, 1))
        c = mix(c, rgb("#5d5140"), np.clip(smooth(6 - z, 0, 9) * 0.35 * dirt + smooth(z - (H - 9), 0, 12) * 0.22 * dirt, 0, 1) * (0.7 + 0.3 * smooth(mid, -1, 1)))
        drip = smooth(spec(h, w, seed + 4, 0.6, 14, ax=1, ay=0.03), 1.3, 2.8) * smooth(big, -0.6, 1.4)
        c = mix(c, rgb("#7a654a"), drip * 0.3 * dirt)
    for (sx, sz, rx, rz, dark) in stains:                                                     # rings a leak leaves behind
        r = np.sqrt(((x - sx) / rx) ** 2 + ((z - sz) / rz) ** 2) + 0.13 * mid * 0.6 + 0.2 * big * 0.5
        body = 1 - smooth(r, 0.55, 1.02)
        ring = np.exp(-(((r - 0.97) / 0.045) ** 2)) + 0.6 * np.exp(-(((r - 0.72) / 0.05) ** 2)) + 0.4 * np.exp(-(((r - 0.45) / 0.06) ** 2))
        c = mix(c, rgb("#b08a52"), np.clip(body * 0.62 * dark, 0, 1)); c = mix(c, rgb("#6d4a22"), np.clip(ring * 0.75 * dark, 0, 1))
    if peel:
        b = bias(x / W, z / H) if bias else 0.5
        f = 1.0 * spec(h, w, seed + 5, 1.7, 3) + 0.24 * spec(h, w, seed + 6, 1.1, 14) + 0.05 * spec(h, w, seed + 7, 0.5, 40) + (b - 0.5) * 3.0
        t0 = np.quantile(f, 1 - peel)
        d = f - t0
        off = smooth(d, 0.0, 0.03)                                                           # paint is gone here
        deep = smooth(d, 0.42, 0.5) * smooth(spec(h, w, seed + 8, 0.9, 6), -0.5, 0.2)          # paper torn too: gypsum shows
        lift = np.exp(-(((d + 0.035) / 0.03) ** 2))                                            # curled lip around the hole
        base = mix(np.ones((h, w, 1)) * rgb("#b9a27d"), rgb("#8f7650"), smooth(mid + 0.6 * fine, -0.8, 2.0) * 0.8)
        base = mix(base, rgb("#d9d2c2"), smooth(spec(h, w, seed + 9, 0.8, 9), 0.5, 1.2) * 0.75)
        c = mix(c, c * 1.12, np.clip(lift, 0, 1) * 0.5)
        c = c * (1 - off[..., None]) + base * off[..., None]
        c = mix(c, rgb("#e6e1d4"), deep * 0.85)
        sh = np.roll(np.roll(off, 3, 0), 2, 1) - off                                           # thin shadow under the lip
        c = c * (1 - 0.5 * np.clip(-sh, 0, 1)[..., None] * (1 - smooth(d, 0.1, 0.25))[..., None])
        hg += -0.05 * off - 0.07 * deep + 0.055 * lift
        rough += 0.3 * off
    if cracks:
        m = crack_mask(w, h, [[(a * PPI, (H - b_) * PPI) for a, b_ in p] for p in cracks], seed + 11)
        soft = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3.2)), np.float32) / 255
        c = mix(c, rgb("#3a2d1f"), np.clip(m * 0.92, 0, 1)); c = c * (1 - 0.25 * np.clip(soft * 1.6, 0, 1)[..., None])
        hg += -0.09 * m + 0.03 * np.clip(soft * 2 - m, 0, 1)
    if scuff:
        s = smooth(spec(h, w, seed + 12, 0.35, 9, ax=0.18, ay=1), 2.35, 3.0) * smooth(44 - np.abs(z - 34), 0, 26)
        c = mix(c, rgb("#4b4138"), s * 0.5 * scuff)
    c = c * (1 + 0.006 * np.random.default_rng(seed).normal(0, 1, (h, w))[..., None])
    sv = lambda a, n: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).convert("RGB").save(os.path.join(DIR, f"{name}_{n}.png"))
    sv(c, "col"); sv(normal_from_height(hg, px, wrap=False), "nrm"); sv(np.dstack([rough] * 3), "rgh")
    return name


def concrete(name="concrete", W=96, H=96, seed=900):
    w, h = W * PPI, H * PPI
    big, mid, fine = spec(h, w, seed, 1.5, 1), spec(h, w, seed + 1, 0.9, 6), spec(h, w, seed + 2, 0.2, 60)
    c = mix(np.ones((h, w, 1)) * rgb("#9a9892"), rgb("#74726c"), smooth(big + 0.5 * mid, -1.4, 2.0))
    pit = smooth(spec(h, w, seed + 3, 0.1, 70), 2.6, 3.4)
    c = mix(c * (1 + 0.03 * fine[..., None]), rgb("#4a4843"), pit * 0.7)
    sv = lambda a, n: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).convert("RGB").save(os.path.join(DIR, f"{name}_{n}.png"))
    sv(c, "col"); sv(normal_from_height(0.006 * mid + 0.002 * fine - 0.03 * pit, 1 / PPI), "nrm"); sv(np.dstack([0.75 + 0.06 * mid] * 3), "rgh")
    return name
