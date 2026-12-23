"""Cut-outs for the careers page: boot, drywall lift, knives, screw gun, tape, mud pan. Each one floats on its own layer.
   python pipeline/crew.py [name ...] [preview]     then: python pipeline/crew.py web"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from studio import *
from mathutils import Euler
import tools as T

DST = os.path.join(HERE, "out", "crew"); os.makedirs(DST, exist_ok=True)


# name: builder, turn (x, y, z degrees), picture height in pixels, front light, sky
PIECES = {
    "boot": (lambda c: T.boot(c), (0, 0, 52), 760, 1.15, 0.2),
    "lift": (lambda c: T.drywall_lift(c), (0, 0, 24), 1040, 0.6, 0.3),
    "knife-a": (lambda c: T.knife12(c), (18, 142, -14), 620, 0.7, 0.55),
    "knife-b": (lambda c: T.knife12(c, mud=False), (-16, -139, -20), 620, 0.75, 0.42),
    "knife-c": (lambda c: T.knife12(c), (22, -28, -26), 560, 0.75, 0.42),
    "screwgun": (lambda c: T.screwgun(c), (-8, -16, 152), 520, 0.62, 0.35),
    "tape": (lambda c: T.taperoll(c), (-14, 10, 28), 380, 0.8, 0.35),
    "pan": (lambda c: T.mudpan(c), (16, -9, 24), 420, 0.8, 0.6),
}


def shot(name, preview):
    reset(); fn, rot, px, front, sky = PIECES[name]; o = fn(bpy.context.scene.collection)
    bpy.context.view_layer.update(); o.matrix_world = Euler([math.radians(a) for a in rot], "XYZ").to_matrix().to_4x4() @ o.matrix_world; bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).data; P = [o.matrix_world @ v.co for v in me.vertices]
    lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)]); c = (lo + hi) / 2 / IN
    d = Vector((0, -1, 0.20)).normalized(); r = max((p / IN - c).length for p in P); dist = r / math.sin(math.radians(9.5))
    sc = bpy.context.scene; sc.render.resolution_x = sc.render.resolution_y = 1000; cam = camera(c + d * dist, c, 19); bpy.context.view_layer.update()
    # frame it tightly
    from bpy_extras.object_utils import world_to_camera_view as w2c
    q = [w2c(sc, cam, p) for p in P]; x0, x1, y0, y1 = min(a.x for a in q), max(a.x for a in q), min(a.y for a in q), max(a.y for a in q)
    w, h = (x1 - x0), (y1 - y0); H = px if not preview else px * 2 // 5; k = 1.04; full = int(H / (h * k)); W_ = full
    k_ = r / 9
    at = lambda *v: tuple(c + Vector(v) * k_)
    key = light("AREA", at(-34, -40, 44), tuple(c), 60 * k_ * k_ * front, "#fff4e8", 24 * k_)
    light("AREA", at(46, 20, -16), tuple(c), 24 * k_ * k_, "#ff6a1c", 22 * k_)                # orange glow from behind and below
    light("AREA", at(-46, 34, 6), tuple(c), 20 * k_ * k_, "#a9c8ff", 24 * k_)                 # cool edge
    light("AREA", at(10, -60, -8), tuple(c), 13 * k_ * k_, "#fff1e4", 60 * k_)
    if name in ("knife-b", "knife-c"):                                                        # a soft reflection that slides off across the blade
        n = Euler([math.radians(a) for a in rot], "XYZ").to_matrix() @ Vector((0, -1, 0)); n = n if n.dot(d) > 0 else -n; m = (2 * d.dot(n) * n - d).normalized(); side = m.cross(Vector((0, 0, 1))).normalized()
        g = light("AREA", tuple(c + (m * 42 + side * 9) * k_), tuple(c + side * 3 * k_), 3.9 * k_ * k_, "#f4f6fa", 14 * k_); g.visible_diffuse = False
    world("#b4bac4" if name in ("knife-b", "knife-c") else "#93a7bf", sky)
    cycles(full, full, spp=24 if preview else 110, transparent=True, exposure=0.12, bounces=6)
    sc.render.use_border = True; sc.render.use_crop_to_border = True; pad = 0.02
    sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = x0 - pad, x1 + pad, y0 - pad, y1 + pad
    shoot(os.path.join(DST, name + ("-p" if preview else "") + ".png"))


def web():
    from PIL import Image
    dst = os.path.join(ROOT, "public", "img", "crew"); os.makedirs(dst, exist_ok=True)
    for n in PIECES:
        p = os.path.join(DST, n + ".png")
        if not os.path.exists(p): continue
        im = Image.open(p); im = im.crop(im.getbbox()); o = os.path.join(dst, n + ".webp"); im.save(o, quality=84, method=6, exact=False); print(n, im.size, os.path.getsize(o) // 1024, "KB")


if __name__ == "__main__":
    a = sys.argv[1:]
    if "web" in a: web()
    else:
        for n in [x for x in a if x in PIECES] or PIECES: shot(n, "preview" in a)
