"""Makes every surface texture from math, so there is nothing to license.

All textures tile. Heights are in real inches, so the normal maps have true slopes.
Run:  python pipeline/textures.py            -> pipeline/out/tex/*.png
"""
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out", "tex")
os.makedirs(OUT, exist_ok=True)


# ───────────── helpers ─────────────
def spec(h, w, seed, beta=1.0, fmin=1, fmax=None, ax=1.0, ay=1.0):
    """Tileable noise. ax/ay stretch the grain (bigger = finer detail along that axis)."""
    rng = np.random.default_rng(seed)
    fy = np.fft.fftfreq(h) * h
    fx = np.fft.rfftfreq(w) * w
    FY, FX = np.meshgrid(fy, fx, indexing="ij")
    f = np.sqrt((FX / ax) ** 2 + (FY / ay) ** 2)
    amp = np.zeros_like(f)
    m = f > 0
    amp[m] = f[m] ** (-beta)
    amp *= 1 - np.exp(-((f / max(fmin, 1e-3)) ** 4))
    if fmax:
        amp *= np.exp(-((f / fmax) ** 4))
    x = np.fft.irfft2(amp * np.exp(1j * rng.uniform(0, 2 * np.pi, f.shape)), s=(h, w))
    x -= x.mean()
    return x / (x.std() + 1e-9)


def smooth(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def rgb(hexv):
    hexv = hexv.lstrip("#")
    return np.array([int(hexv[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def mix(a, b, t):
    return a * (1 - t[..., None]) + b * t[..., None]


def normal_from_height(h_in, px_in, wrap=True, gain=1.0):
    """h_in: height in inches, px_in: inches per pixel -> OpenGL (+Y) normal map.
    Finished walls slope less than half a degree, which 8 bits cannot hold. `gain` stores them steeper;
    materials.json scales them back down with normalScale = 1 / gain."""
    h_in = h_in * gain
    if wrap:
        dx = (np.roll(h_in, -1, 1) - np.roll(h_in, 1, 1)) / (2 * px_in)
        dy = (np.roll(h_in, -1, 0) - np.roll(h_in, 1, 0)) / (2 * px_in)
    else:
        dy, dx = np.gradient(h_in, px_in)
    n = np.dstack([-dx, dy, np.ones_like(h_in)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * 0.5 + 0.5


def save(name, a, gray=False):
    a = np.clip(a, 0, 1)
    im = Image.fromarray((a * 255 + 0.5).astype(np.uint8))
    if gray and im.mode != "L":
        im = im.convert("L")
    im.save(os.path.join(OUT, name + ".png"))
    return name


def font(size):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default(size)


# ───────────── lumber: rings computed in 3D so faces and ends agree ─────────────
class Log:
    """A log with growth rings and a few knots. sample() colors any point of the board cut from it."""

    def __init__(self, seed, L, W, T, ring=0.17):
        r = np.random.default_rng(seed)
        self.r, self.L, self.ring = r, L, ring
        ang = r.uniform(0, 2 * np.pi)
        far = r.uniform(1.2, 4.6)
        self.py, self.pz = math.cos(ang) * far, math.sin(ang) * far
        self.k = [(r.normal(0, 1, 3) * np.array([0.09, 0.5, 0.5]), r.uniform(0, 6.28), r.uniform(0.35, 1)) for _ in range(10)]
        self.knots = []
        for _ in range(r.integers(2, 5)):
            self.knots.append((r.uniform(0.06, 0.94) * L, r.uniform(0, 2 * np.pi), r.uniform(0.22, 0.46), r.uniform(-0.5, 0.5)))
        self.tone = r.uniform(-1, 1)

    def warp(self, X, Y, Z):
        s = 0
        for (k, p, a) in self.k:
            s = s + a * np.sin(k[0] * X + k[1] * Y + k[2] * Z + p)
        return s * 0.09

    def sample(self, X, Y, Z, fiber):
        dy, dz = Y - self.py - 0.006 * X, Z - self.pz + 0.004 * X
        rad = np.sqrt(dy * dy + dz * dz)
        th = np.arctan2(dz, dy)
        rad = rad + self.warp(X, Y, Z)
        knot = np.zeros_like(rad)
        ringk = np.zeros_like(rad)
        for (xk, tk, rk, tilt) in self.knots:
            dth = np.angle(np.exp(1j * (th - tk))) * np.maximum(rad, 0.2)
            dx = (X - xk - tilt * rad) * 0.8
            d = np.sqrt(dx * dx + dth * dth)
            rad = rad + 0.5 * rk * np.exp(-((d / (rk * 1.9)) ** 2))
            inside = 1 - smooth(d, rk * 0.82, rk)
            knot = np.maximum(knot, inside)
            ringk = np.where(d < rk, d / rk, ringk)
            knot = np.maximum(knot, 0.55 * np.exp(-(((d - rk) / 0.05) ** 2)))
        t = rad / self.ring
        yr = np.floor(t)
        fr = t - yr
        late = smooth(fr, 0.45, 0.93) * (1 - smooth(fr, 0.95, 1.0))
        vary = 0.75 + 0.25 * np.sin(yr * 12.9898 + self.tone * 7)
        late = late * vary
        early = rgb("#eed3a3") * (1 + 0.03 * self.tone)
        dark = rgb("#c08a4c")
        c = mix(early, dark, np.clip(late * 0.72, 0, 1))
        c = c * (1 + 0.035 * fiber[..., None])
        kc = mix(rgb("#7a4a24"), rgb("#a8703c"), 0.5 + 0.5 * np.sin(ringk * 26))
        c = mix(c, kc, np.clip(knot, 0, 1) * 0.92)
        h = -0.0035 * late + 0.0012 * fiber + 0.004 * knot
        rough = 0.72 + 0.06 * late - 0.18 * knot
        return c, h, rough


def lumber_atlas(size=2048, n2x4=6):
    """Rows of unfolded boards. Layout is written to out/tex/lumber.json for the UV mapper."""
    ppi = size / 96.0
    col = np.zeros((size, size, 3))
    hgt = np.zeros((size, size))
    rgh = np.full((size, size), 0.75)
    rows, y0 = [], 0
    specs = [("2x4", 3.5, 1.5, 100 + i) for i in range(n2x4)] + [("2x10", 9.25, 1.5, 300)]
    fib = spec(size, size, 5, beta=0.55, fmin=2, ax=0.05, ay=1.0)
    fib2 = spec(size, size, 6, beta=0.9, fmin=2, ax=0.02, ay=0.6)
    for kind, W, T, seed in specs:
        log = Log(seed, 96, W, T, ring=0.15 if kind == "2x4" else 0.2)
        faces = []
        for fi, span in enumerate((W, T, W, T)):
            hpx = int(round(span * ppi))
            xs = (np.arange(size) + 0.5) / ppi
            vs = (np.arange(hpx) + 0.5) / ppi
            V, X = np.meshgrid(vs, xs, indexing="ij")
            if fi == 0: Y, Z = V - W / 2, np.full_like(V, T / 2)
            if fi == 1: Y, Z = np.full_like(V, W / 2), T / 2 - V
            if fi == 2: Y, Z = W / 2 - V, np.full_like(V, -T / 2)
            if fi == 3: Y, Z = np.full_like(V, -W / 2), V - T / 2
            f = 0.7 * fib[y0:y0 + hpx] + 0.5 * fib2[y0:y0 + hpx]
            c, h, r = log.sample(X, Y, Z, f)
            # planer skip marks and handling dirt
            c = c * (1 - 0.05 * smooth(spec(hpx, size, seed + fi, beta=1.6, fmin=1), 0.9, 2.2)[..., None])
            col[y0:y0 + hpx], hgt[y0:y0 + hpx], rgh[y0:y0 + hpx] = c, h, r
            faces.append([y0, hpx, span])
            y0 += hpx
        rows.append({"kind": kind, "faces": faces, "end": None, "seed": seed})
    # end grain patches, 60 px per inch
    eppi, x0 = 56, 0
    eh = int(9.25 * eppi * 0.5)
    for row, (kind, W, T, seed) in zip(rows, specs):
        log = Log(seed, 96, W, T, ring=0.15 if kind == "2x4" else 0.2)
        wpx, hpx = int(W * eppi), int(T * eppi)
        V, U = np.meshgrid((np.arange(hpx) + 0.5) / eppi, (np.arange(wpx) + 0.5) / eppi, indexing="ij")
        c, h, r = log.sample(np.full_like(U, 1.0), U - W / 2, T / 2 - V, spec(hpx, wpx, seed + 9, beta=0.3))
        c = c * 0.86
        if x0 + wpx > size:
            break
        col[y0:y0 + hpx, x0:x0 + wpx] = c
        hgt[y0:y0 + hpx, x0:x0 + wpx] = h * 2 + 0.002 * spec(hpx, wpx, seed + 11, beta=0.2)
        rgh[y0:y0 + hpx, x0:x0 + wpx] = 0.9
        row["end"] = [x0, y0, wpx, hpx]
        x0 += wpx + 4
    used = y0 + int(1.5 * eppi)
    # mill stamps on some wide faces
    im = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(im)
    for i, row in enumerate(rows):
        for fi in (0, 2):
            if (i + fi) % 3 == 0 or row["kind"] == "2x10":
                fy, fh, _ = row["faces"][fi]
                fs = int(ppi * 0.62)
                sx = int(size * (0.18 + 0.37 * ((i * 7 + fi) % 5) / 5))
                yy = fy + int(fh / 2 - fs * 0.62)
                d.text((sx, yy), "S-P-F   KD-HT", font=font(fs), fill=255)
                d.rounded_rectangle([sx - fs * 0.5, yy - fs * 0.15, sx + fs * 7.6, yy + fs * 1.35], radius=fs * 0.3, outline=255, width=2)
    st = np.asarray(im.filter(ImageFilter.GaussianBlur(0.7)), float) / 255
    st *= smooth(spec(size, size, 77, beta=0.7, fmin=8), -1.2, 0.4) * 0.8
    col = mix(col, rgb("#26405e"), st)
    save("lumber_col", col)
    save("lumber_nrm", normal_from_height(hgt, 1 / ppi))
    save("lumber_rgh", rgh)
    import json
    json.dump({"size": size, "ppi": ppi, "used": used, "rows": rows}, open(os.path.join(OUT, "lumber.json"), "w"))
    print("lumber atlas rows used", used, "of", size)


# ───────────── sheet goods and finishes ─────────────
def slope(h, px):
    """RMS surface slope in degrees. Under a raking light, 1 degree is already easy to see."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px)
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
    return math.degrees(math.atan(math.sqrt(float((dx ** 2 + dy ** 2).mean()))))


def paper(n=1024, tile=24.0):
    """Drywall face paper: calendered, gray-ivory, tiny recycled flecks."""
    fibers = 0.5 * spec(n, n, 11, beta=0.35, fmin=24, ax=0.35, ay=1) + 0.5 * spec(n, n, 12, beta=0.35, fmin=24, ax=1, ay=0.35)
    mott = spec(n, n, 13, beta=1.5, fmin=2)
    grain = np.random.default_rng(16).normal(0, 1, (n, n))
    fleck = smooth(spec(n, n, 14, beta=0.1, fmin=60), 2.9, 3.6)
    c = mix(np.ones((n, n, 1)) * rgb("#d6d2c6"), rgb("#c6c1b3"), smooth(fibers + 0.35 * mott, -0.6, 2.6) * 0.5)
    c = mix(c, rgb("#8d8778"), fleck * 0.3)
    save("paper_col", c * (1 + 0.012 * grain[..., None]))
    h = 0.00007 * fibers + 0.0009 * mott
    print("paper slope", round(slope(h, tile / n), 2))
    save("paper_nrm", normal_from_height(h, tile / n, gain=20))
    # brown-gray back paper
    c = mix(np.ones((n, n, 1)) * rgb("#a99c86"), rgb("#8b7e69"), smooth(fibers + 0.8 * mott, -1, 2.6) * 0.7)
    c = mix(c, rgb("#5f5545"), smooth(spec(n, n, 15, beta=0.1, fmin=60), 2.3, 3.2) * 0.5)
    save("backpaper_col", c * (1 + 0.02 * grain[..., None]))


def core(n=512, tile=4.0):
    big = spec(n, n, 21, beta=0.9, fmin=3)
    pits = smooth(spec(n, n, 22, beta=0.6, fmin=14), 1.1, 2.0)
    h = 0.008 * big - 0.03 * pits + 0.003 * spec(n, n, 23, beta=0.1, fmin=40)
    c = mix(np.ones((n, n, 1)) * rgb("#eceae4"), rgb("#c3bfb4"), pits * 0.75)
    c = c * (1 + 0.02 * big[..., None])
    save("core_col", c)
    save("core_nrm", normal_from_height(h, tile / n))


def mud(n=1024, tile=24.0):
    """Sanded joint compound: faint knife lines, a slow roll, the odd air-bubble pinhole."""
    px = tile / n
    roll = spec(n, n, 33, beta=1.7, fmin=2, fmax=14, ax=0.7, ay=1)
    lines = spec(n, n, 31, beta=0.55, fmin=26, fmax=170, ax=0.03, ay=1)
    lines *= 0.35 + 0.65 * smooth(spec(n, n, 36, beta=1.2, fmin=2), -0.4, 1.4)     # stronger in some passes than others
    chatter = spec(n, n, 37, beta=0.5, fmin=7, fmax=16, ax=1, ay=0.12)
    grit = spec(n, n, 32, beta=0.1, fmin=150)
    drag = smooth(spec(n, n, 34, beta=0.5, fmin=8, ax=0.02, ay=1), 2.7, 3.3)
    pin = smooth(spec(n, n, 35, beta=0.0, fmin=150, fmax=330), 3.15, 3.9)
    h = 0.0021 * roll + 0.00016 * lines + 0.00022 * chatter + 0.000035 * grit - 0.0011 * drag - 0.0052 * pin
    print("mud slope", round(slope(h, px), 2), "pinholes %.3f%%" % (100 * float((pin > 0.3).mean())))
    c = np.ones((n, n, 1)) * rgb("#f0ebe0")
    c = mix(c, rgb("#e0d9ca"), smooth(roll + 0.35 * lines, -0.6, 2.4) * 0.6)
    c = mix(c, rgb("#b3aa97"), np.clip(pin + 0.2 * drag, 0, 1) * 0.55)
    c = c * (1 + 0.008 * np.random.default_rng(38).normal(0, 1, (n, n))[..., None])
    save("mud_col", c)
    save("mud_nrm", normal_from_height(h, px, gain=24))
    save("mud_rgh", 0.84 - 0.05 * smooth(lines, 0, 2) + 0.01 * roll)


def roller(n=512, tile=8.0):
    """Eggshell paint off a 3/8 in roller: a fine, soft stipple."""
    a = spec(n, n, 41, beta=0.2, fmin=30, fmax=70)
    b = spec(n, n, 42, beta=0.8, fmin=9, fmax=40)
    h = 0.00017 * a + 0.00022 * b
    print("roller slope", round(slope(h, tile / n), 2))
    save("roller_nrm", normal_from_height(h, tile / n, gain=16))


def wall_textures(n=1024, tile=12.0):
    """Texture styles matched in Tulsa homes. Also used by the texture close-ups."""
    px = tile / n
    # orange peel: soft round spatter
    a = spec(n, n, 51, beta=0.1, fmin=34, fmax=62)
    b = spec(n, n, 52, beta=0.1, fmin=16, fmax=34)
    peel = 0.016 * smooth(a, 0.1, 2.0) + 0.022 * smooth(b, 0.5, 2.2) + 0.002 * spec(n, n, 53, beta=0.4, fmin=40)
    # knockdown: flattened islands
    k = spec(n, n, 54, beta=0.75, fmin=7, fmax=44) + 0.28 * spec(n, n, 55, beta=0.3, fmin=30, fmax=90)
    isl = smooth(k, 0.32, 0.5)
    knock = 0.042 * isl + 0.004 * isl * spec(n, n, 56, beta=0.7, fmin=8, ax=0.2) + 0.0022 * spec(n, n, 57, beta=0.4, fmin=30)
    # hand trowel: overlapping fans
    rng = np.random.default_rng(58)
    H = np.zeros((n, n))
    yy, xx = np.mgrid[0:n, 0:n] * px
    for i in range(150):
        cx, cy, ang, R = rng.uniform(0, tile), rng.uniform(0, tile), rng.uniform(0, 6.28), rng.uniform(1.3, 3.1)
        dx = (xx - cx + tile / 2) % tile - tile / 2
        dy = (yy - cy + tile / 2) % tile - tile / 2
        u, v = dx * math.cos(ang) + dy * math.sin(ang), -dx * math.sin(ang) + dy * math.cos(ang)
        rr = np.sqrt((u / 1.5) ** 2 + v ** 2)
        m = smooth(R - rr, 0, 0.16)
        ridge = np.exp(-(((rr - R + 0.1) / 0.07) ** 2)) * smooth(u, -0.5, 1.2)
        plate = 0.018 + 0.0035 * np.sin(v * 5.5 + i) * smooth(R - rr, 0, 0.9) + 0.0012 * np.sin(v * 31 + i * 3) + 0.021 * ridge
        H = np.where(m > 0.02, H * (1 - m) + (H * 0.25 + plate) * m, H)
    trowel = H + 0.0016 * spec(n, n, 59, beta=0.5, fmin=20)
    smoothw = 0.0011 * spec(n, n, 60, beta=0.5, fmin=20) + 0.0025 * spec(n, n, 61, beta=1.4, fmin=1)
    for name, h in (("peel", peel), ("knock", knock), ("trowel", trowel), ("smooth", smoothw)):
        save(name + "_nrm", normal_from_height(h, px))
        lo, hi = np.percentile(h, 0.2), np.percentile(h, 99.8)
        np.save(os.path.join(OUT, name + "_h.npy"), h.astype(np.float32))
        save(name + "_h", (h - lo) / (hi - lo))


def plywood(w=2048, h=1024, tl=96.0, tw=48.0):
    """Rotary-cut face veneer: wide wandering cathedrals, plugs, rubs."""
    px = tl / w
    X = (np.arange(w) + 0.5) / w
    Y = (np.arange(h) + 0.5) / h
    yy, xx = np.meshgrid(Y, X, indexing="ij")
    warp = 0.55 * spec(h, w, 71, beta=1.9, fmin=1, ax=0.35, ay=1) + 0.1 * spec(h, w, 72, beta=1.1, fmin=3, ax=0.12, ay=1)
    t = 3 * np.sin(2 * np.pi * yy) * 1.4 + 4.2 * warp
    fr = t - np.floor(t)
    late = smooth(fr, 0.35, 0.9) * (1 - smooth(fr, 0.93, 1.0))
    fib = spec(h, w, 73, beta=0.5, fmin=6, ax=0.03, ay=1)
    c = mix(np.ones((h, w, 1)) * rgb("#dcb988"), rgb("#b98a56"), np.clip(late * 0.5 + 0.05 * fib, 0, 1))
    c = c * (1 + 0.014 * fib[..., None] + 0.03 * spec(h, w, 74, beta=1.6, fmin=1)[..., None])
    hg = -0.0014 * late + 0.0004 * fib
    rng = np.random.default_rng(75)
    for _ in range(9):  # football plugs and tight knots
        cx, cy, a, b = rng.uniform(0, w), rng.uniform(0, h), rng.uniform(40, 62), rng.uniform(16, 22)
        dx = (np.arange(w) - cx + w / 2) % w - w / 2
        dy = (np.arange(h) - cy + h / 2) % h - h / 2
        d = (dx[None, :] / a) ** 2 + np.abs(dy)[:, None] / b     # boat patch: pointed ends, round sides
        plug = 1 - smooth(d, 0.96, 1.0)
        rim = np.exp(-(((d - 1) / 0.035) ** 2))
        c = mix(c, c.mean((0, 1)) * rng.uniform(0.86, 1.08), plug * 0.75)
        c = mix(c, rgb("#6b4626"), rim * 0.55)
        hg -= 0.006 * rim
    scuff = smooth(spec(h, w, 76, beta=1.1, fmin=2), 1.1, 2.6)
    c = mix(c, rgb("#d8d3c6"), scuff * 0.32)       # drywall dust
    c = mix(c, rgb("#6f5a41"), smooth(spec(h, w, 78, beta=1.0, fmin=4), 1.7, 3.0) * 0.25)
    save("ply_col", c)
    save("ply_nrm", normal_from_height(hg, px))
    e = np.zeros((128, 1024, 3))
    pl = 7
    for i in range(pl):
        a, b = int(i * 128 / pl), int((i + 1) * 128 / pl)
        base = rgb("#d3ad77") if i % 2 == 0 else rgb("#8d6236")
        e[a:b] = base * (1 + 0.08 * spec(b - a, 1024, 80 + i, beta=0.4, fmin=6, ax=0.1 if i % 2 == 0 else 1, ay=1)[..., None])
        e[max(a - 1, 0):a + 1] *= 0.55
    save("plyedge_col", e)


def batts(n=1024):
    f1 = spec(n, n, 91, beta=0.8, fmin=4, ax=1, ay=0.35)
    f2 = spec(n, n, 92, beta=0.45, fmin=20, ax=0.3, ay=1)
    f3 = spec(n, n, 93, beta=0.45, fmin=20, ax=1, ay=0.3)
    fz = np.maximum(f2, f3)
    c = mix(np.ones((n, n, 1)) * rgb("#e2c98b"), rgb("#f6e9c4"), smooth(0.8 * fz + 0.6 * f1, -0.8, 2.4))
    c = mix(c, rgb("#a98b4e"), smooth(-(0.7 * fz + f1), 0.6, 2.8) * 0.6)
    save("batt_col", c)
    save("batt_nrm", normal_from_height(0.05 * f1 + 0.03 * fz, 15 / n))
    kf = spec(n, n, 94, beta=0.4, fmin=16, ax=0.25, ay=1)
    wr = spec(n, n, 95, beta=1.7, fmin=2)
    c = mix(np.ones((n, n, 1)) * rgb("#b98d58"), rgb("#96693a"), smooth(kf + wr, -1, 3) * 0.5)
    im = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(im)
    for r in range(3):
        d.text((90, 60 + r * 341), "R-13", font=font(118), fill=255)
        d.text((430, 74 + r * 341), "FITS 2x4 WALLS", font=font(38), fill=255)
        d.text((430, 124 + r * 341), "16 IN CENTERS", font=font(38), fill=255)
    st = np.asarray(im, float) / 255 * smooth(spec(n, n, 96, beta=0.6, fmin=6), -1.6, 0.2)
    c = mix(c, rgb("#5b3416"), st * 0.72)
    save("kraft_col", c)
    save("kraft_nrm", normal_from_height(0.002 * kf + 0.055 * wr, 15 / n))


def metals(n=512):
    s = spec(n, n, 101, beta=0.35, fmin=6, ax=0.02, ay=1)
    s2 = spec(n, n, 102, beta=0.6, fmin=2, ax=0.05, ay=0.6)
    scr = smooth(spec(n, n, 103, beta=0.2, fmin=20, ax=0.03, ay=1), 2.4, 3.2)
    save("brushed_nrm", normal_from_height(0.00042 * s + 0.0011 * scr, 4 / n))
    save("brushed_rgh", np.clip(0.34 + 0.05 * s + 0.06 * s2 + 0.2 * scr, 0.12, 0.9))
    sp = spec(n, n, 104, beta=1.0, fmin=3)
    v = np.abs(spec(n, n, 105, beta=0.9, fmin=5))
    save("galv_rgh", np.clip(0.42 + 0.1 * sp + 0.08 * (v < 0.25), 0.2, 0.9))
    c = np.ones((n, n, 1)) * rgb("#b9bec2") * (1 + 0.05 * sp[..., None])
    save("galv_col", c)
    g = spec(n, n, 106, beta=0.1, fmin=70)
    save("plastic_nrm", normal_from_height(0.0006 * g, 2 / n))
    smudge = smooth(spec(n, n, 107, beta=1.3, fmin=2) + 0.35 * spec(n, n, 108, beta=0.5, fmin=14), -0.2, 2.2)
    save("smudge", smudge)


def leather(n=1024, tile=6.0):
    # cell pattern from random points, tileable
    from scipy.spatial import cKDTree
    rng = np.random.default_rng(111)
    m = 5200
    p = rng.uniform(0, 1, (m, 2))
    for _ in range(3):  # relax for even pebbles
        t = cKDTree(np.vstack([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)]))
        d, ix = t.query(p, k=5)
        q = t.data[ix[:, 1:]].mean(1)
        p = (p + 0.25 * (p - q)) % 1
    pts = np.vstack([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)])
    yy, xx = np.mgrid[0:n, 0:n] / n
    d, _ = cKDTree(pts).query(np.dstack([xx, yy]).reshape(-1, 2), k=2)
    e = (d[:, 1] - d[:, 0]).reshape(n, n) * tile
    cell = smooth(e, 0.0, 0.045)
    mott = spec(n, n, 112, beta=1.3, fmin=1)
    crease = smooth(np.abs(spec(n, n, 113, beta=1.2, fmin=3, ax=0.5)), 0.0, 0.08)
    h = 0.006 * cell + 0.008 * crease + 0.004 * mott
    c = mix(np.ones((n, n, 1)) * rgb("#b57a3c"), rgb("#8a5524"), smooth(mott, -1, 2) * 0.65)
    c = c * (0.86 + 0.14 * cell[..., None])
    c = mix(c, rgb("#d9b27a"), smooth(spec(n, n, 114, beta=1.0, fmin=3), 1.2, 2.6) * 0.45)
    save("leather_col", c)
    save("leather_nrm", normal_from_height(h, tile / n))
    save("leather_rgh", np.clip(0.62 - 0.08 * cell + 0.08 * mott * 0.4, 0.3, 0.95))
    # knit glove
    k = np.sin(xx * 2 * np.pi * 64) * 0.5 + 0.5
    v = np.sin((yy * 96 + 0.5 * np.abs(((xx * 64) % 1) - 0.5) * 2) * 2 * np.pi) * 0.5 + 0.5
    hh = 0.012 * np.sqrt(np.clip(k * v, 0, 1)) + 0.0008 * spec(n, n, 115, beta=0.3, fmin=30)
    save("knit_nrm", normal_from_height(hh, 4 / n))
    save("knit_col", np.ones((n, n, 1)) * rgb("#6d7176") * (0.62 + 0.42 * np.sqrt(np.clip(k * v, 0, 1)))[..., None])


def hardwood(w=2048, h=2048, tile=60.0):
    """Finished oak floor for the room renders: 3 1/4 in strips, random lengths."""
    ppi = w / tile
    cols = np.zeros((h, w, 3)); hg = np.zeros((h, w)); rg = np.full((h, w), 0.32)
    rng = np.random.default_rng(121)
    strips = 18
    sh = h / strips
    fib = spec(h, w, 122, beta=0.5, fmin=4, ax=0.025, ay=1)
    for s in range(strips):
        a, b = int(round(s * sh)), int(round((s + 1) * sh))
        cuts = sorted(rng.uniform(0, w, 3).astype(int))
        for i in range(3):
            x0, x1 = cuts[i], cuts[(i + 1) % 3] + (w if i == 2 else 0)
            L = x1 - x0
            if L < 40: continue
            log = Log(int(rng.integers(1e6)), 60, 3.3, 0.75, ring=rng.uniform(0.07, 0.13)); log.knots = []
            V, X = np.meshgrid((np.arange(b - a)) / ppi, np.arange(L) / ppi, indexing="ij")
            c, hh, _ = log.sample(X, V - 1.6, np.zeros_like(V), fib[a:b, np.arange(x0, x1) % w])
            g = c.mean(2, keepdims=True) / 0.75
            tint = rgb("#a9713f") * rng.uniform(0.8, 1.16) * np.array([1, rng.uniform(0.96, 1.03), rng.uniform(0.9, 1.05)])
            ix = np.arange(x0, x1) % w
            cols[a:b, ix] = tint * g ** 1.6
            hg[a:b, ix] = hh * 0.4 + rng.uniform(-0.002, 0.002)
            cols[a:b, ix[:2]] *= 0.4; hg[a:b, ix[:2]] -= 0.012
        cols[a:a + 2] *= 0.42; hg[a:a + 2] -= 0.012
    save("oak_col", cols); save("oak_nrm", normal_from_height(hg, 1 / ppi))
    save("oak_rgh", np.clip(0.3 + 0.05 * spec(h, w, 123, beta=1.2, fmin=2) + 0.03 * fib, 0.12, 0.8))


ALL = [lumber_atlas, paper, core, mud, roller, wall_textures, plywood, batts, metals, leather, hardwood]
if __name__ == "__main__":
    want = sys.argv[1:]
    import time
    for f in ALL:
        if want and f.__name__ not in want: continue
        t = time.time(); f(); print(f"{f.__name__:15s} {time.time()-t:.1f}s")


# ───────────── printed things (run: python pipeline/textures.py prints) ─────────────
def prints():
    # bucket label: generic on purpose, no brand
    W, H = 2048, 1024
    im = Image.new("RGB", (W, H), "#f4f1ea"); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 250], fill="#0f2b48"); d.rectangle([0, 250, W, 286], fill="#ff5500")
    for k in range(2):
        x = 60 + k * 1024
        d.text((x, 58), "JOINT COMPOUND", font=font(100), fill="#ffffff")
        d.text((x, 330), "ALL PURPOSE", font=font(120), fill="#0f2b48")
        d.text((x, 480), "READY MIXED", font=font(76), fill="#ff5500")
        for i, t in enumerate(("Tape  •  Fill  •  Finish", "Protect from freezing", "4.5 GAL  (17 L)")):
            d.text((x, 620 + i * 78), t, font=font(46), fill="#30363d")
        d.rectangle([x + 700, 640, x + 880, 860], outline="#30363d", width=6)
        for i in range(16): d.rectangle([x + 716 + i * 9.4, 660, x + 716 + i * 9.4 + (3 if i % 3 else 6), 836], fill="#30363d")
    a = np.asarray(im, float) / 255
    s = smooth(spec(H, W, 201, beta=1.0, fmin=3), 1.2, 2.6)
    a = mix(a, rgb("#e9e2d2"), s * 0.75)
    save("label_col", a)
    # T-square scale, 48 in long, 2 in wide
    W, H = 4096, 170
    im = Image.new("RGB", (W, H), "#d6dadd"); d = ImageDraw.Draw(im)
    p = W / 48
    for i in range(48 * 8 + 1):
        x = i * p / 8
        L = 62 if i % 8 == 0 else 42 if i % 4 == 0 else 26
        d.rectangle([x - 1.6, 0, x + 1.6, L], fill="#14171a"); d.rectangle([x - 1.6, H - L, x + 1.6, H], fill="#14171a")
        if i % 8 == 0 and 0 < i < 384:
            n = i // 8; hot = n in (16, 32)
            t = str(n); f = font(50); w = d.textlength(t, font=f)
            d.text((x - w / 2, 58), t, font=f, fill="#ff5500" if hot else "#14171a")
    a = np.asarray(im, float) / 255
    a *= 1 + 0.03 * spec(H, W, 202, beta=0.4, fmin=4, ax=0.05, ay=1)[..., None]
    save("ruler_col", a)
    # wound paper tape seen from the side
    n = 512; yy, xx = np.mgrid[0:n, 0:n] / n - 0.5
    r = np.sqrt(xx * xx + yy * yy) * 2
    g = 0.5 + 0.5 * np.sin(r * 260 + 2 * np.sin(np.arctan2(yy, xx) * 3)); g2 = np.interp(r, np.linspace(0, 1.5, 300), np.random.default_rng(3).normal(0, 1, 300))
    save("tapeside_col", rgb("#d9cdb3") * (0.86 + 0.1 * g + 0.035 * g2)[..., None])


ALL.append(prints)
if __name__ == "__main__" and "prints" in sys.argv[1:]:
    prints(); print("prints")
