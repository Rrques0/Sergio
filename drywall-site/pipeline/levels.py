"""The six GA-214 finish levels as real wall surfaces: heights in inches and colors, made once and used twice.
   python pipeline/levels.py stack [preview] [0 1 2 3 4 5 frame]    layers of the exploded wall (Blender), out/levels/*.png
   python pipeline/levels.py maps                                    relief and color maps for the raking-light simulator
   python pipeline/levels.py web                                     public/img/levels/*.webp + src/components/levels/levels.json"""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); OUT = os.path.join(HERE, "out", "levels"); os.makedirs(OUT, exist_ok=True)
SW, SH, CUT, OFF = 48.0, 58.0, 15.0, 14.0     # panel, clipped corner, distance between layers
AZ, EL = 50.0, 17.0                            # how far the wall is turned from us, how far we look down


def rgb(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def field(shape, step, seed, stretch=(1, 1), octaves=3):
    """Soft random field, mean 0, spread about 1. step in samples."""
    r = np.random.default_rng(seed); out = np.zeros(shape); a = 1.0; t = 0
    for o in range(octaves):
        s = [max(1.2, step * k / 2 ** o) for k in stretch]; g = r.normal(size=(int(shape[0] / s[0]) + 4, int(shape[1] / s[1]) + 4))
        yy, xx = np.meshgrid(np.arange(shape[0]) / s[0], np.arange(shape[1]) / s[1], indexing="ij"); out += a * map_coordinates(g, [yy, xx], order=3, mode="nearest"); t += a * a; a *= 0.5
    return out / math.sqrt(t) * 1.3


def macro(level, d):
    """Slow shape across the joint, d inches from its center: tapered edges, then the crown the coats leave behind."""
    a = np.abs(d); taper = -0.075 * (1 - smooth(0.0, 2.4, a)); crown = lambda h, w: h * np.exp(-(a / w) ** 2)
    return {0: taper, 1: taper * 0.80, 2: taper * 0.42 + crown(0.006, 3.0), 3: taper * 0.06 + crown(0.013, 4.2), 4: crown(0.016, 6.2), 5: crown(0.005, 9.0)}[level]


def wall(level, w, h, res, seam, studs, seed=1, first=6.0, nap=0.0011):
    """Returns detail heights (inches, slow joint shape left out), linear color, and how much of each spot is compound."""
    nx, nz = int(round(w / res)), int(round(h / res)); x, z = np.meshgrid((np.arange(nx) + .5) * res, (np.arange(nz) + .5) * res); sh = x.shape; k = 1 / res; d = x - seam
    f = lambda step, s, stretch=(1, 1), o=3: field(sh, step * k, seed * 100 + s, stretch, o)
    paper = rgb({0: "#aaa69c", 1: "#b3aa9a", 2: "#ada89d", 3: "#bdb09a", 4: "#bbb3a4", 5: "#bbb3a4"}[level]) * (1 + 0.012 * f(14, 1) + 0.022 * f(0.28, 2, (1, 2)))[..., None]; mud = rgb("#eee8dd") * (1 + 0.018 * f(3, 3) + 0.012 * f(0.4, 4))[..., None]
    H = nap * f(0.22, 5, (1, 4)) if nap else np.zeros(sh); C = paper.copy(); M = np.zeros(sh)
    screws = [(sx, sz) for sx in studs for sz in np.arange(first + (0 if abs(sx - seam) > 1 else (1.0 if sx < seam else -1.0)), h, 12.0)]
    coat = lambda a, col=mud: C * (1 - a[..., None]) + col * a[..., None]

    if level <= 1:                                                                               # bare screws, set just below the paper
        for sx, sz in screws:
            r = np.hypot(x - sx, z - sz); H -= 0.034 * np.exp(-(r / 0.30) ** 4); C *= (1 - 0.35 * np.exp(-((r - 0.19) / 0.05) ** 2))[..., None]
            head = r < 0.165; a = (sx * 7 + sz * 3) % 1.5; u = np.abs((x - sx) * math.cos(a) + (z - sz) * math.sin(a)); v = np.abs(-(x - sx) * math.sin(a) + (z - sz) * math.cos(a)); slot = head & ((u < 0.022) | (v < 0.022)) & (r < 0.11)
            C[head] = rgb("#3d4046"); C[slot] = rgb("#0c0d0f"); H[slot] -= 0.02
    if level == 0:                                                                               # open joint between the two boards
        e = 0.085 + 0.016 * f(0.5, 7, (1, 30)); gap = np.abs(d) < e; lip = np.exp(-((np.abs(d) - 0.10) / 0.07) ** 2); C = C * (1 - 0.18 * lip[..., None]); C[gap] = rgb("#14110d"); H = np.where(gap, -0.10, H) + 0.004 * lip
    if level == 1:                                                                               # tape bedded in compound, tool marks left as they are
        edge = 1.75 + 0.22 * f(3.2, 8, (1, 40)) + 0.09 * f(0.7, 9, (1, 40)); a = 1 - smooth(edge - 0.12, edge + 0.05, np.abs(d)); a *= 1 - 0.75 * smooth(0.6, 1.4, f(1.5, 10, (3, 1))) * smooth(1.05, 1.5, np.abs(d))
        H += a * (0.012 + 0.0035 * f(0.35, 11, (18, 1))) + 0.016 * np.exp(-((np.abs(d) - edge + 0.12) / 0.09) ** 2) * (0.55 + 0.45 * f(2.5, 12, (1, 20))) * a; C = coat(a)
        t = 1 - smooth(1.02, 1.05, np.abs(d + 0.03 * f(9, 13, (1, 60)))); H += 0.011 * t - 0.004 * np.exp(-(d / 0.05) ** 2) * t; tape = rgb("#ddd2bd") * (1 + 0.02 * f(0.3, 14, (1, 4)))[..., None]; thin = np.clip(0.62 + 0.28 * f(1.2, 15, (6, 1)), 0, 1) * t; C = C * (1 - thin[..., None]) + tape * thin[..., None]; M = a
    if level >= 2:
        half, ridge, streak, spot, through = {2: (3.1, 0.0095, 0.0042, 1.15, 0.30), 3: (4.6, 0.0042, 0.0018, 1.6, 0.10), 4: (6.4, 0.0, 0.00045, 2.1, 0.04), 5: (99, 0.0, 0.0006, 99, 0.0)}[level]
        if level < 5:
            edge = half + 0.30 * f(6, 20, (1, 60)) + 0.10 * f(1.2, 21, (1, 60)); soft = {2: 0.10, 3: 0.35, 4: 1.2}[level]; a = 1 - smooth(edge - soft, edge + 0.04, np.abs(d))
            H += a * (streak * f(0.45, 22, (26, 1)) + streak * 0.7 * f(1.6, 23, (14, 1)) + 0.0035 * (level < 4)); H += ridge * np.exp(-((np.abs(d) - edge + 0.08) / 0.07) ** 2) * np.clip(0.6 + 0.6 * f(4, 24, (1, 50)), 0, 2)
            if level == 2: lap = f(9, 25, (1, 60)) * 0.12; H += 0.0055 * np.exp(-((d - lap) / 0.06) ** 2)                      # where two passes met
            thin = np.clip(1 - through * (0.8 + 0.7 * f(0.7, 26, (16, 1))) * smooth(0.2 * half, half, np.abs(d)), 0, 1); C = coat(a * thin); M = a
            for i, (sx, sz) in enumerate(screws):
                if abs(sx - seam) < half * 0.8: continue
                g = np.random.default_rng(int(seed * 1000 + i)); t = g.uniform(-0.5, 0.5) + math.pi / 2 * (g.random() < 0.7); u = (x - sx) * math.cos(t) + (z - sz) * math.sin(t); v = -(x - sx) * math.sin(t) + (z - sz) * math.cos(t); L = spot * g.uniform(1.0, 1.5)
                r = (np.abs(u / L) ** 3.2 + np.abs(v / spot) ** 3.2) ** (1 / 3.2) + 0.05 * f(1.1, 40 + i % 7); b = 1 - smooth(1 - soft / spot, 1.03, r); H += b * (0.0035 + streak * 0.8 * f(0.4, 47 + i % 5, (1, 12) if abs(math.cos(t)) > 0.7 else (12, 1))) + ridge * 0.7 * np.exp(-((r - 0.97) / 0.05) ** 2) * (np.abs(v) > np.abs(u) * 0.6); H -= {2: 0.010, 3: 0.003, 4: 0.0}[level] * np.exp(-((x - sx) ** 2 + (z - sz) ** 2) / 0.12)
                C = coat(b * (1 - through * 0.6)); M = np.maximum(M, b)
            if level == 4: H += M * 0.00035 * f(0.10, 60, (7, 1)) + (1 - M) * 0.0004 * f(0.3, 61) if nap else M * 0.0004 * f(0.30, 60, (9, 1))                          # fine sanding lines; paper keeps its nap
        else:
            C = rgb("#f0ebe1") * (1 + 0.010 * f(7, 70) + 0.006 * f(0.6, 71))[..., None]; M[:] = 1; H = 0.00045 * f(1.1, 72, (1, 22)) + 0.0005 * f(6, 73)
    return H, np.clip(C, 0, 1), M


# ───────────── exploded wall ─────────────
def stack(names, preview):
    from kit import bpy, reset, link, lin, lumber, place, prism, IN, Vector, join
    from studio import cycles, shoot, light, world
    import interior as I
    a, e = math.radians(AZ), math.radians(EL); u = Vector((math.cos(a), math.sin(a), 0)); n = Vector((math.sin(a), -math.cos(a), 0))           # along the wall, out of the wall

    def turn(o):  # wall frame (x along, -y out, z up) into the scene
        from mathutils import Matrix
        o.matrix_world = Matrix(((u.x, -n.x, 0, 0), (u.y, -n.y, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))) @ Matrix.Translation(Vector((-SW / 2, 0, -SH / 2)) * IN) @ o.matrix_world

    for name in names:
        reset(); sc = bpy.context.scene; made = []
        if name == "frame":
            for i, xx in enumerate((0.75, 16.0, 32.0, SW - 0.75)): made.append(place(lumber(f"stud{i}", SH - 3.0, var=i, u0=.13 * i + .05), (xx, 1.75, SH / 2), (0, -90, 0)))
            for i, zz in enumerate((0.75, SH - 0.75)): made.append(place(lumber(f"plate{i}", SW, var=4 + i, u0=.2 * i), (SW / 2, 1.75, zz), (0, 0, 0)))
        else:
            lv = int(name); res = 1 / (11 if preview else 15); H, C, M = wall(lv, SW, SH, res, 16.0, (0.9, 15.4, 16.6, 32.0, 47.1), seed=3 + lv); nz, nx = H.shape; xs, zs = (np.arange(nx) + .5) * res, (np.arange(nz) + .5) * res
            if lv > 1: H = H + macro(lv, xs - 16.0)[None, :]
            else: H = H + macro(lv, xs - 16.0)[None, :]
            X, Z = np.meshgrid(np.r_[0, xs[1:-1], SW], np.r_[0, zs[1:-1], SH]); over = (Z - X) - (SH - CUT); m = over > 0; X = X + np.where(m, over / 2, 0); Z = Z - np.where(m, over / 2, 0)   # slide what is past the clipped corner back onto its edge
            V = (np.stack([X, -H, Z], -1).reshape(-1, 3) * IN).astype(np.float32); i = np.arange(nx * nz).reshape(nz, nx); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4).astype(np.int32)
            keep = ~(m.reshape(-1)[F].all(1)); F = F[keep]
            me = bpy.data.meshes.new("face"); me.vertices.add(len(V)); me.vertices.foreach_set("co", V.ravel()); me.loops.add(F.size); me.loops.foreach_set("vertex_index", F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.arange(0, F.size, 4, dtype=np.int32)); me.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); me.update(calc_edges=True)
            for nm, A in (("cr", C[..., 0]), ("cg", C[..., 1]), ("cb", C[..., 2]), ("mud", M)): at = me.attributes.new(nm, "FLOAT", "POINT"); at.data.foreach_set("value", A.astype(np.float32).ravel())
            mat = bpy.data.materials.new("face"); mat.use_nodes = True; nt = mat.node_tree; N, Lk = nt.nodes, nt.links; b = N["Principled BSDF"]; cc = N.new("ShaderNodeCombineColor")
            for j, nm in enumerate(("cr", "cg", "cb")): at = N.new("ShaderNodeAttribute"); at.attribute_name = nm; Lk.new(at.outputs["Fac"], cc.inputs[j])
            Lk.new(cc.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.78; tc = N.new("ShaderNodeTexCoord"); nz_ = N.new("ShaderNodeTexNoise"); nz_.inputs["Scale"].default_value = 220; nz_.inputs["Detail"].default_value = 5; Lk.new(tc.outputs["Object"], nz_.inputs["Vector"])
            bm = N.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = 0.18; bm.inputs["Distance"].default_value = 0.0004; Lk.new(nz_.outputs[0], bm.inputs["Height"]); Lk.new(bm.outputs[0], b.inputs["Normal"])
            o = bpy.data.objects.new("face", me); link(o); me.materials.append(mat); made.append(o)
            body = prism("body", [(0.02, 0.02), (SW - 0.02, 0.02), (SW - 0.02, SH - 0.02), (CUT + 0.01, SH - 0.02), (0.02, SH - CUT - 0.01)], 0.5, "core", b=0.0); body.location.y += (0.25 + 0.14) * IN; made.append(body)
        bpy.context.view_layer.update()
        for o in made: turn(o)
        # straight-line camera: every layer keeps its size wherever it slides
        cam = bpy.data.cameras.new("cam"); co = bpy.data.objects.new("cam", cam); link(co); sc.camera = co; cam.type = "ORTHO"; d = Vector((0, -math.cos(e), math.sin(e))); co.location = d * 200 * IN; co.rotation_euler = (math.pi / 2 - e, 0, 0); cam.clip_end = 100
        ww, hh = SW * math.cos(a), SH * math.cos(e) + SW * math.sin(a) * math.sin(e); ww += 6; hh += 5; px = 26 if not preview else 16; W_, H_ = int(ww * px), int(hh * px); cam.ortho_scale = max(ww, hh) * IN
        L = lambda x_, out, up, power, col, size: light("AREA", tuple(u * x_ + n * out + Vector((0, 0, up))), (0, 0, 0), power, col, size)
        L(-120, 30, 52, 190, "#fff1de", 22)                                                       # skims in from the near edge: shows the relief
        L(30, 150, 60, 60, "#eef4ff", 90)                                                        # broad front light
        L(110, 40, 40, 20, "#ffb98a", 40); world("#a9b7c9", 0.22)
        cycles(W_, H_, spp=24 if preview else 96, transparent=True, exposure=0.06, bounces=5); shoot(os.path.join(OUT, f"L{name}" + ("-p" if preview else "") + ".png"))


def geometry():
    """Sprite frame in inches and how a layer moves on screen per inch out of the wall."""
    a, e = math.radians(AZ), math.radians(EL); ww, hh = SW * math.cos(a) + 6, SH * math.cos(e) + SW * math.sin(a) * math.sin(e) + 5
    return dict(width=round(ww, 3), height=round(hh, 3), out=[round(math.sin(a), 4), round(math.cos(a) * math.sin(e), 4)], gap=OFF, foot=[round((-SW / 2 * math.cos(a)) / ww + .5, 4), round(.5 + (SH / 2 * math.cos(e) + SW / 2 * math.sin(a) * math.sin(e)) / hh, 4)])


# ───────────── raking-light simulator ─────────────
MW, MH, PPI, SEAM = 48.0, 36.0, 28, 17.0


def maps():   # without the paper grain: the shader adds that
    from PIL import Image
    for lv in range(6):
        H, C, M = wall(lv, MW, MH, 1 / PPI, SEAM, (1.0, SEAM - 0.6, SEAM + 0.6, SEAM + 16, SEAM + 32 - 2), seed=3 + lv, first=5.0, nap=0); g0, g1 = np.gradient(H, 1 / PPI)
        enc = lambda s: np.sign(s) * np.sqrt(np.clip(np.abs(s) / 0.35, 0, 1)) * 0.5 + 0.5   # finer steps near flat
        rel = np.vstack([enc(g1)[::-1], enc(g0)[::-1], M[::-1]]); Image.fromarray((np.clip(rel, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, f"rel{lv}.png"))
        if lv == 0:
            from textures import OUT as TEX
            T = np.load(os.path.join(TEX, "peel_h.npy")); n = T.shape[0]; k = n // 512; T = T.reshape(512, k, 512, k).mean((1, 3)); g = lambda ax: (np.roll(T, -1, ax) - np.roll(T, 1, ax)) * 512 / 24
            Image.fromarray((np.clip(np.vstack([enc(g(1))[::-1], enc(g(0))[::-1], T[::-1] * 0]), 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, "peel.png")); print("peel slope", round(float(np.percentile(np.hypot(g(0), g(1)), 99)), 3))
        s = np.where(C <= 0.0031308, C * 12.92, 1.055 * np.power(np.maximum(C, 1e-6), 1 / 2.4) - 0.055)[::-1]; Image.fromarray((np.clip(s, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, f"col{lv}.png")); print("maps", lv, "slope", round(float(np.percentile(np.hypot(g0, g1), 99)), 4), flush=True)


def web():
    from PIL import Image
    dst = os.path.join(ROOT, "public", "img", "levels"); os.makedirs(dst, exist_ok=True); size = lambda f: os.path.getsize(os.path.join(dst, f)) // 1024
    for n in ("frame", *range(6)):
        p = os.path.join(OUT, f"L{n}.png")
        if os.path.exists(p): im = Image.open(p); im.save(os.path.join(dst, f"L{n}.webp"), quality=84, method=6); print(f"L{n}", im.size, size(f"L{n}.webp"), "KB")
    if os.path.exists(os.path.join(OUT, "peel.png")): Image.open(os.path.join(OUT, "peel.png")).save(os.path.join(dst, "peel.webp"), quality=80, method=6); print("peel", size("peel.webp"), "KB")
    for lv in range(6):
        if not os.path.exists(os.path.join(OUT, f"rel{lv}.png")): continue
        Image.open(os.path.join(OUT, f"rel{lv}.png")).save(os.path.join(dst, f"rel{lv}.webp"), quality=80, method=6); Image.open(os.path.join(OUT, f"col{lv}.png")).save(os.path.join(dst, f"col{lv}.webp"), quality=80, method=6); print("maps", lv, size(f"rel{lv}.webp"), size(f"col{lv}.webp"), "KB")
    os.makedirs(os.path.join(ROOT, "src", "components", "levels"), exist_ok=True); json.dump(dict(stack=geometry(), wall=dict(width=MW, height=MH, seam=SEAM)), open(os.path.join(ROOT, "src", "components", "levels", "levels.json"), "w"), indent=1)


if __name__ == "__main__":
    a = sys.argv[1:]
    if "maps" in a: maps()
    elif "web" in a: web()
    else: stack([x for x in a if x in ("frame", "0", "1", "2", "3", "4", "5")] or ["frame", "0", "1", "2", "3", "4", "5"], "preview" in a)
