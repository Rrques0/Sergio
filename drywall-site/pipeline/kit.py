"""Small modeling kit on top of Blender. Every size you pass in is in inches."""
import bpy, bmesh, json, math, os, random
import numpy as np
from mathutils import Vector, Matrix, Quaternion

IN = 0.0254
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TEX = os.path.join(HERE, "out", "tex")
MATS = json.load(open(os.path.join(ROOT, "src/components/three/kit/materials.json")))
LUM = json.load(open(os.path.join(TEX, "lumber.json"))) if os.path.exists(os.path.join(TEX, "lumber.json")) else None


# ───────────── scene ─────────────
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.unit_settings.system = "METRIC"
    return s


def coll(name, parent=None):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(c)
    return c


# ───────────── materials (same numbers the website uses) ─────────────
def lin(h):
    h = h.lstrip("#")
    v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in v) + (1.0,)


def image(name, data=False):
    im = bpy.data.images.get(name + ".png")
    if not im:
        im = bpy.data.images.load(os.path.join(TEX, name + ".png"))
        im.name = name + ".png"
    im.colorspace_settings.name = "Non-Color" if data else "sRGB"
    return im


def tile_of(mat):
    if isinstance(mat, bpy.types.Material): mat = mat.name
    t = MATS.get(mat, {}).get("tile", 12)
    return (t[0], t[1]) if isinstance(t, list) else (t, t)


def material(name, **over):
    key = name if not over else name + "_" + "_".join(f"{k}{v}" for k, v in sorted(over.items()))
    m = bpy.data.materials.get(key)
    if m:
        return m
    d = dict(MATS[name]); d.update(over)
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    if not b:
        b = nt.nodes.new("ShaderNodeBsdfPrincipled")
        o = nt.nodes.get("Material Output") or nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(b.outputs[0], o.inputs[0])
    col = lin(d.get("color", "#ffffff"))
    b.inputs["Base Color"].default_value = col
    b.inputs["Roughness"].default_value = d.get("roughness", 0.7)
    b.inputs["Metallic"].default_value = d.get("metalness", 0)
    if d.get("map"):
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = image(d["map"])
        if "color" in d:
            mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1
            nt.links.new(t.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = col
            nt.links.new(mx.outputs[2], b.inputs["Base Color"])
        else:
            nt.links.new(t.outputs[0], b.inputs["Base Color"])
    if d.get("roughnessMap"):
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = image(d["roughnessMap"], True)
        mu = nt.nodes.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = d.get("roughness", 1)
        nt.links.new(t.outputs[0], mu.inputs[0]); nt.links.new(mu.outputs[0], b.inputs["Roughness"])
    if d.get("normalMap"):
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = image(d["normalMap"], True)
        n = nt.nodes.new("ShaderNodeNormalMap"); n.inputs[0].default_value = d.get("normalScale", 1)
        nt.links.new(t.outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], b.inputs["Normal"])
    if d.get("clearcoat"):
        b.inputs["Coat Weight"].default_value = d["clearcoat"]; b.inputs["Coat Roughness"].default_value = 0.18
    if d.get("sss"):
        b.inputs["Subsurface Weight"].default_value = d["sss"]; b.inputs["Subsurface Radius"].default_value = (0.012, 0.009, 0.006)
        b.inputs["Subsurface Scale"].default_value = 0.4
    if d.get("emissive"):
        b.inputs["Emission Color"].default_value = lin(d["emissive"]); b.inputs["Emission Strength"].default_value = d.get("emissiveIntensity", 1)
    if d.get("alphaMap"):
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = image(d["alphaMap"], True); t.extension = "EXTEND"
        u = nt.nodes.new("ShaderNodeUVMap"); u.uv_map = "mask"
        nt.links.new(u.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], b.inputs["Alpha"])
    if d.get("opacity", 1) < 1:
        b.inputs["Transmission Weight"].default_value = 1; b.inputs["IOR"].default_value = 1.05
    return m


# ───────────── mesh → object ─────────────
def link(ob, c=None):
    (c or bpy.context.scene.collection).objects.link(ob)
    return ob


def mesh_obj(name, V, F, mats, uv=None, fmat=None, smooth=35, c=None, box_uv=True, seed=None):
    """V in inches. uv: per-loop list or None for box mapping. fmat: material index per face."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([(v[0] * IN, v[1] * IN, v[2] * IN) for v in V], [], [tuple(f) for f in F])
    mats = [mats] if isinstance(mats, (str, bpy.types.Material)) else mats
    for m in mats:
        me.materials.append(material(m) if isinstance(m, str) else m)
    if fmat is not None:
        me.polygons.foreach_set("material_index", list(fmat))
    ob = bpy.data.objects.new(name, me)
    if uv is not None:
        l = me.uv_layers.new(name="UVMap")
        l.data.foreach_set("uv", np.asarray(uv, dtype=np.float32).ravel())
    elif box_uv:
        box_map(me, [m if isinstance(m, str) else "paper" for m in mats], seed)
    shade(me, smooth)
    link(ob, c)
    return ob


def shade(me, angle):
    if angle is None:
        return
    me.shade_smooth()
    if angle < 180:
        me.set_sharp_from_angle(angle=math.radians(angle))


def box_map(me, mats, seed=None):
    """Project textures straight on, at true scale. seed shifts them so repeats don't line up."""
    r = random.Random(seed)
    off = (r.random(), r.random()) if seed is not None else (0, 0)
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    uv = me.uv_layers[0].data
    vs = me.vertices
    for p in me.polygons:
        t = tile_of(mats[min(p.material_index, len(mats) - 1)])
        n = p.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            co = vs[me.loops[li].vertex_index].co / IN
            u, v = [(co.y, co.z), (co.x, co.z), (co.x, co.y)][ax]
            uv[li].uv = (u / t[0] + off[0], v / t[1] + off[1])


def bevel(ob, w=0.06, seg=2, angle=30, harden=True):
    m = ob.modifiers.new("Bevel", "BEVEL")
    m.width = w * IN; m.segments = seg; m.limit_method = "ANGLE"; m.angle_limit = math.radians(angle)
    m.harden_normals = harden; m.use_clamp_overlap = True
    ob.data.shade_smooth()
    return ob


def subsurf(ob, lv=2):
    m = ob.modifiers.new("Subsurf", "SUBSURF"); m.levels = lv; m.render_levels = lv
    return ob


def solidify(ob, t, off=-1):
    m = ob.modifiers.new("Solid", "SOLIDIFY"); m.thickness = t * IN; m.offset = off
    return ob


def apply(ob):
    """Bake modifiers into the mesh."""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    me.name = ob.name
    ob.modifiers.clear()
    ob.data = me
    return ob


def place(ob, loc=(0, 0, 0), rot=(0, 0, 0)):
    ob.location = Vector(loc) * IN
    ob.rotation_euler = [math.radians(a) for a in rot]
    return ob


def join(name, obs, c=None):
    """Weld several objects into one part (keeps their materials)."""
    for o in obs:
        if o.modifiers:
            apply(o)
    bm = bmesh.new()
    mats, V = [], None
    out = bpy.data.meshes.new(name)
    bpy.context.view_layer.update()
    for o in obs:
        me = o.data.copy()
        me.transform(o.matrix_world)
        if o.matrix_world.determinant() < 0:
            me.flip_normals()
        remap = []
        for m in me.materials:
            if m not in mats: mats.append(m)
            remap.append(mats.index(m))
        idx = np.zeros(len(me.polygons), dtype=np.int32); me.polygons.foreach_get("material_index", idx)
        if remap:
            me.polygons.foreach_set("material_index", np.array(remap, dtype=np.int32)[np.clip(idx, 0, len(remap) - 1)])
        if me.uv_layers: me.uv_layers[0].name = "UVMap"
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    bm.to_mesh(out); bm.free()
    for m in mats: out.materials.append(m)
    for o in obs: bpy.data.objects.remove(o, do_unlink=True)
    ob = bpy.data.objects.new(name, out)
    link(ob, c)
    return ob


def copy(ob, name=None, c=None):
    o = bpy.data.objects.new(name or ob.name, ob.data)
    for k in ob.keys():
        if not k.startswith("_"): o[k] = ob[k]
    link(o, c)
    return o


# ───────────── shapes ─────────────
def box(name, size, mat, at=(0, 0, 0), b=0.05, seg=2, c=None, seed=None):
    x, y, z = [s / 2 for s in size]
    V = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    F = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    ob = mesh_obj(name, V, F, mat, c=c, seed=seed)
    if b: bevel(ob, b, seg)
    return place(ob, at)


def prism(name, pts, depth, mat, b=0.04, seg=2, c=None, plane="XZ", seed=None):
    """Extrude a 2D outline (counter-clockwise). plane XZ: thickness runs along Y, centered."""
    n = len(pts)
    V = [(p[0], -depth / 2, p[1]) for p in pts] + [(p[0], depth / 2, p[1]) for p in pts]
    F = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    F += [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    ob = mesh_obj(name, V, F, mat, c=c, seed=seed)
    fix_normals(ob)
    if b: bevel(ob, b, seg)
    return ob


def fix_normals(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free()
    return ob


def fillet(pts, r, n=5, closed=False):
    """Round the corners of a polyline. r: one radius or one per point."""
    out, m = [], len(pts)
    P = [Vector((p[0], p[1])) for p in pts]
    for i in range(m):
        ri = r[i] if isinstance(r, (list, tuple)) else r
        if (not closed and i in (0, m - 1)) or ri <= 0:
            out.append(tuple(P[i])); continue
        a, b, c = P[i - 1], P[i], P[(i + 1) % m]
        u, v = (a - b), (c - b)
        lu, lv = u.length, v.length
        u.normalize(); v.normalize()
        ang = u.angle(v)
        if ang > 3.10 or ang < 0.05:
            out.append(tuple(b)); continue
        d = min(ri / math.tan(ang / 2), lu * 0.48, lv * 0.48)
        rr = d * math.tan(ang / 2)
        ctr = b + (u + v).normalized() * (rr / math.sin(ang / 2))
        s, e = b + u * d - ctr, b + v * d - ctr
        a0 = math.atan2(s.y, s.x); a1 = math.atan2(e.y, e.x)
        da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        for k in range(n + 1):
            t = a0 + da * k / n
            out.append((ctr.x + rr * math.cos(t), ctr.y + rr * math.sin(t)))
    return out


def lathe(name, prof, mat, seg=48, c=None, smooth=32, tile=None, uv01=False, fm=None):
    """Spin a (radius, z) profile around Z."""
    n = len(prof)
    V, F, UV, fmat = [], [], [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        V += [(p[0] * math.cos(a), p[0] * math.sin(a), p[1]) for p in prof]
    L = [0]
    for i in range(1, n):
        L.append(L[-1] + math.dist(prof[i], prof[i - 1]))
    first = mat if isinstance(mat, (str, bpy.types.Material)) else mat[0]
    t = tile or tile_of(first)
    circ = 2 * math.pi * max(p[0] for p in prof)
    rep = max(1, round(circ / t[0])) if not uv01 else 1
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1):
            a, b, c_, d = i * n + k, j * n + k, j * n + k + 1, i * n + k + 1
            u0, u1 = i / seg * rep, (i + 1) / seg * rep
            v0, v1 = (L[k] / t[1], L[k + 1] / t[1]) if not uv01 else (L[k] / L[-1], L[k + 1] / L[-1])
            if prof[k][0] < 1e-6 and prof[k + 1][0] < 1e-6: continue
            if prof[k][0] < 1e-6:
                F.append((a, c_, d)); UV += [(u0, v0), (u1, v1), (u0, v1)]
            elif prof[k + 1][0] < 1e-6:
                F.append((a, b, d)); UV += [(u0, v0), (u1, v0), (u0, v1)]
            else:
                F.append((a, b, c_, d)); UV += [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
            if fm: fmat.append(fm[k])
    ob = mesh_obj(name, V, F, mat, uv=UV, fmat=fmat or None, c=c, smooth=None)
    weld(ob); shade(ob.data, smooth)
    return ob


def weld(ob, d=1e-5):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=d)
    bm.to_mesh(ob.data); bm.free()


def super_ring(rx, ry, n=2.0, seg=24, rot=0):
    out = []
    for i in range(seg):
        a = 2 * math.pi * i / seg + rot
        ca, sa = math.cos(a), math.sin(a)
        out.append((rx * math.copysign(abs(ca) ** (2 / n), ca), ry * math.copysign(abs(sa) ** (2 / n), sa)))
    return out


def loft(name, rings, mat, caps=True, smooth=45, c=None, tile=None, close_v=False):
    """rings: list of lists of 3D points (same count). Skins them into one smooth body."""
    n, m = len(rings[0]), len(rings)
    V = [p for r in rings for p in r]
    t = tile or tile_of(mat if isinstance(mat, (str, bpy.types.Material)) else mat[0])
    per = [0]
    big = max(rings, key=lambda r: sum(math.dist(r[i], r[i - 1]) for i in range(n)))
    for i in range(1, n + 1):
        per.append(per[-1] + math.dist(big[i % n], big[i - 1]))
    rep = max(1, round(per[-1] / t[0]))
    lv = [0]
    cen = [np.mean(np.array(r), axis=0) for r in rings]
    for i in range(1, m):
        lv.append(lv[-1] + float(np.linalg.norm(cen[i] - cen[i - 1])))
    F, UV = [], []
    for k in range(m - 1):
        for i in range(n):
            j = (i + 1) % n
            F.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
            u0, u1 = per[i] / per[-1] * rep, per[i + 1] / per[-1] * rep
            UV += [(u0, lv[k] / t[1]), (u1, lv[k] / t[1]), (u1, lv[k + 1] / t[1]), (u0, lv[k + 1] / t[1])]
    if caps:
        for k, rev in ((0, True), (m - 1, False)):
            ids = [k * n + i for i in range(n)]
            if rev: ids = ids[::-1]
            F.append(tuple(ids))
            cc = cen[k]
            UV += [((V[i][0] - cc[0]) / t[0] + 0.5, (V[i][1] - cc[1] + V[i][2] - cc[2]) / t[1] + 0.5) for i in ids]
    ob = mesh_obj(name, V, F, mat, uv=UV, c=c, smooth=None)
    fix_normals(ob); shade(ob.data, smooth)
    return ob


def catmull(pts, n=8, closed=False):
    P = [Vector(p) for p in pts]
    if closed: P = [P[-1]] + P + [P[0], P[1]]
    else: P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(P[-2])
    return out


def frames(P):
    """Parallel-transport frames so tubes don't twist."""
    T = [(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized() for i in range(len(P))]
    up = Vector((0, 0, 1)) if abs(T[0].z) < 0.9 else Vector((0, 1, 0))
    N = [(up - T[0] * up.dot(T[0])).normalized()]
    for i in range(1, len(P)):
        ax = T[i - 1].cross(T[i])
        n = N[-1].copy()
        if ax.length > 1e-7:
            n.rotate(Quaternion(ax.normalized(), T[i - 1].angle(T[i])))
        N.append((n - T[i] * n.dot(T[i])).normalized())
    return T, N


def sweep(name, pts, r, mat, seg=12, smooth_n=0, c=None, caps=True, flat=None, taper=None, up=None):
    """Tube along a path. flat=(w,h) gives an oval section."""
    P = catmull(pts, smooth_n) if smooth_n else [Vector(p) for p in pts]
    T, N = frames(P)
    if up is not None:
        U = Vector(up)
        N = [(U - t * U.dot(t)).normalized() for t in T]
    rings = []
    for i, p in enumerate(P):
        k = taper(i / (len(P) - 1)) if taper else 1
        rx, ry = (flat[0] / 2, flat[1] / 2) if flat else (r, r)
        B = T[i].cross(N[i])
        rings.append([tuple(p + B * x * k + N[i] * y * k) for x, y in super_ring(rx, ry, 2.6 if flat else 2, seg)])
    return loft(name, rings, mat, caps=caps, c=c, smooth=50)


def cyl(name, r, h, mat, at=(0, 0, 0), rot=(0, 0, 0), seg=32, b=0.03, c=None):
    p = [(0, -h / 2), (r - b, -h / 2), (r - b * 0.3, -h / 2 + b * 0.3), (r, -h / 2 + b), (r, h / 2 - b), (r - b * 0.3, h / 2 - b * 0.3), (r - b, h / 2), (0, h / 2)]
    return place(lathe(name, p, mat, seg=seg, c=c), at, rot)


# ───────────── lumber (mapped to the ring-accurate atlas) ─────────────
def lumber(name, L, kind="2x4", var=0, u0=0.0, flip=False, mat="lumber", b=0.11, seg=2, c=None, size=None):
    """A board lying along X, width along Y, thickness along Z, centered."""
    rows = [r for r in LUM["rows"] if r["kind"] == kind]
    row = rows[var % len(rows)]
    S = LUM["size"]
    W, T = (3.5, 1.5) if kind == "2x4" else (9.25, 1.5)
    fw, ft = W, T
    if size: W, T = size
    x, y, z = L / 2, W / 2, T / 2
    V, F, UV = [], [], []
    ulen = L / 96.0
    def uvq(face, a0, a1):
        y0, hpx, _ = row["faces"][face]
        lo, hi = 1 - (y0 + 1.2) / S, 1 - (y0 + hpx - 1.2) / S
        ua, ub = (u0, u0 + ulen) if not flip else (u0 + ulen, u0)
        return [(ua, lo + (hi - lo) * a0), (ub, lo + (hi - lo) * a0), (ub, lo + (hi - lo) * a1), (ua, lo + (hi - lo) * a1)]
    ww, tt = min(1, W / fw), min(1, T / ft)
    quads = [
        ([(-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)], uvq(0, 0, ww)),
        ([(-x, y, z), (x, y, z), (x, y, -z), (-x, y, -z)], uvq(1, 0, tt)),
        ([(-x, y, -z), (x, y, -z), (x, -y, -z), (-x, -y, -z)], uvq(2, 0, ww)),
        ([(-x, -y, -z), (x, -y, -z), (x, -y, z), (-x, -y, z)], uvq(3, 0, tt)),
    ]
    end = row["end"] or [r for r in LUM["rows"] if r["end"]][0]["end"]
    ex, ey, ew, eh = end
    E = lambda a, b_: ((ex + 1 + a * (ew - 2)) / S, 1 - (ey + 1 + (1 - b_) * (eh - 2)) / S)
    quads.append(([(x, -y, -z), (x, y, -z), (x, y, z), (x, -y, z)], [E(0, 0), E(ww, 0), E(ww, 1), E(0, 1)]))
    quads.append(([(-x, y, -z), (-x, -y, -z), (-x, -y, z), (-x, y, z)], [E(ww, 0), E(0, 0), E(0, 1), E(ww, 1)]))
    for q, uv in quads:
        i = len(V); V += q; F.append((i, i + 1, i + 2, i + 3)); UV += uv
    ob = mesh_obj(name, V, F, mat, uv=UV, c=c, smooth=None)
    weld(ob)
    if b: bevel(ob, b, seg)
    return ob


# ───────────── drywall: a sheet with cut-outs and tapered long edges ─────────────
TAPER_W, TAPER_D = 2.5, 0.06


def taper(z, z0, z1, lo=True, hi=True):
    d = 0
    if lo and z - z0 < TAPER_W: d = max(d, TAPER_D * (1 - (z - z0) / TAPER_W))
    if hi and z1 - z < TAPER_W: d = max(d, TAPER_D * (1 - (z1 - z) / TAPER_W))
    return d


def sheet(name, x0, x1, z0, z1, holes=(), thick=0.5, tl=True, th=True, c=None, mats=("paper", "backpaper", "core"), seed=1, x_cuts=()):
    """Board in the XZ plane, finished face at y=0 looking toward -Y, body toward +Y."""
    xs = sorted({x0, x1, *x_cuts, *[h[0] for h in holes if x0 < h[0] < x1], *[h[1] for h in holes if x0 < h[1] < x1]})
    zs = {z0, z1, *[h[2] for h in holes if z0 < h[2] < z1], *[h[3] for h in holes if z0 < h[3] < z1]}
    if tl: zs |= {z0 + TAPER_W, z0 + TAPER_W * 0.5}
    if th: zs |= {z1 - TAPER_W, z1 - TAPER_W * 0.5}
    zs = sorted(zs)
    inside = lambda x, z: any(h[0] < x < h[1] and h[2] < z < h[3] for h in holes)
    V, F, M, UV, idx = [], [], [], [], {}
    tp, tb, tc = tile_of(mats[0]), tile_of(mats[1]), tile_of(mats[2])
    r = random.Random(seed); ou, ov = r.random(), r.random()
    def v(i, k, back):
        key = (i, k, back)
        if key not in idx:
            idx[key] = len(V)
            V.append((xs[i], thick if back else taper(zs[k], z0, z1, tl, th), zs[k]))
        return idx[key]
    def add(ids, m, uvs): F.append(ids); M.append(m); UV.extend(uvs)
    nx, nz = len(xs) - 1, len(zs) - 1
    solid = lambda i, k: 0 <= i < nx and 0 <= k < nz and not inside((xs[i] + xs[i + 1]) / 2, (zs[k] + zs[k + 1]) / 2)
    for i in range(nx):
        for k in range(nz):
            if not solid(i, k): continue
            q = [(i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1)]
            add([v(a, b_, 0) for a, b_ in q], 0, [(xs[a] / tp[0] + ou, zs[b_] / tp[1] + ov) for a, b_ in q])
            add([v(a, b_, 1) for a, b_ in q[::-1]], 1, [(xs[a] / tb[0] + ov, zs[b_] / tb[1] + ou) for a, b_ in q[::-1]])
            for (di, dk), e in (((0, -1), (q[1], q[0])), ((1, 0), (q[2], q[1])), ((0, 1), (q[3], q[2])), ((-1, 0), (q[0], q[3]))):
                if solid(i + di, k + dk): continue
                a, b_ = e
                factory = dk != 0 and ((k == 0 and dk < 0 and tl) or (k == nz - 1 and dk > 0 and th))
                m, t = (0, tp) if factory else (2, tc)
                la = xs[a[0]] if dk else zs[a[1]]; lb = xs[b_[0]] if dk else zs[b_[1]]
                add([v(*a, 0), v(*b_, 0), v(*b_, 1), v(*a, 1)], m, [(la / t[0], 0), (lb / t[0], 0), (lb / t[0], thick / t[1]), (la / t[0], thick / t[1])])
    ob = mesh_obj(name, V, F, list(mats), uv=UV, fmat=M, c=c, smooth=None)
    fix_normals(ob)
    ob.data.shade_smooth(); ob.data.set_sharp_from_angle(angle=math.radians(20))
    return ob


# ───────────── thin layers (mud, skim, primer, paint) as real shells ─────────────
def wob(seed, amp, f):
    r = random.Random(seed)
    k = [(r.uniform(0.4, 1.6) * f, r.uniform(0, 6.28), r.uniform(0.4, 1)) for _ in range(7)]
    return lambda t: amp * sum(a * math.sin(w * t + p) for w, p, a in k) / 2.6


def layer(name, mat, x0, x1, z0, z1, front, back, nx=24, nz=24, end_wob=None, edge_wob=None, c=None, zfun=None, seed=3, xf=None, smooth=40):
    """front(x,z)/back(x,z) are heights off the wall toward the room, in inches."""
    ew = end_wob or (lambda z: 0); gw = edge_wob or (lambda x: 0)
    t = tile_of(mat)
    r = random.Random(seed); ou, ov = r.random(), r.random()
    V, F, UV = [], [], []
    G = {}
    for side in (0, 1):
        for i in range(nx + 1):
            u = (i / nx) if xf is None else xf(i / nx)
            for k in range(nz + 1):
                w = k / nz
                s = 1 if w > 0.5 else -1
                z = z0 + (z1 - z0) * w
                x = x0 + (x1 + ew(z) - x0) * u
                z += s * gw(x + 31 * (s > 0)) * abs(2 * w - 1)
                h = front(x, z, u, w) if side == 0 else back(x, z, u, w)
                G[side, i, k] = len(V); V.append((x, -h, z))
    uvof = lambda i: (V[i][0] / t[0] + ou, V[i][2] / t[1] + ov)
    def q(ids): F.append(ids); UV.extend([uvof(i) for i in ids])
    for i in range(nx):
        for k in range(nz):
            q((G[0, i, k], G[0, i + 1, k], G[0, i + 1, k + 1], G[0, i, k + 1]))
            q((G[1, i, k + 1], G[1, i + 1, k + 1], G[1, i + 1, k], G[1, i, k]))
    for i in range(nx):
        q((G[1, i, 0], G[1, i + 1, 0], G[0, i + 1, 0], G[0, i, 0]))
        q((G[0, i, nz], G[0, i + 1, nz], G[1, i + 1, nz], G[1, i, nz]))
    for k in range(nz):
        q((G[0, 0, k], G[0, 0, k + 1], G[1, 0, k + 1], G[1, 0, k]))
        q((G[1, nx, k], G[1, nx, k + 1], G[0, nx, k + 1], G[0, nx, k]))
    return mesh_obj(name, V, F, mat, uv=UV, c=c, smooth=smooth)


def mask_uv(ob, f):
    """Third set of texture coordinates: where each point sits in the picture of the coat's edge."""
    uv = ob.data.uv_layers.new(name="mask")
    for lp, d in zip(ob.data.loops, uv.data):
        co = ob.data.vertices[lp.vertex_index].co / IN
        d.uv = f(co.x, co.z)
    ob.data.uv_layers.active_index = 0
    return ob


def tag(ob, part, layer_=None, **kw):
    ob["part"] = part
    for k, v in kw.items(): ob[k] = v
    return ob


def tris(obs):
    dg = bpy.context.evaluated_depsgraph_get()
    n = 0
    for o in obs:
        if o.type != "MESH": continue
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); n += len(me.loop_triangles); e.to_mesh_clear()
    return n
