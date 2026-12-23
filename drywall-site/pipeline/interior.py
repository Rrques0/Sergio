"""One room, photographed from the same spot in ten states: the before and after pictures.
   python pipeline/interior.py <state> [preview]     renders one or more states
   python pipeline/interior.py web                   copies the finished pictures to public/img/rooms"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from studio import *
import walls as W

L, D, H = 156, 190, 96                       # width, depth, height
WINS = [(-43, -13, 30, 82), (9, 39, 30, 82)]    # two double-hung windows in the back wall
SHOTS = os.path.join(HERE, "out", "stills"); os.makedirs(SHOTS, exist_ok=True)
DOOR = (38, 70)                              # in the right wall, measured from the back corner
AFTER = {"smooth", "knockdown", "orange-peel"}


def wallmat(name, strength=1.0, rough=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    def im(k, data):
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.join(W.DIR, f"{name}_{k}.png")); t.image.colorspace_settings.name = "Non-Color" if data else "sRGB"
        t.interpolation = "Cubic"; return t
    nt.links.new(im("col", False).outputs[0], b.inputs["Base Color"])
    n = nt.nodes.new("ShaderNodeNormalMap"); n.inputs[0].default_value = strength
    nt.links.new(im("nrm", True).outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], b.inputs["Normal"])
    if rough is None: nt.links.new(im("rgh", True).outputs[0], b.inputs["Roughness"])
    else: b.inputs["Roughness"].default_value = rough
    return m


def plain(name, color, rough=0.4, metal=0, emit=0, coat=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = lin(color); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if coat: b.inputs["Coat Weight"].default_value = coat
    if emit: b.inputs["Emission Color"].default_value = lin(color); b.inputs["Emission Strength"].default_value = emit
    return m


def panel(name, w, h, mat, holes=(), polys=(), thick=0.5, core=None):
    """Flat wall face in XZ looking toward -Y, with square and ragged cut-outs. UVs cover the whole wall once."""
    from mathutils.geometry import delaunay_2d_cdt
    pts, edges = [], []
    def loop(p):
        i = len(pts); pts.extend(Vector(q) for q in p); edges.extend((i + k, i + (k + 1) % len(p)) for k in range(len(p)))
    loop([(0, 0), (w, 0), (w, h), (0, h)])
    for a, b_, c_, d in holes: loop([(a, c_), (b_, c_), (b_, d), (a, d)])
    for p in polys: loop(p)
    V, E, F, *_ = delaunay_2d_cdt(pts, edges, [], 0, 1e-5)
    def inpoly(q, p):
        r = False
        for (x1, y1), (x2, y2) in zip(p, p[1:] + p[:1]):
            if (y1 > q[1]) != (y2 > q[1]) and q[0] < (x2 - x1) * (q[1] - y1) / (y2 - y1) + x1: r = not r
        return r
    keep = []
    for f in F:
        c_ = sum((V[i] for i in f), Vector((0, 0))) / len(f)
        if any(a < c_.x < b_ and lo < c_.y < hi for a, b_, lo, hi in holes) or any(inpoly(c_, p) for p in polys): continue
        keep.append(f)
    VV = [(v.x, 0, v.y) for v in V]
    uv = [(V[i].x / w, V[i].y / h) for f in keep for i in f]
    o = mesh_obj(name, VV, keep, mat, uv=uv, smooth=None); 
    bm = bmesh.new(); bm.from_mesh(o.data)
    for f in bm.faces:
        if f.normal.y > 0: f.normal_flip()
    bm.to_mesh(o.data); bm.free()
    return o


def at_wall(o, wall):
    return place(o, {"back": (-L / 2, D, 0), "left": (-L / 2, 0, 0), "right": (L / 2, D, 0)}[wall], {"back": (0, 0, 0), "left": (0, 0, 90), "right": (0, 0, -90)}[wall])


def base_run(length, wall, mat, gaps=()):
    prof = [(0, 0), (0.62, 0), (0.62, 3.9), (0.5, 4.15), (0.42, 4.5), (0.3, 4.75), (0.18, 5.25), (0, 5.25)]
    segs, x = [], 0
    for a, b_ in sorted(gaps): segs.append((x, a)); x = b_
    segs.append((x, length))
    for a, b_ in segs:
        if b_ - a < 0.5: continue
        V = [(xx, -d, z) for xx in (a, b_) for d, z in prof]; n = len(prof)
        F = [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
        o = mesh_obj("base", V, F, mat, smooth=40); fix_normals(o); at_wall(o, wall)


def window(x0, x1, z0, z1, white, wall="back", sash=True, trim=True):
    obs = []
    b_ = lambda s, at, bv=0.06: obs.append(box("w", s, white, at=at, b=bv, seg=2))
    cx, cz, w, h = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    if trim:
        b_((3.5, 0.75, h + 4), (x0 - 1.6, -0.37, cz + 1.6)); b_((3.5, 0.75, h + 4), (x1 + 1.6, -0.37, cz + 1.6))
        b_((w + 7.2, 0.8, 3.9), (cx, -0.4, z1 + 2.1)); b_((w + 8.4, 1.3, 0.7), (cx, -0.6, z1 + 4.3))
        b_((w + 9, 2.4, 0.9), (cx, -0.9, z0 - 0.35), 0.14); b_((w + 6.6, 0.7, 3.2), (cx, -0.35, z0 - 2.4))
    for s in (-1, 1): b_((0.7, 4.6, h), (cx + s * (w / 2 - 0.35), 2.2, cz))
    b_((w - 1.38, 4.5, 0.7), (cx, 2.2, z1 - 0.35)); b_((w - 1.38, 4.5, 0.7), (cx, 2.2, z0 + 0.35))
    if sash:
        for lo, hi, y in ((z0 + 0.6, cz + 0.7, 2.2), (cz - 0.7, z1 - 0.6, 3.4)):
            ww = w - 1.4; m = (lo + hi) / 2
            for s in (-1, 1): b_((1.7, 1.1, hi - lo), (cx + s * (ww / 2 - 0.85), y, m))
            b_((ww - 3.38, 1.04, 1.8), (cx, y, hi - 0.9)); b_((ww - 3.38, 1.04, 2.2 if lo < z0 + 1 else 1.6), (cx, y, lo + 1.12))
        obs.append(box("k", (2.2, 0.5, 0.5), white, at=(cx, 1.4, cz + 1.0), b=0.1))
    o = join("window", obs); return at_wall(place(o, (L / 2, 0, 0)), wall) if False else place(o, (0, D, 0))


def door(y0, y1, white, metal):
    """Closed two-panel door in the right wall. y measured from the back corner."""
    obs = []; h = 80
    b_ = lambda s, at, bv=0.06, m=white: obs.append(box("d", s, m, at=at, b=bv, seg=2))
    b_((3.5, 0.75, h + 1), (y0 - 1.75, -0.37, h / 2)); b_((3.5, 0.75, h + 1), (y1 + 1.75, -0.37, h / 2)); b_((y1 - y0 + 8.6, 0.85, 4), (( y0 + y1) / 2, -0.42, h + 2)); b_((y1 - y0 + 9.8, 1.3, 0.7), ((y0 + y1) / 2, -0.6, h + 4.3))
    c_ = (y0 + y1) / 2; w = y1 - y0
    b_((w, 1.4, h), (c_, 1.0, h / 2), 0.05)
    for lo, hi in ((9, 34), (40, 74)):
        for s in (-1, 1): b_((1.0, 0.5, hi - lo), (c_ + s * (w / 2 - 5.2), 0.26, (lo + hi) / 2), 0.18)
        for z in (lo, hi): b_((w - 9.4, 0.5, 1.0), (c_, 0.26, z), 0.18)
        b_((w - 14, 0.4, hi - lo - 5), (c_, 0.36, (lo + hi) / 2), 0.16)
    for y in (y0 - 0.45, y1 + 0.45): b_((0.9, 5.2, h), (y, 2.6, h / 2), 0.03)
    k = lathe("knob", [(0, -0.1), (1.25, -0.1), (1.25, 0.1), (0.55, 0.25), (0.45, 1.2), (0.95, 1.5), (1.1, 1.95), (0.9, 2.35), (0, 2.45)], metal, seg=32)
    place(k, (y0 + 3.4, 0.3, 37), (90, 0, 0)); obs.append(k)
    return at_wall(join("door", obs), "right")


def outlet_at(x, z, wall, white):
    obs = [box("p", (2.75, 0.2, 4.5), white, at=(x, -0.1, z), b=0.07)]
    for dz in (-0.8, 0.8):
        obs.append(box("f", (1.35, 0.12, 1.1), white, at=(x, -0.2, z + dz), b=0.05))
        for dx in (-0.22, 0.22): obs.append(box("s", (0.09, 0.05, 0.34), "rubber", at=(x + dx, -0.25, z + dz + 0.1), b=0))
    return at_wall(join("outlet", obs), wall)


def dome(white, on):
    m = plain("glass-dome", "#fff4e4", 0.35, emit=2.6 if on else 0.0)
    place(lathe("dome", [(0, 0), (3, 0.15), (5, 0.7), (6.2, 1.6), (6.6, 2.6), (6.6, 3.0)], m, seg=48), (4, 104, H - 3.6))
    place(lathe("rim", [(6.7, 0), (7.1, 0.1), (7.2, 0.7), (6.9, 1.3), (6.2, 1.5)], white, seg=48), (4, 104, H - 1.5))


def ragged(cx, cz, rx, rz, seed, n=46):
    r = random.Random(seed); ph = [(r.uniform(0, 6.28), r.uniform(0.02, 0.09), k) for k in (2, 3, 5, 7, 11, 17)]
    out = []
    for i in range(n):
        a = 2 * math.pi * i / n; k = 1 + sum(am * math.sin(f * a + p) for p, am, f in ph) + r.uniform(-0.06, 0.06)
        out.append((cx + rx * k * math.cos(a), cz + rz * k * math.sin(a)))
    return out


def hole_rim(poly, wall, seed):
    """Broken gypsum edge and torn paper around a hole."""
    r = random.Random(seed); n = len(poly); cx = sum(p[0] for p in poly) / n; cz = sum(p[1] for p in poly) / n
    V, F = [], []
    rings = [(0.0, 1.0), (0.06, 1.0), (0.25, 0.965), (0.5, 1.03), (0.52, 1.12)]
    for y, k in rings:
        for x, z in poly:
            j = 1 + (r.uniform(-0.03, 0.03) if y else 0); V.append((cx + (x - cx) * k * j, y, cz + (z - cz) * k * j))
    for a in range(len(rings) - 1):
        for i in range(n): F.append((a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i))
    o = mesh_obj("rim", V, F, "core", smooth=20); at_wall(o, wall)
    for _ in range(9):                                   # paper flaps
        i = r.randrange(n); w_ = r.randrange(2, 5); x = [poly[(i + k) % n] for k in range(w_ + 1)]
        ln = r.uniform(0.5, 1.6); curl = r.uniform(0.4, 1.5); V = []
        for s in range(5):
            t = s / 4; inn = 1 - 0.5 * ln * t / max(1.5, math.dist(poly[i], (cx, cz)))
            for q, (px, pz) in enumerate(x):
                e = 1 - 0.7 * t * abs(2 * q / w_ - 1); V.append((cx + (px - cx) * inn * (1 if e > 0.2 else 0.98), -curl * t * t * e, cz + (pz - cz) * inn - 0.25 * t))
        F = [(s * (w_ + 1) + q, s * (w_ + 1) + q + 1, (s + 1) * (w_ + 1) + q + 1, (s + 1) * (w_ + 1) + q) for s in range(4) for q in range(w_)]
        at_wall(mesh_obj("flap", V, F, "tape", smooth=60), wall)


def hall():
    """A strip of hallway behind the doorway in the right wall, with cased jambs."""
    x0, x1, y0, y1 = L / 2 + 4.6, L / 2 + 46, D - DOOR[1] - 60, D
    w = plain("hall", "#d3cdc0", 0.8)
    mesh_obj("hf", [(L / 2, y0, 0.0), (x1, y0, 0.0), (x1, y1, 0.0), (L / 2, y1, 0.0)], [(0, 1, 2, 3)], "ply", smooth=None)
    mesh_obj("hw", [(x1, y0, 0), (x1, y1, 0), (x1, y1, H), (x1, y0, H)], [(0, 1, 2, 3)], w, smooth=None)
    mesh_obj("he", [(x0, y1, 0), (x1, y1, 0), (x1, y1, H), (x0, y1, H)], [(0, 1, 2, 3)], w, smooth=None)
    mesh_obj("hs", [(x0, y0, 0), (x1, y0, 0), (x1, y0, H), (x0, y0, H)], [(0, 1, 2, 3)], w, smooth=None)
    mesh_obj("hc", [(x0, y0, H), (x1, y0, H), (x1, y1, H), (x0, y1, H)], [(3, 2, 1, 0)], w, smooth=None)
    a, b_ = D - DOOR[1], D - DOOR[0]; prime = plain("jamb", "#e9e6df", 0.5)
    for y in (a, b_): box("jamb", (4.6, 1.5, 80), prime, at=(L / 2 + 2.3, y + (-0.7 if y == a else 0.7), 40), b=0.05)
    box("head", (4.6, b_ - a + 3, 1.5), prime, at=(L / 2 + 2.3, (a + b_) / 2, 80.7), b=0.05)
    light("AREA", ((x0 + x1) / 2, y0 + 30, H - 4), ((x0 + x1) / 2, y0 + 50, 0), 9, "#fff2df", 24)


def crumbs(cx, cy, n, seed, spread=16):
    r = random.Random(seed)
    for i in range(n):
        a, d = r.uniform(0, 6.28), abs(r.gauss(0, 0.5)) * spread; s = r.uniform(0.15, 1.3) * (1 if i % 5 else 1.9)
        o = box("crumb", (s, s * r.uniform(0.5, 1), min(0.5, s * 0.5)), "core" if i % 3 else "paper", at=(0, 0, 0), b=s * 0.12, seg=1)
        place(o, (cx + d * math.cos(a), cy + d * math.sin(a) * 0.6, 0.22), (r.uniform(-14, 14), r.uniform(-14, 14), r.uniform(0, 360)))


def frame_wall(length, wall, height=H, holes=(), batts=False, seed=0, sp=16, back=0.0):
    """Studs and plates standing 0.5 in behind the finished face."""
    def add(o, x, y, z, rot): place(o, (0, 0, 0), (0, 0, 0)); o.data.transform(Matrix.Translation(Vector((x, y, z)) * IN) @ Matrix.Rotation(math.radians(rot[1]), 4, "Y") @ Matrix.Rotation(math.radians(rot[0]), 4, "X")); at_wall(o, wall)
    y = 0.5 + 1.75
    for z in (0.75, height - 0.75, height - 2.25): add(lumber("plate", length, var=seed + int(z) % 4), length / 2, y, z, (0, 0))
    xs = [0.75 + i * sp for i in range(int(length // sp) + 1)] + [length - 0.75]
    kings = [h[0] - k for h in holes for k in (0.75, 2.25)] + [h[1] + k for h in holes for k in (0.75, 2.25)]
    for i, x in enumerate(xs):
        if any(abs(x - k) < 1.6 for k in kings): continue                                     # already framed there
        for lo, hi in _split(x, holes, height):
            add(lumber("stud", hi - lo, var=(i * 3 + seed) % 6, u0=(i * 0.17) % 1, flip=i % 2 == 0), x, y, (lo + hi) / 2, (0, -90))
    for a, b_, lo, hi in holes:
        for x in (a - 0.75, b_ + 0.75, a - 2.25, b_ + 2.25): add(lumber("king", height - 4.5, var=int(abs(x)) % 6), x, y, height / 2 - 0.75, (0, -90))
        for zz in (lo - 0.75, hi + 0.75, hi + 2.25): add(lumber("sill", b_ - a + 3, var=2), (a + b_) / 2, y, zz, (0, 0))
    if batts:
        for i in range(len(xs) - 1):
            a, b_ = xs[i] + 0.8, xs[i + 1] - 0.8
            if b_ - a < 5: continue
            for h in holes:                                                                   # stop at the window framing
                if a < h[1] + 3 and b_ > h[0] - 3: a, b_ = (h[1] + 3.1, b_) if (a + b_) / 2 > (h[0] + h[1]) / 2 else (a, h[0] - 3.1)
            if b_ - a < 1.5: continue
            fr = lambda x, z, u, v: -0.7 - back - 0.55 * math.exp(-min(u, 1 - u) * (b_ - a) / 1.1) - 0.12 * math.sin(z * 0.5 + i) * min(1, min(u, 1 - u) * 6)
            at_wall(layer("batt", "kraft", a, b_, 1.7, height - 3, fr, lambda x, z, u, v: -3.6, nx=8, nz=36, seed=i + 5, smooth=60), wall)


def _split(x, holes, height):
    seg = [(1.5, height - 3)]
    for a, b_, lo, hi in holes:
        if a - 3 < x < b_ + 3: seg = [(1.5, lo - 1.5), (hi + 3, height - 3)]
    return [s for s in seg if s[1] - s[0] > 2]


def seams(length, wall, stage=3, holes=()):
    """Tape and mud over a hung wall: one long joint at 48 in, butt joints, screw spots, corners."""
    t = 0.05
    def strip(x0, x1, z0, z1, seed, mat="mud"):
        ew = wob(seed, 0.35, 0.5)
        at_wall(layer("mud", mat, x0, x1, z0, z1, lambda x, z, u, v: 0.004 + t * (1 - abs(2 * v - 1) ** 3) * (1 - abs(2 * u - 1) ** 9), lambda x, z, u, v: 0.0, nx=34, nz=8, seed=seed, end_wob=ew, edge_wob=wob(seed + 3, 0.35, 0.22)), wall)
    def clear(x0, x1, z0, z1): return not any(x1 > h[0] and x0 < h[1] and z1 > h[2] and z0 < h[3] for h in holes)
    xs = [0]
    for h in sorted(holes): xs += [h[0], h[1]]
    xs.append(length)
    for i in range(0, len(xs) - 1, 2): strip(xs[i], xs[i + 1], 43, 53, 60 + i)
    for k, x in enumerate((length * 0.31, length * 0.73)):
        z0, z1 = (48, H) if k % 2 else (0, 48)
        if clear(x - 6, x + 6, z0, z1):
            o = layer("mud", "mud", 0, z1 - z0, -6, 6, lambda a, b_, u, v: 0.004 + t * (1 - abs(2 * v - 1) ** 3), lambda *a: 0.0, nx=20, nz=8, seed=80 + k, edge_wob=wob(90 + k, 0.4, 0.25))
            o.data.transform(Matrix.Translation(Vector((x, 0, z0)) * IN) @ Matrix.Rotation(math.radians(-90), 4, "Y")); at_wall(o, wall)
    r = random.Random(7)
    for x in [0.75 + 16 * i for i in range(1, int(length // 16) + 1)]:
        for z in (12, 24, 36, 62, 74, 86):
            if not clear(x - 2, x + 2, z - 2, z + 2): continue
            p = [(x + a, z + b_) for a, b_ in super_ring(r.uniform(1.1, 2.1), r.uniform(1.0, 1.5), 2.3, 18, r.uniform(0, 1))]
            V = [(x, -0.035, z)] + [(a, -0.002, b_) for a, b_ in p]
            o = mesh_obj("spot", V, [(0, 1 + i, 1 + (i + 1) % 18) for i in range(18)], "mud", smooth=80); fix_normals(o); at_wall(o, wall)


def build(state):
    reset()
    after = state in AFTER; framed = state in ("studs", "basement-framed"); taped = state == "taped"; base = state == "basement-framed"
    white = plain("trim", "#f3f1ec" if (after or framed or taped) else "#d9d0bf", 0.3 if after else 0.5)
    metal = plain("nickel", "#b9b4aa", 0.28, 1)
    wins = [] if base else [(a + L / 2, b_ + L / 2, c_, d) for a, b_, c_, d in WINS]
    if base: wins = [(62, 94, 68, 84)]
    # floor
    FE = 0 if taped else 6
    if after or state in ("hole", "crack", "water-stain", "rough-texture"):
        f = mesh_obj("floor", [(-L / 2 - 6, -6, 0), (L / 2 + FE, -6, 0), (L / 2 + FE, D + 6, 0), (-L / 2 - 6, D + 6, 0)], [(0, 1, 2, 3)], "blackplastic", uv=[(0, 0), (0, L / 60), ((D + 6) / 60, L / 60), ((D + 6) / 60, 0)][:4], smooth=None)
        m = bpy.data.materials.new("oak"); m.use_nodes = True; nt = m.node_tree; b_ = nt.nodes.get("Principled BSDF")
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = image("oak_col"); n = nt.nodes.new("ShaderNodeTexImage"); n.image = image("oak_nrm", True); g = nt.nodes.new("ShaderNodeTexImage"); g.image = image("oak_rgh", True)
        nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs[0].default_value = 0.6; hs = nt.nodes.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = 0.86 if after else 0.55; hs.inputs["Value"].default_value = 1.12 if after else 0.92
        nt.links.new(t.outputs[0], hs.inputs["Color"]); nt.links.new(hs.outputs[0], b_.inputs["Base Color"]); nt.links.new(n.outputs[0], nm.inputs[1]); nt.links.new(nm.outputs[0], b_.inputs["Normal"])
        if after: nt.links.new(g.outputs[0], b_.inputs["Roughness"])
        else: b_.inputs["Roughness"].default_value = 0.62
        f.data.materials[0] = m
    elif base:
        W.concrete(); m = wallmat("concrete"); f = mesh_obj("floor", [(-L / 2 - 6, -6, 0), (L / 2 + FE, -6, 0), (L / 2 + FE, D + 6, 0), (-L / 2 - 6, D + 6, 0)], [(0, 1, 2, 3)], m, uv=[(0, 0), (L / 96, 0), (L / 96, (D + 6) / 96), (0, (D + 6) / 96)], smooth=None)
    else:
        f = mesh_obj("floor", [(-L / 2 - 6, -6, 0), (L / 2 + FE, -6, 0), (L / 2 + FE, D + 6, 0), (-L / 2 - 6, D + 6, 0)], [(0, 1, 2, 3)], "ply", uv=[(0, 0), (L / 96, 0), (L / 96, (D + 6) / 48), (0, (D + 6) / 48)], smooth=None)
    # walls and ceiling
    if framed:
        frame_wall(L, "back", holes=wins, batts=not base, seed=1); frame_wall(D, "left", batts=not base, seed=2); frame_wall(D, "right", seed=3)
        out = wallmat("concrete") if base else material("ply")
        gap = 4.05 if not base else 5.5
        for w_, ln in (("back", L), ("left", D), ("right", D)):
            hh = H + 9.5
            o = panel("sheathing", ln + 2 * gap, hh, out, holes=[(a + gap, b2 + gap, c2, d2) for a, b2, c2, d2 in wins] if w_ == "back" else ())
            me = o.data
            for li in me.uv_layers[0].data: li.uv = (li.uv[0] * ln / 96, li.uv[1] * hh / (96 if base else 48))
            o.data.transform(Matrix.Translation(Vector((-gap, gap, 0)) * IN)); at_wall(o, w_)
        for i in range(int(D // 16) + 1):
            place(lumber("joist", L + 8, "2x10", var=i % 3, u0=i * 0.21 % 1), (0, 4 + i * 16, H + 4.7), (90, 0, 0))
        c_ = mesh_obj("deck", [(-L / 2 - 6, 0, H + 9.4), (L / 2 + 6, 0, H + 9.4), (L / 2 + 6, D + 6, H + 9.4), (-L / 2 - 6, D + 6, H + 9.4)], [(3, 2, 1, 0)], "ply", smooth=None)
    elif taped:
        for w_, ln, hs_ in (("back", L, wins), ("left", D, ()), ("right", D, [(DOOR[0], DOOR[1], 0, 80)])):
            at_wall(sheet("board", 0, ln, 0, 48, holes=hs_, seed=3), w_); at_wall(sheet("board", 0, ln, 48, H, holes=hs_, seed=4), w_); seams(ln, w_, holes=hs_)
        mesh_obj("ceiling", [(-L / 2, 0, H), (L / 2, 0, H), (L / 2, D, H), (-L / 2, D, H)], [(3, 2, 1, 0)], "paper", smooth=None)
        for (y, zz) in ((46, 0), (94, 0), (142, 0)):                                            # ceiling joints
            o = layer("mud", "mud", 0, L, -6, 6, lambda a, b2, u, v: 0.004 + 0.05 * (1 - abs(2 * v - 1) ** 3), lambda *a: 0.0, nx=24, nz=8, seed=y, edge_wob=wob(y, 0.4, 0.2))
            o.data.transform(Matrix.Translation(Vector((-L / 2, y, H)) * IN) @ Matrix.Rotation(math.radians(90), 4, "X")); 
        hall()
    else:
        tex, gain = {"knockdown": ("knock", 2.3), "orange-peel": ("peel", 2.6), "rough-texture": ("trowel", 11), "water-stain": ("knock", 1.0)}.get(state, (None, 1))
        clean = "#e6e2da"
        up = lambda x, z: 0.25 + 0.6 * z + 0.25 * np.abs(x - 0.5)
        cfg = {k: dict(paint=clean, texture=tex, tex_gain=gain) for k in ("back", "left", "right", "ceiling")}
        cfg["ceiling"]["paint"] = "#f2f0ec"
        if not after:
            for k in cfg: cfg[k].update(paint="#d3c8b2", dirt=0.75, scuff=1.0)
            cfg["ceiling"].update(paint="#dcd4c3", scuff=0)
        if state == "hole":
            cfg["back"].update(peel=0.03, bias=up, cracks=[[(142, 43), (150, 66)], [(127, 34), (116, 14)], [(131, 48), (120, 58)], [(146, 32), (155, 16)]])
            cfg["left"].update(peel=0.13, bias=lambda x, z: 0.3 + 0.5 * z); cfg["right"].update(peel=0.05, bias=up); cfg["ceiling"].update(peel=0.03)
        if state == "water-stain":
            cfg["ceiling"].update(stains=[(56, 118, 34, 30, 1.0), (92, 96, 20, 17, 0.8), (24, 150, 20, 16, 0.7)], peel=0.09, bias=lambda x, z: np.exp(-(((x - 0.36) / 0.25) ** 2 + ((z - 0.6) / 0.22) ** 2)) * 1.4)
            cfg["back"].update(stains=[(30, 98, 26, 30, 0.9), (76, 100, 16, 22, 0.8)], peel=0.12, bias=lambda x, z: z ** 1.5 + 0.35 * (x < 0.45)); cfg["left"].update(stains=[(150, 98, 40, 40, 0.8)], peel=0.17, bias=lambda x, z: 0.8 * z + 0.4 * x)
        if state == "crack":
            cfg["back"].update(cracks=[[(66, 83), (78, 95)], [(118, 83), (131, 92), (140, 96)], [(34, 29), (22, 12), (18, 0)], [(118, 29), (128, 16), (126, 5)]], peel=0.012, bias=up)
            cfg["left"].update(cracks=[[(186, 90), (150, 72), (118, 76), (92, 60)], [(120, 0), (112, 22), (124, 40)]], peel=0.02, bias=up); cfg["ceiling"].update(cracks=[[(60, 178), (84, 130), (70, 90), (96, 40)]])
            cfg["right"].update(cracks=[[(DOOR[0] - 3, 82), (16, 95)], [(DOOR[1] + 3, 82), (90, 95)]])
        if state == "rough-texture": [cfg[k].update(dirt=0.45) for k in cfg]; cfg["ceiling"].update(texture="popcorn", tex_gain=2.6)
        polys = {}
        if state == "hole": polys["back"] = [ragged(136, 40, 9.5, 7.2, 5), ragged(26, 57, 3.0, 2.6, 9, 26)]
        for i, (w_, ln, hs_) in enumerate((("back", L, wins), ("left", D, ()), ("right", D, [(DOOR[0], DOOR[1], 0, 80)]))):
            W.paint_wall(f"{state}-{w_}", ln, H, seed=100 + i * 37, **cfg[w_]); at_wall(panel(w_, ln, H, wallmat(f"{state}-{w_}", 1.0, 0.5 if after else None), holes=hs_, polys=polys.get(w_, ())), w_)
            for j, p in enumerate(polys.get(w_, ())): hole_rim(p, w_, 3 + j)
        W.paint_wall(f"{state}-ceiling", L, D, seed=300, **cfg["ceiling"])
        mesh_obj("ceiling", [(-L / 2, 0, H), (L / 2, 0, H), (L / 2, D, H), (-L / 2, D, H)], [(3, 2, 1, 0)], wallmat(f"{state}-ceiling", 1.0), uv=[(0, 1), (1, 1), (1, 0), (0, 0)], smooth=None)
        if state == "hole":
            sh = panel("sheathing", L, H, "ply", holes=wins); sh.data.transform(Matrix.Translation(Vector((0, 4.05, 0)) * IN)); at_wall(sh, "back")
            frame_wall(L, "back", holes=wins, seed=4, batts=True, back=2.1); crumbs(L / 2 - 22, D - 8, 46, 4); crumbs(-L / 2 + 26, D - 7, 14, 9, 7)
        if state == "water-stain": crumbs(-22, D - 60, 40, 11, 34)
        for ln, w_, g in ((L, "back", ()), (D, "left", ()), (D, "right", [(DOOR[0] - 3.5, DOOR[1] + 3.5)])): base_run(ln, w_, white, g)
        for a, b_, c_, d in WINS: window(a, b_, c_, d, white)
        door(*DOOR, white, metal); outlet_at(78, 15, "back", white); outlet_at(120, 15, "left", white)
        dome(white, after)
    if taped or framed:
        for a, b_, c_, d in (WINS if not base else [(-16, 16, 68, 84)]): window(a, b_, c_, d, white, trim=False)
    # closed front so light only comes from the windows, the lamp and a soft fill
    mesh_obj("front", [(-L / 2, -6, 0), (L / 2, -6, 0), (L / 2, -6, H + 9), (-L / 2, -6, H + 9)], [(0, 1, 2, 3)], plain("fw", "#d8d2c6", 0.9), smooth=None)


def lights(state):
    after = state in AFTER; base = state == "basement-framed"
    world(hdri="park", strength=1.1 if not base else 0.7, rot=200, clip=5)
    light("SUN", (70, 330, 210), (-10, 90, 0), 3.2, "#ffe9cc", 1.2)
    for a, b_, c_, d in WINS if not base else [(-16, 16, 68, 84)]:
        light("AREA", ((a + b_) / 2, D + 6, (c_ + d) / 2), ((a + b_) / 2, 0, (c_ + d) / 2 - 24), 24, "#e6eef8", b_ - a, size_y=d - c_)
    light("AREA", (0, 2, 78), (0, 120, 34), 24, "#fbf7f1", 120, size_y=30)                       # stands in for the open room behind the camera
    light("AREA", (-70, 26, 62), (60, 120, 50), 15, "#fff6ea", 34, size_y=60)                    # low side light that shows up texture
    if base or state == "studs": light("POINT", (6, 90, 84), (6, 90, 0), 30 if base else 14, "#fff0da", 3)
    if after: light("POINT", (4, 104, 88), (4, 104, 0), 9, "#ffe6c6", 6)


def shot(state, preview=False):
    build(state); lights(state)
    w, h, spp = (560, 420, 20) if preview else (1200, 900, 44)
    cycles(w, h, spp=spp, exposure=0.0 if state in AFTER else 0.28, bounces=6)
    camera((10, 6, 55), (-5, D, 47), fov=54)
    shoot(os.path.join(SHOTS, f"room-{state}{'-p' if preview else ''}.png"))


def web():
    """Copies the finished pictures to the website."""
    from PIL import Image
    dst = os.path.join(ROOT, "public", "img", "rooms"); os.makedirs(dst, exist_ok=True)
    for f in sorted(os.listdir(SHOTS)):
        if f.startswith("room-") and f.endswith(".png") and not f.endswith("-p.png"):
            o = os.path.join(dst, f[5:-4] + ".webp"); Image.open(os.path.join(SHOTS, f)).convert("RGB").save(o, quality=82, method=6); print(f[5:-4], os.path.getsize(o) // 1024, "KB")


if __name__ == "__main__":
    pv = "preview" in sys.argv
    if "web" in sys.argv: web()
    for s in [a for a in sys.argv[1:] if a not in ("preview", "web")]: shot(s, pv)
