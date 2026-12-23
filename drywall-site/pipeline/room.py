"""One corner of a room, built the way a crew builds it, in real inches.

Right wall ("R"): finished face at y=0, runs along +X from the corner. This is the wall that comes apart:
paint, primer, skim, three coats, tape, board and framing each stop a little sooner than the layer below.
Left wall ("L"): finished face at x=0, runs along -Y from the corner, with a window.
"""
import math, random
from kit import *
from masks import END, PAST, F_END, F_PAST, SPOT_R

H_STUD, Z_TOP = 92.625, 97.125
STUDS_R = [15.5, 31.5, 47.5, 63.5, 79.5, 95.5, 111.5, 127.25]
STUDS_L = [-16.0, -80.0, -96.0, -103.25]
WIN = (-66.0, -30.0, 32.0, 80.0)            # rough opening in the left wall: y0, y1, z0, z1
ENDS = dict(paint=40, primer=46, skim=52, coat3=60, coat2=70, coat1=80, tape=88, board=95.5)
SEAM = 48.5


class Room:
    def __init__(self, seg="web"):
        self.items, self.n, self.screws, self.hi = [], {}, [], seg == "render"
        self.c = coll("room")

    def add(self, ob, part, wall, **kw):
        i = self.n.get(part, 0); self.n[part] = i + 1
        ob.name = f"{part}.{i:03d}"
        tag(ob, part, wall=wall, **kw)
        self.items.append(ob)
        return ob

    # ── framing ──
    def stud(self, wall, at, z0, L, part="stud", var=None):
        i = len(self.items)
        o = lumber("stud", L, var=(i * 5 + 1) % 6 if var is None else var, u0=((i * 37) % 11) / 11 if L < 80 else 0, flip=i % 2 == 0, c=self.c)
        zc = z0 + L / 2
        place(o, (at, 2.25, zc), (0, -90, 0)) if wall == "R" else place(o, (-2.25, at, zc), (0, -90, 90))
        return self.add(o, part, wall)

    def plate(self, wall, a, b, z, part="plate", var=0):
        o = lumber("plate", b - a, var=var, u0=0.13 * var, c=self.c)
        m = (a + b) / 2
        place(o, (m, 2.25, z), (0, 0, 0)) if wall == "R" else place(o, (-2.25, m, z), (0, 0, 90))
        return self.add(o, part, wall)

    def framing(self):
        self.plate("R", -4, 128, 0.75, var=0)
        self.plate("R", -4, 128, 94.875, var=1)
        self.plate("R", -0.5, 128, 96.375, var=2)
        self.stud("R", -3.25, 1.5, H_STUD)
        self.stud("R", 0.25, 1.5, H_STUD, part="corner-stud")
        for x in STUDS_R: self.stud("R", x, 1.5, H_STUD)
        self.plate("L", -104, 0.5, 0.75, var=3)
        self.plate("L", -104, 0.5, 94.875, var=4)
        self.plate("L", -104, 4.0, 96.375, var=5)
        self.stud("L", -0.25, 1.5, H_STUD, part="corner-stud")
        for y in STUDS_L: self.stud("L", y, 1.5, H_STUD)
        y0, y1, z0, z1 = WIN
        for y in (y1 + 2.25, y0 - 2.25): self.stud("L", y, 1.5, H_STUD)          # king studs
        for y in (y1 + 0.75, y0 - 0.75): self.stud("L", y, 1.5, z1 - 1.5)         # jack studs
        L = y1 - y0 + 3
        a = place(lumber("h", L, kind="2x10", size=(7.25, 1.5), c=self.c), (-1.25, (y0 + y1) / 2, z1 + 3.625), (90, 0, 90))
        b = place(lumber("h", L, kind="2x10", size=(7.25, 1.5), u0=0.4, c=self.c), (-3.25, (y0 + y1) / 2, z1 + 3.625), (90, 0, 90))
        s = box("h", (0.5, L, 7.25), "ply", at=(-2.25, (y0 + y1) / 2, z1 + 3.625), b=0.02, c=self.c)
        self.add(join("header", [a, b, s], self.c), "header", "L")
        self.plate("L", y0, y1, z0 - 0.75, part="sill", var=2)
        for y in (-32.0, -48.0, -64.0):
            self.stud("L", y, 1.5, z0 - 3.0, part="sill")
            self.stud("L", y, z1 + 7.25, 94.125 - z1 - 7.25, part="sill")

    # ── floor ──
    def floor(self):
        x0, x1, y0, y1 = -4, 132, -108, 4
        for i, x in enumerate([-3.25, 12, 28, 44, 60, 76, 92, 108, 131.25]):
            o = place(lumber("joist", y1 - y0, kind="2x10", u0=0.21 * i, flip=i % 2 == 1, c=self.c), (x, (y0 + y1) / 2, -0.72 - 4.625), (90, 0, 90))
            self.add(o, "joist", "F")
        rows = [((4, -44), [(-4, 92), (92, 132)]), ((-44, -92), [(-4, 44), (44, 132)]), ((-92, -108), [(-4, 92), (92, 132)])]
        k = 0
        for (ya, yb), xs in rows:
            for xa, xb in xs:
                w, h = xb - xa - 0.09, ya - yb - 0.09
                V = [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)]
                V = [(v[0], v[1], z) for z in (-0.72, 0) for v in V]
                F = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
                uv = []
                ou, ov = 0.37 * k, 0.29 * k
                for fi, f in enumerate(F):
                    for vi in f:
                        x, y, z = V[vi]
                        if fi < 2: uv.append((x / 96 + ou, y / 48 + ov))
                        elif fi in (2, 4): uv.append((x / 12, (z + 0.72) / 0.72))
                        else: uv.append((y / 12, (z + 0.72) / 0.72))
                o = mesh_obj("subfloor", V, F, ["ply", "plyedge"], uv=uv, fmat=[0, 0, 1, 1, 1, 1], c=self.c, smooth=None)
                bevel(o, 0.04, 1)
                place(o, ((xa + xb) / 2, (ya + yb) / 2, 0))
                self.add(o, "subfloor", "F")
                k += 1
        # screws: 6 in where a sheet ends on a joist, 12 in everywhere else
        J = [-3.25, 12, 28, 44, 60, 76, 92, 108, 131.25]
        proto = None
        for (ya, yb), xs in rows:
            for x in J:
                ends = any(abs(x - e) < 1 for s_ in xs for e in s_)
                step, y = (6 if ends else 12), ya - 0.8
                while y > yb + 0.5:
                    if proto is None:
                        proto = fix_normals(lathe("fs", [(0, -0.004), (0.06, -0.004), (0.075, 0.006), (0.16, 0.006), (0.18, 0.0), (0.075, -0.14), (0.07, -1.9), (0, -2.0)], "galv", seg=8, c=self.c))
                        o = proto
                    else: o = copy(proto, c=self.c)
                    j = 0.35 if ends and x == 92 or x == 44 and ends else 0
                    place(o, (x + (j if int(y) % 2 else -j), y, 0.004)); self.add(o, "floor-screw", "F")
                    y -= step

    # ── what goes inside the wall ──
    def batt(self, x0, x1):
        w, nx, nz = x1 - x0, 10, 44
        rnd = random.Random(int(x0))
        ph = [rnd.uniform(0, 6.28) for _ in range(6)]
        def front(x, z, u, v):
            e = min(u, 1 - u) * w
            pil = 1 - math.exp(-e / 1.1)
            wr = 0.16 * math.sin(z * 0.42 + ph[0] + 0.6 * math.sin(x * 0.5)) + 0.12 * math.sin(z * 0.9 + x * 0.35 + ph[1]) + 0.08 * math.sin(x * 1.3 + ph[2])
            return -0.5 - (0.62 - 0.45 * pil) - wr * pil * 0.6
        back = lambda x, z, u, v: -3.85 - 0.12 * math.sin(z * 0.7 + ph[3]) - 0.1 * math.sin(x + ph[4])
        o = layer("batt", "kraft", x0, x1, 1.7, 93.9, front, back, nx=nx, nz=nz, c=self.c, seed=int(x0) + 5, smooth=60)
        me = o.data
        me.materials.append(material("batt"))
        nf = nx * nz
        ids = np.zeros(len(me.polygons), dtype=np.int32)
        ids[:] = 1
        ids[0:2 * nf:2] = 0
        me.polygons.foreach_set("material_index", ids)
        uv = me.uv_layers[0].data
        for p in me.polygons:                       # one clean run of print per batt
            if p.material_index == 0:
                for li in p.loop_indices:
                    co = me.vertices[me.loops[li].vertex_index].co / IN
                    uv[li].uv = ((co.x - x0) / w, co.z / 15 + (x0 % 7) / 7)
        return self.add(o, "insulation", "R")

    def gang(self, x, z, y=0.12, rough=False):
        """Single-gang box fixed to the stud on its left. Open face looks at the room."""
        w, h, d, t = 2.25, 3.75, 2.75, 0.09
        out = fillet([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], 0.22, 4, True)
        inn = fillet([(-w / 2 + t, -h / 2 + t), (w / 2 - t, -h / 2 + t), (w / 2 - t, h / 2 - t), (-w / 2 + t, h / 2 - t)], 0.15, 4, True)
        n = len(out)
        ring = lambda p, yy: [(a, yy, b) for a, b in p]
        rings = [ring(inn, d - 0.15), ring(inn, 0), ring(out, 0), ring(out, d)]
        shell = loft("s", rings, "bluebox", caps=True, smooth=30, c=self.c)
        obs = [shell]
        for zz in (-h / 2 + 0.28, h / 2 - 0.28):
            obs.append(cyl("b", 0.17, 1.1, "bluebox", at=(0, 0.55, zz), rot=(90, 0, 0), seg=12, c=self.c))
            obs.append(cyl("b", 0.06, 0.04, "screwblack", at=(0, -0.01, zz), rot=(90, 0, 0), seg=8, b=0.01, c=self.c))
        for zz in (-1.1, 1.1):
            obs.append(box("e", (0.12, 1.5, 0.5), "bluebox", at=(-w / 2 - 0.02, 1.3, zz), b=0.03, c=self.c))
        if rough:
            r = random.Random(4)
            for i, m in enumerate(("whiteplastic", "blackplastic", "copper")):
                px = -0.55 + i * 0.5
                obs.append(sweep("w", [(px, 2.2, 1.4), (px + 0.1, 1.2, 0.9), (px + r.uniform(-.3, .3), 0.5, 0.2), (px + r.uniform(-.2, .4), 0.3, -0.9), (px + 0.2, 1.0, -1.2)], 0.055, m, seg=8, smooth_n=5, c=self.c))
        o = join("outlet-box", obs, self.c)
        place(o, (x + 0.75 + w / 2 + 0.03, y, z))
        return self.add(o, "outlet-box", "R")

    def wiring(self):
        self.gang(31.5, 15); self.gang(111.5, 15, rough=True)
        zr = 26.0
        dn = lambda x: [(x + 1.6, 2.25, 17.0), (x + 1.7, 2.25, 20), (x + 1.4, 2.25, 24)]
        p = [(33.4, 2.2, 16.9), (33.5, 2.25, 19), (33.9, 2.25, 23), (36.5, 2.25, zr - 0.3), (41, 2.25, zr)]
        for x in (47.5, 55.5, 63.5, 71.5, 79.5, 87.5, 95.5, 103.5):
            p.append((x, 2.25 + 0.12 * math.sin(x), zr - (0.45 if x % 16 == 7.5 else 0)))
        p += [(108.5, 2.25, zr), (112.3, 2.25, zr - 0.5), (113.6, 2.25, zr - 3), (113.5, 2.25, 19.5), (113.4, 2.2, 16.9)]
        a = sweep("c", p, 0.2, "cable", seg=8 if not self.hi else 14, smooth_n=5, c=self.c, flat=(0.2, 0.42), up=(0, 0, 1))
        self.add(join("cable", [a], self.c), "cable", "R")
        q = [(114.0, 2.1, 16.9), (114.1, 2.0, 19), (112.6, 1.9, 24), (112.38, 1.85, 32), (112.38, 1.85, 60), (112.38, 1.85, 80), (112.5, 2.0, 88), (113.6, 2.25, 92.5), (113.7, 2.25, 95), (113.7, 2.25, 99.5), (114.6, 2.25, 102.2)]
        b = sweep("c", q, 0.2, "cable", seg=8 if not self.hi else 14, smooth_n=5, c=self.c, flat=(0.42, 0.2), up=(1, 0, 0))
        st = []
        for z in (24.5, 40, 56, 72):
            st.append(box("st", (0.05, 0.62, 0.09), "steel", at=(112.62, 1.88, z), b=0.015, seg=1, c=self.c))
            for dy in (-0.29, 0.29): st.append(box("st", (0.34, 0.05, 0.09), "steel", at=(112.47, 1.88 + dy, z), b=0, c=self.c))
        self.add(join("cable", [b] + st, self.c), "cable", "R")
        holes = []
        for x in (47.5, 63.5, 79.5, 95.5, 111.5):
            for s in (-1, 1):
                holes.append(cyl("hole", 0.4, 0.012, "rubber", at=(x + s * 0.752, 2.25, zr - 0.3), rot=(0, 90, 0), seg=18, b=0.002, c=self.c))
        self.bores = join("bores", holes, self.c); tag(self.bores, "stud", wall="R", decal=1)

    def outlet(self):
        w, h = 2.75, 4.5
        p = fillet([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], 0.14, 4, True)
        plate = prism("p", p, 0.2, "whiteplastic", b=0.07, seg=3, c=self.c)
        obs = [plate]
        for zz in (-0.78, 0.78):
            f = [(x * 0.68, zz + y * 0.58) for x, y in super_ring(1, 1, 3.2, 22)]
            obs.append(place(prism("f", f, 0.1, "whiteplastic", b=0.03, c=self.c), (0, -0.12, 0)))
            for dx, hh in ((-0.24, 0.34), (0.24, 0.28)):
                obs.append(box("sl", (0.08, 0.02, hh), "rubber", at=(dx, -0.176, zz + 0.12), b=0, c=self.c))
            obs.append(cyl("g", 0.11, 0.02, "rubber", at=(0, -0.172, zz - 0.28), rot=(90, 0, 0), seg=12, b=0.003, c=self.c))
        obs.append(cyl("s", 0.13, 0.05, "whiteplastic", at=(0, -0.11, 0), rot=(90, 0, 0), seg=14, b=0.02, c=self.c))
        body = box("y", (1.35, 1.0, 2.6), "whiteplastic", at=(0, 0.72, 0), b=0.05, c=self.c)
        o = join("outlet", obs + [body], self.c)
        place(o, (33.4, -0.19, 15))
        self.add(o, "outlet", "R", trim=1)

    # ── board ──
    def boards(self):
        cut = [(32.2, 34.6, 13.0, 17.0)]
        self.add(sheet("board", -0.45, ENDS["board"], 0.5, 48.47, holes=cut, seed=1, c=self.c), "board", "R")
        self.add(sheet("board", -0.45, ENDS["board"], 48.53, 96.5, seed=2, c=self.c), "board", "R")
        y0, y1, z0, z1 = WIN
        for a, b, s in ((0.5, 48.47, 3), (48.53, 96.5, 4)):
            self.add(place(sheet("board", -96, -0.03, a, b, holes=[(y0, y1, z0, z1)], seed=s, c=self.c), (0, 0, 0), (0, 0, 90)), "board", "L")
        # two loose cuts on the floor
        for i, (x, y, z, r) in enumerate(((52, -74, 0.5, 14), (56, -70, 1.02, 22))):
            o = sheet("board", -24, 24, -24, 24, seed=8 + i, c=self.c)
            bpy.context.view_layer.update()
            self.add(place(o, (x, y, z), (-90, 0, r)), "board", "F", loose=1)

    def screwpos(self):
        S = []
        R = [0.35] + [x for x in STUDS_R if x < 95] + [95.05]
        for z in (1.4, 16.5, 32.5, 47.9, 49.1, 64.5, 80.5, 95.6):
            for x in R: S.append(("R", x, z))
        y0, y1, z0, z1 = WIN
        for z in (1.4, 16.5, 29.6, 47.9, 49.1, 64.5, 81.6, 95.6):
            for y in (-0.9, -16, y1 + 0.9, -48, y0 - 0.9, -80, -95.55):
                if y0 < y < y1 and z0 - 1 < z < z1 + 1: continue
                S.append(("L", y, z))
        return S

    def screw_mesh(self, detail=False):
        """Bugle head, Phillips recess, coarse thread. Axis along +Y, head at y=0."""
        s = 24 if detail else 8
        hd = [(0, 0.045), (0.05, 0.03), (0.075, 0.0), (0.155, 0.0), (0.165, 0.012), (0.15, 0.035), (0.105, 0.085), (0.07, 0.15), (0.055, 0.2)]
        if detail:
            prof = hd + [(0.05, 1.05), (0.0, 1.25)]
            body = lathe("sc", [(r, -z) for r, z in prof], "screwblack", seg=s, c=self.c)
            fix_normals(body)
            P, n = [], 260
            for i in range(n):
                t = i / (n - 1); z = 0.3 + 0.93 * t
                rr = 0.072 * min(1, (1 - t) * 6) * min(1, t * 14 + 0.3)
                a = z * 9 * 2 * math.pi
                P.append((a, z, rr))
            V, F = [], []
            for a, z, rr in P:
                ca, sa = math.cos(a), math.sin(a)
                core = 0.047 * min(1, (1.25 - z) * 5)
                V += [(ca * core, sa * core, -(z - 0.03)), (ca * rr * 1.18, sa * rr * 1.18, -z), (ca * core, sa * core, -(z + 0.03))]
            for i in range(n - 1):
                for k in range(2): F.append((i * 3 + k, i * 3 + k + 1, (i + 1) * 3 + k + 1, (i + 1) * 3 + k))
            th = mesh_obj("th", V, F, "screwblack", c=self.c, smooth=60)
            obs = [body, th]
            for r in (0, 90): obs.append(place(box("x", (0.17, 0.034, 0.02), "rubber", b=0, c=self.c), (0, 0, 0.002), (0, 0, r)))
        else:
            prof = [(0.075, 0.0), (0.155, 0.0), (0.165, 0.014), (0.105, 0.085), (0.062, 0.18), (0.07, 0.3), (0.05, 0.32)]
            for k in range(3): prof += [(0.078, 0.42 + k * 0.26), (0.05, 0.5 + k * 0.26)]
            prof += [(0.0, 1.25)]
            body = lathe("sc", [(0.0, 0.03 * -1)] + [(r, -z) for r, z in prof], "screwblack", seg=s, c=self.c)
            fix_normals(body)
            obs = [body]
        o = join("screwmesh", obs, self.c)
        bpy.context.view_layer.update()
        o.data.transform(Matrix.Rotation(math.radians(90), 4, "X"))   # -Z -> +Y
        return o

    def screws_(self):
        self.screws = self.screwpos()
        proto = self.screw_mesh(detail=self.hi)
        proto.name = "screw"
        for i, (w, a, z) in enumerate(self.screws):
            o = proto if i == 0 else copy(proto, c=self.c)
            tp = 0.035 + (0.05 if min(abs(z - 48.5), 99) < 1 else 0)
            place(o, (a, tp, z), (0, (i * 47) % 90, 0)) if w == "R" else place(o, (-tp, a, z), (0, (i * 47) % 90, 90))
            self.add(o, "screw", w)

    # ── tape, mud, finish ──
    def finish(self):
        nx = 60 if self.hi else 26
        base = lambda dz: -max(0.0, TAPER_D * (1 - abs(dz) / TAPER_W))
        zt = SEAM
        o = layer("tape", "tape", 0.02, ENDS["tape"], zt - 1.031, zt + 1.031, lambda x, z, u, v: base(z - zt) + 0.02, lambda x, z, u, v: base(z - zt) + 0.002, nx=nx, nz=4, c=self.c, end_wob=wob(1, 0.12, 3))
        self.add(o, "tape", "R")
        lens = lambda T, W: (lambda dz: T * max(0.0, 1 - (abs(dz) / (W / 2)) ** 4))
        l1, l2, l3 = lens(0.02, 6), lens(0.036, 10), lens(0.05, 12)
        def spots(k, xs, T, R, seed):
            """Mud over every screw head: a small soft-edged patch each."""
            V, F, MU, m = [], [], [], 4
            for w, x, z in self.screwpos():
                if w != "R" or x > xs or abs(z - zt) < 2: continue
                r = random.Random(int(x * 7 + z * 13) + seed)
                rx, rz = R * r.uniform(0.95, 1.5) * SPOT_R, R * r.uniform(0.85, 1.1) * SPOT_R
                cell, fx, fz = r.randrange(4), r.choice((-1, 1)), r.choice((-1, 1)); at = len(V)
                for i in range(m + 1):
                    for j in range(m + 1):
                        px, pz = max(0.02, x + rx * (2 * i / m - 1)), min(max(z + rz * (2 * j / m - 1), 0.6), 96.4)
                        a, b = (px - x) / rx, (pz - z) / rz
                        V.append((px, -(0.004 + T * max(0.0, 1 - (a * a + b * b) * 0.95)), pz))
                        MU.append(((cell % 2 + 0.5 + 0.49 * a * fx) / 2, (cell // 2 + 0.5 + 0.49 * b * fz) / 2))
                for i in range(m):
                    for j in range(m):
                        q = lambda i, j: at + i * (m + 1) + j
                        F.append((q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)))
            o = mesh_obj("spots", V, F, "mudspot", c=self.c, smooth=80)
            uv = o.data.uv_layers.new(name="mask")
            for lp, d in zip(o.data.loops, uv.data): d.uv = MU[lp.vertex_index]
            tag(o, f"coat-{k}", wall="R", sub="spots"); o.name = f"spots-{k}.000"; self.items.append(o)
        def strip(part, k, W, l, x0, X, back, seed, **kw):
            """A pass of mud. The model is a plain strip; the picture from masks.py gives it its feathered edges."""
            H = W + 2
            m = layer(part, f"mud-{k}", x0, X + PAST, zt - H / 2, zt + H / 2, lambda x, z, u, v: max(l(z - zt), back(z - zt) + 0.003), lambda x, z, u, v: back(z - zt), nx=8, nz=16, c=self.c, seed=seed, **kw)
            return mask_uv(m, lambda x, z: ((x - (X - END)) / (END + PAST), (z - (zt - H / 2)) / H))
        def coat(k, W, l, under, X, seed, spx, st, sr):
            self.add(strip(f"coat-{k}", k, W, l, 0.02, X, lambda d: base(d) + 0.001 + under(d) * 0.6, seed), f"coat-{k}", "R")
            spots(k, spx, st, sr, seed)
        coat(1, 6, l1, lambda d: 0, ENDS["coat1"], 21, 80, 0.02, 1.15)
        coat(2, 10, l2, l1, ENDS["coat2"], 22, 66, 0.034, 1.6)
        coat(3, 12, l3, l2, ENDS["coat3"], 23, 50, 0.048, 2.1)
        self.film("skim", "skim", "R", 0.02, ENDS["skim"], 0.066, 0.054)
        self.film("primer", "primer", "R", 0.02, ENDS["primer"], 0.080, 0.068)
        self.film("paint", "paint", "R", 0.02, ENDS["paint"], 0.094, 0.082)
        # left wall: the seam runs from the window to the open end
        def mirror(o):
            o.data.transform(Matrix.Scale(-1, 4, (1, 0, 0))); o.data.flip_normals(); return o
        def left(o, part): self.add(place(mirror(o), (0, 0, 0), (0, 0, 90)), part, "L")
        left(layer("tape", "tape", 66.02, 92, zt - 1.031, zt + 1.031, lambda x, z, u, v: base(z - zt) + 0.018, lambda x, z, u, v: base(z - zt) + 0.001, nx=10, nz=4, c=self.c, seed=41, end_wob=wob(41, 0.12, 3)), "tape")
        for k, W, l, X in ((1, 6, l1, 89), (2, 10, l2, 86), (3, 12, l3, 83)):
            left(strip(f"coat-{k}", k, W, l, 66.02, X, lambda d: base(d) + 0.001 + 0.002 * k, 41 + k), f"coat-{k}")
        self.film("primer", "primer", "L", 0.1, 80, 0.074, 0.062)
        self.film("paint", "paint", "L", 0.12, 75, 0.094, 0.082)

    def film(self, part, mat, wall, x0, X, f, b):
        """A coat over the whole wall, with the window or outlet cut out."""
        hole = (32.35, 34.45, 13.1, 16.9) if wall == "R" else (30.42, 65.58, 32.42, 79.58)   # runs over the corner bead, right to the opening
        xs = sorted({x0, X + F_PAST, hole[0], hole[1]})
        zs = [0.55, hole[2], hole[3], 96.45]
        t = tile_of(mat); V, F, UV, ix = [], [], [], {}
        inh = lambda x, z: hole[0] < x < hole[1] and hole[2] < z < hole[3]
        sg = 1 if wall == "R" else -1
        def v(i, k, s):
            if (i, k, s) not in ix:
                x = xs[i]
                ix[i, k, s] = len(V); V.append((sg * x, -(f if s == 0 else b), zs[k]))
            return ix[i, k, s]
        nx, nz = len(xs) - 1, len(zs) - 1
        ok = lambda i, k: 0 <= i < nx and 0 <= k < nz and not inh((xs[i] + xs[i + 1]) / 2, (zs[k] + zs[k + 1]) / 2)
        for i in range(nx):
            for k in range(nz):
                if not ok(i, k): continue
                q = [(i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1)]
                F.append([v(a, c_, 0) for a, c_ in q]); F.append([v(a, c_, 1) for a, c_ in q[::-1]])
                for (di, dk), (a, c_) in (((0, -1), (q[1], q[0])), ((1, 0), (q[2], q[1])), ((0, 1), (q[3], q[2])), ((-1, 0), (q[0], q[3]))):
                    if not ok(i + di, k + dk): F.append([v(*a, 0), v(*c_, 0), v(*c_, 1), v(*a, 1)])
        for fc in F: UV += [(V[i][0] / t[0], V[i][2] / t[1]) for i in fc]
        o = mesh_obj(part, V, F, mat, uv=UV, c=self.c, smooth=None)
        fix_normals(o); shade(o.data, 30)
        mask_uv(o, lambda x, z: ((abs(x) - (X - F_END)) / (F_END + F_PAST), (z - 0.5) / 96))
        if wall == "L": place(o, (0, 0, 0), (0, 0, 90))
        return self.add(o, part, wall)

    # ── window ──
    def window(self):
        y0, y1, z0, z1 = WIN
        W, H = y1 - y0 - 0.5, z1 - z0 - 0.5
        def frame(w, h, t, d, at, m="whiteplastic"):
            obs = []
            for s in (-1, 1):
                obs.append(box("f", (w, d, t), m, at=(at[0], at[1], at[2] + s * (h - t) / 2), b=0.07, c=self.c))
                obs.append(box("f", (t, d, h - 2 * t + 0.02), m, at=(at[0] + s * (w - t) / 2, at[1], at[2]), b=0.07, c=self.c))
            return obs
        obs = frame(W, H, 1.7, 1.6, (0, 0, 0))
        obs += frame(W - 3.0, H / 2 - 0.6, 1.25, 0.7, (0, 0.3, H / 4 - 0.9))
        obs += frame(W - 3.0, H / 2 - 0.4, 1.5, 0.75, (0, -0.35, -H / 4 + 0.75))
        obs.append(box("l", (2.4, 0.35, 0.4), "whiteplastic", at=(0, -0.72, 0.62), b=0.08, c=self.c))
        g1 = box("g", (W - 5, 0.08, H / 2 - 2.6), "glass", at=(0, 0.3, H / 4 - 0.9), b=0, c=self.c)
        g2 = box("g", (W - 5.5, 0.08, H / 2 - 3), "glass", at=(0, -0.35, -H / 4 + 0.75), b=0, c=self.c)
        o = join("window", obs + [g1, g2], self.c)
        place(o, (-3.2, (y0 + y1) / 2, (z0 + z1) / 2), (0, 0, 90))
        self.add(o, "window", "L", trim=1)
        # drywall returns, joined as one wrap
        d, t = 2.35, 0.5
        m = [box("r", (d, t, z1 - z0 - 2 * t), "painted", at=(-d / 2, y0 + t / 2, (z0 + z1) / 2), b=0.02, c=self.c),
             box("r", (d, t, z1 - z0 - 2 * t), "painted", at=(-d / 2, y1 - t / 2, (z0 + z1) / 2), b=0.02, c=self.c),
             box("r", (d, y1 - y0, t), "painted", at=(-d / 2, (y0 + y1) / 2, z1 - t / 2), b=0.02, c=self.c),
             box("r", (d, y1 - y0, t), "painted", at=(-d / 2, (y0 + y1) / 2, z0 + t / 2), b=0.02, c=self.c)]
        self.add(join("return", m, self.c), "return", "L")
        # corner bead on all four edges
        def bead(L):
            p = [(0.0, 0.0), (0.05, -0.05), (0.09, 0.0), (0.05, 0.03), (0.05, 1.25), (0.03, 1.25), (0.03, 0.05), (-1.2, 0.05), (-1.2, 0.03)]
            V = [(x - 0.05, y, z) for z in (-L / 2, L / 2) for x, y in p]
            n = len(p); F = [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)]
            return mesh_obj("b", V, F, "galv", c=self.c, smooth=30)
        # simple angle: one flange on the wall face, one on the return
        for (y, z, L, rot, sy) in ((y0 + t, (z0 + z1) / 2, z1 - z0 - 1, 0, -1), (y1 - t, (z0 + z1) / 2, z1 - z0 - 1, 0, 1), ((y0 + y1) / 2, z1 - t, y1 - y0 - 1, 90, 1), ((y0 + y1) / 2, z0 + t, y1 - y0 - 1, 90, -1)):
            a, b_ = 1.25, 0.03
            if rot == 0:
                f1 = box("b", (b_, a, L), "galv", at=(0.02, y + sy * a / 2, z), b=0, c=self.c)
                f2 = box("b", (a, b_, L), "galv", at=(-a / 2, y - sy * 0.02, z), b=0, c=self.c)
                nose = cyl("b", 0.06, L, "galv", at=(0.02, y - sy * 0.01, z), seg=8, b=0.01, c=self.c)
            else:
                f1 = box("b", (b_, L, a), "galv", at=(0.02, y, z + sy * a / 2), b=0, c=self.c)
                f2 = box("b", (a, L, b_), "galv", at=(-a / 2, y, z - sy * 0.02), b=0, c=self.c)
                nose = cyl("b", 0.06, L, "galv", at=(0.02, y, z - sy * 0.01), rot=(90, 0, 0), seg=8, b=0.01, c=self.c)
            self.add(join("bead", [f1, f2, nose], self.c), "bead", "L")

    def build(self):
        self.floor(); self.framing()
        for a, b in ((1.05, 14.7), (16.3, 30.7), (32.3, 46.7), (48.3, 62.7), (64.3, 78.7), (80.3, 94.7), (96.3, 110.7)): self.batt(a, b)
        self.wiring(); self.boards(); self.window(); self.screws_(); self.finish(); self.outlet()
        return self


def build_room(seg="web"):
    return Room(seg).build()
