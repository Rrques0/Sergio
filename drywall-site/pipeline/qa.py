"""Checks the model against the parts list: counts, sizes, and parts running into each other."""
import json, sys, itertools, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import scene as SC

PARTS = os.path.join(ROOT, "src/config/parts.json")
TOOLS = {"work-light", "screw-gun", "knife-6", "knife-12", "mud-pan", "tape-roll", "utility-knife", "t-square", "bucket"}


def bounds(o):
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg)
    P = [e.matrix_world @ Vector(c) / IN for c in e.bound_box]
    return Vector([min(p[i] for p in P) for i in range(3)]), Vector([max(p[i] for p in P) for i in range(3)])


def local(o):
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg)
    return sorted((round(d / IN, 2) for d in e.dimensions), reverse=True)


def tree(o, cache={}):
    from mathutils.bvhtree import BVHTree
    k = o.name
    if k not in cache:
        dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); me = e.to_mesh(); mw = e.matrix_world
        V = [mw @ v.co / IN for v in me.vertices]
        P = list(V)
        for a, b in (ed.vertices for ed in me.edges):       # walk long edges so thin crossings are not missed
            n = int((V[a] - V[b]).length // 1.0)
            P += [V[a].lerp(V[b], (i + 1) / (n + 1)) for i in range(min(n, 120))]
        cache[k] = (BVHTree.FromPolygons(V, [tuple(q.vertices) for q in me.polygons]), P, *bounds(o)); e.to_mesh_clear()
    return cache[k]


def depth(a, b):
    """How far any point of one part sits inside the other, in inches."""
    worst = 0
    for x, y in ((a, b), (b, a)):
        _, P, _, _ = tree(x); T, _, lo, hi = tree(y)
        for q in P:
            if any(q[i] < lo[i] or q[i] > hi[i] for i in range(3)): continue
            loc, nrm, _, d = T.find_nearest(q)
            if d and d > worst and (q - loc).dot(nrm) < -0.7 * d: worst = d
    return worst


# joints that are meant to touch or pass through each other
OK = {frozenset(p) for p in (("cable", "stud"), ("cable", "insulation"), ("cable", "plate"), ("cable", "outlet-box"), ("outlet", "outlet-box"), ("outlet-box", "stud"),
                             ("screw", "board"), ("screw", "stud"), ("screw", "corner-stud"), ("screw", "header"), ("screw", "sill"), ("screw", "plate"), ("floor-screw", "subfloor"), ("floor-screw", "joist"),
                             ("bead", "return"), ("bead", "board"), ("bead", "paint"), ("outlet", "board"), ("outlet", "paint"), ("outlet", "primer"), ("outlet", "skim"), ("outlet-box", "insulation"), ("outlet-box", "board"), ("knife-12", "bucket"),
                             ("coat-1", "coat-2"), ("coat-2", "coat-3"), ("coat-1", "coat-3"), ("coat-3", "skim"), ("coat-1", "tape"), ("coat-2", "tape"), ("coat-3", "tape"), ("coat-1", "board"), ("coat-2", "board"), ("coat-3", "board"), ("tape", "board"),
                             ("screw", "coat-1"), ("screw", "coat-2"), ("screw", "coat-3"), ("screw", "tape"), ("return", "sill"), ("return", "stud"), ("return", "header"), ("window", "return"), ("insulation", "outlet"), ("cable", "cable"), ("window", "sill"), ("coat-1", "outlet"), ("coat-2", "outlet"), ("coat-3", "outlet"))}

if __name__ == "__main__":
    write = "--write" in sys.argv
    reset(); r, kit = SC.assemble(); bpy.context.view_layer.update()
    d = json.load(open(PARTS)); spec = {p["id"]: p for p in d["parts"]}
    bad = 0
    n = dict(r.n); n.update({t: 1 for t in TOOLS})
    for k in n:
        if k not in spec: print("NOT IN PARTS LIST:", k); bad += 1
    for p in d["parts"]:
        have = n.get(p["id"], 0)
        if write: p["count"] = have
        elif have != p["count"]: print(f"COUNT {p['id']}: list says {p['count']}, model has {have}"); bad += 1
    if write:
        s = open(PARTS).read()
        for p in d["parts"]: s = re_count(s, p["id"], p["count"]) if False else __import__("re").sub(r'("id": "%s",.*?"count": )\d+' % p["id"], r"\g<1>%d" % p["count"], s, count=1, flags=16)
        open(PARTS, "w").write(s)
    # sizes: the largest one of each part has to match the list
    seen = {}
    for o in r.items:
        if spec[o["part"]]["layer"] in ("mud", "tape", "finish") and o["wall"] == "L": continue      # the list describes the right wall
        if spec[o["part"]]["layer"] == "mud": continue                                                # checked below, screw spots are part of the mesh
        z = local(o)
        if o["part"] in ("skim", "primer", "paint"): z[1] -= SC.R.F_PAST                                # clear margin past the feathered edge
        seen.setdefault(o["part"], []).append(z)
    for k, e in (("coat-1", "coat1"), ("coat-2", "coat2"), ("coat-3", "coat3")):
        if spec[k]["size_in"][0] != SC.R.ENDS[e]: print("SIZE", k); bad += 1
    for k, o in kit.items():
        if k in spec: seen[k] = [local(o)]
    for k, L in seen.items():
        want = sorted(spec[k]["size_in"], reverse=True); got = max(L, key=lambda v: v[0] * max(v[1], .1))
        tol = 0.7 if k == "insulation" else 0.35 if spec[k]["layer"] in ("tool", "cavity", "mud", "tape", "finish", "trim") else 0.13
        for w, g in zip(want, got):
            if abs(w - g) > max(tol, 0.03 * w) and k not in ("cable", "work-light", "return", "header", "sill", "bead", "plate", "tape-roll"):
                print(f"SIZE {k}: list {want} model {got}"); bad += 1; break
    # clashes at rest: overlap deeper than 1/16 in on every axis
    B = [(o, *bounds(o)) for o in r.items if not o.get("decal")]
    B += [(o, *bounds(o)) for k, o in kit.items() if k not in ("work-light-head", "work-light-led")]
    hit = {}
    B.sort(key=lambda t: t[1].x)
    for i, (a, a0, a1) in enumerate(B):
        for (b, b0, b1) in B[i + 1:]:
            if b0.x > a1.x: break
            pa, pb = a["part"], b["part"]
            if frozenset((pa, pb)) in OK or pa == pb == "outlet": continue
            ov = [min(a1[k], b1[k]) - max(a0[k], b0[k]) for k in range(3)]
            if min(ov) > 0.0625:
                dp = depth(a, b)
                if dp > 0.0625: hit.setdefault(tuple(sorted((pa, pb))), []).append((a.name, b.name, round(dp, 3)))
    for k, v in hit.items(): print("CLASH", k, len(v), "e.g.", v[0]); bad += 1
    tot = sum(n.values())
    print(("PASS" if not bad else f"{bad} problem(s)"), f"- {len(n)} kinds of part, {tot} parts, {n.get('screw',0)} drywall screws")
    sys.exit(1 if bad and not write else 0)
