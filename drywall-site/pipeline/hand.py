"""A right hand in a knit work glove, wrapped around a knife handle.
The bare hand shape is the MIT-licensed generic hand from @webxr-input-profiles/assets (see assets/hand-LICENSE.md).
Everything is worked out in the hand's own frame, in meters: fingers point -Z, the palm faces -X, the thumb side is +Y."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import numpy as np
from scipy.optimize import least_squares

FINGERS = ("index", "middle", "ring", "pinky")
RAD = dict(index=(9.6, 8.6, 7.6), middle=(9.8, 8.8, 7.8), ring=(9.4, 8.2, 7.3), pinky=(8.4, 7.3, 6.6), thumb=(12.5, 10.5, 9.2))  # finger radius with glove, mm


def norm(v): return v / np.linalg.norm(v)


def rot(axis, a, at):
    """4x4 turn by `a` radians about an axis through a point."""
    x, y, z = norm(np.asarray(axis, float)); c, s = math.cos(a), math.sin(a); C = 1 - c
    R = np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])
    M = np.eye(4); M[:3, :3] = R; M[:3, 3] = np.asarray(at) - R @ np.asarray(at); return M


def ap(M, p): return M[:3, :3] @ p + M[:3, 3]


def load():
    was = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, "assets", "hand-right.glb"))
    new = [o for o in bpy.data.objects if o not in was]
    arm = next(o for o in new if o.type == "ARMATURE"); ob = next(o for o in new if o.type == "MESH" and "hand" in o.name)
    bpy.context.view_layer.update()
    J = {b.name: np.array(arm.matrix_world @ b.head_local) for b in arm.data.bones}
    V = np.array([ob.matrix_world @ v.co for v in ob.data.vertices]); F = [list(p.vertices) for p in ob.data.polygons]
    names = [g.name for g in ob.vertex_groups]; W = np.zeros((len(V), len(names)))
    for v in ob.data.vertices:
        for g in v.groups: W[v.index, g.group] = g.weight
    for o in new: bpy.data.objects.remove(o, do_unlink=True)
    # the file repeats points along texture seams: merge them so the surface is closed
    key = {}; idx = np.zeros(len(V), int); keep = []
    for i, p in enumerate(np.round(V, 6)):
        k = tuple(p)
        if k not in key: key[k] = len(keep); keep.append(i)
        idx[i] = key[k]
    F = [f for f in ([int(idx[i]) for i in f] for f in F) if len(set(f)) == len(f)]
    return J, V[keep], F, names, W[keep]


class Pose:
    """Joint angles in, one matrix per joint out."""
    def __init__(s, J):
        s.J = J; s.palm = np.array([-1.0, 0, 0]); s.ax = {}
        for f in FINGERS:
            d = norm(J[f"{f}-finger-phalanx-distal"] - J[f"{f}-finger-phalanx-proximal"]); s.ax[f] = norm(np.cross(d, s.palm))
        d = norm(J["thumb-tip"] - J["thumb-phalanx-proximal"]); n = np.array([-0.55, -0.75, -0.2]); n = norm(n - d * (n @ d)); s.tn = n; s.ax["thumb"] = norm(np.cross(d, n)); s.td = d

    def mats(s, q):
        """q: 4 numbers per finger (bend, spread, bend, bend), then 5 for the thumb."""
        J = s.J; M = {"wrist": np.eye(4)}
        for i, f in enumerate(FINGERS):
            b1, sp, b2, b3 = q[i * 4:i * 4 + 4]; n = f"{f}-finger-"
            M[n + "metacarpal"] = np.eye(4)
            A = rot(s.palm, sp, J[n + "phalanx-proximal"]) @ rot(s.ax[f], b1, J[n + "phalanx-proximal"])
            B = A @ rot(s.ax[f], b2, J[n + "phalanx-intermediate"]); C = B @ rot(s.ax[f], b3, J[n + "phalanx-distal"])
            M[n + "phalanx-proximal"], M[n + "phalanx-intermediate"], M[n + "phalanx-distal"], M[n + "tip"] = A, B, C, C
        a, b, c, d, e = q[16:21]; p = J["thumb-metacarpal"]
        A = rot((0, 0, 1), a, p) @ rot((0, 1, 0), b, p) @ rot(s.td, c, p)
        B = A @ rot(s.ax["thumb"], d, J["thumb-phalanx-proximal"]); C = B @ rot(s.ax["thumb"], e, J["thumb-phalanx-distal"])
        M["thumb-metacarpal"], M["thumb-phalanx-proximal"], M["thumb-phalanx-distal"], M["thumb-tip"] = A, B, C, C
        return M

    def joints(s, M): return {k: ap(M[k], s.J[k]) for k in s.J}


def chain(f): return [f"{f}-finger-phalanx-proximal", f"{f}-finger-phalanx-intermediate", f"{f}-finger-phalanx-distal", f"{f}-finger-tip"] if f != "thumb" else ["thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"]


def grip(J, slant=42, R=12.6, thumb_ahead=30):
    """Finds finger angles that close the hand on a round bar. slant: angle between the bar and the fingers, in degrees."""
    P = Pose(J); s = math.radians(slant); a = np.array([0.0, math.sin(s), -math.cos(s)])       # toward the blade
    e1 = np.array([-1.0, 0, 0]); e2 = np.cross(a, e1)
    mid = (J["index-finger-phalanx-proximal"] + J["middle-finger-metacarpal"]) / 2
    def bar(q): return mid + e1 * q[21] + e2 * q[22]
    def dist(p, c): v = p - c; return np.linalg.norm(v - a * (v @ a)) * 1000
    q0 = np.array([.9, 0, 1.0, .5] * 4 + [0.3, 0.3, 0, .2, .3] + [.03, 0.0])
    def cost(q):
        M = P.mats(q); K = P.joints(M); c = bar(q); r = []
        seg = {}
        for f in (*FINGERS, "thumb"):
            ch = chain(f); pts = [K[n] for n in ch]
            for k in range(3):
                for t in (0.25, 0.6, 0.95):
                    p = pts[k] * (1 - t) + pts[k + 1] * t; d = dist(p, c) - R - RAD[f][k]
                    seg.setdefault(f, []).append(p)
                    if f == "thumb" and k == 0: r.append(min(d, 0) * 1.5); continue
                    r.append(min(d, 0) * 2.2)                                   # never inside the bar
                    r.append(max(d, 0) * (0.10, 0.32, 0.5)[k] * (1.0 if t > 0.3 else 0.5))   # but touching it
        # neighbours neither overlap nor drift apart
        for f, g in zip(FINGERS, FINGERS[1:]):
            for i in range(9):
                gap = min(np.linalg.norm(seg[f][i] - x) for x in seg[g]) * 1000 - (RAD[f][i // 3] + RAD[g][i // 3]) * 0.97
                r.append(min(gap, 0) * 1.4 + max(gap - 1.0, 0) * 0.25)
        for i in range(3, 9):
            r.append(min(min(np.linalg.norm(seg["thumb"][i] - x) for x in seg["index"]) * 1000 - 17.0, 0) * 1.2)
        # the palm rests on the bar
        for n, w in (("index-finger-metacarpal", 0.2), ("middle-finger-metacarpal", 0.25), ("ring-finger-metacarpal", 0.25)):
            p = (J[n] + J[n.replace("metacarpal", "phalanx-proximal")]) / 2; d = dist(p, c) - R - 15.0
            r.append(min(d, 0) * 2 + max(d, 0) * w)
        # thumb lies along the bar, ahead of the first finger
        th = K["thumb-tip"]; td = norm(K["thumb-tip"] - K["thumb-phalanx-proximal"])
        r.append((1 - td @ a) * 14); r.append((((th - c) @ a) * 1000 - (((K["index-finger-phalanx-intermediate"] - c) @ a) * 1000 + thumb_ahead - 18)) * 0.12)
        # comfortable joints
        lim = [(0.15, 1.6), (-.28, .28), (0.15, 1.85), (0.05, 1.1)] * 4 + [(-1.1, 1.1), (-1.1, 1.1), (-.9, .9), (-.1, .8), (-.1, 1.0)]
        for x, (lo, hi) in zip(q[:21], lim): r.append((min(x - lo, 0) + max(x - hi, 0)) * 40)
        for i in range(4): r.append((q[i * 4 + 3] - 0.62 * q[i * 4 + 2]) * 4); r.append(q[i * 4 + 1] * 3)
        r += list((q[16:21] - q0[16:21]) * 0.8)
        return np.array(r)
    best = least_squares(cost, q0, x_scale=np.array([1.0] * 21 + [.02, .02]), max_nfev=160)
    return P, best.x, bar(best.x), a, float(best.cost)


def skin(P, q, V, names, W):
    M = P.mats(q); T = np.stack([M[n] for n in names]); w = W / W.sum(1, keepdims=True)
    H = np.c_[V, np.ones(len(V))]; return np.einsum("vj,jab,vb->va", w, T[:, :3, :], H)


def smooth(V, F, it=6, lam=0.45, mu=-0.47):
    """Taubin smoothing: rounds off pinched joints without shrinking the hand."""
    n = len(V); nb = [set() for _ in range(n)]
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]): nb[a].add(b); nb[b].add(a)
    nb = [np.array(sorted(x)) for x in nb]
    for _ in range(it):
        for k in (lam, mu): V = V + k * (np.array([V[x].mean(0) if len(x) else V[i] for i, x in enumerate(nb)]) - V)
    return V


# ───────────── the glove ─────────────
def tri_mesh(name, V, F):
    me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(V).tolist(), [], F); me.update()
    ob = bpy.data.objects.new(name, me); link(ob); return ob


def refine(sets, F, lv):
    """Subdivides the same faces for several point sets, so points stay matched between the bare rest pose and the grip."""
    out = []
    for V in sets:
        o = tri_mesh("tmp", V, F); m = o.modifiers.new("s", "SUBSURF"); m.levels = m.render_levels = lv
        bpy.context.view_layer.update()
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        P = np.empty(len(e.vertices) * 3); e.vertices.foreach_get("co", P); out.append(P.reshape(-1, 3))
        if len(out) == 1: G = [list(p.vertices) for p in e.polygons]
        bpy.data.objects.remove(o, do_unlink=True)
    return out, G


def normals(V, F):
    F = np.array(F); n = np.zeros_like(V)
    if F.shape[1] == 4: fn = np.cross(V[F[:, 2]] - V[F[:, 0]], V[F[:, 3]] - V[F[:, 1]])
    else: fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for k in range(F.shape[1]): np.add.at(n, F[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def lump(P, f, seed):
    """Smooth 3D noise, about -1..1, from a few turned sine waves."""
    r = np.random.default_rng(seed); v = np.zeros(len(P))
    for _ in range(7): d = norm(r.normal(size=3)); v += np.sin(P @ d * f * r.uniform(.7, 1.4) + r.uniform(0, 6.28))
    return v / 3.2


def glove(J, V, F, names, W, P, q, lv=3, thick=1.7):
    """Returns the finished glove surface: posed points, rest points, faces, and how much rubber coats each point (0..1)."""
    keep = V[:, 2] < 0.066                                                   # stop inside the cuff
    X = smooth(skin(P, q, V, names, W), F, 5)
    (X, R), G = refine([X, V], F, lv)
    nX, nR = normals(X, G), normals(R, G); mm = R * 1000
    # rubber on the palm side and over the fingertips
    th = (R - J["thumb-metacarpal"]) @ norm(J["thumb-tip"] - J["thumb-metacarpal"]) > 0.022
    th &= (R[:, 1] > J["index-finger-phalanx-proximal"][1] + 0.013)
    side = np.where(th, -(nR @ -P.tn), -nR[:, 0])
    tip = np.zeros(len(R))
    for f in (*FINGERS, "thumb"):
        t = J[chain(f)[3]]; tip = np.maximum(tip, 1.25 - np.linalg.norm(R - t, axis=1) / 0.021)
    m = side + 0.22 * lump(mm, 0.16, 3) + 0.10 * lump(mm, 0.5, 4) + np.clip(tip, 0, 1.2) * 1.4 - np.clip((R[:, 2] - 0.012) / 0.03, 0, 1) * 1.6
    rub = np.clip((m - 0.02) / 0.09, 0, 1); rub = rub * rub * (3 - 2 * rub)
    # cloth is a little loose; it creases where a finger bends
    d = thick + 0.35 * lump(mm, 0.10, 7) + 0.18 * lump(mm, 0.33, 8)
    for i, f in enumerate(FINGERS):
        ch = chain(f)
        for k, amp in ((0, 0.5), (1, 0.8), (2, 0.5)):
            c = J[ch[k]]; ax = norm(J[ch[k + 1]] - c); z = (R - c) @ ax * 1000; r = np.linalg.norm((R - c) - np.outer((R - c) @ ax, ax), axis=1) * 1000
            w = np.exp(-(z / 7.0) ** 2) * np.clip(1.6 - r / 11, 0, 1); d += w * amp * np.sin(z * 1.25 + 0.6 * lump(mm, 0.3, 20 + i)) * (0.4 + 0.6 * np.clip(-nR[:, 0] + 0.3, 0, 1))
    d += rub * (0.45 + 0.10 * lump(mm, 1.1, 9))
    return X + nX * (d / 1000)[:, None], R, G, rub, nR


def glove_material(name="glove", shell="#b9bcbf", rubber="#23262a"):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
    def n(t, **k):
        x = N.new(t)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def math_(op, a, c=None):
        x = n("ShaderNodeMath", operation=op)
        for i, v in enumerate((a, c)):
            if v is None: continue
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: L.new(v, x.inputs[i])
        return x.outputs[0]
    rest = n("ShaderNodeAttribute", attribute_name="rest"); rub = n("ShaderNodeAttribute", attribute_name="rubber"); rn = n("ShaderNodeAttribute", attribute_name="restn")
    s = n("ShaderNodeSeparateXYZ"); L.new(rest.outputs["Vector"], s.inputs[0]); sn = n("ShaderNodeSeparateXYZ"); L.new(rn.outputs["Vector"], sn.inputs[0])
    # knit: small V stitches in rows along the fingers
    across = n("ShaderNodeMix", data_type="FLOAT"); L.new(math_("ABSOLUTE", sn.outputs[1]), across.inputs[0]); 
    fac = math_("GREATER_THAN", math_("ABSOLUTE", sn.outputs[1]), 0.74); L.new(fac, across.inputs[0]); L.new(s.outputs[1], across.inputs[2]); L.new(s.outputs[0], across.inputs[3])
    u = math_("MULTIPLY", across.outputs[0], math.pi / 1.55); v = math_("MULTIPLY", s.outputs[2], 2 * math.pi / 1.25)
    col = math_("ABSOLUTE", math_("SINE", u)); vee = math_("SINE", math_("ADD", v, math_("MULTIPLY", col, 2.2)))
    knit = math_("ADD", math_("MULTIPLY", math_("POWER", col, 0.6), 0.75), math_("MULTIPLY", vee, 0.32))
    nz = n("ShaderNodeTexNoise"); L.new(rest.outputs["Vector"], nz.inputs["Vector"]); nz.inputs["Scale"].default_value = 0.9; nz.inputs["Detail"].default_value = 4
    big = n("ShaderNodeTexNoise"); L.new(rest.outputs["Vector"], big.inputs["Vector"]); big.inputs["Scale"].default_value = 0.09; big.inputs["Detail"].default_value = 3
    crk = n("ShaderNodeTexVoronoi", feature="SMOOTH_F1"); L.new(rest.outputs["Vector"], crk.inputs["Vector"]); crk.inputs["Scale"].default_value = 0.62
    h = n("ShaderNodeMix", data_type="FLOAT"); L.new(rub.outputs["Fac"], h.inputs[0]); L.new(knit, h.inputs[2]); L.new(math_("ADD", math_("MULTIPLY", crk.outputs["Distance"], 0.55), math_("MULTIPLY", nz.outputs[0], 0.35)), h.inputs[3])
    bm = n("ShaderNodeBump"); bm.inputs["Strength"].default_value = 0.62; bm.inputs["Distance"].default_value = 0.0006; L.new(h.outputs[0], bm.inputs["Height"]); L.new(bm.outputs[0], b.inputs["Normal"])
    # colors: heathered knit, dark rubber, dried mud dust
    ks = n("ShaderNodeMix", data_type="RGBA"); ks.inputs[6].default_value = lin("#5d6165"); ks.inputs[7].default_value = lin(shell); L.new(math_("ADD", math_("MULTIPLY", knit, 0.62), math_("MULTIPLY", nz.outputs[0], 0.42)), ks.inputs[0])
    ru = n("ShaderNodeMix", data_type="RGBA"); ru.inputs[6].default_value = lin(rubber); ru.inputs[7].default_value = lin("#3a3e43"); L.new(nz.outputs[0], ru.inputs[0])
    c = n("ShaderNodeMix", data_type="RGBA"); L.new(rub.outputs["Fac"], c.inputs[0]); L.new(ks.outputs[2], c.inputs[6]); L.new(ru.outputs[2], c.inputs[7])
    dust = n("ShaderNodeMix", data_type="RGBA"); dust.inputs[7].default_value = lin("#e9e4da"); L.new(c.outputs[2], dust.inputs[6])
    dm = n("ShaderNodeMapRange"); dm.inputs[1].default_value = 0.56; dm.inputs[2].default_value = 0.74; dm.inputs[4].default_value = 0.62; L.new(math_("ADD", math_("MULTIPLY", big.outputs[0], 0.72), math_("MULTIPLY", nz.outputs[0], 0.30)), dm.inputs[0]); L.new(dm.outputs[0], dust.inputs[0])
    L.new(dust.outputs[2], b.inputs["Base Color"])
    ro = n("ShaderNodeMix", data_type="FLOAT"); L.new(rub.outputs["Fac"], ro.inputs[0]); ro.inputs[2].default_value = 0.95; ro.inputs[3].default_value = 0.52; L.new(ro.outputs[0], b.inputs["Roughness"])
    try: b.inputs["Sheen Weight"].default_value = 0.25; b.inputs["Sheen Roughness"].default_value = 0.5
    except Exception: pass
    return m


def put_attr(ob, name, A):
    A = np.asarray(A, np.float32); k = "FLOAT" if A.ndim == 1 else "FLOAT_VECTOR"
    at = ob.data.attributes.new(name, k, "POINT"); at.data.foreach_set("value" if A.ndim == 1 else "vector", A.ravel())


def tube(name, path, radii, seg, disp=None):
    """A soft tube through points; radii are (a, b) per ring along two directions."""
    path = np.asarray(path, float); n = len(path); V = []; R = []
    t = np.gradient(path, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); up = np.array([1.0, 0, 0]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))] * 1000
    for i in range(n):
        s = norm(np.cross(t[i], up)); w = np.cross(s, t[i])
        for k in range(seg):
            a = 2 * math.pi * k / seg; r = 1 + (disp(a, L[i]) if disp else 0)
            V.append(path[i] + w * math.cos(a) * radii[i][0] * r + s * math.sin(a) * radii[i][1] * r); R.append((a, L[i], 0))
    F = [[i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k] for i in range(n - 1) for k in range(seg)]
    return np.array(V), np.array(R), F


def cuff_and_sleeve(J, bend=(0, 0), length=0.42, elbow=None):
    """Ribbed knit cuff with an orange hem, then a work-shirt sleeve running up the forearm. bend turns the forearm (degrees); past the elbow the arm swings round to point along `elbow`."""
    w = J["wrist"]; c0 = np.array([w[0] - 0.0015, w[1] + 0.0005, 0.040]); D = norm(np.array([math.tan(math.radians(bend[0])), math.tan(math.radians(bend[1])), 1.0]))
    fine = np.linspace(-0.01, max(length, 0.1), 1200); ease = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); g = ease((fine - 0.008) / 0.045)[:, None]
    dirs = np.array([0, 0, 1.0]) * (1 - g) + D * g
    if elbow is not None: g = ease((fine - 0.13) / 0.17)[:, None]; dirs = dirs * (1 - g) + norm(np.asarray(elbow, float)) * g
    dirs /= np.linalg.norm(dirs, axis=1, keepdims=True); line = np.cumsum(dirs, axis=0) * (fine[1] - fine[0]); line += c0 - np.array([np.interp(0, fine, line[:, k]) for k in range(3)])
    def path(z0, z1, n): z = np.linspace(z0, z1, n); return np.stack([np.interp(z, fine, line[:, k]) for k in range(3)], 1)
    obs = []
    # cuff
    n = 90; p = path(-0.004, 0.064, n); z = np.linspace(0, 1, n)
    rad = [(0.0212 + 0.0035 * a + 0.0022 * math.exp(-((a - 0.04) / 0.05) ** 2), 0.0300 + 0.0030 * a + 0.0022 * math.exp(-((a - 0.04) / 0.05) ** 2)) for a in z]
    V, R, F = tube("cuff", p, rad, 336, lambda a, L: 0.018 * abs(math.sin(a * 28)) ** 0.7 + 0.012 * math.sin(L * 0.35 + 2 * math.sin(a * 2)) + 0.02 * (L > 60))
    o = tri_mesh("cuff", V, F); put_attr(o, "rest", np.c_[R[:, 0] * 28, R[:, 1], R[:, 2]]); obs.append((o, "cuff", R))
    # sleeve
    n = int(200 * length / 0.42); p = path(0.046, length, n)
    rad = [(0.0335 + 0.012 * min(1, i / 60) + 0.004 * i / 200, 0.0415 + 0.013 * min(1, i / 60) + 0.006 * i / 200) for i in range(n)]
    r = np.random.default_rng(11); waves = [(norm(r.normal(size=2) * [1, 1.0]), r.uniform(.55, 1.5), r.uniform(0, 6.28)) for _ in range(9)]
    creases = [(r.uniform(26, 330), r.uniform(-1.5, 1.5), r.uniform(0, 6.28), r.uniform(4, 9), r.uniform(.5, 1.0), r.uniform(.5, 1.3)) for _ in range(30)]
    creases += [(L0 + 300 * k + r.uniform(-20, 20), sl, a0 + 1.7 * k, wd, am, sp) for k in range(1, 1 + int((length - 0.05) / 0.33)) for L0, sl, a0, wd, am, sp in creases[:30]]
    def fold(a, L):
        """Loose cloth: broad soft drape plus sharp slanted creases that fade out around the arm."""
        x, y = math.cos(a), math.sin(a); v = 0.0
        for (d, f, p) in waves: v += math.sin(f * (d[0] * L / 26 + 1.6 * d[1] * (x * math.cos(p) + y * math.sin(p))) + p) / 9
        c = 0.0
        for L0, sl, a0, wd, am, sp in creases:
            da = (a - a0 + math.pi) % (2 * math.pi) - math.pi; d = (L - L0 - 17 * sl * da) / wd; c += am * math.exp(-(da / sp) ** 2) * (math.exp(-abs(d) * 1.3) if d > 0 else math.exp(-(d * 1.9) ** 2))
        hem = 0.05 * math.exp(-((L - 1.5) / 2.2) ** 2) - 0.03 * math.exp(-((L - 21) / 1.2) ** 2); sag = 0.05 * max(0, -x) * min(1, L / 60)
        k = min(1, max(0, L - 20) / 30); return k * (0.10 * v + 0.075 * c) - 0.03 * min(1, L / 30) + hem + sag
    V, R, F = tube("sleeve", p, rad, 220, fold)
    o = tri_mesh("sleeve", V, F); put_attr(o, "rest", np.c_[R[:, 0] * 45, R[:, 1], R[:, 2]]); m = o.modifiers.new("t", "SOLIDIFY"); m.thickness = 0.0016; m.offset = -1; obs.append((o, "sleeve", R))
    return obs


def cloth(name, color, dark, rib=False, tick=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
    at = N.new("ShaderNodeAttribute"); at.attribute_name = "rest"; s = N.new("ShaderNodeSeparateXYZ"); L.new(at.outputs["Vector"], s.inputs[0])
    def wave(sock, k):
        a = N.new("ShaderNodeMath"); a.operation = "MULTIPLY"; a.inputs[1].default_value = k; L.new(sock, a.inputs[0]); c = N.new("ShaderNodeMath"); c.operation = "SINE"; L.new(a.outputs[0], c.inputs[0]); return c.outputs[0]
    ad = N.new("ShaderNodeMath"); ad.operation = "ADD"; L.new(wave(s.outputs[0], 5.2 * tick), ad.inputs[0]); L.new(wave(s.outputs[1], 5.2 * tick), ad.inputs[1])
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.35; nz.inputs["Detail"].default_value = 5; L.new(at.outputs["Vector"], nz.inputs["Vector"])
    ml = N.new("ShaderNodeMath"); ml.operation = "MULTIPLY_ADD"; ml.inputs[1].default_value = 0.22; L.new(ad.outputs[0], ml.inputs[0]); L.new(nz.outputs[0], ml.inputs[2])
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[6].default_value = lin(dark); mx.inputs[7].default_value = lin(color); L.new(ml.outputs[0], mx.inputs[0]); L.new(mx.outputs[2], b.inputs["Base Color"])
    bm = N.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = 0.4; bm.inputs["Distance"].default_value = 0.0004; L.new(ad.outputs[0], bm.inputs["Height"]); L.new(bm.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.93
    return m


def build(slant=42, roll=0, lv=3, bend=(0, 10), R=12.4, thumb_ahead=30, sleeve=0.42, elbow=None):
    """Glove, cuff and sleeve holding a 6-in knife. elbow is the upper-arm direction in the knife's own frame. Returns the objects and the matrix that carries the knife into the hand."""
    J, V, F, names, W = load(); P, q, c, a, cost = grip(J, slant, R, thumb_ahead)
    X, rest, G, rub, nR = glove(J, V, F, names, W, P, q, lv)
    th = P.joints(P.mats(q))["thumb-tip"]; n = th - c; n = norm(n - a * (n @ a))      # the side of the handle the thumb presses
    n = norm(rot(a, math.radians(roll), (0, 0, 0))[:3, :3] @ n)
    # knife frame: handle along +Z (blade at 0), broad face toward the thumb = -Y
    Z = -a; Y = -n; Xk = np.cross(Y, Z); K = np.eye(4); K[:3, 0], K[:3, 1], K[:3, 2] = Xk, Y, Z
    ahead = (th - c) @ a; grab = 5.55 * 0.0254                                         # thumb tip sits just behind the front of the handle
    K[:3, 3] = th - n * ((th - c) @ n) - a * 0 + a * grab; K[:3, 3] -= ((K[:3, 3] - c) - a * ((K[:3, 3] - c) @ a))
    # keep the handle from poking through: push the glove out of the real handle shape
    Ki = np.linalg.inv(K); L = X @ Ki[:3, :3].T + Ki[:3, 3]
    ax, ay = 0.60 * 0.0254 + 0.0004, 0.45 * 0.0254 + 0.0004; s = (np.abs(L[:, 0]) / ax) ** 2.6 + (np.abs(L[:, 1]) / ay) ** 2.6
    ins = (s < 1) & (L[:, 2] > 4.9 * 0.0254) & (L[:, 2] < 10.0 * 0.0254); k = np.where(ins, np.maximum(s, 1e-3) ** (-1 / 2.6), 1); L[:, 0] *= k; L[:, 1] *= k
    X = L @ K[:3, :3].T + K[:3, 3]
    g = tri_mesh("glove", X, G); put_attr(g, "rest", rest * 1000); put_attr(g, "restn", nR); put_attr(g, "rubber", rub); g.data.materials.append(glove_material())
    obs = [g]
    for o, k, _ in cuff_and_sleeve(J, bend, sleeve, None if elbow is None else K[:3, :3] @ np.asarray(elbow, float)):
        o.data.materials.append(cloth("cuffm", "#c4c7ca", "#74787c") if k == "cuff" else cloth("sleevem", "#3c4a5c", "#1f2833", tick=0.8)); obs.append(o)
    for o in obs:
        for p in o.data.polygons: p.use_smooth = True
    return obs, K, dict(cost=cost, inside=int(ins.sum()), points=len(X))
