"""Six small dioramas for the service cards: a piece of the job plus the tool that does it, on a clear background.
   python pipeline/cards.py [name ...] [preview]     then: python pipeline/cards.py web"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from studio import *
import tools as T, walls as W, interior as I

DST = os.path.join(HERE, "out", "cards"); os.makedirs(DST, exist_ok=True)


def move(o, at=(0, 0, 0), rz=0):
    """Turn a finished piece about the origin, then slide it into place."""
    bpy.context.view_layer.update()
    M = Matrix.Translation(Vector(at) * IN) @ Matrix.Rotation(math.radians(rz), 4, "Z") @ o.matrix_world
    o.matrix_world = M
    return o


def grab(fn):
    """Runs a builder and returns the objects it added."""
    was = set(bpy.data.objects); fn(); return [o for o in bpy.data.objects if o not in was]


def frame(w, h, sp=12, var=0, at=None):
    """Studs and plates behind a wall face at y=0."""
    y = 0.5 + 1.75; out = []
    for z in (0.75, h - 0.75): out.append(place(lumber("plate", w, var=var + int(z) % 3), (w / 2, y, z)))
    n = max(1, round((w - 1.5) / sp))
    for i, x in enumerate(at or [0.75 + (w - 1.5) * i / n for i in range(n + 1)]):
        out.append(place(lumber("stud", h - 3, var=(i + var) % 4, u0=i * 0.23 % 1), (x, y, h / 2), (0, -90, 0)))
    return out


def face(name, w, h, holes=(), polys=(), strength=1.0, **paint):
    """A finished wall face with painted damage, and a real half-inch of board behind it."""
    W.paint_wall(name, w, h, **paint)
    m = I.wallmat(name, strength)
    o = I.panel("face", w, h, m, holes=holes, polys=polys)
    b = sheet("board", 0, w, 0, h, holes=list(holes) + [(min(p[0] for p in q) - 0.4, max(p[0] for p in q) + 0.4, min(p[1] for p in q) - 0.4, max(p[1] for p in q) + 0.4) for q in polys], tl=False, th=False)
    b.location.y += 0.012 * IN
    return [o, b]


def rim(poly, seed):
    was = set(bpy.data.objects); I.hole_rim(poly, "back", seed)
    out = [o for o in bpy.data.objects if o not in was]
    for o in out: o.location = (0, 0, 0)
    return out


def tool(fn, at, rot, k=1.0):
    o = fn(bpy.context.scene.collection); place(o, at, rot); o.scale = (k, k, k); return o


def base(w, d, mat="ply", t=0.75):
    o = box("base", (w, d, t), mat, at=(w / 2, -d / 2, -t / 2), b=0.06); return o


def seam(w, z, wd, k, x0=0.0, x1=None):
    """Tape and mud over one level joint."""
    x1 = x1 or w; lens = lambda q: 0.012 * k + 0.05 * max(0, 1 - (abs(q) / (wd / 2)) ** 4)
    o = layer("m", f"mud-{k}", x0, x1 + 6, z - wd / 2 - 1, z + wd / 2 + 1, lambda x, zz, u, v: lens(zz - z), lambda *a: 0.001, nx=8, nz=12, seed=k)
    return mask_uv(o, lambda x, zz: ((x - (x1 - 30)) / 36, (zz - (z - wd / 2 - 1)) / (wd + 2)))


# ───────────── the six pieces ─────────────
def drywall_repair():
    p = I.ragged(15.5, 17, 6.6, 5.4, 5, 40)
    w = face("card-repair", 34, 32, polys=[p], paint="#e8e2d5", seed=5, dirt=0.18, cracks=[[(21, 21), (28, 29)], [(10, 13), (4, 5)], [(20.5, 13.5), (26, 6)], [(10, 21), (5, 27)]]) + rim(p, 3) + frame(34, 32, 11)
    for o in w: move(o, (-17, 0, 0), -28)
    tool(T.knife6, (15, -17, 7), (18, -46, 24), 1.45)
    I.crumbs(-3, -9, 26, 4, 9)
    return (0, -3, 14.5), 43


def hang_and_finish():
    f = frame(36, 38, 12) + [sheet("b", 0, 24, 0, 19, th=True, tl=False, seed=2), sheet("b", 0, 24, 19, 38, tl=True, th=False, seed=3)]
    f += [seam(36, 19, 6, 1, 0, 20)]
    for o in f: move(o, (0, 0, 0), 0)
    g = frame(36, 38, 12, 2) + [sheet("b", 0, 36, 0, 19, th=True, tl=False, seed=4), sheet("b", 0, 36, 19, 38, tl=True, th=False, seed=5), seam(36, 19, 10, 2, 0, 36), seam(36, 19, 6, 1, 0, 36)]
    for o in g: move(o, (0, -36, 0), 90)
    base(36, 36)
    tool(T.screwgun, (25, -26, 6.5), (0, 0, -148), 1.5)
    return (17, -17, 17.5), 60


def texture_matching():
    for name, tex, gain, rz, at in (("card-peel", "peel", 11, 90, (0, -26, 0)), ("card-knock", "knock", 5, 0, (0, 0, 0))):
        for o in face(name, 26, 30, paint="#eee9de", seed=9, texture=tex, tex_gain=gain) + frame(26, 30, 12): move(o, at, rz)
    base(26, 26)
    tool(T.knife12, (15, -17, 4.5), (-24, 22, 78), 1.3)
    return (12, -12, 13.5), 46


def remodels():
    a = face("card-room-a", 46, 40, holes=[(14, 32, 14, 33)], paint="#e9e5dc", seed=3) + frame(46, 40, at=[0.75, 13.2, 32.8, 45.25])
    win = grab(lambda: I.window(14 - I.L / 2 + I.L / 2 - 23 + 23, 32, 14, 33, I.plain("trim", "#f6f4ef", 0.35)))
    for o in win: o.location.y -= I.D * IN
    b = face("card-room-b", 46, 40, paint="#e9e5dc", seed=4) + frame(46, 40, 15, 1)
    for o in b: move(o, (0, -46, 0), 90)
    wh = I.plain("base", "#f6f4ef", 0.35)
    place(box("bb", (46, 0.7, 4.2), wh, b=0.12), (23, -0.35, 2.1)); place(box("bb", (0.7, 46, 4.2), wh, b=0.12), (0.35, -23, 2.1))
    f = mesh_obj("oak", [(0, -46, 0), (46, -46, 0), (46, 0, 0), (0, 0, 0)], [(0, 1, 2, 3)], "ply", uv=[(0, 0), (0, 0.76), (0.76, 0.76), (0.76, 0)], smooth=None)
    m = bpy.data.materials.new("oakm"); m.use_nodes = True; nt = m.node_tree; t = nt.nodes.new("ShaderNodeTexImage"); t.image = image("oak_col"); nt.links.new(t.outputs[0], nt.nodes["Principled BSDF"].inputs["Base Color"]); nt.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.32
    f.data.materials[0] = m
    base(46, 46).location.z -= 0.02 * IN
    tool(T.utilityknife, (30, -30, 11), (20, 30, 38), 3.4)
    return (21, -21, 17), 74


def new_construction():
    w, h = 44, 38
    for at, rz in (((0, 0, 0), 0), ((0, -w, 0), 90)):
        for o in frame(w, h, 14, rz // 45): move(o, at, rz)
    for i in range(4): place(lumber("j", w + 4, "2x4", var=i, u0=i * 0.3 % 1), (w / 2, -2 - i * 12.6, h + 1.75), (90, 0, 0))
    base(w, w)
    for i in range(5): place(sheet("stack", 0, 26, 0, 20, seed=i + 3, tl=False, th=False), (12 + (i % 2) * 0.6, -34 + (i % 3) * 0.4, 0.5 + i * 0.52), (-90, 0, 6))
    tool(T.taperoll, (31, -33, 5.1), (90, 0, 25), 1.6)
    return (20, -20, 18.5), 72


def water_damage():
    a = face("card-leak-a", 40, 38, holes=[(4, 17, 3, 15)], paint="#e3dccb", seed=8, dirt=0.3, stains=[(12, 38, 17, 20, 1.0), (30, 40, 12, 13, 0.8)], peel=0.12, bias=lambda x, z: z ** 1.6 + 0.3 * (x < 0.5)) + frame(40, 38, 13)
    b = face("card-leak-b", 40, 38, paint="#e3dccb", seed=12, dirt=0.3, stains=[(33, 40, 18, 19, 1.0)], peel=0.09, bias=lambda x, z: z ** 1.4 * (0.4 + x)) + frame(40, 38, 13, 1)
    for o in b: move(o, (0, -40, 0), 90)
    base(40, 40)
    tool(T.bucket, (24, -23, 0), (0, 0, 40), 1.0)
    return (18, -18, 17), 64


CARDS = {"drywall-repair": drywall_repair, "hang-and-finish": hang_and_finish, "texture-matching": texture_matching, "remodels-and-basements": remodels, "new-construction": new_construction, "water-damage-restoration": water_damage}


def shot(name, preview):
    reset(); mid, size = CARDS[name]()
    k = size / 45
    world("#b8c6da", 0.42)
    c = Vector(mid)
    at = lambda *v: c + Vector(v) * k
    light("AREA", at(-34, -66, 62), c, 52 * k * k, "#fff3e4", 26 * k)            # key
    light("AREA", at(74, -34, 12), c, 5 * k * k, "#ff7a33", 30 * k)              # a touch of orange from the right, like the page
    light("AREA", at(-60, 46, 44), c, 26 * k * k, "#b9d0ff", 30 * k)             # cool edge
    w, h, spp = (360, 270, 24) if preview else (800, 600, 72)
    cycles(w, h, spp=spp, transparent=True, exposure=0.1, bounces=5)
    az = math.radians(-45 if name != "drywall-repair" else -72)
    cam = camera(c + Vector((math.cos(az) * 0.87, math.sin(az) * 0.87, 0.5)).normalized() * 190 * k, c, 20)
    cam.data.type = "ORTHO"; cam.data.sensor_fit = "HORIZONTAL"; cam.data.ortho_scale = size * 1.42 * IN
    shoot(os.path.join(DST, name + ("-p" if preview else "") + ".png"))


def web():
    from PIL import Image
    dst = os.path.join(ROOT, "public", "img", "cards"); os.makedirs(dst, exist_ok=True)
    for n in CARDS:
        p = os.path.join(DST, n + ".png")
        if not os.path.exists(p): continue
        im = Image.open(p); im = im.crop(im.getbbox()); im.thumbnail((480, 400), Image.LANCZOS)
        c = Image.new("RGBA", (480, 400)); c.paste(im, ((480 - im.width) // 2, 400 - im.height)); im = c
        o = os.path.join(dst, n + ".webp"); im.save(o, quality=84, method=6); print(n, im.size, os.path.getsize(o) // 1024, "KB")


if __name__ == "__main__":
    a = sys.argv[1:]
    if "web" in a: web()
    else:
        for n in ([x for x in a if x != "preview"] or CARDS): shot(n, "preview" in a)
