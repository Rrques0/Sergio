"""The drywall-repair picture: a gloved hand pulling a thick swipe of joint compound over a taped seam.
   python pipeline/mudding.py [preview] [phone]        the still pictures
   python pipeline/mudding.py rig [preview]            the pieces the live page moves around: bare wall, mud heights, hand and sleeve lit from several sides
   python pipeline/mudding.py web                      writes public/img/mud and src/components/mud/rig.json
   Inches; the wall is the plane y=0, the camera looks along +Y."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hand import *
from studio import *
from scipy.ndimage import gaussian_filter, map_coordinates
import tools as T

SHOTS = os.path.join(HERE, "out", "stills"); os.makedirs(SHOTS, exist_ok=True)
RES = 0.03                                             # one height sample every 0.03 in
X0, X1, Z0, Z1 = -26.0, 26.0, -15.0, 15.0


def noise1(n, step, seed):
    r = np.random.default_rng(seed); k = max(2, int(n / step) + 3); v = r.normal(size=k); x = np.linspace(0, k - 1.001, n)
    i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); return v[i] * (1 - f) + v[i + 1] * f


def noise2(shape, step, seed, rough=True):
    r = np.random.default_rng(seed); out = np.zeros(shape); a = 1.0; t = 0
    for o in range(4 if rough else 1):
        s = max(1.5, step / 2 ** o); g = r.normal(size=(int(shape[0] / s) + 4, int(shape[1] / s) + 4))
        yy, xx = np.meshgrid(np.arange(shape[0]) / s, np.arange(shape[1]) / s, indexing="ij"); out += a * map_coordinates(g, [yy, xx], order=3, mode="nearest"); t += a * a; a *= 0.5
    return out / math.sqrt(t)


def swipe(path, half=3.0, seed=4, start_blob=1.0, drips=()):
    """Thickness of the mud, in inches, on the wall grid. path: points the middle of the blade passes through."""
    nx, nz = int((X1 - X0) / RES), int((Z1 - Z0) / RES)
    P = np.array(catmull([Vector((*p, 0)) for p in path], 60))[:, :2]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    n = 900; s = np.linspace(0, d[-1], n); P = np.c_[np.interp(s, d, P[:, 0]), np.interp(s, d, P[:, 1])]
    D = np.gradient(P, axis=0); D /= np.linalg.norm(D, axis=1, keepdims=True); E = np.c_[-D[:, 1], D[:, 0]]
    gx = X0 + (np.arange(nx) + .5) * RES; gz = Z0 + (np.arange(nz) + .5) * RES
    XX, ZZ = np.meshgrid(gx, gz)
    from scipy.spatial import cKDTree
    dist, i = cKDTree(P).query(np.c_[XX.ravel(), ZZ.ravel()], distance_upper_bound=half + 2.5); far = i >= n; i = np.where(far, 0, i)
    q = np.c_[XX.ravel(), ZZ.ravel()] - P[i]; v = (q * E[i]).sum(1).reshape(XX.shape); L = (s[i] + (q * D[i]).sum(1)).reshape(XX.shape); far = far.reshape(XX.shape)
    Lm = d[-1]; ii = np.clip((L / Lm * (n - 1)), 0, n - 1).astype(int)
    e1, e2 = half + 0.16 * noise1(n, 40, seed)[ii] + 0.05 * noise1(n, 8, seed + 1)[ii], half + 0.20 * noise1(n, 34, seed + 2)[ii] + 0.06 * noise1(n, 7, seed + 3)[ii]
    edge = np.where(v > 0, e1 - v, e2 + v)                                       # inches inside the side of the band
    # what the blade leaves: a flat film with fine lines, thicker where it flexed
    cols = noise1(700, 5, seed + 5) * 0.6 + noise1(700, 14, seed + 6); li = np.clip((v + 3.5) / 7 * 699, 0, 699).astype(int)
    film = 0.105 + 0.012 * cols[li] + 0.022 * noise2(XX.shape, 70, seed + 7) + 0.03 * np.cos(np.clip(v / half, -1, 1) * math.pi / 2)
    body = film * np.clip(edge / 0.10, 0, 1) ** 0.5
    # rolled-up ridges along both sides
    r1 = (0.17 + 0.09 * noise1(n, 26, seed + 8)[ii]).clip(0.05) * np.exp(-((v - e1 + 0.05) / (0.17 + 0.05 * noise1(n, 30, seed + 9)[ii])) ** 2)
    r2 = (0.21 + 0.10 * noise1(n, 22, seed + 10)[ii]).clip(0.05) * np.exp(-((v + e2 - 0.05) / (0.20 + 0.05 * noise1(n, 30, seed + 11)[ii])) ** 2)
    H = np.maximum(body, np.maximum(r1, r2)); H = np.where((L < 0) | (L > Lm) | far, 0, H)
    ends = np.clip((L + 0.12 * noise1(700, 30, seed + 12)[li]) / 0.5, 0, 1) ** 0.6; H = H * np.where(L < Lm * 0.5, ends, 1)
    # the heap where the load first touched the wall
    c = P[0] + D[0] * 0.7; qx, qz = XX - c[0], ZZ - c[1]; a, b = qx * D[0][0] + qz * D[0][1], qx * E[0][0] + qz * E[0][1]
    ang = np.arctan2(b / half, a / 1.5); rad = np.hypot(b / (half * 1.06), a / 1.55) / (1 + 0.07 * np.sin(3 * ang + 1) + 0.05 * np.sin(7 * ang + 2) + 0.03 * np.sin(13 * ang))
    heap = start_blob * (0.30 * np.sqrt(np.clip(1 - rad ** 2.6, 0, 1)) * (1 + 0.22 * noise2(XX.shape, 34, seed + 13) - 0.35 * np.exp(-(b / 1.2) ** 2)))
    H = np.maximum(H, heap)
    # drips hanging from the low side
    for (x, z, ln, w) in drips:
        col_ = H[:, int((x - X0) / RES)]; z = gz[np.argmax(col_ > 0.06)] + 0.35
        t = np.clip((z - ZZ) / ln, 0, 1); wd = w * (0.62 + 0.25 * np.exp(-((t - 0.02) / 0.12) ** 2) + 0.55 * np.exp(-((t - 0.94) / 0.075) ** 2)); u = (XX - x - 0.05 * np.sin(ZZ * 1.7)) / wd
        body_ = np.sqrt(np.clip(1 - u ** 2, 0, 1)) * np.where((ZZ < z + 0.25) & (ZZ > z - ln), 1, 0); tail = np.sqrt(np.clip(1 - (np.hypot(XX - x, (ZZ - (z - ln)) * 1.0) / (w * 1.15)) ** 2, 0, 1))
        H = np.maximum(H, np.maximum(body_ * wd * 0.85, tail * w * 0.95))
    H = gaussian_filter(np.maximum(H, 0), 1.6)
    return gx, gz, H, P, D


def wall_picture(ppi=40, seed=21):
    """The wall behind the job: bare board, a taped seam and its first dried coat. Color, relief and roughness images."""
    from textures import rgb, mix, normal_from_height, smooth as step
    import walls as W
    from PIL import Image
    w, h = int((X1 - X0) * ppi), int((Z1 - Z0) * ppi); x = X0 + (np.arange(w) + .5) / ppi; z = Z1 - (np.arange(h) + .5) / ppi; XX, ZZ = np.meshgrid(x, z)
    big, mid, fine = noise2((h, w), 420, seed), noise2((h, w), 90, seed + 1), noise2((h, w), 5, seed + 2)
    def drawn(step_x, step_z, sd, wander=1.5):
        """Noise pulled out along z, with every column starting somewhere else."""
        g = np.random.default_rng(sd).normal(size=(int(h / step_z) + 12, int(w / step_x) + 4)); ph = wander * (noise1(w, 9, sd + 1) + noise1(w, 40, sd + 2))
        return map_coordinates(g, [np.arange(h)[:, None] / step_z + 4 + ph[None, :], np.broadcast_to(np.arange(w)[None, :] / step_x, (h, w))], order=3, mode="nearest")
    fib = map_coordinates(np.random.default_rng(seed + 3).normal(size=(h // 3 + 4, w // 40 + 4)), [np.arange(h)[:, None] / 3 + 0.0 * XX, np.arange(w)[None, :] / 40 + 0.0 * XX], order=3, mode="nearest")
    c = np.ones((h, w, 1)) * rgb("#bdb3a3"); c = c * (1 + 0.030 * big + 0.018 * mid + 0.010 * fine + 0.008 * fib)[..., None]; H = 0.0006 * fine + 0.0008 * mid
    q = ppi / 40; lines = 0.8 * drawn(3.2 * q, 150 * q, seed + 4) + 0.6 * drawn(9 * q, 260 * q, seed + 6)          # a knife leaves streaks running up the seam
    streak = 0.8 * drawn(7 * q, 70 * q, seed + 5) + 0.6 * drawn(22 * q, 120 * q, seed + 7)
    def coat(cx, half, tone, thick, sd, rag, tear):
        nonlocal c, H
        eL = half + rag * noise1(h, 34, sd) + 0.35 * rag * noise1(h, 7, sd + 1); eR = half + rag * noise1(h, 40, sd + 2) + 0.35 * rag * noise1(h, 6, sd + 3)
        d = np.where(XX < cx, eL[:, None] + (XX - cx), eR[:, None] - (XX - cx)) + tear * (0.55 * streak + 0.25 * mid)
        a = np.clip(d / 0.10, 0, 1); a = a * a * (3 - 2 * a); thin = 0.80 + 0.20 * np.clip(d / 0.9, 0, 1)
        body = np.ones((h, w, 1)) * rgb(tone); body = body * (1 + 0.020 * lines + 0.018 * mid + 0.012 * big)[..., None]
        c = mix(c, body, a * thin); H = H + a * (thick + 0.0026 * lines + 0.0022 * mid + 0.006 * np.exp(-((d - 0.10) / 0.09) ** 2))
    coat(-3.4, 4.3, "#e4ded3", 0.016, seed + 30, 0.42, 0.42); tape = np.clip((1.02 - np.abs(XX + 3.4 + 0.05 * noise1(h, 200, seed + 50)[:, None])) / 0.03, 0, 1); H = H + tape * 0.010; c = c * (1 - 0.035 * np.exp(-((np.abs(XX + 3.4) - 1.03) / 0.035) ** 2))[..., None]
    coat(-3.0, 2.5, "#efebe3", 0.012, seed + 40, 0.36, 0.55)
    coat(9.6, 1.5, "#ddd6ca", 0.008, seed + 60, 0.55, 0.75)
    sv = lambda A, n: Image.fromarray((np.clip(A, 0, 1) * 255 + .5).astype(np.uint8)).convert("RGB").save(os.path.join(W.DIR, f"mudding_{n}.png"))
    sv(c, "col"); sv(normal_from_height(H, 1 / ppi, wrap=False), "nrm"); sv(np.dstack([0.70 + 0.05 * mid] * 3), "rgh")


PATH = [(-14.6, -4.4), (-12.0, -0.9), (-8.4, 1.8), (-4.0, 3.0), (-0.2, 2.2), (2.6, 0.2)]
DRIPS = [(-14.0, -6.1, 3.6, 0.19), (-12.2, -5.0, 1.7, 0.15), (-15.6, -5.6, 1.3, 0.14), (-8.2, -1.6, 1.1, 0.12)]


def knife_pose(edge, toward, lean):
    """World matrix for a knife whose blade edge rests at `edge` on the wall, handle pointing along `toward`, tipped off the wall by `lean` degrees."""
    dx, dz = np.array(toward) / np.hypot(*toward); L = math.radians(lean); s, c = math.sin(L), math.cos(L)
    Z = np.array([c * dx, -s, c * dz]); Y = np.array([s * dx, c, s * dz]); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2] = np.cross(Y, Z), Y, Z; M[:3, 3] = np.array([edge[0], -0.12, edge[1]]) * 0.0254
    return M


ARM = (10, 6)                                            # upper arm: direction along the wall, rise off the wall (degrees)
LEAN, EYE = 30, 46                                       # knife tipped off the wall (degrees), camera distance (inches)
WIDE, TALL = dict(mid=(-0.6, -1.7), h=17.05, px=(2400, 1050)), dict(mid=(2.3, -2.4), h=20.4, px=(1200, 1500))
AREA = (-20.5, 19.5, -13.0, 8.2)                         # the part of the wall the live page can show


def scene(preview=False, bend=(0, 8), slant=42, roll=0, mud=True, lv=3):
    """Returns the knife-edge point, the pull direction and the three pieces that move."""
    reset(); import interior as I
    wall_picture(24 if preview else 40)
    w = I.panel("wall", X1 - X0, Z1 - Z0, I.wallmat("mudding", 1.0)); w.data.transform(Matrix.Translation(Vector((X0, 0, Z0)) * IN))
    gx, gz, H, P, D = swipe(PATH, drips=DRIPS); m = mud_mesh(gx, gz, H, mud_material()) if mud else None
    E = P[-1] - D[-1] * 0.05; M = knife_pose(E, tuple(D[-1]), LEAN); a, up = math.radians(ARM[0]), math.radians(ARM[1])
    obs, K, info = build(slant=slant, roll=roll, lv=lv, bend=bend, sleeve=1.30, elbow=M[:3, :3].T @ np.array([math.cos(a) * math.cos(up), -math.sin(up), math.sin(a) * math.cos(up)])); print(info)
    T_ = M @ np.linalg.inv(K)
    for o in obs: o.matrix_world = Matrix(T_.tolist()) @ o.matrix_world
    kn = T.knife6(bpy.context.scene.collection); kn.matrix_world = Matrix(M.tolist()); bpy.context.view_layer.update()
    return dict(edge=E, dir=D[-1], hand=[obs[0], obs[1], kn], sleeve=[obs[2]], knife=kn, wall=w, mud=m, T=T_, H=(gx, gz, H))


def only(lamp, obs, exclude=False):
    """Light linking: the lamp lights just these objects, or everything but these."""
    c = bpy.data.collections.new(lamp.name + "-link")
    for o in ([o for o in bpy.context.scene.objects if o.type == "MESH" and o not in obs] if exclude else obs): c.objects.link(o)
    lamp.light_linking.receiver_collection = c


LAMPS = [("key", (-60, -22, 40), (0, 0, 0), 46, "#fff6ea", 16), ("knife", (-60, -22, 40), (0, 0, 0), 40, "#fff6ea", 16), ("sheen", (-34, -30, 60), (6, 0, 0), 5, "#e6eefc", 60),
         ("fill", (0, -70, 50), (0, 0, 0), 9, "#eaf1ff", 46), ("warm", (40, -30, -26), (4, -4, -2), 3.2, "#ff9a5a", 18)]
SKY = ("#aebccb", 0.20)


def lamps(knife, turn=0.0, about=(0, 0)):
    """The job light. turn swings the whole set around the camera axis, which is the same as turning the hand the other way."""
    a = math.radians(turn); c, s = math.cos(a), math.sin(a); about = np.asarray(about, float)
    def spin(p): x, z = p[0] - about[0], p[2] - about[1]; return (about[0] + c * x - s * z, p[1], about[1] + s * x + c * z)
    world(*SKY)
    for n, eye, look, w, col, size in LAMPS:
        l = light("AREA", spin(eye), spin(look), w, col, size, name=n)
        if n == "key": only(l, [knife], exclude=True)
        if n in ("knife", "sheen"): only(l, [knife])
        if n == "knife": l.visible_glossy = False


def front(edge, mid, h, roll=0.0):
    """Camera straight in front of the knife edge. The frame is moved by shifting the lens, so the hand looks the same wherever it goes."""
    v = np.asarray(mid, float) - np.asarray(edge, float); a = math.radians(roll); ex, ey = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
    cam = camera((edge[0], -EYE, edge[1]), (edge[0], 0, edge[1]), math.degrees(2 * math.atan(h / 2 / EYE)), shift=(v @ ex / h, v @ ey / h))
    cam.rotation_euler.rotate_axis("Z", a); return cam


def shot(preview=False, phone=False, hand=True, name=None):
    s = scene(preview); lamps(s["knife"]); f = TALL if phone else WIDE; q = 0.4 if preview else 1
    if not hand:
        for o in s["hand"] + s["sleeve"]: o.hide_render = True
    cycles(int(f["px"][0] * q), int(f["px"][1] * q), spp=20 if preview else 96, exposure=0.0, bounces=6); front(s["edge"], f["mid"], f["h"])
    shoot(os.path.join(SHOTS, (name or "mudding") + ("-phone" if phone else "") + ("-p" if preview else "") + ".png"))


# ───────────── pieces for the live page ─────────────
RIG = os.path.join(HERE, "out", "mud"); os.makedirs(RIG, exist_ok=True)
TURN = dict(hand=(-66, -44, -22, 0, 22, 44), sleeve=(-50, -25, 0, 25)); PPI = dict(hand=52, sleeve=40); REACH = 40


def flat(p, edge, roll):
    """Where 3D points land on the picture: inches from the knife edge, measured on the wall, in a frame turned by roll degrees."""
    p = np.asarray(p, float) / 0.0254; k = EYE / (EYE + p[:, 1]); x, z = (p[:, 0] - edge[0]) * k, (p[:, 2] - edge[1]) * k; a = math.radians(roll); return np.c_[x * math.cos(a) + z * math.sin(a), -x * math.sin(a) + z * math.cos(a)]


def points(obs):
    dg = bpy.context.evaluated_depsgraph_get(); out = []
    for o in obs: me = o.evaluated_get(dg).data; v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", v); M = np.array(o.matrix_world); out.append(v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3])
    return np.concatenate(out)


def bones(s):
    """Where the wrist, elbow and shoulder end are in space: inches from the knife edge as (right, up, off the wall). The page casts the arm's shadow from these."""
    sl = points(s["sleeve"]) / 0.0254; sl = sl[:len(sl) // 2].reshape(-1, 220, 3).mean(1); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(sl, axis=0), axis=1))]
    return [[round(float(v), 2) for v in (sl[i][0] - s["edge"][0], sl[i][2] - s["edge"][1], -sl[i][1])] for i in (8, int(np.searchsorted(L, 5.5)), int(np.searchsorted(L, 11)), len(sl) - 1)]


def rig(preview=False):
    import json
    s = scene(preview); E = s["edge"]; th = math.degrees(math.atan2(s["dir"][1], s["dir"][0]))
    sl = points(s["sleeve"]); sl = sl[:len(sl) // 2].reshape(-1, 220, 3); line = flat(sl.mean(1), E, 0)                # outside of the sleeve, ring by ring
    a, b = line[6], line[90]; ph = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); pivot = line[8]; print("knife", round(th, 1), "sleeve", round(ph, 1), "wrist", pivot.round(2), "reach", (line[-1] - pivot).round(1))
    out = dict(area=AREA, eye=EYE, lean=LEAN, edge=[round(float(v), 3) for v in E], knife=round(th, 2), sleeve=round(ph, 2), wrist=[round(float(v), 3) for v in pivot], bones=bones(s), lamps=LAMPS, sky=SKY, wide=WIDE, tall=TALL, parts={})
    everything = s["hand"] + s["sleeve"]; q = 0.45 if preview else 1; s["mud"].hide_render = True
    # hand and sleeve, one picture per light direction; both in frames turned so the knife (or the sleeve) lies flat
    s["wall"].visible_camera = False
    for part, roll in (("hand", th), ("sleeve", ph)):
        f = flat(points(s[part]) if part == "hand" else sl.reshape(-1, 3), E, roll)
        if part == "sleeve": f = f[f[:, 0] < f[:, 0].min() + REACH]
        lo, hi = f.min(0) - 0.25, f.max(0) + 0.25
        size = hi - lo; mid = (lo + hi) / 2; a = math.radians(roll); m = E + np.array([mid[0] * math.cos(a) - mid[1] * math.sin(a), mid[0] * math.sin(a) + mid[1] * math.cos(a)])
        out["parts"][part] = dict(box=[round(float(v), 3) for v in (*lo, *hi)], turn=TURN[part]); print(part, size.round(1))
        for o in everything: o.visible_camera = o in s[part]
        for t in TURN[part]:
            for l in [o for o in bpy.context.scene.objects if o.type in ("LIGHT", "CAMERA")]: bpy.data.objects.remove(l, do_unlink=True)
            lamps(s["knife"], -t, E); cycles(int(size[0] * PPI[part] * q), int(size[1] * PPI[part] * q), spp=20 if preview else 110, transparent=True, bounces=6); front(E, m, size[1], roll)
            shoot(os.path.join(RIG, f"{part}{t:+d}" + ("-p" if preview else "") + ".png"))
    # the wall on its own, and with only the mud (used to check the live shading)
    s["wall"].visible_camera = True
    for o in everything: o.hide_render = True
    for l in [o for o in bpy.context.scene.objects if o.type in ("LIGHT", "CAMERA")]: bpy.data.objects.remove(l, do_unlink=True)
    lamps(s["knife"]); x0, x1, z0, z1 = AREA
    for n, mud in (("wall", False), ("wallmud", True)):
        s["mud"].hide_render = not mud; cycles(int((x1 - x0) * 42 * q), int((z1 - z0) * 42 * q), spp=20 if preview else 72, bounces=6); front(E, ((x0 + x1) / 2, (z0 + z1) / 2), z1 - z0); shoot(os.path.join(RIG, n + ("-p" if preview else "") + ".png"))
    gx, gz, H = s["H"]; np.save(os.path.join(RIG, "height.npy"), H.astype(np.float32)); json.dump(out, open(os.path.join(RIG, "rig.json"), "w"), indent=1)


def mud_mesh(gx, gz, H, mat):
    """Only the cells that hold mud, so the edge stays crisp."""
    nz, nx = H.shape; idx = -np.ones(H.shape, int); on = H > 0.0015; g = on.copy()
    g[1:] |= on[:-1]; g[:-1] |= on[1:]; g[:, 1:] |= g[:, :-1].copy(); g[:, :-1] |= g[:, 1:].copy(); k = np.argwhere(g); idx[g] = np.arange(len(k))
    XX, ZZ = np.meshgrid(gx, gz); y = -(H[g] - 0.014); V = np.c_[XX[g], y, ZZ[g]] * IN
    a, b, c, d = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]; ok = (a >= 0) & (b >= 0) & (c >= 0) & (d >= 0); F = np.c_[a[ok], b[ok], c[ok], d[ok]]
    me = bpy.data.meshes.new("mud"); me.vertices.add(len(V)); me.vertices.foreach_set("co", V.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set("vertex_index", F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.arange(0, F.size, 4, dtype=np.int32)); me.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); me.update(calc_edges=True); me.validate()
    o = bpy.data.objects.new("mud", me); link(o); me.materials.append(mat); return o


def mud_material(name="mudwet", color="#f5efe5"):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
    co = N.new("ShaderNodeTexCoord"); nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 90; nz.inputs["Detail"].default_value = 6; L.new(co.outputs["Object"], nz.inputs["Vector"])
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[6].default_value = lin("#e9e1d3"); mx.inputs[7].default_value = lin(color); L.new(nz.outputs[0], mx.inputs[0]); L.new(mx.outputs[2], b.inputs["Base Color"])
    bm = N.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = 0.10; bm.inputs["Distance"].default_value = 0.0008; L.new(nz.outputs[0], bm.inputs["Height"]); L.new(bm.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.42; b.inputs["Subsurface Weight"].default_value = 0.22; b.inputs["Subsurface Radius"].default_value = (0.004, 0.0032, 0.0024); b.inputs["Subsurface Scale"].default_value = 0.5
    return m


def web():
    """Pictures and numbers for src/components/mud."""
    import json
    from PIL import Image
    from scipy.ndimage import zoom
    dst = os.path.join(ROOT, "public", "img", "mud"); os.makedirs(dst, exist_ok=True); d = json.load(open(os.path.join(RIG, "rig.json"))); kb = lambda f: os.path.getsize(os.path.join(dst, f)) // 1024
    for a, b in (("mudding", "poster"), ("mudding-phone", "poster-phone")):
        im = Image.open(os.path.join(SHOTS, a + ".png")).convert("RGB"); im = im.resize((1920, 840) if b == "poster" else (960, 1200), Image.LANCZOS); im.save(os.path.join(dst, b + ".webp"), quality=80, method=6); print(b, kb(b + ".webp"), "KB")
    im = Image.open(os.path.join(RIG, "wall.png")).convert("RGB"); im.save(os.path.join(dst, "wall.webp"), quality=80, method=6); print("wall", im.size, kb("wall.webp"), "KB")
    # mud heights: square-rooted so thin mud keeps its detail
    H = np.load(os.path.join(RIG, "height.npy")); x0, x1, z0, z1 = AREA; w, h = int((x1 - x0) * 36), int((z1 - z0) * 36); from scipy.ndimage import map_coordinates
    gx = (x0 + (np.arange(w) + .5) / 36 - X0) / RES - .5; gz = (z1 - (np.arange(h) + .5) / 36 - Z0) / RES - .5; G = map_coordinates(H, np.meshgrid(gz, gx, indexing="ij"), order=1)
    top = 0.7; v = np.sqrt(np.clip(G, 0, top) / top) * 255; v += np.where(v > 0.5, np.random.default_rng(1).uniform(-.5, .5, v.shape), 0); Image.fromarray(np.clip(v + .5, 0, 255).astype(np.uint8)).save(os.path.join(dst, "height.webp"), lossless=True, quality=100, method=6); print("height", (w, h), kb("height.webp"), "KB, tallest", round(float(G.max()), 2)); d["height"] = dict(top=top, ppi=36)
    pad = 8
    for part, P in d["parts"].items():
        fr = [Image.open(os.path.join(RIG, f"{part}{t:+d}.png")) for t in P["turn"]]; fw, fh = fr[0].size; sheet = Image.new("RGBA", (fw + 2 * pad, (fh + 2 * pad) * len(fr)))
        for i, f in enumerate(fr): sheet.paste(f, (pad, i * (fh + 2 * pad) + pad))
        sheet.save(os.path.join(dst, part + ".webp"), quality=82, method=6, exact=False); P.update(frame=[fw, fh], pad=pad, sheet=list(sheet.size)); print(part, sheet.size, kb(part + ".webp"), "KB")
    out = os.path.join(ROOT, "src", "components", "mud"); os.makedirs(out, exist_ok=True); json.dump(d, open(os.path.join(out, "rig.json"), "w"), indent=1)


if __name__ == "__main__":
    a = sys.argv[1:]
    if "web" in a: web()
    elif "rig" in a: rig("preview" in a)
    elif "bones" in a: import json; f = os.path.join(RIG, "rig.json"); d = json.load(open(f)); d["bones"] = bones(scene(True, mud=False, lv=1)); json.dump(d, open(f, "w"), indent=1); print("bones", d["bones"])
    else: shot("preview" in a, "phone" in a)
