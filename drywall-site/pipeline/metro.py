"""
Tulsa metro at night, from real map data.

  python pipeline/metro.py fetch   # reads only the Tulsa part of the public Overture files (roads, water, city limits, buildings)
  python pipeline/metro.py build   # packs them into public/map/tulsa.bin.gz and src/components/map/metro.json

Data: Overture Maps Foundation, (c) OpenStreetMap contributors (ODbL). The page shows that credit next to the map.
Everything is in metres east and north of downtown Tulsa, stored in 2 m steps.
"""
import gzip, json, math, os, struct, sys, time
from collections import defaultdict
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); RAW = os.path.join(HERE, "out", "metro")
RELEASE = "2026-12-16.0"
BOX = (-96.30, 35.84, -95.60, 36.38); DOWNTOWN = (-96.005, 36.135, -95.970, 36.165)
LON0, LAT0 = -95.9925, 36.1525
MX, MY = 111320 * math.cos(math.radians(36.1)), 110950
STEP = 2.0
CITIES = {"tulsa": ("Tulsa", -95.9917, 36.1540), "broken-arrow": ("Broken Arrow", -95.7908, 36.0526), "bixby": ("Bixby", -95.8833, 35.9420), "jenks": ("Jenks", -95.9683, 36.0229), "owasso": ("Owasso", -95.8547, 36.2695), "sand-springs": ("Sand Springs", -96.1089, 36.1398)}


def fetch():
    import pyarrow as pa, pyarrow.compute as pc, pyarrow.parquet as pq, pyarrow.fs as fs
    from concurrent.futures import ThreadPoolExecutor
    os.makedirs(RAW, exist_ok=True)
    kw = dict(anonymous=True, region="us-west-2")
    if os.environ.get("HTTPS_PROXY"): kw["proxy_options"] = os.environ["HTTPS_PROXY"]
    if os.environ.get("SSL_CERT_FILE"): kw["tls_ca_file_path"] = os.environ["SSL_CERT_FILE"]
    s3 = fs.S3FileSystem(**kw)
    for theme, kind, (w, s, e, n) in (("divisions", "division_area", BOX), ("base", "water", BOX), ("transportation", "segment", BOX), ("buildings", "building", DOWNTOWN)):
        t0 = time.time(); files = [f.path for f in s3.get_file_info(fs.FileSelector(f"overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={kind}/")) if f.path.endswith(".parquet")]

        def one(path):
            f = pq.ParquetFile(s3.open_input_file(path)); hit = []
            for i in range(f.metadata.num_row_groups):
                g = f.metadata.row_group(i); r = {}
                for k in range(g.num_columns):
                    c = g.column(k)
                    if c.path_in_schema.startswith("bbox.") and c.statistics and c.statistics.has_min_max: r[c.path_in_schema[5:]] = (c.statistics.min, c.statistics.max)
                if len(r) < 4 or (r["xmin"][0] <= e and r["xmax"][1] >= w and r["ymin"][0] <= n and r["ymax"][1] >= s): hit.append(i)
            if not hit: return None
            t = f.read_row_groups(hit); b = t["bbox"].combine_chunks(); g = lambda c: pc.struct_field(b, c)
            return t.filter(pc.and_(pc.and_(pc.less_equal(g("xmin"), e), pc.greater_equal(g("xmax"), w)), pc.and_(pc.less_equal(g("ymin"), n), pc.greater_equal(g("ymax"), s))))

        with ThreadPoolExecutor(8) as ex: got = [t for t in ex.map(one, files) if t is not None and t.num_rows]
        t = pa.concat_tables(got, promote_options="default"); pq.write_table(t, os.path.join(RAW, kind + ".parquet")); print(kind, t.num_rows, f"{time.time() - t0:.0f}s", flush=True)


# ───────────── packing ─────────────
def table(kind, *cols):
    import pyarrow.parquet as pq, shapely
    t = pq.read_table(os.path.join(RAW, kind + ".parquet"), columns=["geometry", *cols]); g = shapely.from_wkb(t["geometry"].to_pylist())
    g = shapely.transform(g, lambda p: (p - (LON0, LAT0)) * (MX, MY))
    return g, [t[c].to_pylist() for c in cols]


def strokes(lines, oneway):
    """Joins road pieces end to end along the straightest way through each junction, so traffic can run the whole length."""
    key = lambda p: (round(p[0] * 2), round(p[1] * 2)); ends = defaultdict(list)
    for i, l in enumerate(lines): ends[key(l[0])].append((i, 0)); ends[key(l[-1])].append((i, 1))
    link = {}

    def out(i, side):  # direction leaving the junction along piece i
        a, b = (lines[i][0], lines[i][min(2, len(lines[i]) - 1)]) if side == 0 else (lines[i][-1], lines[i][max(-3, -len(lines[i]))])
        d = np.subtract(b, a); return d / (np.hypot(*d) or 1)

    for at in ends.values():
        pairs = sorted((float(np.dot(out(*a), out(*b))), a, b) for x, a in enumerate(at) for b in at[x + 1:] if a[0] != b[0] and (not oneway or a[1] != b[1]))
        for dot, a, b in pairs:
            if dot > -0.75: break
            if a not in link and b not in link: link[a], link[b] = b, a
    done = set(); result = []
    for i in range(len(lines)):
        if i in done: continue
        cur, side, seen = i, 0, {i}  # walk back to the start
        while (cur, side) in link:
            n, s = link[(cur, side)]
            if n in seen: break
            seen.add(n); cur, side = n, 1 - s
        path = []
        while True:
            done.add(cur); p = lines[cur] if side == 0 else lines[cur][::-1]; path.extend(p if not path else p[1:]); nxt = link.get((cur, 1 - side))
            if not nxt or nxt[0] in done: break
            cur, side = nxt
        result.append(np.array(path))
    return result


def simplify(lines, tol, least):
    import shapely
    keep = []
    for l in lines:
        if len(l) < 2: continue
        p = shapely.get_coordinates(shapely.simplify(shapely.linestrings(l), tol)); n = np.hypot(*np.diff(p, axis=0).T).sum()
        if n >= least: keep.append(p)
    return keep


class Pack:
    """Little-endian blocks, each: name(4) count(u32) bytes. Numbers are split into low and high bytes, which gzip likes better."""
    def __init__(self): self.parts = []; self.sizes = {}
    def add(self, name, arr, kind):
        a = np.asarray(arr).astype(kind); raw = np.frombuffer(a.astype(a.dtype.newbyteorder("<")).tobytes(), np.uint8).reshape(-1, a.itemsize).T.tobytes()
        self.parts.append(struct.pack("<4sIBxxx", name.encode(), a.size, a.itemsize) + raw + b"\0" * (-len(raw) % 4)); self.sizes[name] = len(gzip.compress(raw, 9)) // 1024


def polylines(pk, name, lines):
    q = [np.round(l / STEP).astype(int) for l in lines]; q = [l[np.r_[True, np.any(np.diff(l, axis=0) != 0, axis=1)]] for l in q]; q = [l for l in q if len(l) > 1]
    q.sort(key=lambda l: (l[0][1] // 1500, l[0][0]))  # neighbours together: smaller jumps, smaller file
    last = np.zeros(2, int); d = []
    for l in q: d.append(np.diff(np.vstack([last, l]), axis=0)); last = l[-1]
    d = np.vstack(d); assert np.abs(d).max() < 32767
    pk.add(name + "n", [len(l) for l in q], "u2"); pk.add(name + "x", d[:, 0], "i2"); pk.add(name + "y", d[:, 1], "i2"); return len(d)


def mesh(polys):
    import mapbox_earcut as earcut
    V, I, base = [], [], 0
    for p in polys:
        rings = [np.asarray(p.exterior.coords)[:-1, :2], *[np.asarray(r.coords)[:-1, :2] for r in p.interiors]]; v = np.vstack(rings); t = earcut.triangulate_float64(v, np.cumsum([len(r) for r in rings]).astype(np.uint32))
        V.append(v); I.append(np.asarray(t, int) + base); base += len(v)
    return np.vstack(V), np.concatenate(I)


def build():
    import shapely
    pk = Pack(); t0 = time.time()
    geo, (sub, cls, rank, names) = table("segment", "subtype", "class", "subclass", "names"); road = defaultdict(list)
    for g, s, c, r in zip(geo, sub, cls, rank):
        if s != "road" or g is None: continue
        k = None
        if c in ("motorway", "trunk"): k = "ramp" if r == "link" else "hwy"
        elif c in ("primary", "secondary"): k = "ramp" if r == "link" else "main"
        elif c == "tertiary": k = "mid"
        elif c in ("residential", "unclassified"): k = "home"
        if k: road[k].append(shapely.get_coordinates(g))
    out = {"hwy": simplify(strokes(road["hwy"], True), 7, 300), "main": simplify(strokes(road["main"], False), 9, 120), "mid": simplify(strokes(road["mid"] + road["ramp"], False), 10, 90), "home": simplify(strokes(road["home"], False), 13, 60)}
    for k, n in (("hwy", "A"), ("main", "B"), ("mid", "C"), ("home", "D")): print(k, len(road[k]), "pieces ->", len(out[k]), "lines,", polylines(pk, n, out[k]), "points,", *(round(sum(np.hypot(*np.diff(l, axis=0).T).sum() for l in x) / 1000) for x in (road[k], out[k])), "km before and after", flush=True)

    # water: the Arkansas, Keystone Lake, and every pond big enough to see
    g, (kind,) = table("water", "class"); area = [x for x, k in zip(g, kind) if x is not None and x.geom_type.endswith("Polygon") and k not in ("swimming_pool", "wastewater", "basin") and x.area > 9000]
    wet = shapely.simplify(shapely.unary_union(area), 9); wet = [p for p in shapely.get_parts(wet) if p.area > 9000 and p.geom_type == "Polygon"]
    V, I = mesh(wet); pk.add("WVx", np.clip(np.round(V[:, 0] / STEP), -32767, 32767), "i2"); pk.add("WVy", np.clip(np.round(V[:, 1] / STEP), -32767, 32767), "i2"); pk.add("WI", I, "u4"); print("water", len(wet), "bodies", len(V), "points", len(I) // 3, "triangles")

    # city limits
    g, (names, sub, kind) = table("division_area", "names", "subtype", "class"); info = []
    for slug, (name, lon, lat) in CITIES.items():
        x = [a for a, n, s, k in zip(g, names, sub, kind) if n and n["primary"] == name and s == "locality" and k == "land"]; assert len(x) == 1, (name, len(x))
        area = shapely.simplify(x[0].buffer(30).buffer(-30), 25); parts = [p for p in shapely.get_parts(area) if p.area > 2e5]; k = str(len(info)); c = ((lon - LON0) * MX, (lat - LAT0) * MY)
        polylines(pk, "L" + k, [np.asarray(r.coords)[:, :2] for p in parts for r in (p.exterior, *[i for i in p.interiors if shapely.Polygon(i).area > 2e5])])
        V, I = mesh([shapely.Polygon(p.exterior, [i for i in p.interiors if shapely.Polygon(i).area > 2e5]) for p in parts]); pk.add(f"F{k}x", np.round(V[:, 0] / STEP), "i2"); pk.add(f"F{k}y", np.round(V[:, 1] / STEP), "i2"); pk.add(f"F{k}i", I, "u2")
        info.append(dict(slug=slug, name=name, at=[round(c[0]), round(c[1])], box=[round(v) for v in area.bounds])); print(name, info[-1], round(area.area / 1e6), "km2")

    # downtown, floor for floor where the height is known
    g, (high, floors, low, under) = table("building", "height", "num_floors", "min_height", "is_underground"); B = []
    for x, h, f, u in zip(g, high, floors, under):
        if x is None or u: continue
        h = h or (f and f * 3.6) or 0
        for p in shapely.get_parts(x):
            if p.geom_type != "Polygon" or h < 9 or p.area < 120 or math.hypot(p.centroid.x, p.centroid.y) > 2300: continue
            p = shapely.simplify(p, 1.2)
            if p.geom_type == "Polygon" and not p.is_empty: B.append((shapely.geometry.polygon.orient(shapely.Polygon(p.exterior)), h))
    B.sort(key=lambda b: -b[1]); n, X, Y, H, T = [], [], [], [], []
    for p, h in B:
        v, i = mesh([p]); v = np.round(v / 0.5).astype(int); n.append(len(v)); X.extend(v[:, 0]); Y.extend(v[:, 1]); H.append(round(h * 10)); T.append(i)
    pk.add("BN", n, "u2"); pk.add("BX", X, "i2"); pk.add("BY", Y, "i2"); pk.add("BH", H, "u2"); pk.add("BT", [len(t) for t in T], "u2"); pk.add("BI", np.concatenate(T), "u2"); print("buildings", len(B), "points", len(X), "tallest", [round(h) for _, h in B[:6]])

    raw = b"".join(pk.parts); z = gzip.compress(raw, 9, mtime=0); os.makedirs(os.path.join(ROOT, "public/map"), exist_ok=True); open(os.path.join(ROOT, "public/map/tulsa.bin.gz"), "wb").write(z)
    os.makedirs(os.path.join(ROOT, "src/components/map"), exist_ok=True); json.dump(dict(release=RELEASE, step=STEP, cities=info), open(os.path.join(ROOT, "src/components/map/metro.json"), "w"), indent=1)
    print("raw", len(raw) // 1024, "KB, packed", len(z) // 1024, "KB,", f"{time.time() - t0:.0f}s", pk.sizes)


{"fetch": fetch, "build": build}[sys.argv[1]]()
