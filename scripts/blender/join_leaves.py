"""Buckeye leaf cluster card for the /join canopies (public/join/leaf-cluster.webp).

RGB = light on the leaves (the scene tints it), alpha = coverage. Leaves are palmate, five
leaflets each, like the Ohio buckeye.
"""
import os
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403

reset()
rng = np.random.default_rng(12)


def leaflet(w, h):
    """Pointed oval, creased along the midrib, drooping toward its tip."""
    out = lambda v: w / 2 * math.sin(math.pi * v**0.72) ** 0.85 if 0 < v < 1 else 0.0  # noqa: E731
    return grid(4, 8, lambda u, v: ((u * 2 - 1) * out(v), -0.16 * abs(u * 2 - 1) * w + 0.22 * h * v * v, h * v))


def buckeye(size):
    g = Geo()
    for k, (a, s) in enumerate(((-1.25, 0.62), (-0.62, 0.86), (0.0, 1.0), (0.62, 0.86), (1.25, 0.62))):
        g = g + leaflet(0.40 * s, s).at(loc=(0, 0, 0.05)).at(rot=(0, a, 0))
    stem = tube([(0, 0, 0), (0, 0.02, -0.22), (0.01, 0.06, -0.42)], lambda t: 0.014, 4)
    return (g + stem).at(scale=size)


parts = []
for k in range(120):
    r, a = 0.80 * rng.random() ** 0.62, rng.uniform(0, TAU)
    x, z = r * math.cos(a), r * math.sin(a)
    # Leaves hang outward from the middle of the clump, tilted to every side.
    lean = math.atan2(x, z) + rng.normal(0, 0.6)
    parts.append(buckeye(rng.uniform(0.22, 0.34)).at(rot=(rng.normal(0, 0.55), lean, rng.normal(0, 0.5))).at(loc=(x * 0.86, rng.uniform(-0.35, 0.35), z * 0.86)))
mat = bpy.data.materials.new("leaf")
mat.use_nodes = True
nt = mat.node_tree
b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
b.inputs["Base Color"].default_value = (0.62, 0.62, 0.62, 1)
b.inputs["Roughness"].default_value = 0.55
b.inputs["Transmission Weight"].default_value = 0.0
ob = to_object("leaves", join(parts), mat, smooth_angle=50)
sc = bpy.context.scene
for loc, e, size in (((-3, -4, 5), 520, 1.2), ((4, -5, 1), 70, 5)):
    d = bpy.data.lights.new("l", "AREA")
    d.energy, d.size = e, size
    o = bpy.data.objects.new("l", d)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)
sc.world = bpy.data.worlds.new("w")
sc.world.use_nodes = True
sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.16, 0.16, 0.16, 1)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.type, cam.data.ortho_scale = "ORTHO", 1.95
cam.location, cam.rotation_euler = (0, -6, 0), (math.pi / 2, 0, 0)
sc.collection.objects.link(cam)
sc.camera = cam
sc.render.engine = "CYCLES"
sc.cycles.samples = 48
sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = 512
sc.view_settings.view_transform = "Standard"
png = os.path.join(tempfile.mkdtemp(), "leaves.png")
sc.render.filepath = png
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
bpy.ops.render.render(write_still=True)
out = os.path.join(ROOT, "public/join/leaf-cluster.webp")
subprocess.run(["node", "-e", "require('sharp')(process.argv[1]).webp({quality:82,alphaQuality:90}).toFile(process.argv[2])", png, out], cwd=ROOT, check=True)
if args():
    subprocess.run(["node", "-e", "require('sharp')(process.argv[1]).flatten({background:'#cfae78'}).jpeg().toFile(process.argv[2])", png, args()], cwd=ROOT, check=True)
log("wrote", out, os.path.getsize(out) // 1024, "KB")
