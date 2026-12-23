"""The crew's tools. Built at real size; +Z is up, the business side faces -Y unless noted."""
import math, random
from kit import *


def ring3(c, u, v, rx, ry, n=2.4, seg=24):
    c, u, v = Vector(c), Vector(u).normalized(), Vector(v).normalized()
    return [tuple(c + u * a + v * b) for a, b in super_ring(rx, ry, n, seg)]


def rrect(w, h, r, n=5):
    return fillet([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], r, n, True)


def frame_ring(name, w, h, r, t, d, mat, b=0.08, c=None, at=(0, 0, 0)):
    """Rounded rectangular ring, thickness d along Y."""
    o, i = rrect(w, h, r), rrect(w - 2 * t, h - 2 * t, max(0.05, r - t))
    R = [[(x, y, z) for x, z in p] for p, y in ((o, -d / 2), (o, d / 2), (i, d / 2), (i, -d / 2))]
    n, V = len(o), [q for k in R for q in k]
    F = [(k * n + a, k * n + (a + 1) % n, ((k + 1) % 4) * n + (a + 1) % n, ((k + 1) % 4) * n + a) for k in range(4) for a in range(n)]
    ob = mesh_obj(name, V, F, mat, c=c); fix_normals(ob)
    if b: bevel(ob, b, 3, angle=50)
    return place(ob, at)


# ───────────── work light ─────────────
def work_light(c, head=True, height=58.0):
    """Returns (stand, head). The head's origin is its yoke pivot and it shines toward -Y."""
    obs = [cyl("p", 0.62, 26, "darksteel", at=(0, 0, 25), c=c), cyl("p", 0.46, height - 30, "chrome", at=(0, 0, (height + 28) / 2 - 1), c=c)]
    obs += [cyl("p", 0.95, 1.7, "blackplastic", at=(0, 0, 38), b=0.14, c=c), cyl("p", 1.05, 1.5, "blackplastic", at=(0, 0, 33.4), b=0.14, c=c), cyl("p", 0.95, 1.3, "blackplastic", at=(0, 0, 12.4), b=0.12, c=c)]
    obs += [cyl("k", 0.62, 0.55, "orange", at=(1.75, 0, 38), rot=(0, 90, 0), seg=14, b=0.12, c=c), cyl("k", 0.18, 0.9, "steel", at=(1.2, 0, 38), rot=(0, 90, 0), seg=10, c=c)]
    for i in range(3):
        a = math.radians(90 + 120 * i)
        ca, sa = math.cos(a), math.sin(a)
        P = lambda r, z: (ca * r, sa * r, z)
        obs.append(sweep("leg", [P(1.0, 33.4), P(16.6, 1.0)], 0.44, "darksteel", seg=14, c=c))
        obs.append(sweep("br", [P(0.9, 12.4), P(9.3, 15.9)], 0.24, "steel", seg=10, c=c))
        obs.append(cyl("j", 0.3, 0.75, "steel", at=P(9.2, 16.2), rot=(0, 90, math.degrees(a) + 90), seg=12, c=c))
        t = Vector(P(16.6, 1.0)) - Vector(P(1.0, 33.4)); t.normalize()
        e = Vector(P(16.6, 1.0))
        obs.append(sweep("ft", [e - t * 1.6, e - t * 0.8, e + t * 0.55, e + t * 1.0], 0.66, "rubber", seg=14, c=c, taper=lambda u: 0.84 + 0.3 * math.sin(math.pi * u) - 0.25 * (u > 0.95)))
    obs.append(cyl("t", 0.85, 1.6, "blackplastic", at=(0, 0, height - 1.3), b=0.12, c=c))
    stand = join("work-light", obs, c); tag(stand, "work-light", wall="tool")
    if not head: return stand, None
    w, h, d = 13.0, 9.4, 2.5
    H = [frame_ring("bz", w, h, 1.7, 0.9, d + 0.5, "orange", b=0.2, c=c)]
    H.append(place(prism("bk", rrect(w - 1.5, h - 1.5, 1.1), d - 0.5, "darksteel", b=0.12, c=c), (0, 0.35, 0)))
    for i in range(13):                                      # cooling fins
        H.append(box("fin", (0.13, 1.0, h - 2.6), "darksteel", at=(-4.8 + i * 0.8, d / 2 + 0.75, 0), b=0.04, seg=1, c=c))
    H.append(box("drv", (4.6, 1.15, 3.2), "blackplastic", at=(0, d / 2 + 0.9, -0.2), b=0.18, c=c))
    H.append(place(prism("face", rrect(w - 1.9, h - 1.9, 0.9), 0.14, "blackplastic", b=0.02, c=c), (0, -0.92, 0)))
    for i in range(7):                                       # LED cups
        for k in range(4):
            x, z = -4.62 + i * 1.54, -2.55 + k * 1.7
            cup = lathe("cup", [(0.31, 0.02), (0.46, 0.08), (0.6, 0.22), (0.66, 0.34), (0.71, 0.36), (0.74, 0.32), (0.74, 0.0)], "chrome", seg=20, c=c)
            H.append(place(cup, (x, -0.99, z), (90, 0, 0)))
    for x in (-3.08, 3.08): H.append(cyl("g", 0.1, h - 1.5, "steel", at=(x, -1.62, 0), seg=10, c=c))
    for z in (-1.7, 1.7): H.append(cyl("g", 0.1, w - 1.5, "steel", at=(0, -1.72, z), rot=(0, 90, 0), seg=10, c=c))
    H.append(sweep("hd", [(-3.6, 0.6, h / 2 - 0.1), (-3.3, 0.6, h / 2 + 1.35), (-2.2, 0.6, h / 2 + 1.75), (2.2, 0.6, h / 2 + 1.75), (3.3, 0.6, h / 2 + 1.35), (3.6, 0.6, h / 2 - 0.1)], 0.42, "blackplastic", seg=14, smooth_n=5, c=c))
    yk = [(-w / 2 - 0.55, 0.3, 0.9), (-w / 2 - 0.55, 0.3, -3.0), (-w / 2 + 0.6, 0.3, -5.6), (-2, 0.3, -6.1), (2, 0.3, -6.1), (w / 2 - 0.6, 0.3, -5.6), (w / 2 + 0.55, 0.3, -3.0), (w / 2 + 0.55, 0.3, 0.9)]
    H.append(sweep("yk", yk, 0.5, "darksteel", seg=8, smooth_n=5, c=c, flat=(1.15, 0.2), up=None))
    for s in (-1, 1):
        H.append(cyl("kn", 0.85, 0.75, "blackplastic", at=(s * (w / 2 + 1.0), 0.3, 0), rot=(0, 90, 0), seg=10, b=0.16, c=c))
        H.append(cyl("kn", 0.3, 0.2, "orange", at=(s * (w / 2 + 1.42), 0.3, 0), rot=(0, 90, 0), seg=16, b=0.05, c=c))
    hd = join("work-light-head", H, c)
    leds = []
    for i in range(7):
        for k in range(4):
            x, z = -4.62 + i * 1.54, -2.55 + k * 1.7
            leds.append(place(lathe("led", [(0.31, 0), (0.2, 0.05), (0, 0.07)], "led", seg=12, c=c), (x, -1.01, z), (90, 0, 0)))
    L = join("work-light-led", leds, c)
    for o in (hd, L):
        place(o, (0, 0, height + 5.0)); tag(o, "work-light", wall="tool")
    return stand, (hd, L)


# ───────────── knives ─────────────
def handle(c, L=5.0, w=1.15, t=0.86, mats=("orange", "blackplastic")):
    """Two-tone grip along +Z starting at z=0."""
    prof = [(0, .62, .55), (.04, .74, .7), (.12, .82, .8), (.26, .92, .9), (.42, 1.0, 1.0), (.58, .96, .98), (.74, .9, .92), (.88, 1.02, .98), (.96, .98, .9), (1, .7, .62)]
    r = [ring3((0, 0, L * a), (1, 0, 0), (0, 1, 0), w / 2 * b, t / 2 * d, 2.7, 24) for a, b, d in prof]
    g = loft("h", r, mats[0], c=c, smooth=60); subsurf(g, 1)
    ins = [ring3((0, 0, L * (0.2 + 0.56 * k / 8)), (1, 0, 0), (0, 1, 0), w * (0.27 + 0.05 * math.sin(math.pi * k / 8)), t / 2 + 0.035 - 0.03 * (k in (0, 8)), 3.0, 24) for k in range(9)]
    i = loft("i", ins, mats[1], c=c, smooth=60)
    ob = [g, i]
    for k in range(7):
        z = L * (0.3 + 0.058 * k)
        ob.append(box("rib", (w * 0.42, t + 0.13, 0.055), mats[1], at=(0, 0, z), b=0.02, seg=1, c=c))
    return ob


def knife6(c, W=6.0, name="knife-6", mud=True):
    """Blade edge on z=0 along X, handle up."""
    o = fillet([(-W / 2, 0), (W / 2, 0), (W / 2 - 0.05, 0.9), (0.78, 4.1), (0.62, 5.0), (-0.62, 5.0), (-0.78, 4.1), (-W / 2 + 0.05, 0.9)], [0, 0, 0.5, 1.6, 0.1, 0.1, 1.6, 0.5], 6, True)
    ob = [prism("bl", o, 0.045, "steel", b=0.012, seg=1, c=c)]
    ob.append(place(prism("tg", fillet([(-0.62, 3.9), (0.62, 3.9), (0.55, 5.4), (-0.55, 5.4)], 0.1, 3, True), 0.2, "darksteel", b=0.05, c=c), (0, 0, 0)))
    for h in handle(c): ob.append(place(h, (0, 0, 4.9)) if False else shift(h, 4.9))
    ob.append(cyl("cap", 0.5, 0.35, "chrome", at=(0, 0, 10.0), seg=24, b=0.1, c=c))
    if mud: ob.append(blob(c, W * 0.86, 1.5, seed=5))
    return tag(join(name, ob, c), name, wall="tool")


def shift(o, z):
    o.location.z += z * IN
    return o


def knife12(c, mud=True):
    W = 12.0
    ob = [prism("bl", [(-W / 2, 0), (W / 2, 0), (W / 2, 3.1), (-W / 2, 3.1)], 0.045, "bluesteel", b=0.012, seg=1, c=c)]
    ob.append(box("rail", (W + 0.02, 0.36, 0.95), "aluminum", at=(0, 0, 3.05), b=0.1, seg=3, c=c))
    for x in (-4.6, -1.6, 1.6, 4.6): ob.append(cyl("rv", 0.14, 0.44, "steel", at=(x, 0, 3.05), rot=(90, 0, 0), seg=12, b=0.05, c=c))
    ob.append(prism("nk", fillet([(-1.4, 3.3), (1.4, 3.3), (0.6, 4.6), (-0.6, 4.6)], 0.3, 4, True), 0.3, "darksteel", b=0.07, c=c))
    for h in handle(c, 4.6, 1.25, 0.95): ob.append(shift(h, 4.3))
    if mud: ob.append(blob(c, W * 0.8, 1.15, seed=9))
    return tag(join("knife-12", ob, c), "knife-12", wall="tool")


def blob(c, W, H, seed=1, T=0.55):
    """A bead of wet mud riding on the blade edge (front side, -Y)."""
    r = random.Random(seed); f1, f2, f3 = wob(seed, 0.18, 2.2), wob(seed + 1, 0.32, 1.3), wob(seed + 2, 0.12, 4)
    nx, nz = 40, 12
    V, F = [], []
    for i in range(nx + 1):
        x = -W / 2 + W * i / nx
        e = min(1, 4.5 * min(i / nx, 1 - i / nx))
        top = H * (0.55 + 0.45 * e) + f2(x) + f3(x)
        for k in range(nz + 1):
            a = k / nz
            z = 0.02 + top * a
            y = -0.03 - T * math.sin(math.pi * min(1, a * 0.92 + 0.08)) ** 0.7 * (0.35 + 0.65 * math.sqrt(max(e, 0))) * (1 + f1(x + 3 * a)) * (1 - 0.45 * a)
            if k == nz or i in (0, nx): y = -0.02
            V.append((x + 0.12 * math.sin(a * 5 + x), y, z))
    for i in range(nx):
        for k in range(nz):
            a = i * (nz + 1) + k
            F.append((a, a + nz + 1, a + nz + 2, a + 1))
    ob = mesh_obj("mud", V, F, "wetmud", c=c, smooth=180)
    if ob.data.polygons[nz * nx // 2].normal.y > 0: ob.data.flip_normals()
    return ob


# ───────────── mud pan ─────────────
def mudpan(c, mud=True):
    L, T, B, H, t = 14.0, 4.2, 2.9, 3.3, 0.06
    def R(l, w, z, r=0.35): return [(x, y, z) for x, y in rrect(l, w, r, 5)]
    rings = [R(L - 1.3 - 2 * t, B - 2 * t, t, 0.3), R(L - 2 * t, T - 2 * t, H, 0.3), R(L + 0.22, T + 0.22, H + 0.06, 0.42), R(L + 0.3, T + 0.3, H - 0.05, 0.46), R(L + 0.22, T + 0.22, H - 0.18, 0.42), R(L + 0.04, T + 0.04, H - 0.16, 0.36), R(L - 1.3, B, 0, 0.36)]
    ob = [loft("pan", rings, "steel", c=c, smooth=32)]
    for s in (-1, 1): ob.append(box("bar", (L - 0.1, 0.09, 0.8), "steel", at=(0, s * (T / 2 + 0.06), H - 0.52), b=0.03, c=c))
    if mud:
        nx, ny = 46, 18
        f, g = wob(3, 0.2, 1.1), wob(4, 0.16, 2.4)
        V, F = [], []
        for i in range(nx + 1):
            for k in range(ny + 1):
                u, v = i / nx * 2 - 1, k / ny * 2 - 1
                hh = 2.35 - 0.5 * u + f(u * 6 + v * 2) + g(v * 4 + u * 3) * 0.7 + 0.35 * math.exp(-((u + 0.45) ** 2 * 9 + v * v * 3)) - 0.25 * max(0, u) * math.cos(v * 5)
                hh = min(hh, 3.25)
                s = hh / H
                l2, w2 = (L - 1.3) / 2 * (1 - s) + L / 2 * s - 0.09, B / 2 * (1 - s) + T / 2 * s - 0.09
                if max(abs(u), abs(v)) > 0.999: hh -= 0.12
                V.append((u * l2, v * w2, hh))
        for i in range(nx):
            for k in range(ny):
                a = i * (ny + 1) + k; F.append((a, a + ny + 1, a + ny + 2, a + 1))
        ob.append(mesh_obj("m", V, F, "wetmud", c=c, smooth=180))
        ob.append(place(blob(c, 5.0, 1.0, seed=14, T=0.35), (2.2, -T / 2 - 0.06, H - 1.15), (0, 0, 0)))
    return tag(join("mud-pan", ob, c), "mud-pan", wall="tool")


# ───────────── tape ─────────────
def taperoll(c, tail=True):
    """Stands on its rim, axis along Y."""
    Ro, Ri, W = 3.3, 1.35, 2.0625
    n = 72
    V, F, UV, M = [], [], [], []
    for i in range(n):
        a = 2 * math.pi * i / n
        for r, y in ((Ro, -W / 2), (Ro, W / 2), (Ri, W / 2), (Ri, -W / 2)): V.append((r * math.cos(a), y, r * math.sin(a)))
    for i in range(n):
        j = (i + 1) % n
        for k in range(4):
            f = (i * 4 + k, i * 4 + (k + 1) % 4, j * 4 + (k + 1) % 4, j * 4 + k); F.append(f)
            if k in (1, 3): M.append(1); UV += [(V[q][0] / (2 * Ro) + 0.5, V[q][2] / (2 * Ro) + 0.5) for q in f]
            else: M.append(0 if k == 0 else 2); UV += [((i if q // 4 == i else i + 1) / n * 3, V[q][1] / 8) for q in f]
    o = mesh_obj("r", V, F, ["tape", "tapeside", "cardboard"], uv=UV, fmat=M, c=c, smooth=30); fix_normals(o)
    ob = [bevel(o, 0.04, 2, angle=60, harden=False)]
    ob.append(place(lathe("core", [(Ri, -W / 2 - .03), (Ri, W / 2 + .03), (Ri - .13, W / 2 + .03), (Ri - .13, -W / 2 - .03), (Ri, -W / 2 - .03)], "cardboard", seg=40, c=c), (0, 0, 0), (90, 0, 0)))
    if tail:
        P = []
        for k in range(26):
            u = k / 25; a = math.radians(70 - 60 * u) if u < 0.35 else 0
            P.append((Ro * math.cos(math.radians(100 - 78 * min(1, u / 0.4))) + max(0, u - 0.4) * 7.5, Ro * math.sin(math.radians(100 - 78 * min(1, u / 0.4))) + 0.02 - 4.2 * max(0, u - 0.4) + 6.4 * max(0, u - 0.62) ** 1.5))
        V, F = [], []
        for x, z in P:
            for y, l in ((-W / 2, 0), (0, 0.05), (W / 2, 0)): V.append((x, y, z + l))
        for i in range(len(P) - 1):
            for k in range(2): F.append((i * 3 + k, i * 3 + k + 1, i * 3 + k + 4, i * 3 + k + 3))
        ob.append(solidify(mesh_obj("tl", V, F, "tape", c=c, smooth=60), 0.025, 0))
    return tag(join("tape-roll", ob, c), "tape-roll", wall="tool")


# ───────────── screw gun ─────────────
def screwgun(c):
    """Nose toward +X, grip down. Origin at the middle of the grip."""
    X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
    zc = 3.7
    b = [(-4.0, .55, .6), (-3.9, .95, 1.0), (-3.6, 1.18, 1.24), (-2.2, 1.27, 1.33), (-0.6, 1.27, 1.33), (0.8, 1.2, 1.26), (1.7, 1.1, 1.14), (1.95, 1.02, 1.05)]
    ob = [subsurf(loft("body", [ring3((x, 0, zc), Y, Z, ry, rz, 2.6, 28) for x, ry, rz in b], "orange", c=c, smooth=60), 1)]
    r = [(-4.12, .5, .55), (-4.05, 1.0, 1.05), (-3.5, 1.25, 1.31), (-3.05, 1.29, 1.35), (-2.95, 1.2, 1.27)]
    ob.append(loft("rear", [ring3((x, 0, zc), Y, Z, ry, rz, 2.6, 28) for x, ry, rz in r], "blackplastic", c=c, smooth=40))
    for i in range(6):
        for s in (-1, 1): ob.append(box("vent", (0.09, 0.08, 0.95), "rubber", at=(-2.55 + i * 0.26, s * 1.262, zc + 0.1), b=0.02, seg=1, c=c))
    ob.append(place(lathe("gear", [(0.0, 0), (1.02, 0), (1.04, .1), (1.0, .9), (.92, 1.05), (.84, 1.1), (.84, 1.5), (.78, 1.58), (0, 1.58)], "darksteel", seg=40, c=c), (1.9, 0, zc), (0, 90, 0)))
    ob.append(place(lathe("dep", [(0, 0), (.86, 0), (.9, .06), (.9, .85), (.84, .93), (.6, 1.35), (.42, 2.0), (.38, 2.05), (.3, 2.05), (.3, 1.4), (0, 1.4)], "blackplastic", seg=36, c=c), (3.45, 0, zc), (0, 90, 0)))
    for i in range(18):
        a = 2 * math.pi * i / 18
        ob.append(place(box("kn", (0.62, 0.09, 0.07), "blackplastic", b=0.02, seg=1, c=c), (3.93, 0.915 * math.cos(a), zc + 0.915 * math.sin(a)), (math.degrees(a), 0, 0)))
    ob.append(cyl("ring", 0.4, 0.3, "chrome", at=(5.35, 0, zc), rot=(0, 90, 0), seg=28, b=0.05, c=c))
    ob.append(cyl("bit", 0.13, 1.3, "steel", at=(5.6, 0, zc), rot=(0, 90, 0), seg=6, b=0.02, c=c))
    # grip
    g = [(3.0, .62, 1.25, -.75), (2.3, .62, 1.02, -.78), (1.4, .6, .86, -.92), (.4, .62, .86, -1.12), (-.8, .63, .86, -1.36), (-1.9, .66, .92, -1.58), (-2.5, .82, 1.25, -1.62), (-2.85, .95, 1.6, -1.55)]
    ob.append(subsurf(loft("grip", [ring3((x, 0, z), Y, X, ry, rx, 2.5, 24) for z, ry, rx, x in g], "orange", c=c, smooth=60), 1))
    g2 = [(2.45, .4, .4, -1.5), (2.3, .66, .56, -1.44), (1.6, .69, .63, -1.44), (.4, .71, .66, -1.62), (-.9, .72, .66, -1.88), (-1.7, .72, .6, -2.04), (-1.85, .45, .4, -2.1)]
    ob.append(subsurf(loft("over", [ring3((x, 0, z), Y, X, ry, rx, 2.4, 20) for z, ry, rx, x in g2], "rubber", c=c, smooth=60), 1))
    tr = [(2.05, .3, .26, .12), (1.6, .36, .3, .1), (.9, .36, .28, -.04), (.45, .3, .2, -.2)]
    ob.append(subsurf(loft("trig", [ring3((x, 0, z), Y, X, ry, rx, 2.6, 16) for z, ry, rx, x in tr], "blackplastic", c=c, smooth=60), 1))
    ob.append(box("btn", (0.45, 1.5, 0.3), "blackplastic", at=(-0.55, 0, 2.62), b=0.1, seg=3, c=c))
    # battery
    ob.append(box("shoe", (4.1, 2.5, 0.55), "blackplastic", at=(-1.45, 0, -3.05), b=0.18, seg=3, c=c))
    ob.append(box("bat", (4.6, 2.75, 1.7), "blackplastic", at=(-1.45, 0, -4.12), b=0.36, seg=4, c=c))
    ob.append(box("stripe", (3.0, 2.8, 0.34), "orange", at=(-1.45, 0, -4.15), b=0.08, seg=2, c=c))
    ob.append(box("rel", (0.35, 1.0, 0.7), "orange", at=(0.86, 0, -3.72), b=0.1, seg=2, c=c))
    ob.append(sweep("clip", [(-1.2, -1.28, -2.95), (-0.6, -1.62, -3.0), (0.5, -1.72, -2.9), (1.2, -1.6, -2.4)], 0.5, "steel", seg=8, smooth_n=5, flat=(0.09, 0.5), up=(0, 0, 1), c=c))
    return tag(join("screw-gun", ob, c), "screw-gun", wall="tool")


# ───────────── utility knife, T-square, bucket ─────────────
def utilityknife(c):
    """Lies along X, blade toward +X."""
    Y, Z = (0, 1, 0), (0, 0, 1)
    p = [(-3.1, .2, .3, .1), (-3.0, .32, .5, .08), (-2.2, .38, .6, .02), (-0.8, .38, .56, .08), (0.6, .36, .55, .1), (1.6, .34, .5, .04), (2.3, .3, .4, -.04), (2.75, .2, .26, -.1)]
    ob = [subsurf(loft("b", [ring3((x, 0, z), Y, Z, ry, rz, 2.6, 24) for x, ry, rz, z in p], "orangepaint", c=c, smooth=60), 1)]
    q = [(-2.5, .395, .44, .02), (-1.4, .4, .43, .05), (0.2, .395, .42, .09), (1.1, .37, .36, .08)]
    ob.append(subsurf(loft("g", [ring3((x, 0, z), Y, Z, ry, rz, 2.4, 20) for x, ry, rz, z in q], "rubber", c=c, smooth=60), 1))
    ob.append(box("sl", (0.75, 0.42, 0.2), "blackplastic", at=(0.9, 0, 0.66), b=0.08, seg=2, c=c))
    for i in range(3): ob.append(box("sr", (0.07, 0.4, 0.07), "blackplastic", at=(0.72 + i * 0.18, 0, 0.78), b=0.02, seg=1, c=c))
    ob.append(place(prism("nose", [(1.9, -.36), (2.7, -.32), (2.95, -.1), (2.7, .22), (1.9, .36)], 0.36, "steel", b=0.06, c=c), (0, 0, -0.03)))
    ob.append(prism("bl", [(2.4, -.36), (3.62, -.36), (3.12, .3), (2.4, .3)], 0.035, "chrome", b=0.01, seg=1, c=c))
    return tag(join("utility-knife", ob, c), "utility-knife", wall="tool")


def tsquare(c):
    """Lies flat: blade along X (0 to 48), head along Y."""
    V = [(0, -1, 0), (48, -1, 0), (48, 1, 0), (0, 1, 0)]
    V = [(x, y, z) for z in (-0.045, 0.045) for x, y, _ in V]
    F = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    uv = [(V[i][0] / 48, V[i][1] / 2 + 0.5) for f in F for i in f]
    a = mesh_obj("bl", V, F, "ruler", uv=uv, c=c, smooth=None); bevel(a, 0.02, 1)
    ob = [a, box("hd", (1.7, 22, 0.2), "aluminum", at=(0.2, 0, 0.12), b=0.06, c=c), box("lip", (0.22, 22, 0.8), "aluminum", at=(-0.6, 0, -0.18), b=0.05, c=c)]
    for y in (-0.6, 0.6): ob.append(cyl("rv", 0.2, 0.12, "steel", at=(0.3, y, 0.25), seg=16, b=0.05, c=c))
    for s in (-1, 1): ob.append(box("cap", (1.95, 0.5, 0.42), "orange", at=(0.12, s * 11.0, 0.04), b=0.1, seg=2, c=c))
    return tag(join("t-square", ob, c), "t-square", wall="tool")


def bucket(c, mud=True):
    p = [(0, 0.25), (4.9, 0.25), (5.0, 0.0), (5.25, 0.0), (5.38, 0.14), (5.72, 10.9), (5.98, 11.0), (6.02, 11.2), (5.76, 11.34), (5.78, 12.0), (6.05, 12.1), (6.08, 12.3), (5.8, 12.44), (5.83, 13.5), (6.12, 13.62), (6.16, 14.3), (6.04, 14.46), (5.8, 14.46), (5.7, 14.3), (5.66, 13.0), (5.3, 0.6), (0, 0.5)]
    ob = [lathe("b", p, "bucket", seg=72, c=c, smooth=28)]
    n = 60
    V, F, UV = [], [], []
    for i in range(n + 1):
        a = -math.pi / 2 - math.pi * 1.0 + 2 * math.pi * 1.0 * i / n
        for z in (1.6, 10.2):
            r = 5.38 + (5.72 - 5.38) * (z - 0.14) / 10.76 + 0.012
            V.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(n):
        F.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)); UV += [(i / n + .25, 0), ((i + 1) / n + .25, 0), ((i + 1) / n + .25, 1), (i / n + .25, 1)]
    ob.append(mesh_obj("lb", V, F, "label", uv=UV, c=c, smooth=180))
    H = []
    for i in range(25):
        a = math.pi * i / 24
        H.append((6.35 * math.cos(a), -5.6 * math.sin(a) * 0.92 - 0.2, 12.9 - 4.6 * math.sin(a)))
    ob.append(sweep("wire", H, 0.075, "steel", seg=8, c=c))
    ob.append(sweep("grip", H[10:15], 0.36, "blackplastic", seg=14, c=c))
    for s in (-1, 1): ob.append(cyl("ear", 0.55, 0.45, "bucket", at=(s * 6.2, 0, 12.9), rot=(0, 90, 0), seg=20, b=0.1, c=c))
    if mud:
        nr, ns = 16, 64
        f = wob(7, 0.22, 2)
        V, F = [(0, 0, 12.2)], []
        for i in range(1, nr + 1):
            r = 5.62 * i / nr
            for k in range(ns):
                a = 2 * math.pi * k / ns
                sp = 0.3 * math.sin(r * 2.1 - a * 1 + 0.5) * (1 - (i / nr) ** 6)
                V.append((r * math.cos(a), r * math.sin(a), 11.9 + sp + 0.25 * f(a + r) + 0.55 * math.exp(-((r - 1.4) ** 2 + (a - 2) ** 2 * 0.6))))
        for k in range(ns): F.append((0, 1 + k, 1 + (k + 1) % ns))
        for i in range(nr - 1):
            for k in range(ns):
                a, b = 1 + i * ns + k, 1 + i * ns + (k + 1) % ns; F.append((a, a + ns, b + ns, b))
        ob.append(mesh_obj("m", V, F, "wetmud", c=c, smooth=180))
    return tag(join("bucket", ob, c), "bucket", wall="tool")


# ───────────── work boot ─────────────
def boot(c, side=1):
    """Six-inch work boot, toe toward -Y, 12 in long, sole on z=0."""
    X = (1, 0, 0)
    # each slice: front/top point (y, z), bottom/back point (y, z), half width, squareness
    S = [((-6.98, 2.35), (-6.98, 1.6), .5, 2.0), ((-6.86, 2.95), (-6.8, 1.15), 1.12, 2.2), ((-6.35, 3.38), (-6.2, .98), 1.6, 2.4), ((-5.45, 3.68), (-5.2, .95), 1.9, 2.5),
         ((-4.4, 3.88), (-3.9, .95), 2.0, 2.5), ((-3.55, 4.18), (-2.4, .95), 1.96, 2.45), ((-2.75, 4.68), (-.7, .95), 1.84, 2.4), ((-2.05, 5.24), (1.0, .95), 1.7, 2.35),
         ((-1.5, 5.85), (2.7, .98), 1.64, 2.3), ((-1.15, 6.45), (3.95, 1.5), 1.62, 2.25), ((-.98, 7.05), (4.32, 2.8), 1.6, 2.2), ((-.92, 7.65), (4.2, 4.4), 1.6, 2.2),
         ((-.9, 8.25), (4.02, 6.0), 1.66, 2.2), ((-.92, 8.85), (4.05, 7.4), 1.76, 2.25), ((-.95, 9.4), (4.15, 8.7), 1.86, 2.3), ((-1.0, 9.95), (4.25, 9.75), 1.94, 2.3)]
    def rg(s, g=0.0):
        (py, pz), (qy, qz), w, n = s
        y, z, h = (py + qy) / 2, (pz + qz) / 2, math.dist((py, pz), (qy, qz)) / 2
        u = (0, py - qy, pz - qz)
        off = 0.14 * side * math.exp(-((y + 4.6) / 2.2) ** 2)
        R = ring3((off, y, z), X, u, w + g, h + g, n, 40)
        return [(a, b_, max(d, 0.95)) for a, b_, d in R]
    up = loft("upper", [rg(s) for s in S], "leather", c=c, smooth=70, caps=True, tile=(5, 5)); subsurf(up, 2)
    ob = [up]
    # toe cap seam, vamp seam, collar
    def seam(s, g, m="leatherdark", r=0.045):
        R = rg(s, g); R = [p for p in R if p[2] > 1.15]
        k = max(range(len(R)), key=lambda i: math.dist(R[i], R[i - 1])); R = R[k:] + R[:k]
        return sweep("sm", R, r, m, seg=6, c=c)
    mx = lambda p, q, t: tuple(i + (j - i) * t for i, j in zip(p, q))
    lerp = lambda a, b_, t: (mx(a[0], b_[0], t), mx(a[1], b_[1], t), a[2] + (b_[2] - a[2]) * t, a[3] + (b_[3] - a[3]) * t)
    s1 = lerp(S[4], S[5], 0.3)
    ob += [seam(s1, 0.05, r=0.07), seam(lerp(S[4], S[5], 0.45), 0.035, "lace", 0.026), seam(lerp(S[4], S[5], 0.58), 0.03, "lace", 0.026)]
    col = [rg(S[-3], 0.0), rg(S[-2], 0.10), rg(lerp(S[-2], S[-1], .5), 0.17), rg(S[-1], 0.12), rg(S[-1], -0.12), rg(S[-1], -0.35), rg(S[-2], -0.45), rg(S[-3], -0.45)]
    col[4] = [(a, b_, d + 0.16) for a, b_, d in col[4]]; col[5] = [(a, b_, d + 0.02) for a, b_, d in col[5]]
    k = loft("collar", col, "leatherdark", caps=True, c=c, smooth=70, tile=(4, 4)); subsurf(k, 1); ob.append(k)
    # sole: outline, welt, lugs, heel
    def outline(g=0.0):
        P = [(0.0, -7.25), (1.25, -6.95), (1.95, -6.0), (2.18, -4.7), (2.1, -3.2), (1.72, -1.4), (1.6, 0.4), (1.78, 2.2), (1.66, 3.7), (0.95, 4.55), (0, 4.7), (-0.95, 4.55), (-1.66, 3.7), (-1.78, 2.2), (-1.56, 0.4), (-1.6, -1.4), (-1.92, -3.2), (-2.02, -4.7), (-1.85, -6.0), (-1.2, -6.95)]
        Q = catmull([(x * side, y, 0) for x, y in P], 4, True)
        out = []
        for i, p in enumerate(Q):
            t = (Q[(i + 1) % len(Q)] - Q[i - 1]).normalized(); nrm = Vector((t.y, -t.x, 0)) * side
            q = p + nrm * g; out.append((q.x, q.y))
        return out
    lv = lambda g, z: [(x, y, z + 0.16 * max(0, (-y - 5.6) / 1.6) ** 2 * 1.0) for x, y in outline(g)]
    ob.append(loft("mid", [lv(-0.02, 0.62), lv(0.1, 0.68), lv(0.14, 0.95), lv(0.14, 1.12), lv(0.06, 1.18), lv(-0.35, 1.2)], "sole", c=c, smooth=40, caps=True))
    ob.append(loft("welt", [lv(0.05, 1.14), lv(0.2, 1.16), lv(0.2, 1.3), lv(0.0, 1.34), lv(-0.4, 1.34)], "leatherdark", c=c, smooth=40, caps=True))
    O = outline(0.08)
    for i in range(0, len(O), 1):
        a, b_ = O[i], O[(i + 1) % len(O)]
        for t in (0.0, 0.5):
            m = (a[0] + (b_[0] - a[0]) * (t + .15), a[1] + (b_[1] - a[1]) * (t + .15)); e = (a[0] + (b_[0] - a[0]) * (t + .42), a[1] + (b_[1] - a[1]) * (t + .42))
            zz = 1.35 + 0.16 * max(0, (-m[1] - 5.6) / 1.6) ** 2
            ob.append(sweep("st", [(m[0], m[1], zz), (e[0], e[1], zz)], 0.035, "lace", seg=5, c=c))
    def clip(xs, ys):  # lugs under the outline
        return max(abs(x) for x, y in outline(-0.05) if abs(y - ys) < 0.6)
    for y in [-6.3 + 0.72 * i for i in range(7)] + [1.25, 2.0, 2.75, 3.5]:
        try: w = clip(0, y)
        except ValueError: continue
        lift = 0.16 * max(0, (-y - 5.6) / 1.6) ** 2
        for s in (-1, 1): ob.append(place(box("lug", (w * 0.8, 0.42, 0.62), "sole", b=0.06, seg=1, c=c), (s * w * 0.56, y, 0.33 + lift), (0, 0, s * 14)))
        ob.append(box("lug", (w * 0.4, 0.36, 0.55), "sole", at=(0, y + 0.3, 0.38 + lift), b=0.06, seg=1, c=c))
    # tongue, eyelets, laces
    path = [(-2.95, 4.52), (-2.4, 4.94), (-1.9, 5.38), (-1.5, 5.86), (-1.2, 6.42), (-1.02, 7.02), (-.95, 7.66), (-.93, 8.32)]
    nr = lambda i: (lambda t: Vector((0, -t.y, t.x)).normalized())(Vector((path[min(i + 1, len(path) - 1)][0] - path[max(i - 1, 0)][0], path[min(i + 1, len(path) - 1)][1] - path[max(i - 1, 0)][1])))
    tg = []
    for i, (y, z) in enumerate([(-3.5, 4.18)] + path + [(-1.0, 9.6), (-1.2, 10.7)]):
        w = 0.6 + 0.06 * i
        n_ = nr(min(max(i - 1, 0), len(path) - 1))
        tg.append(ring3((0, y + n_.y * 0.02, z + n_.z * 0.02), X, tuple(n_), w, 0.12 if i < 9 else 0.17, 3, 20))
    o = loft("tongue", tg, "leatherdark", c=c, smooth=70, tile=(4, 4)); subsurf(o, 1); ob.append(o)
    ey = []
    for i, (y, z) in enumerate(path):
        n_ = nr(i); w = 0.84 + 0.04 * i
        L, R = Vector((-w, y, z)) - n_ * 0.12, Vector((w, y, z)) - n_ * 0.12
        ey.append((L, R, n_))
        for p, s in ((L, -1), (R, 1)):
            e = lathe("ey", [(0.07, 0.0), (0.09, 0.05), (0.15, 0.05), (0.18, 0.0), (0.17, -0.06)], "copper", seg=16, c=c)
            q = (n_ + Vector((s * 0.35, 0, 0))).normalized()
            e.rotation_euler = q.to_track_quat("Z", "Y").to_euler(); e.location = (p + q * 0.07) * IN
            ob.append(e)
    for i in range(len(ey) - 1):
        (L0, R0, n0), (L1, R1, n1) = ey[i], ey[i + 1]
        for a, b_, h in ((L0, R1, 0.26), (R0, L1, 0.33)):
            m = (a + b_) / 2 + (n0 + n1).normalized() * h
            ob.append(sweep("lace", [a + n0 * 0.08, a.lerp(m, 0.55) + n0 * 0.12, m, b_.lerp(m, 0.55) + n1 * 0.12, b_ + n1 * 0.08], 0.085, "lace", seg=8, smooth_n=4, c=c))
    L, R, n_ = ey[-1]
    k0 = (L + R) / 2 + n_ * 0.34
    ob.append(sweep("bow", [L + n_ * .08, L.lerp(k0, .6) + n_ * .06, k0, R.lerp(k0, .6) + n_ * .06, R + n_ * .08], 0.09, "lace", seg=8, smooth_n=4, c=c))
    for s in (-1, 1):
        ob.append(sweep("bow", [k0, k0 + Vector((s * .7, -.25, .42)), k0 + Vector((s * 1.55, -.2, .1)), k0 + Vector((s * 1.35, -.12, -.5)), k0 + Vector((s * .5, -.18, -.22)), k0], 0.085, "lace", seg=8, smooth_n=6, c=c))
        ob.append(sweep("bow", [k0, k0 + Vector((s * .35, -.24, -.55)), k0 + Vector((s * .62, -.2, -1.35)), k0 + Vector((s * .5, -.32, -2.1))], 0.08, "lace", seg=8, smooth_n=6, c=c))
    ob.append(sweep("k", [k0 + Vector((-.16, 0, 0)), k0 + Vector((.16, 0, 0))], 0.17, "lace", seg=10, c=c))
    ob.append(sweep("pull", [(-.32, 4.3, 8.9), (-.32, 4.62, 10.2), (0, 4.66, 10.75), (.32, 4.62, 10.2), (.32, 4.3, 8.9)], 0.1, "leatherdark", seg=8, smooth_n=5, flat=(0.42, 0.09), c=c))
    return tag(join("boot", ob, c), "boot", wall="tool")


# ───────────── drywall lift ─────────────
def drywall_lift(c, h=62.0):
    M, S, K = "orangepaint", "steel", "blackplastic"
    ob = [box("m1", (2.2, 2.2, 40), M, at=(0, 0, 27), b=0.18, seg=3, c=c), box("m2", (1.7, 1.7, h - 22), S, at=(0, 0, (h + 22) / 2 + 1), b=0.12, c=c)]
    ob.append(box("cl", (2.9, 2.9, 1.6), K, at=(0, 0, 46.6), b=0.2, seg=2, c=c))
    for a in (90, 210, 330):
        r = math.radians(a); ca, sa = math.cos(r), math.sin(r)
        ob.append(place(box("leg", (24, 1.7, 1.7), M, b=0.16, seg=3, c=c), (ca * 12.5, sa * 12.5, 6.2), (0, 0, a)))
        ob.append(sweep("br", [(ca * 1.2, sa * 1.2, 18), (ca * 15, sa * 15, 6.9)], 0.42, M, seg=12, c=c))
        x, y = ca * 23.4, sa * 23.4
        ob.append(cyl("sw", 0.85, 0.5, S, at=(x, y, 5.2), seg=20, c=c))
        ob.append(place(cyl("wh", 2.1, 1.05, "rubber", seg=36, b=0.28, c=c), (x - ca * 0.6, y - sa * 0.6, 2.1), (90, 0, a + 35)))
        ob.append(place(cyl("hb", 0.9, 1.15, "chrome", seg=20, b=0.08, c=c), (x - ca * 0.6, y - sa * 0.6, 2.1), (90, 0, a + 35)))
        for s in (-1, 1): ob.append(place(box("fk", (1.3, 0.14, 2.9), S, b=0.04, c=c), (x - ca * 0.6 + s * 0.68 * math.cos(r + 2.18), y - sa * 0.6 + s * 0.68 * math.sin(r + 2.18), 3.6), (0, 0, a + 35)))
    # winch
    ob.append(cyl("dr", 1.9, 2.0, S, at=(0, -2.4, 34), rot=(90, 0, 0), seg=36, b=0.1, c=c))
    for y in (-1.45, -3.4): ob.append(cyl("dr", 2.7, 0.16, S, at=(0, y, 34), rot=(90, 0, 0), seg=40, b=0.04, c=c))
    R = [(7.2 * math.cos(2 * math.pi * i / 40), -4.4, 34 + 7.2 * math.sin(2 * math.pi * i / 40)) for i in range(41)]
    ob.append(sweep("whl", R, 0.38, M, seg=12, c=c))
    for i in range(3):
        a = 2 * math.pi * i / 3 + .4
        ob.append(sweep("sp", [(0, -4.1, 34), (7.1 * math.cos(a), -4.4, 34 + 7.1 * math.sin(a))], 0.26, M, seg=10, c=c))
    ob.append(cyl("hub", 0.9, 1.5, K, at=(0, -4.1, 34), rot=(90, 0, 0), seg=20, b=0.12, c=c))
    ob.append(cyl("hn", 0.5, 3.2, K, at=(7.2 * math.cos(.4), -6.2, 34 + 7.2 * math.sin(.4)), rot=(90, 0, 0), seg=16, b=0.14, c=c))
    ob.append(sweep("cab", [(1.0, -2.0, 35.6), (1.0, -0.98, 48), (1.0, -0.95, h - 1)], 0.07, S, seg=6, c=c))
    # cradle
    ob.append(box("hdh", (3.4, 3.4, 2.4), K, at=(0, 0, h + 1.6), b=0.2, seg=2, c=c))
    ob.append(box("arm", (44, 1.5, 1.5), M, at=(0, 0, h + 3.4), b=0.14, seg=3, c=c))
    for x in (-19, 19):
        ob.append(box("x", (1.5, 30, 1.5), M, at=(x, 0, h + 4.9), b=0.14, seg=3, c=c))
        for y in (-14.2, 14.2): ob.append(box("pad", (1.9, 2.6, 0.5), "rubber", at=(x, y, h + 5.85), b=0.1, c=c))
        ob.append(sweep("hk", [(x, -14.8, h + 4.9), (x, -16.4, h + 5.0), (x, -16.9, h + 5.6), (x, -16.8, h + 6.9)], 0.24, S, seg=10, smooth_n=5, c=c))
    return tag(join("drywall-lift", ob, c), "drywall-lift", wall="tool")
