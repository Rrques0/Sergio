"""Two stand-alone models on clear backgrounds: the broken wall section (quote page) and the house (service-area pages).
   python pipeline/props.py [chunk house] [preview]     then: python pipeline/props.py web"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from studio import *
import walls as W, interior as I, cards as C

DST = os.path.join(HERE, "out", "props"); os.makedirs(DST, exist_ok=True)


# ───────────── broken wall section ─────────────
def chunk():
    W.PPI = 30; w, h = 34, 34; cx, cz = 16.4, 17.0
    p = I.ragged(cx, cz, 7.6, 6.9, 41, 64)
    cr = [[(cx + 5.8, cz + 4.6), (cx + 11, cz + 9), (cx + 14.5, cz + 15.5)], [(cx - 5.8, cz + 4.2), (cx - 11, cz + 7.6), (cx - 15.8, cz + 8.6)], [(cx + 7.0, cz - 1.6), (cx + 13, cz - 3.4), (cx + 17, cz - 2.2)], [(cx - 5.6, cz - 4.4), (cx - 9.6, cz - 9.6), (cx - 11, cz - 16.4)], [(cx + 0.4, cz + 6.8), (cx + 1.9, cz + 12), (cx + 0.4, cz + 16.6)], [(cx + 3.4, cz - 6.0), (cx + 5.0, cz - 11), (cx + 9.2, cz - 16.6)]]
    front = C.face("prop-chunk", w, h, polys=[p], paint="#e9e4d9", seed=15, dirt=0.10, cracks=cr, texture="peel", tex_gain=0.7) + C.rim(p, 8)
    parts = front + C.frame(w, h, at=[0.75, 11.4, 22.6, w - 0.75]) + [place(sheet("back", 0, w, 0, h, seed=7, tl=False, th=False), (0, 4.0, 0))]
    batt = layer("batt", "batt", 12.4, 21.8, 1.6, h - 1.6, lambda x, z, u, v: -1.4 - 0.4 * math.sin(z * .8) * math.sin(x), lambda *a: -3.9, nx=14, nz=40, seed=4, smooth=60); parts.append(batt)
    for o in parts: C.move(o, (-w / 2, 0, 0), 0)
    I.crumbs(-1, -5.5, 34, 21, 13)
    r = random.Random(4)                                       # pieces still in the air
    for i in range(9):
        q = I.ragged(0, 0, r.uniform(.5, 1.5), r.uniform(.4, 1.1), 50 + i, 14); o = prism("bit", q, 0.45, "core" if i % 3 else "paper", b=0.04, seg=1)
        place(o, (r.uniform(-10, 9), -r.uniform(3, 10), r.uniform(5, 27)), (r.uniform(-60, 60), r.uniform(-60, 60), r.uniform(0, 360)))
    return dict(mid=(0, -1.0, 15.2), size=55, az=-122, el=11, fov=22, wh=(900, 860), key=(-46, -62, 52), rim=(60, 14, -6), sky=0.30)


# ───────────── house ─────────────
FT = 12.0


def shader(name, fn, rough=0.8):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = rough
    co = nt.nodes.new("ShaderNodeTexCoord"); fn(nt, b, co.outputs["Object"]); return m


def ramp(nt, fac, a, b_, pos=(0, 1)):
    r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = lin(a); r.color_ramp.elements[1].color = lin(b_); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = pos; nt.links.new(fac, r.inputs[0]); return r.outputs[0]


def noise(nt, vec, scale, detail=4):
    n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; nt.links.new(vec, n.inputs["Vector"]); return n.outputs[0]


def bump(nt, b, h, strength, dist):
    n = nt.nodes.new("ShaderNodeBump"); n.inputs["Strength"].default_value = strength; n.inputs["Distance"].default_value = dist; nt.links.new(h, n.inputs["Height"]); nt.links.new(n.outputs[0], b.inputs["Normal"])


def siding(color, dark):
    def f(nt, b, v):
        s = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(v, s.inputs[0]); m = nt.nodes.new("ShaderNodeMath"); m.operation = "MULTIPLY"; m.inputs[1].default_value = 1 / (0.52 * 0.3048); nt.links.new(s.outputs[2], m.inputs[0])
        fr = nt.nodes.new("ShaderNodeMath"); fr.operation = "FRACT"; nt.links.new(m.outputs[0], fr.inputs[0]); nt.links.new(ramp(nt, fr.outputs[0], color, dark, (0.80, 1.0)), b.inputs["Base Color"])
        iv = nt.nodes.new("ShaderNodeMath"); iv.operation = "SUBTRACT"; iv.inputs[0].default_value = 1; nt.links.new(fr.outputs[0], iv.inputs[1]); bump(nt, b, iv.outputs[0], 0.7, 0.02)
    return shader("siding", f, 0.72)


def shingles():
    def f(nt, b, v):
        uv = nt.nodes.new("ShaderNodeUVMap"); br = nt.nodes.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 1.0; br.inputs["Color1"].default_value = lin("#3c3e41"); br.inputs["Color2"].default_value = lin("#5a5a5b"); br.inputs["Mortar"].default_value = lin("#212325")
        br.inputs["Mortar Size"].default_value = 0.035; br.inputs["Brick Width"].default_value = 1.0; br.inputs["Row Height"].default_value = 0.55; nt.links.new(uv.outputs[0], br.inputs["Vector"]); 
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 0.55; nt.links.new(br.outputs["Color"], mx.inputs[6]); nt.links.new(ramp(nt, noise(nt, v, 1.4, 6), "#8a8a8a", "#ffffff"), mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs["Base Color"])
        bump(nt, b, br.outputs["Fac"], -0.5, 0.03)
    return shader("shingles", f, 0.9)


def stone():
    def f(nt, b, v):
        s = nt.nodes.new("ShaderNodeMapping"); s.inputs["Scale"].default_value = (1.0, 1.0, 1.9); nt.links.new(v, s.inputs[0])
        vo = nt.nodes.new("ShaderNodeTexVoronoi"); vo.feature = "F1"; vo.inputs["Scale"].default_value = 3.4; nt.links.new(s.outputs[0], vo.inputs["Vector"]); ed = nt.nodes.new("ShaderNodeTexVoronoi"); ed.feature = "DISTANCE_TO_EDGE"; ed.inputs["Scale"].default_value = 3.4; nt.links.new(s.outputs[0], ed.inputs["Vector"])
        sp = nt.nodes.new("ShaderNodeSeparateColor"); nt.links.new(vo.outputs["Color"], sp.inputs[0]); c = ramp(nt, sp.outputs[0], "#7d7467", "#c0b39f"); mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; nt.links.new(ramp(nt, ed.outputs[0], "#000000", "#ffffff", (0.0, 0.07)), mx.inputs[0]); mx.inputs[6].default_value = lin("#57524a"); nt.links.new(c, mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs["Base Color"])
        bump(nt, b, ramp(nt, ed.outputs[0], "#000000", "#ffffff", (0.0, 0.16)), 0.9, 0.05)
    return shader("stone", f, 0.88)


def grass():
    def f(nt, b, v):
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; nt.links.new(noise(nt, v, 0.5, 3), mx.inputs[0]); nt.links.new(ramp(nt, noise(nt, v, 26, 6), "#2c4a16", "#7fa544", (0.32, 0.72)), mx.inputs[6]); nt.links.new(ramp(nt, noise(nt, v, 22, 6), "#38591c", "#93b553", (0.32, 0.72)), mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs["Base Color"])
        bump(nt, b, noise(nt, v, 30, 6), 0.9, 0.05)
    return shader("grass", f, 0.95)


def flat(name, a, b2, scale=3, rough=0.85, bmp=0.0):
    def f(nt, b, v):
        n = noise(nt, v, scale, 6); nt.links.new(ramp(nt, n, a, b2, (0.3, 0.7)), b.inputs["Base Color"])
        if bmp: bump(nt, b, n, bmp, 0.02)
    return shader(name, f, rough)


def bx(x0, x1, y0, y1, z0, z1, m, b=0.05): return box("b", ((x1 - x0) * FT, (y1 - y0) * FT, (z1 - z0) * FT), m, at=((x0 + x1) / 2 * FT, (y0 + y1) / 2 * FT, (z0 + z1) / 2 * FT), b=b * FT, seg=2)


def gable(x0, x1, y0, y1, z, pitch, axis, roof, wallm, trim, over=1.1, t=0.42):
    """A gable roof over a box: two slopes, filled gable ends, fascia. axis is the ridge direction."""
    flip = axis == "y"; a0, a1, b0, b1 = (y0, y1, x0, x1) if flip else (x0, x1, y0, y1); mid = (b0 + b1) / 2; rise = (b1 - b0) / 2 * pitch
    P = lambda a, b, zz: ((b, a, zz) if flip else (a, b, zz)); up = lambda b: z + (rise - abs(b - mid) * pitch)
    for s in (-1, 1):
        e = mid + s * ((b1 - b0) / 2 + over); L = math.hypot(e - mid, up(mid) - up(e)); A0, A1 = a0 - over, a1 + over
        V = [P(A0, mid, up(mid) + t), P(A1, mid, up(mid) + t), P(A1, e, up(e) + t), P(A0, e, up(e) + t), P(A0, mid, up(mid)), P(A1, mid, up(mid)), P(A1, e, up(e)), P(A0, e, up(e))]
        F = [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (0, 3, 7, 4), (1, 5, 6, 2)]; ln = A1 - A0
        uv = [(0, 0), (ln, 0), (ln, L), (0, L)] + [(0, 0)] * 16
        o = mesh_obj("roof", [tuple(c * FT for c in v) for v in V], F, roof, uv=[(q[0] * 0.75, q[1] * 0.75) for q in uv], smooth=None); fix_normals(o)
        # white edge boards
        for k in (A0, A1):
            q = [P(k, mid, up(mid) + t + .06), P(k, e, up(e) + t + .06)]; sweep("f", [tuple(c * FT for c in v) for v in q], 0.30 * FT, trim, seg=4, flat=(0.5, 1.0))
        q = [P(A0, e, up(e) + .16), P(A1, e, up(e) + .16)]; sweep("g", [tuple(c * FT for c in v) for v in q], 0.22 * FT, trim, seg=8)
    for k in (a0, a1):
        V = [P(k, b0, z), P(k, b1, z), P(k, mid, z + rise)]; d = 0.02 if k == a0 else -0.02
        o = mesh_obj("gab", [tuple(c * FT for c in v) for v in V], [(0, 1, 2)], wallm, smooth=None)
    return z + rise


def windw(cx, cz, w, h, y, trim, glass, side="front", grid=(2, 2)):
    """Window on a wall that faces -Y (front) or +X / -X (side)."""
    def B(u0, u1, d0, d1, z0, z1, m, b=0.03):
        if side == "front": return bx(u0, u1, y - d1, y - d0, z0, z1, m, b)
        s = 1 if side == "right" else -1; lo, hi = sorted((y + s * d0, y + s * d1)); return bx(lo, hi, u0, u1, z0, z1, m, b)
    x0, x1, z0, z1 = cx - w / 2, cx + w / 2, cz - h / 2, cz + h / 2; f = 0.34
    B(x0, x1, -0.05, 0.03, z0, z1, glass, 0.0)
    for a in ((x0 - f, x0, z0 - f, z1 + f), (x1, x1 + f, z0 - f, z1 + f), (x0, x1, z1, z1 + f), (x0, x1, z0 - f, z0)): B(a[0], a[1], -0.02, 0.18, a[2], a[3], trim)
    B(x0 - f - .1, x1 + f + .1, 0, 0.34, z0 - f - .16, z0 - f + .02, trim)
    for i in range(1, grid[0]): B(x0 + w * i / grid[0] - .06, x0 + w * i / grid[0] + .06, 0, 0.10, z0, z1, trim, 0.01)
    for i in range(1, grid[1]): B(x0, x1, 0, 0.12 if grid[1] == 2 else 0.1, z0 + h * i / grid[1] - .07, z0 + h * i / grid[1] + .07, trim, 0.01)


def shrub(x, y, r, m, seed, squash=0.85):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1.0); rr = random.Random(seed); D = [(Vector((rr.gauss(0, 1), rr.gauss(0, 1), rr.gauss(0, 1))).normalized(), rr.uniform(4, 15), rr.uniform(0, 6)) for _ in range(16)]
    for v in bm.verts:
        n = v.co.normalized(); k = 1 + sum(math.sin(n.dot(d) * f + p) for d, f, p in D) * 0.028 + rr.uniform(-.055, .055); v.co = Vector((n.x * k, n.y * k, n.z * k * squash))
    me = bpy.data.meshes.new("shrub"); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new("shrub", me); link(o); me.materials.append(m); o.scale = (r * FT * IN,) * 3; o.location = Vector((x, y, r * squash * 0.72)) * FT * IN; return o


def house():
    sid, sid2, st, roof, gr = siding("#c4b7a2", "#8f8573"), siding("#a99c88", "#776d5e"), stone(), shingles(), grass()
    trim = I.plain("trim", "#f2efe8", 0.5); con = flat("concrete", "#b5b1a8", "#c9c5bc", 2.2); soil = flat("soil", "#3b2a1c", "#5b4229", 5, 0.95, 0.8); leaf = flat("leaf", "#1f3a14", "#4f7a2c", 16, 0.8, 0.9); leaf2 = flat("leaf2", "#35521d", "#7f9a3d", 14, 0.8, 0.9); mulch = flat("mulch", "#2f2018", "#4a3325", 9, 0.95, 0.8)
    gl = bpy.data.materials.new("glass"); gl.use_nodes = True; b = gl.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = lin("#22303c"); b.inputs["Roughness"].default_value = 0.06; b.inputs["Metallic"].default_value = 0.35; b.inputs["Emission Color"].default_value = lin("#ffb066"); b.inputs["Emission Strength"].default_value = 0.10
    warm = bpy.data.materials.new("glasswarm"); warm.use_nodes = True; b = warm.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = lin("#4a3a28"); b.inputs["Roughness"].default_value = 0.08; b.inputs["Emission Color"].default_value = lin("#ffc27a"); b.inputs["Emission Strength"].default_value = 0.75
    door = I.plain("door", "#c2410c", 0.42)
    # ground
    bx(-31, 35, -27, 30, -3.4, -0.35, soil, 0.35); bx(-31.05, 35.05, -27.05, 30.05, -0.75, 0, gr, 0.3)
    bx(-19.5, 1.0, -27.1, -9.6, -0.3, 0.10, con, 0.04); [bx(-19.5, 1.0, y - .05, y + .05, 0.05, 0.115, mulch, 0) for y in (-21.4, -15.6)]; bx(-9.35, -9.25, -27.1, -9.6, 0.05, 0.115, mulch, 0)
    bx(17.6, 22.6, -21, -9.4, -0.2, 0.10, con, 0.04); bx(1.0, 22.6, -23, -19.2, -0.2, 0.098, con, 0.04)
    # masses
    bx(-1, 30, 0, 27, 0, 19, sid); bx(-1, 30.02, -0.04, 27, 0, 3.4, st)                                  # two-storey body
    bx(1.0, 14.0, -3.2, 4, 0, 19.6, sid2); bx(0.96, 14.04, -3.26, 4, 0, 3.4, st)                          # front bay
    bx(-20.5, 2.0, -9.5, 15, 0, 10, sid); bx(-20.54, 2.04, -9.56, 15, 0, 3.4, st)                         # garage
    gable(-1, 30, 0, 27, 19, 0.62, "x", roof, sid, trim); gable(1.0, 14.0, -3.2, 13.5, 19.6, 0.78, "y", roof, sid2, trim); gable(-20.5, 2.0, -9.5, 15, 10, 0.60, "y", roof, sid2, trim)
    # garage door
    bx(-17.6, -0.9, -9.72, -9.4, 0, 8.3, trim, 0.05); 
    for i in range(4):
        z0 = 0.15 + i * 1.95; bx(-16.9, -1.6, -9.86, -9.6, z0, z0 + 1.88, I.plain("gd", "#e9e5dc", 0.5), 0.05)
        for k in range(4):
            x = -16.4 + k * 3.78
            if i == 3: bx(x, x + 3.2, -9.90, -9.7, z0 + .38, z0 + 1.5, warm, 0.02); bx(x + 1.55, x + 1.65, -9.95, -9.7, z0 + .38, z0 + 1.5, trim, 0)
            else: bx(x, x + 3.2, -9.93, -9.7, z0 + .34, z0 + 1.54, I.plain("gp", "#f3f0e8", 0.5), 0.09)
    windw(-9.25, 13.4, 3.6, 2.5, -9.5, trim, gl, grid=(3, 2))
    # windows
    windw(7.5, 13.6, 7.6, 5.0, -3.2, trim, gl, grid=(4, 2)); windw(7.5, 5.8, 7.6, 5.0, -3.2, trim, warm, grid=(4, 2)); windw(7.5, 22.0, 2.0, 2.0, -3.2, trim, gl)
    windw(20.0, 13.8, 3.6, 4.8, 0, trim, gl); windw(26.0, 13.8, 3.6, 4.8, 0, trim, warm); windw(26.2, 5.6, 4.4, 4.8, 0, trim, warm, grid=(3, 2))
    for yy in (6.5, 19.5): windw(yy, 13.8, 3.6, 4.8, 30, trim, gl, "right"); windw(yy, 5.8, 3.6, 4.8, 30, trim, gl if yy < 10 else warm, "right")
    for yy in (0.0, 8.5): windw(yy, 6.0, 3.4, 4.2, -20.5, trim, gl, "left")
    for yy in (18.5,): windw(yy, 14.6, 3.4, 4.4, -1, trim, gl, "left")
    # porch
    bx(14.4, 31.0, -8.4, 0, 0, 1.25, con, 0.05); bx(17.4, 22.8, -9.6, -8.3, 0, 0.62, con, 0.04)
    for x in (15.2, 23.2, 30.2):
        bx(x - .85, x + .85, -8.1, -6.4, 1.25, 4.3, st, 0.05); bx(x - .98, x + .98, -8.23, -6.27, 4.3, 4.6, trim, 0.05); bx(x - .42, x + .42, -7.67, -6.83, 4.6, 9.6, trim, 0.05)
    bx(14.2, 31.2, -8.3, -6.2, 9.6, 10.5, trim, 0.05)
    V = [(13.6, -9.4, 10.4), (32.0, -9.4, 10.4), (32.0, 0.1, 13.4), (13.6, 0.1, 13.4), (13.6, -9.4, 10.0), (32.0, -9.4, 10.0), (32.0, 0.1, 13.0), (13.6, 0.1, 13.0)]
    o = mesh_obj("proof", [tuple(c * FT for c in v) for v in V], [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (0, 3, 7, 4), (1, 5, 6, 2)], roof, uv=[(0, 0), (13.8, 0), (13.8, 7.4), (0, 7.4)] + [(0, 0)] * 16, smooth=None); fix_normals(o)
    sweep("g", [(13.6 * FT, -9.5 * FT, 10.1 * FT), (32 * FT, -9.5 * FT, 10.1 * FT)], 0.24 * FT, trim, seg=8)
    bx(17.6, 21.4, -0.22, 0.1, 1.25, 8.9, trim, 0.05); bx(18.05, 20.95, -0.34, 0, 1.3, 8.4, door, 0.05); bx(18.7, 20.3, -0.40, -0.2, 5.4, 7.6, warm, 0.03)
    for z0, z1 in ((1.8, 3.2), (3.5, 4.9)): bx(18.5, 19.4, -0.42, -0.2, z0, z1, door, 0.06); bx(19.6, 20.5, -0.42, -0.2, z0, z1, door, 0.06)
    # beds, shrubs, trees
    bx(1.4, 13.8, -6.6, -3.2, -0.1, 0.22, mulch, 0.1); bx(23.2, 31.4, -11.8, -8.4, -0.1, 0.22, mulch, 0.1)
    for i, (x, y, r) in enumerate([(2.7, -4.9, 1.25), (5.0, -5.2, 1.5), (7.6, -5.0, 1.3), (10.0, -5.2, 1.55), (12.5, -4.9, 1.25), (24.4, -10.2, 1.3), (26.7, -10.4, 1.55), (29.3, -10.2, 1.35), (-21.8, -10.6, 1.2), (-22.6, 3, 1.4), (-22.6, 9, 1.5), (32.4, 3, 1.6), (32.6, 9, 1.5), (32.4, 21, 1.7)]): shrub(x, y, r, leaf if i % 3 else leaf2, 30 + i)
    bark = flat("bark", "#3a2b1f", "#5c4634", 6, 0.95, 0.8)
    for x, y, h, r, sd in ((-25.5, -6.5, 9, 4.6, 3), (31.0, -18, 7.5, 3.7, 8)):
        sweep("trunk", [(x * FT, y * FT, 0), ((x + .2) * FT, y * FT, h * .5 * FT), ((x - .1) * FT, (y + .1) * FT, h * 1.1 * FT)], 0.42 * FT, bark, seg=12, smooth_n=4)
        q = random.Random(sd)
        for k in range(9): a = k * 2.4; d = r * 0.52 * math.sqrt(k / 9); s = shrub(x + d * math.cos(a), y + d * math.sin(a), r * q.uniform(.42, .62), leaf if k % 2 else leaf2, sd * 20 + k, 0.9); s.location.z = (h + r * (0.75 - 0.5 * k / 9) + q.uniform(-.4, .6)) * FT * IN
    return dict(mid=(1.0 * FT, 1 * FT, 9.5 * FT), size=88 * FT, az=-116, el=17, fov=20, wh=(1200, 860), key=(-60, -50, 62), rim=(66, 10, 10), sky=0.62)


PROPS = {"chunk": chunk, "house": house}


def shot(name, preview):
    reset(); c = PROPS[name](); k = c["size"] / 45; mid = Vector(c["mid"]); at = lambda v: tuple(mid + Vector(v) * k)
    house_ = name == "house"
    world("#a9c3e6" if house_ else "#a4b4c8", c["sky"])
    light("AREA", at(c["key"]), tuple(mid), (150 if house_ else 74) * k * k, "#ffe9cf" if house_ else "#fff3e4", (16 if house_ else 26) * k)
    light("AREA", at(c["rim"]), tuple(mid), (16 if house_ else 20) * k * k, "#ff8a45", 26 * k)
    light("AREA", at((-20, 60, 40)), tuple(mid), 18 * k * k, "#b9d0ff", 30 * k)
    w, h = c["wh"]; q = 0.45 if preview else 1
    cycles(int(w * q), int(h * q), spp=24 if preview else 110, transparent=True, exposure=0.0, bounces=5)
    az, el = math.radians(c["az"]), math.radians(c["el"]); d = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
    camera(mid + d * (c["size"] * 0.5 / math.tan(math.radians(c["fov"] / 2)) * 0.80), mid, c["fov"])
    shoot(os.path.join(DST, name + ("-p" if preview else "") + ".png"))


def web():
    from PIL import Image
    dst = os.path.join(ROOT, "public", "img", "props"); os.makedirs(dst, exist_ok=True)
    for n in PROPS:
        p = os.path.join(DST, n + ".png")
        if not os.path.exists(p): continue
        im = Image.open(p); im = im.crop(im.getbbox()); im.thumbnail((900, 900), Image.LANCZOS); o = os.path.join(dst, n + ".webp"); im.save(o, quality=86, method=6); print(n, im.size, os.path.getsize(o) // 1024, "KB")


if __name__ == "__main__":
    a = sys.argv[1:]
    if "web" in a: web()
    else:
        for n in [x for x in a if x in PROPS] or PROPS: shot(n, "preview" in a)
