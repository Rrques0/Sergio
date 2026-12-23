"""Bakes the light that a browser cannot work out live: light bouncing off the floor and walls, and the soft
shade where things meet. Each big surface is photographed square-on, so one small picture covers all of its layers.

   python pipeline/bake.py R|L|F     renders one surface  -> pipeline/out/bake/*.npy
   python pipeline/bake.py pack      builds the two images -> public/3d/tex/bake_{lamp,ao}.webp
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from kit import *

PX, GUT = 8, 16                       # pixels per inch, gutter
SIZE = {"R": (128, 97), "L": (108, 97), "F": (132, 108)}            # inches
AT = {"R": (GUT, GUT), "L": (GUT * 2 + 128 * PX, GUT), "F": (GUT, GUT * 2 + 97 * PX)}
ATLAS = (GUT * 3 + (128 + 108) * PX, GUT * 3 + (97 + 108) * PX)
FLAT = (AT["F"][0] + 132 * PX + GUT, AT["F"][1])                    # corner of the block of plain values
PLAIN = {"side": 0, "joist": 1}                                     # 64 px squares, side by side
KEEP = ("work-light", "work-light-head", "work-light-led", "bucket", "t-square")
DIR = os.path.join(HERE, "out", "bake"); os.makedirs(DIR, exist_ok=True)


def light_uv(ob):
    """Second set of texture coordinates: where each face sits in the baked pictures."""
    me = ob.data
    if ob.type != "MESH" or not len(me.loops): return
    if me.uv_layers.get("light"): return
    old = me.uv_layers.get("mask"); mask = None          # keep the order: picture, light, mask
    if old:
        mask = np.empty(len(me.loops) * 2, np.float32); old.data.foreach_get("uv", mask); me.uv_layers.remove(old)
    part, wall = ob.get("part"), ob.get("wall")
    uv = me.uv_layers.new(name="light")
    if uv is None: return
    M = np.array(ob.matrix_world); N = np.linalg.inv(M[:3, :3]).T
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", co); co = (co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]) / IN
    nr = np.empty(len(me.polygons) * 3); me.polygons.foreach_get("normal", nr); nr = nr.reshape(-1, 3) @ N.T
    nr /= np.linalg.norm(nr, axis=1, keepdims=True) + 1e-12
    vi = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", vi)
    lt = np.empty(len(me.polygons), int); me.polygons.foreach_get("loop_total", lt)
    n = np.repeat(nr, lt, axis=0); p = co[vi]
    out = np.zeros((len(vi), 2))
    k = PLAIN["joist" if part == "joist" else "side"]
    out[:] = (FLAT[0] + 64 * k + 32, FLAT[1] + 32)
    for w, sel, u, v in (("R", n[:, 1] < -0.6, p[:, 0], p[:, 2]), ("L", n[:, 0] > 0.6, p[:, 1] + 108, p[:, 2]), ("F", n[:, 2] > 0.6, p[:, 0], p[:, 1] + 108)):
        if w != wall: continue
        W, H = SIZE[w]
        m = sel & (u > -1) & (u < W + 1) & (v > -1) & (v < H + 1)
        out[m, 0] = AT[w][0] + np.clip(u[m], 0.05, W - 0.05) * PX
        out[m, 1] = AT[w][1] + (H - np.clip(v[m], 0.05, H - 0.05)) * PX
    out[:, 0] /= ATLAS[0]; out[:, 1] = 1 - out[:, 1] / ATLAS[1]     # Blender counts up from the bottom
    uv.data.foreach_set("uv", out.ravel())
    if mask is not None: me.uv_layers.new(name="mask").data.foreach_set("uv", mask)
    me.uv_layers.active_index = 0


def white_to_camera():
    """The camera sees every surface as plain white; bounced rays still see the real colors."""
    for m in bpy.data.materials:
        nt = m.node_tree
        if not nt: continue
        o = next((x for x in nt.nodes if x.type == "OUTPUT_MATERIAL"), None)
        if not o or not o.inputs[0].links: continue
        src = o.inputs[0].links[0].from_socket
        lp, mx, df = nt.nodes.new("ShaderNodeLightPath"), nt.nodes.new("ShaderNodeMixShader"), nt.nodes.new("ShaderNodeBsdfDiffuse")
        df.inputs[0].default_value = (1, 1, 1, 1)
        nt.links.new(lp.outputs["Is Camera Ray"], mx.inputs[0]); nt.links.new(src, mx.inputs[1]); nt.links.new(df.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], o.inputs[0])


def ortho(wall):
    W, H = SIZE[wall]
    cd = bpy.data.cameras.new("o"); ob = bpy.data.objects.new("o", cd); link(ob)
    cd.type = "ORTHO"; cd.sensor_fit = "HORIZONTAL"; cd.ortho_scale = W * IN; cd.clip_start, cd.clip_end = 0.0001, 20
    eye, rot = {"R": ((W / 2, -0.7, H / 2), (90, 0, 0)), "L": ((0.7, -W / 2, H / 2), (90, 0, 90)), "F": ((W / 2, -H / 2, 1.7), (0, 0, 0))}[wall]
    ob.location = Vector(eye) * IN; ob.rotation_euler = [math.radians(a) for a in rot]
    bpy.context.scene.camera = ob
    return W * PX, H * PX


def render(wall, spp=96):
    from studio import cycles, light, world
    import scene as SC
    reset(); r, kit = SC.assemble()
    for k, o in kit.items():
        if k not in KEEP: o.hide_render = True
    for o in r.items:                                    # paper-thin coats would leave their outline in the picture
        if o["part"] in ("tape", "coat-1", "coat-2", "coat-3", "skim", "primer", "paint"): o.hide_render = True
    hd = kit["work-light-head"]; f = hd.rotation_euler.to_matrix() @ Vector((0, -1, 0))
    e = Vector(SC.LAYOUT["rest"]["work-light-head"]["at"]) + f * 3.4
    bpy.data.materials["led"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0
    white_to_camera()
    w, h = ortho(wall)
    s = cycles(w, h, spp=spp, bounces=5, clamp=8)
    s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_depth = "32"
    spot = light("SPOT", e, e + f * 50, 1500, "#fff0da", 5, spot=116, blend=0.6)
    wd = world("#ffffff", 0)
    bg = wd.node_tree.nodes["Background"].inputs[1]

    def go(name, bounces):
        s.cycles.max_bounces = bounces; s.cycles.diffuse_bounces = min(4, bounces)
        p = os.path.join(DIR, f"{wall}_{name}.exr"); s.render.filepath = p
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(p); a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a)
        return a.reshape(h, w, 4)[::-1, :, :3].copy()
    full = go("full", 5); direct = go("direct", 0)
    spot.hide_render = True; bg.default_value = 1
    amb = go("amb", 2)
    np.save(os.path.join(DIR, f"{wall}_lamp.npy"), np.maximum(full - direct, 0)); np.save(os.path.join(DIR, f"{wall}_ao.npy"), amb.mean(2))
    print(wall, "bounce p50/p99", np.percentile(full - direct, 50).round(3), np.percentile(full - direct, 99).round(3), "ambient p50", np.percentile(amb, 50).round(3))


def pack():
    from PIL import Image
    A, B = ATLAS
    lamp, ao = np.zeros((B, A, 3), np.float32), np.ones((B, A), np.float32)
    parts = {w: (np.load(os.path.join(DIR, f"{w}_lamp.npy")), np.load(os.path.join(DIR, f"{w}_ao.npy"))) for w in "RLF"}
    top = max(np.percentile(l, 99.7) for l, _ in parts.values())
    for w, (l, a) in parts.items():
        a = np.clip(a, 0.03, 1); l = np.clip(l / top / np.maximum(a, 0.12)[..., None], 0, None)   # the page multiplies by the shade again
        x, y = AT[w]; H, W = a.shape; g = GUT // 2
        ao[y - g:y + H + g, x - g:x + W + g] = np.pad(a, g, mode="edge")
        lamp[y - g:y + H + g, x - g:x + W + g] = np.pad(l, ((g, g), (g, g), (0, 0)), mode="edge")
    mean = parts["R"][0].mean((0, 1)) / top
    for k, (a, l) in {"side": (0.62, 1.0), "joist": (0.42, 0.25)}.items():
        x = FLAT[0] + 64 * PLAIN[k]; ao[FLAT[1]:FLAT[1] + 64, x:x + 64] = a; lamp[FLAT[1]:FLAT[1] + 64, x:x + 64] = mean * l / a
    k = 1 / np.percentile(lamp, 99.9); lamp = np.clip(lamp * k, 0, 1)
    enc = np.where(lamp <= 0.0031308, lamp * 12.92, 1.055 * lamp ** (1 / 2.4) - 0.055)
    dst = os.path.join(ROOT, "public", "3d", "tex")
    for name, arr, q in (("bake_lamp", enc, 84), ("bake_ao", ao, 84)):
        im = Image.fromarray((np.clip(arr, 0, 1) * 255 + np.random.default_rng(1).random(arr.shape)).clip(0, 255).astype(np.uint8)).convert("RGB")
        for sub, sc in (("", 1), ("s", 0.5)):
            p = os.path.join(dst, sub, name + ".webp"); im.resize((int(A * sc), int(B * sc)), Image.LANCZOS).save(p, quality=q, method=6)
            print(name, sub or "full", os.path.getsize(p) // 1024, "KB")


if __name__ == "__main__":
    for a in sys.argv[1:]: pack() if a == "pack" else render(a)
