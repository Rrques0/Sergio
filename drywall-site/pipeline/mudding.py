"""The drywall-repair picture: a gloved hand pulling a thick swipe of joint compound over a taped seam.
   python pipeline/mudding.py [preview] [phone]        Inches; the wall is the plane y=0, the camera looks along +Y."""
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
        t = np.clip((z - ZZ) / ln, 0, 1); wd = w * (0.62 + 0.25 * np.exp(-((t - 0.02) / 0.12) ** 2) + 0.55 * np.exp(-((t - 0.94) / 0.075) ** 2)); u = (XX - x - 0.05 * np.sin(ZZ * 1.7)) / wd
        body_ = np.sqrt(np.clip(1 - u ** 2, 0, 1)) * np.where((ZZ < z + 0.25) & (ZZ > z - ln), 1, 0); tail = np.sqrt(np.clip(1 - (np.hypot(XX - x, (ZZ - (z - ln)) * 1.0) / (w * 1.15)) ** 2, 0, 1))
        H = np.maximum(H, np.maximum(body_ * wd * 0.85, tail * w * 0.95))
    H = np.maximum(H, 0); soft = gaussian_filter(H, 1.6); H = np.where(soft > 0.004, soft, 0)
    return gx, gz, H, P, D


def wall_picture(ppi=40, seed=21):
    """The wall behind the job: bare board, a taped seam and its first dried coat. Color, relief and roughness images."""
    from textures import rgb, mix, normal_from_height, smooth as step
    import walls as W
    from PIL import Image
    w, h = int((X1 - X0) * ppi), int((Z1 - Z0) * ppi); x = X0 + (np.arange(w) + .5) / ppi; z = Z1 - (np.arange(h) + .5) / ppi; XX, ZZ = np.meshgrid(x, z)
    big, mid, fine = noise2((h, w), 420, seed), noise2((h, w), 90, seed + 1), noise2((h, w), 5, seed + 2)
    fib = noise2((h, w // 9 + 1), 5, seed + 3).repeat(9, 1)[:, :w]
    c = np.ones((h, w, 1)) * rgb("#bdb3a3"); c = c * (1 + 0.030 * big + 0.018 * mid + 0.010 * fine + 0.008 * fib)[..., None]; H = 0.0006 * fine + 0.0008 * mid
    lines = noise2((h // 14 + 1, w), 3, seed + 4).repeat(14, 0)[:h]                   # a knife leaves streaks running up the seam
    streak = noise2((h // 60 + 2, w), 10, seed + 5); streak = np.array([np.interp(np.arange(h) / 60, np.arange(len(streak)), streak[:, i]) for i in range(0, w, 1)]).T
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


def scene(preview=False, lean=30, bend=(0, 8), slant=42, roll=0):
    reset(); import interior as I
    wall_picture(24 if preview else 40)
    w = I.panel("wall", X1 - X0, Z1 - Z0, I.wallmat("mudding", 1.0)); w.data.transform(Matrix.Translation(Vector((X0, 0, Z0)) * IN))
    gx, gz, H, P, D = swipe(PATH, drips=DRIPS); mud_mesh(gx, gz, H, mud_material())
    obs, K, info = build(slant=slant, roll=roll, lv=3, bend=bend); print(info)
    M = knife_pose(P[-1] - D[-1] * 0.05, (0.60, -0.80) if False else tuple(D[-1]), lean); T_ = Matrix((M @ np.linalg.inv(K)).tolist())
    for o in obs: o.matrix_world = T_ @ o.matrix_world
    kn = T.knife6(bpy.context.scene.collection); kn.matrix_world = Matrix(M.tolist())
    return P, D


def shot(preview=False, phone=False, **k):
    P, D = scene(preview, **k)
    world("#aebccb", 0.20)
    light("AREA", (-60, -22, 40), (0, 0, 0), 46, "#fff6ea", 16)
    light("AREA", (0, -70, 50), (0, 0, 0), 9, "#eaf1ff", 46)
    light("AREA", (40, -30, -26), (4, -4, -2), 3.2, "#ff9a5a", 18)
    W_, H_ = (960, 420) if preview else (2400, 1050)
    if phone: W_, H_ = (480, 600) if preview else (1200, 1500)
    cycles(W_, H_, spp=20 if preview else 96, exposure=0.0, bounces=6)
    if phone: camera((1.2, -46, -3), (1.2, 0, -2.4), 25)
    else: camera((-0.6, -46, -2.2), (-0.6, 0, -1.7), 21)
    shoot(os.path.join(SHOTS, "mudding" + ("-phone" if phone else "") + ("-p" if preview else "") + ".png"))


def mud_mesh(gx, gz, H, mat):
    """Only the cells that hold mud, so the edge stays crisp."""
    nz, nx = H.shape; idx = -np.ones(H.shape, int); on = H > 0.004; g = on.copy()
    g[1:] |= on[:-1]; g[:-1] |= on[1:]; g[:, 1:] |= g[:, :-1].copy(); g[:, :-1] |= g[:, 1:].copy(); k = np.argwhere(g); idx[g] = np.arange(len(k))
    XX, ZZ = np.meshgrid(gx, gz); y = -(H[g] + np.where(on[g], 0.006, -0.02)); V = np.c_[XX[g], y, ZZ[g]] * IN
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


if __name__ == "__main__":
    shot("preview" in sys.argv, "phone" in sys.argv)
