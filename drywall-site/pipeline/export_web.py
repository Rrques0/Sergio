"""Exports compact models for the website: geometry and material names only. Materials are applied in code.
   python pipeline/export_web.py [room kit boot lift ...]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import scene as SC, tools as T, bake

RAW = os.path.join(HERE, "out", "glb"); os.makedirs(RAW, exist_ok=True)


def export(name, obs):
    for o in bpy.context.scene.objects: o.select_set(False)
    keep = set(obs)
    for o in list(bpy.context.scene.objects):
        if o not in keep: bpy.data.objects.remove(o, do_unlink=True)
    n = tris(obs)
    bpy.ops.export_scene.gltf(filepath=os.path.join(RAW, name + ".glb"), export_format="GLB", export_apply=True, export_extras=True,
                              export_image_format="NONE", export_yup=True, export_animations=False, export_skins=False, export_morph=False,
                              export_cameras=False, export_lights=False, export_tangents=False, export_attributes=False)
    print(f"{name}: {len(obs)} nodes, {n} triangles, {os.path.getsize(os.path.join(RAW, name + '.glb'))//1024} KB raw")


def room():
    r, kit = SC.assemble()
    bpy.context.view_layer.update()
    for o in r.items + [r.bores]: bake.light_uv(o)
    export("room", r.items + [r.bores])


def kit_():
    r, kit = SC.assemble()
    out = []
    for k, o in kit.items(): o.name = k; out.append(o)
    export("kit", out)


def single(name, fn):
    def go():
        o = fn(coll("x")); o.name = name; export(name, [o])
    return go


def screw():
    import room as R
    r = R.Room("render"); o = r.screw_mesh(detail=True); o.name = "screw"; tag(o, "screw")
    export("screw", [o])


JOBS = {"screw": screw, "room": room, "kit": kit_, "boot": single("boot", T.boot), "lift": single("drywall-lift", T.drywall_lift)}
if __name__ == "__main__":
    for j in (sys.argv[1:] or JOBS):
        reset(); JOBS[j]()
