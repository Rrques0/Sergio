"""Render set-up shared by every still."""
import os, math, base64, time
from kit import *

OUT = os.path.join(HERE, "out")


def cycles(w, h, spp=64, denoise=True, transparent=False, exposure=0.0, look=None, clamp=6, bounces=6):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    c = s.cycles
    c.device = "CPU"; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.02
    c.use_denoising = denoise
    c.max_bounces = bounces; c.diffuse_bounces = min(4, bounces); c.glossy_bounces = 4; c.transmission_bounces = 6
    c.sample_clamp_indirect = clamp; c.caustics_reflective = False; c.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.render.film_transparent = transparent
    s.render.threads_mode = "AUTO"
    s.render.use_persistent_data = True
    v = s.view_settings
    try: s.display_settings.display_device = "sRGB"
    except Exception: pass
    v.view_transform = "Khronos PBR Neutral"
    v.look = look or "None"
    v.exposure = exposure
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    return s


def camera(eye, look, fov=30, dof=None, fstop=4, shift=(0, 0), vertical=True):
    """eye/look in inches. fov is the vertical angle, same meaning as on the website."""
    s = bpy.context.scene
    cd = bpy.data.cameras.new("cam"); ob = bpy.data.objects.new("cam", cd); link(ob)
    cd.sensor_fit = "VERTICAL" if vertical else "AUTO"
    cd.angle = math.radians(fov)
    cd.shift_x, cd.shift_y = shift
    cd.clip_start, cd.clip_end = 0.005, 500
    e, l = Vector(eye) * IN, Vector(look) * IN
    ob.location = e
    ob.rotation_euler = (l - e).to_track_quat("-Z", "Y").to_euler()
    if dof:
        cd.dof.use_dof = True; cd.dof.focus_distance = (Vector(dof) * IN - e).length; cd.dof.aperture_fstop = fstop
    s.camera = ob
    return ob


def aim(ob, eye, look):
    e, l = Vector(eye) * IN, Vector(look) * IN
    ob.location = e; ob.rotation_euler = (l - e).to_track_quat("-Z", "Y").to_euler()
    return ob


def light(kind, eye, look, power, color="#ffffff", size=10, spot=60, blend=0.4, size_y=None, name="light", visible=False):
    d = bpy.data.lights.new(name, kind)
    d.energy = power; d.color = lin(color)[:3]
    if kind == "AREA":
        d.shape = "RECTANGLE" if size_y else "SQUARE"; d.size = size * IN
        if size_y: d.size_y = size_y * IN
    elif kind == "SPOT":
        d.spot_size = math.radians(spot); d.spot_blend = blend; d.shadow_soft_size = size * IN
    elif kind == "SUN":
        d.angle = math.radians(size)
    else:
        d.shadow_soft_size = size * IN
    o = bpy.data.objects.new(name, d); link(o)
    aim(o, eye, look)
    o.visible_camera = visible
    return o


def world(color="#0b0e12", strength=1.0, hdri=None, rot=0, hide=None, clip=None):
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes.get("Background") or nt.nodes.new("ShaderNodeBackground")
    if not nt.nodes.get("World Output"):
        o = nt.nodes.new("ShaderNodeOutputWorld"); nt.links.new(bg.outputs[0], o.inputs[0])
    bg.inputs[1].default_value = strength
    if hdri:
        p = os.path.join(OUT, "hdri", hdri + ".exr")
        t = nt.nodes.new("ShaderNodeTexEnvironment"); t.image = bpy.data.images.load(p)
        if clip:                                  # take the sun (and any broken pixel) out of the sky picture: we aim our own
            src = t.image; a = np.empty(len(src.pixels), np.float32); src.pixels.foreach_get(a)
            im = bpy.data.images.new("sky", *src.size, alpha=False, float_buffer=True); im.colorspace_settings.name = src.colorspace_settings.name
            im.pixels.foreach_set(np.clip(np.nan_to_num(a, nan=0.5), 0, clip)); im.update(); t.image = im
        m = nt.nodes.new("ShaderNodeMapping"); m.inputs["Rotation"].default_value[2] = math.radians(rot)
        c = nt.nodes.new("ShaderNodeTexCoord")
        nt.links.new(c.outputs["Generated"], m.inputs[0]); nt.links.new(m.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], bg.inputs[0])
        if hide:   # camera sees a flat color, everything else sees the sky
            lp = nt.nodes.new("ShaderNodeLightPath"); b2 = nt.nodes.new("ShaderNodeBackground"); b2.inputs[0].default_value = lin(hide)
            mx = nt.nodes.new("ShaderNodeMixShader"); out = nt.nodes.get("World Output")
            nt.links.new(lp.outputs["Is Camera Ray"], mx.inputs[0]); nt.links.new(bg.outputs[0], mx.inputs[1]); nt.links.new(b2.outputs[0], mx.inputs[2])
            nt.links.new(mx.outputs[0], out.inputs[0])
    else:
        bg.inputs[0].default_value = lin(color)
    return w


def shoot(path):
    s = bpy.context.scene
    s.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"  rendered {os.path.basename(path)} in {time.time()-t:.1f}s")
