"""Close-up pictures for the repair page: a hole, a leaking ceiling, matched texture, four textures side by side, and a patch waiting for texture.
   python pipeline/closeups.py [hole ceiling match types patch] [preview]      then: python pipeline/closeups.py web"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from studio import *
import numpy as np
from scipy.ndimage import gaussian_filter
import walls as W, interior as I
from mudding import noise1, noise2, mud_material
from textures import OUT as TEX

SHOTS = os.path.join(HERE, "out", "stills"); os.makedirs(SHOTS, exist_ok=True)


def tile(name, w, h, res, x0=0.0, z0=0.0):
    """One of the 12-inch texture tiles laid over a w x h patch, as heights in inches."""
    t = np.load(os.path.join(TEX, name + "_h.npy")); n = t.shape[0]; k = n / 12.0
    ix = ((x0 + (np.arange(w) + .5) * res) * k).astype(int) % n; iz = ((z0 + (np.arange(h) + .5) * res) * k).astype(int) % n
    return t[np.ix_(iz, ix)]


def relief(name, H, res, x0, z0, mat):
    """A wall patch with true relief: heights in inches, first row at the bottom."""
    nz, nx = H.shape; XX, ZZ = np.meshgrid(x0 + (np.arange(nx) + .5) * res, z0 + (np.arange(nz) + .5) * res)
    V = (np.stack([XX, -H, ZZ], -1).reshape(-1, 3) * IN).astype(np.float32); i = np.arange(nx * nz).reshape(nz, nx)
    F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4).astype(np.int32)
    me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set("co", V.ravel()); me.loops.add(F.size); me.loops.foreach_set("vertex_index", F.ravel()); me.polygons.add(len(F))
    me.polygons.foreach_set("loop_start", np.arange(0, F.size, 4, dtype=np.int32)); me.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); me.update(calc_edges=True)
    o = bpy.data.objects.new(name, me); link(o); me.materials.append(mat); return o


def tint(name, colors, amount, rough=0.7, bump=0.05):
    """Paint whose color can be mixed by a per-point value."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[6].default_value = lin(colors[0]); mx.inputs[7].default_value = lin(colors[1]); a = N.new("ShaderNodeAttribute"); a.attribute_name = amount; L.new(a.outputs["Fac"], mx.inputs[0]); L.new(mx.outputs[2], b.inputs["Base Color"])
    co = N.new("ShaderNodeTexCoord"); nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 260; nz.inputs["Detail"].default_value = 5; L.new(co.outputs["Object"], nz.inputs["Vector"])
    bm = N.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = bump * 4; bm.inputs["Distance"].default_value = 0.0003; L.new(nz.outputs[0], bm.inputs["Height"]); L.new(bm.outputs[0], b.inputs["Normal"]); b.inputs["Roughness"].default_value = rough
    return m


def put(o, name, A): at = o.data.attributes.new(name, "FLOAT", "POINT"); at.data.foreach_set("value", np.asarray(A, np.float32).ravel())


def rake(size, side=-1, warm="#fff3e2", power=1.0, up=0.45):
    """Window light skimming the wall."""
    k = size / 24
    light("AREA", (side * 62 * k, -19 * k, 62 * up * k), (0, 0, 0), 50 * k * k * power, warm, 13 * k)
    light("AREA", (0, -70 * k, 40 * k), (0, 0, 0), 7 * k * k * power, "#e9f0fb", 46 * k)


# ───────────── the five pictures ─────────────
def hole():
    W.PPI = 40; w, h = 34, 26; cx, cz = 17.5, 12.8
    p = I.ragged(cx, cz, 3.4, 2.9, 12, 44)
    cr = [[(cx + 2.7, cz + 1.8), (cx + 7.5, cz + 6.6)], [(cx - 2.6, cz + 1.6), (cx - 8.0, cz + 4.4), (cx - 10, cz + 9)], [(cx + 2.9, cz - 1.4), (cx + 8.2, cz - 3.2)], [(cx - 2.2, cz - 2.2), (cx - 5.0, cz - 8.6)], [(cx + 0.6, cz + 2.9), (cx + 1.6, cz + 8.0)], [(cx + 1.0, cz - 2.8), (cx + 3.4, cz - 8.8)]]
    W.paint_wall("cu-hole", w, h, "#d5ccbd", seed=5, dirt=0.10, cracks=cr, texture="peel", tex_gain=1.0)
    o = I.panel("face", w, h, I.wallmat("cu-hole", 1.0), polys=[p]); was = set(bpy.data.objects); I.hole_rim(p, "back", 6)
    for q in [x for x in bpy.data.objects if x not in was]: q.location = (0, 0, 0)
    # dark cavity: a stud edge, and the back of the board on the far side
    for x in (13.4, 29.4): place(lumber("stud", 40, var=2, u0=.3), (x, 0.55 + 1.75, 13), (0, -90, 0))
    b = box("far", (60, 0.5, 60), "backpaper", at=(17, 4.4, 13)); 
    for q in list(bpy.data.objects):
        if q.type == "MESH": q.data.transform(Matrix.Translation(Vector((-w / 2, 0, -h / 2)) * IN)) if q.name.startswith(("face", "rim", "flap")) else setattr(q, "location", q.location + Vector((-w / 2, 0, -h / 2)) * IN)
    rake(20, power=1.6); world("#b9c6d6", 0.16); return dict(eye=(1.6, -40, 1.0), look=(0.4, 0, -0.2), fov=26)


def ceiling():
    """Looking up at a leak: stained, sagging board broken open to the joists, over a window wall."""
    W.PPI = 22; w, d = 110, 70
    p = [(x, z) for x, z in I.ragged(56, 47, 13.5, 8.6, 17, 90)]
    W.paint_wall("cu-ceil", w, d, "#e7e1d4", seed=31, dirt=0.25, stains=[(55, 47, 26, 19, 1.0), (69, 39, 15, 12, 0.85), (39, 54, 11, 9, 0.7)], peel=0.05, bias=lambda x, z: 1.5 * np.exp(-(((x - 0.5) / 0.2) ** 2 + ((z - 0.67) / 0.22) ** 2)), cracks=[[(43, 43), (29, 36), (20, 38)], [(69, 51), (83, 57)]])
    o = I.panel("ceil", w, d, I.wallmat("cu-ceil", 1.0), polys=[p])
    was = set(bpy.data.objects); I.hole_rim(p, "back", 11); extra = [x for x in bpy.data.objects if x not in was]
    for q in extra: q.location = (0, 0, 0)
    # a slab hanging by its paper
    fl = sheet("slab", 0, 11, 0, 7.5, seed=9, tl=False, th=False); place(fl, (47, -5.6, 41.0), (58, 4, 0))
    M = Matrix.Translation(Vector((-w / 2, 0, 84)) * IN) @ Matrix.Rotation(math.radians(-90), 4, "X")        # face down, far edge at the wall
    M = Matrix.Translation(Vector((-w / 2, -d, 84)) * IN) @ Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    for q in [o, *extra, fl]: q.matrix_world = M @ q.matrix_world
    for i in range(5): place(lumber("joist", 118, "2x10", var=i, u0=i * .2 % 1), (0, -4 - i * 16, 84.6 + 4.7), (90, 0, 0))
    box("deck", (124, 90, 0.7), "ply", at=(0, -30, 94.4)); 
    W.paint_wall("cu-wall", w, 60, "#cdd3d2", seed=33, dirt=0.18, stains=[(57, 60, 17, 13, 0.75)], peel=0.02, bias=lambda x, z: z)
    wall = I.panel("wall", w, 60, I.wallmat("cu-wall", 1.0), holes=[(64, 80, 0, 44)]); wall.data.transform(Matrix.Translation(Vector((-w / 2, 0, 24)) * IN))
    white = I.plain("trim", "#efece5", 0.45)
    for x in (62.4, 81.6): box("t", (3.4, 0.8, 50), white, at=(x - w / 2, -0.4, 44), b=0.08)
    box("t", (24, 0.9, 3.8), white, at=(72 - w / 2, -0.45, 69.9), b=0.08); box("t", (25.4, 1.4, 0.8), white, at=(72 - w / 2, -0.7, 72.1), b=0.08)
    for z in (40, 67.0): box("s", (16, 1.3, 2.2), white, at=(72 - w / 2, 2.4, z), b=0.04)
    for x in (64.8, 79.2): box("s", (1.7, 1.2, 40), white, at=(x - w / 2, 2.4, 48), b=0.06)
    mesh_obj("glow", [(60 - w / 2, 6, 20), (84 - w / 2, 6, 20), (84 - w / 2, 6, 74), (60 - w / 2, 6, 74)], [(0, 1, 2, 3)], I.plain("sky", "#dcebfa", 1, emit=1.1), smooth=None)
    light("AREA", (-34, -72, 40), (0, -26, 84), 21, "#fff1de", 22); light("AREA", (46, -40, 52), (0, -20, 84), 8, "#dbe8ff", 24)
    world("#c6cfda", 0.16); return dict(eye=(-3, -78, 50), look=(1.5, -16, 80), fov=37)


def grid(w, h, res): return int(w / res), int(h / res)


def match():
    """Knockdown wall under side light; one square is the repair, and you should not be able to tell."""
    w, h, res = 30, 22, 0.021; nx, nz = grid(w, h, res); t = tile("knock", nx, nz, res) * 1.0
    H = t * 1.45 + 0.0016 * noise2((nz, nx), 60, 3); o = relief("wall", H, res, -w / 2, -h / 2, tint("paint", ("#d8d0c2", "#e2dbce"), "hi", 0.62)); put(o, "hi", np.clip(H / 0.03, 0, 1))
    rake(22, power=1.5, up=0.5); world("#b9c6d6", 0.14); return dict(eye=(3.5, -36, -1), look=(0, 0, 0), fov=27)


def types():
    """Four finishes, side by side."""
    w, h, res = 27, 24, 0.02; nx, nz = grid(w, h, res); x = -w / 2 + (np.arange(nx) + .5) * res; k = w / 4
    H = np.zeros((nz, nx)); names = [("knock", 1.35), ("peel", 1.9), ("trowel", 3.4), (None, 0)]
    for i, (n, g) in enumerate(names):
        a = np.clip((x - (-w / 2 + i * k)) / 0.16, 0, 1) * np.clip(((-w / 2 + (i + 1) * k) - x) / 0.16, 0, 1); a = a * a * (3 - 2 * a)
        H += (tile(n, nx, nz, res, i * 3.1, i * 1.7) * g if n else 0.0010 * noise2((nz, nx), 40, 8)) * a
        if i: H -= 0.055 * np.exp(-((x - (-w / 2 + i * k)) / 0.055) ** 2)
    o = relief("wall", H, res, -w / 2, -h / 2, tint("paint", ("#d5cdbf", "#e2dbce"), "hi", 0.6)); put(o, "hi", np.clip(H / 0.03, 0, 1))
    rake(24, power=1.55, up=0.55); world("#b9c6d6", 0.14); return dict(eye=(0, -40, 0), look=(0, 0, 0), fov=27.6)


def patch():
    """A patch mudded flush in a knockdown wall, waiting for its texture."""
    w, h, res = 44, 25.5, 0.024; nx, nz = grid(w, h, res); X, Z = np.meshgrid(-w / 2 + (np.arange(nx) + .5) * res, -h / 2 + (np.arange(nz) + .5) * res)
    a = np.arctan2(Z / 6.6, X / 10.4); r = np.hypot(X / 10.4, Z / 6.6); n = noise1(4000, 90, 5); j = ((a + math.pi) / (2 * math.pi) * 3999).astype(int); wob_ = n * np.minimum(1, np.minimum(j, 3999 - j) / 160)[0 if False else ...] if False else np.interp(j, np.arange(4000), n)
    seam = np.minimum(1, np.minimum(j, 3999 - j) / 200); d = (1 + 0.075 * wob_ * seam + 0.02 * noise2((nz, nx), 30, 9)) - r
    inside = np.clip(d / 0.035, 0, 1); inside = inside * inside * (3 - 2 * inside)
    base = tile("knock", nx, nz, res) * 1.35
    streak = noise2((nz // 3 + 1, nx // 90 + 2), 3, 14).repeat(3, 0)[:nz]; streak = np.stack([np.interp(np.arange(nx) / 90 + 0.02 * k, np.arange(streak.shape[1]), streak[k]) for k in range(nz)])
    mud = 0.030 + 0.0028 * streak + 0.0035 * noise2((nz, nx), 130, 15); lip = 0.020 * np.exp(-((d - 0.02) / 0.016) ** 2) * (0.6 + 0.5 * np.interp(j, np.arange(4000), noise1(4000, 40, 6)))
    H = base * (1 - inside) + np.maximum(mud, base * 0.35) * inside + np.maximum(lip, 0)
    H = gaussian_filter(H, 0.7); o = relief("wall", H, res, -w / 2, -h / 2, tint("paint", ("#cfc6b6", "#efeae0"), "mud", 0.62)); put(o, "mud", inside)
    rake(28, power=1.5, up=0.5); world("#b9c6d6", 0.14); return dict(eye=(2, -46, -1), look=(0, 0, 0), fov=26)


PICS = dict(hole=(hole, 1200, 900), ceiling=(ceiling, 1200, 900), match=(match, 1200, 900), types=(types, 1200, 900), patch=(patch, 1920, 1080))


def shot(name, preview):
    reset(); fn, w, h = PICS[name]; c = fn(); cycles(w * 2 // 5, h * 2 // 5, spp=20, bounces=5) if preview else cycles(w, h, spp=72, bounces=6)
    camera(**c); shoot(os.path.join(SHOTS, f"cu-{name}" + ("-p" if preview else "") + ".png"))


def web():
    from PIL import Image
    dst = os.path.join(ROOT, "public", "img", "repair"); os.makedirs(dst, exist_ok=True)
    for n in PICS:
        f = os.path.join(SHOTS, f"cu-{n}.png")
        if os.path.exists(f): o = os.path.join(dst, n + ".webp"); im = Image.open(f).convert("RGB"); im = im if n == "patch" else im.resize((800, 600), Image.LANCZOS); im.save(o, quality=82, method=6); print(n, os.path.getsize(o) // 1024, "KB")


if __name__ == "__main__":
    a = sys.argv[1:]
    if "web" in a: web()
    else:
        for n in [x for x in a if x in PICS] or PICS: shot(n, "preview" in a)
