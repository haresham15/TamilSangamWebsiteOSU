"""Concert crowd atlas for /events (public/events/crowd-atlas.webp): eight people seen from
behind, modelled with the skin modifier and rendered against the stage light.
R backlight from the stage, G cool light from the roof, A coverage. 4 x 2 cells of 256 x 512."""
import os
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403
import random

reset()
sc = bpy.context.scene
random.seed(11)
white = bpy.data.materials.new("cloth")
white.use_nodes = True
b = next(n for n in white.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
b.inputs["Base Color"].default_value = (0.55, 0.55, 0.55, 1)
b.inputs["Roughness"].default_value = 0.75
b.inputs["Sheen Weight"].default_value = 0.6
skin = white.copy()
next(n for n in skin.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Roughness"].default_value = 0.45


def body(name, bones, mat, folds=0.0):
    """bones: list of polylines [(point, radius), ...] sharing joints by position."""
    vs, es, rs, index = [], [], [], {}
    for line in bones:
        prev = None
        for p, r in line:
            key = tuple(round(c, 4) for c in p)
            if key not in index:
                index[key] = len(vs)
                vs.append(p)
                rs.append(r)
            if prev is not None:
                es.append((prev, index[key]))
            prev = index[key]
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, es, [])
    ob = bpy.data.objects.new(name, me)
    sc.collection.objects.link(ob)
    ob.modifiers.new("skin", "SKIN")
    for v, r in zip(me.skin_vertices[0].data, rs):
        v.radius = r if isinstance(r, tuple) else (r, r)
    me.skin_vertices[0].data[0].use_root = True
    m = ob.modifiers.new("sub", "SUBSURF")
    m.levels = m.render_levels = 3
    if folds:
        tex = bpy.data.textures.new(name, "CLOUDS")
        tex.noise_scale = 0.16
        d = ob.modifiers.new("folds", "DISPLACE")
        d.texture, d.strength, d.mid_level = tex, folds, 0.5
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    m = ob.modifiers["skin"]
    m.use_smooth_shade = True
    return ob


def ball(p, r, mat, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=r, location=p)
    ob = bpy.context.object
    ob.scale = scale
    bpy.ops.object.shade_smooth()
    ob.data.materials.append(mat)
    return ob


def direction(side, deg, fwd=0.0):
    a = math.radians(deg)
    return Vector((side * math.sin(a), fwd, -math.cos(a))).normalized()


# [upper arm, forearm] in degrees from hanging straight down; past 180 crosses inward.
POSES = [
    dict(l=(158, 172), r=(160, 170), hair="short"),
    dict(l=(16, 8), r=(168, 182), hair="cap"),
    dict(l=(12, 20), r=(14, 18), hair="long"),
    dict(l=(150, 212), r=(150, 212), hair="short"),
    dict(l=(14, 24), r=(120, 176), hair="bun", phone="r"),
    dict(l=(118, 184), r=(114, 186), hair="long"),
    dict(l=(146, 160), r=(12, 14), hair="curly"),
    dict(l=(140, 178), r=(20, 36), hair="braid", phone="l"),
]
CELL = 1.025
for i, pose in enumerate(POSES):
    ox, oz = (i % 4) * CELL + CELL / 2, (1 - i // 4) * 2 * CELL
    k = 0.90 + random.random() * 0.04
    fem = pose["hair"] in ("long", "bun", "braid")
    w = 0.185 if fem else 0.215
    lean = random.uniform(-0.03, 0.03)
    P = lambda x, y, z: (ox + x * k, y * k, oz + z * k)
    hipz, chest, neck = 0.98, 1.30, 1.46
    kurta = i in (0, 2, 5, 7)
    torso = [(P(0, 0, 0.62 if kurta else 0.84), (0.20 if kurta else 0.165, 0.13)), (P(0, 0, hipz), (0.158, 0.115)), (P(lean / 2, 0, 1.13), (0.138 if fem else 0.152, 0.10)), (P(lean, 0, chest), (0.165 if fem else 0.19, 0.115)), (P(lean, 0, neck - 0.045), (0.11, 0.075)), (P(lean * 1.1, 0.0, neck + 0.03), (0.056, 0.056)), (P(lean * 1.3, 0.0, neck + 0.15), (0.05, 0.05))]
    parts = [torso]
    for side, key in ((-1, "l"), (1, "r")):
        ua, fa = pose[key]
        lift = max(0, ua - 80) / 90
        sh = Vector((lean + side * w, 0, neck - 0.075 + 0.05 * lift))
        el = sh + direction(side, ua, -0.10) * 0.275
        fdir = direction(side, fa, -0.12)
        wr = el + fdir * 0.235
        hand = wr + fdir * 0.075
        parts.append([(torso[3][0], torso[3][1]), (P(*sh), 0.068), (P(*(sh.lerp(el, 0.55))), 0.056), (P(*el), 0.047), (P(*el.lerp(wr, 0.45)), 0.041), (P(*wr), 0.029), (P(*hand), (0.026, 0.02))])
        body(f"fore{i}{key}", [[(P(*el.lerp(wr, 0.6)), 0.030), (P(*wr), 0.030), (P(*hand), (0.046, 0.022)), (P(*(hand + fdir * 0.075)), (0.036, 0.014))]], skin)
        thumb = hand + Vector((-side * 0.045, 0, 0)) + fdir * 0.01
        body(f"thumb{i}{key}", [[(P(*wr.lerp(hand, 0.4)), 0.014), (P(*thumb), 0.011)]], skin)
        if pose.get("phone") == key:
            bpy.ops.mesh.primitive_cube_add(size=1, location=P(*(hand + fdir * 0.07 + Vector((0, 0.03, 0)))))
            bpy.context.object.scale = (0.078, 0.01, 0.155)
            bpy.context.object.data.materials.append(skin)
    body(f"torso{i}", parts, white, folds=0.035)
    for side in (-1, 1):  # legs
        body(f"leg{i}{side}", [[(P(side * 0.085, 0, hipz - 0.05), 0.095), (P(side * 0.10, 0.01, 0.52), 0.068), (P(side * 0.105, 0, 0.08), 0.052), (P(side * 0.11, -0.07, 0.03), 0.045)]], white, folds=0.02)
    hx, hz = lean * 1.3, neck + 0.155
    ball(P(hx, 0, hz), 0.098, skin, (0.86, 1.0, 1.16))
    for side in (-1, 1):
        ball(P(hx + side * 0.085, 0, hz - 0.005), 0.026, skin, (0.45, 0.8, 1.2))
    hair = pose["hair"]
    if hair != "cap":
        ball(P(hx, 0.018, hz + 0.022), 0.106, white, (0.92, 1.0, 1.08))
    if hair == "cap":
        ball(P(hx, 0.0, hz + 0.04), 0.105, white, (0.92, 1.05, 0.86))
        ball(P(hx, -0.10, hz + 0.02), 0.075, white, (0.9, 1.0, 0.16))
    elif hair == "long":
        body(f"hair{i}", [[(P(hx, 0.05, hz + 0.05), (0.09, 0.07)), (P(hx, 0.07, hz - 0.10), (0.115, 0.055)), (P(hx, 0.09, hz - 0.26), (0.105, 0.040)), (P(hx, 0.09, hz - 0.36), (0.07, 0.025))]], white, folds=0.03)
    elif hair == "bun":
        ball(P(hx, 0.085, hz + 0.075), 0.056, white)
        for q in range(7):  # jasmine around the bun
            a = q / 7 * TAU
            ball(P(hx + math.cos(a) * 0.057, 0.11, hz + 0.075 + math.sin(a) * 0.057), 0.014, white)
    elif hair == "braid":
        for q in range(7):
            ball(P(hx + 0.006 * (-1) ** q, 0.10, hz - 0.06 - q * 0.052), 0.034 - q * 0.0025, white, (1, 0.8, 1))
    elif hair == "curly":
        for q in range(46):
            a, e = random.uniform(0, TAU), random.uniform(-0.25, 1.45)
            ball(P(hx + math.cos(a) * math.cos(e) * 0.098, math.sin(a) * math.cos(e) * 0.10 + 0.015, hz + 0.03 + math.sin(e) * 0.112), random.uniform(0.020, 0.032), white)

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.type, cam.data.ortho_scale = "ORTHO", 4 * CELL
cam.location, cam.rotation_euler = (2 * CELL, 8, 2 * CELL), (math.pi / 2, 0, math.pi)
sc.collection.objects.link(cam)
sc.camera = cam


def lamp(kind, color, energy, rot, size=0.1):
    d = bpy.data.lights.new("l", kind)
    d.color, d.energy, d.angle = color, energy, size
    o = bpy.data.objects.new("l", d)
    o.rotation_euler = rot
    sc.collection.objects.link(o)


# The camera looks along -Y. Stage light comes from beyond the figures, slightly above.
for x in (-0.45, 0.45):
    lamp("SUN", (1, 0, 0), 11, (math.radians(30), 0, x), 0.2)
lamp("SUN", (0, 1, 0), 2.2, (math.radians(-28), 0, 0.3), 0.6)
world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
next(n for n in world.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (0, 0.05, 0, 1)
sc.render.engine = "CYCLES"
sc.cycles.samples, sc.cycles.use_denoising = 40, True
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = 1024
sc.view_settings.view_transform = "Raw"
png = os.path.join(tempfile.mkdtemp(), "crowd.png")
sc.render.filepath = png
sc.render.image_settings.file_format, sc.render.image_settings.color_mode = "PNG", "RGBA"
bpy.ops.render.render(write_still=True)
log("rendered")
out = os.path.join(ROOT, "public/events/crowd-atlas.webp")
# The camera sees the figures from behind with +X on its left, so mirror back to atlas order.
js = "const s=require('sharp');s(process.argv[1]).flop().webp({quality:86,alphaQuality:92}).toFile(process.argv[2]).then(i=>console.log(i.size))"
subprocess.run(["node", "-e", js, png, out], cwd=ROOT, check=True)
if args():
    subprocess.run(["node", "-e", "const s=require('sharp');s(process.argv[1]).flatten({background:'#223'}).jpeg().toFile(process.argv[2])", out, args()], cwd=ROOT, check=True)
