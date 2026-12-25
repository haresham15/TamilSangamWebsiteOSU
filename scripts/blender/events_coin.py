"""Struck gold Sangam coin for the /events stage (public/models/events/coin.glb).
Radius 1 m (the scene scales it), faces along -Y and +Y here (+Z and -Z in the scene).
TAMIL SANGAM on the front (+Z in the scene), an original roaring lion on the reverse.
It is a chocolate coin: the gold is a foil wrapper, rolled back at the front's top right, and the
second mesh (`chocolate`, untextured) is the coin inside with its melted runs."""
import os
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh  # noqa: E402
import lion_relief  # noqa: E402
from hero_lib import *  # noqa: E402,F403

SIZE = 1536
GOLD = dict(color="#5e380e", soot="#140903", wear="#f2bf6a", rough=0.42, metal=1.0, grain=0.03)
LETTER = dict(color="#f4c65c", soot="#4a2a08", wear="#fff0c0", rough=0.27, metal=1.0, grain=0.015)
SCRIPT = dict(color="#6a4012", soot="#140903", wear="#f0be68", rough=0.34, metal=1.0, grain=0.02)
LION = dict(color="#a8701f", soot="#1a0b03", wear="#ffdc94", rough=0.33, metal=1.0, grain=0.02)
# The lettered face keeps the texels it had at 1024; the lion needs fewer.
A = dict(face=(0.003, 0.100, 0.583, 0.680), lion=(0.590, 0.100, 0.997, 0.507), foil=(0.590, 0.515, 0.755, 0.680), edge=(0.003, 0.008, 0.997, 0.072))
FOIL = dict(color="#b98a3c", soot="#4a2c0c", wear="#fff0c8", rough=0.24, metal=1.0, grain=0.01)
# The wrapper is rolled back beyond a chord D from the centre, square to this direction.
PEEL_A, D = math.radians(56), 0.735
PX, PZ = math.cos(PEEL_A), math.sin(PEEL_A)
reset()
R = Relief(SIZE)
s, U, V = R.region(A["face"])
n = U.shape[0]
png = os.path.join(tempfile.mkdtemp(), "coin.png")
subprocess.run(["node", "scripts/blender/coin_masks.mjs", png, str(n * 2)], cwd=ROOT, check=True)
im = bpy.data.images.load(png)
im.colorspace_settings.name = "Non-Color"
px = np.array(im.pixels[:], np.float32).reshape(n * 2, n * 2, 4)
px = px.reshape(n, 2, n, 2, 4).mean((1, 3))  # row 0 is the bottom, as in the atlas
letters, words, script = px[..., 0], px[..., 1], px[..., 2]


def blur(a, k):
    for _ in range(k):
        a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a


# The SVG's 250 px half-width covers the coin's radius.
rad = np.hypot(U * 2 - 1, V * 2 - 1)
ang = np.arctan2(V * 2 - 1, U * 2 - 1)
field = smooth(0.0, 0.9, rad)
H = 0.010 * field  # slightly dished field
H += 0.034 * np.clip(blur(letters, 4) * 1.25 - 0.1, 0, 1) + 0.018 * blur(words, 1)
H -= 0.0035 * blur(script, 1) * (1 - np.clip(blur(letters, 14) * 3, 0, 1)) * (1 - np.clip(blur(words, 40) * 14, 0, 1)) * (rad < 0.85)
bead = (ang / TAU * 132) % 1 - 0.5
H += 0.020 * dome(np.hypot(bead * TAU * 0.905 / 132, rad - 0.905), 0.0185)
H += 0.010 * (np.abs(rad - 0.862) < 0.005)
H += 0.030 * smooth(0.935, 0.955, rad)
# Foil creases fanning out from the fold.
fd, ft = (U * 2 - 1) * PX + (V * 2 - 1) * PZ, -(U * 2 - 1) * PZ + (V * 2 - 1) * PX
crease = np.abs(np.sin(ft * 31 + 2.2 * np.sin(ft * 9) + fd * 7)) ** 5
H += 0.012 * crease * smooth(D - 0.17, D - 0.01, fd) * (1 - np.clip(blur(letters + words, 12) * 6, 0, 1))
R.h[s] = H
tag = np.zeros_like(letters, np.int8)
tag[(script > 0.4) & (rad < 0.85) & (blur(words, 40) < 0.05)] = 2
tag[(letters > 0.5) | (words > 0.45) | (rad > 0.94) | (np.abs(rad - 0.905) < 0.019)] = 1
R.tag[s] = tag
# Reverse: the lion on a plain dished field, inside the same border.
s, U, V = R.region(A["lion"])
rad = np.hypot(U * 2 - 1, V * 2 - 1)
ang = np.arctan2(V * 2 - 1, U * 2 - 1)
m = U.shape[0]
size = round(m * 0.84)
o = (m - size) // 2
lion = np.zeros_like(U)
lion[o : o + size, o : o + size] = lion_relief.heights(size)
H = 0.010 * smooth(0.0, 0.9, rad) + 0.085 * lion
H += 0.0028 * np.abs(np.cos(ang * 60)) * smooth(0.3, 0.5, rad) * (rad < 0.84) * (lion < 0.02)  # struck rays
bead = (ang / TAU * 88) % 1 - 0.5
H += 0.020 * dome(np.hypot(bead * TAU * 0.905 / 88, rad - 0.905), 0.024)
H += 0.010 * (np.abs(rad - 0.862) < 0.006)
H += 0.030 * smooth(0.935, 0.955, rad)
R.h[s] = H
tag = np.zeros_like(U, np.int8)
tag[lion > 0.05] = 3
tag[(rad > 0.94) | (np.abs(rad - 0.905) < 0.024)] = 1
R.tag[s] = tag
# Inside of the wrapper: plain crinkled foil.
s, U, V = R.region(A["foil"])
R.h[s] = 0.007 * (np.abs(np.sin(U * 23 + 3 * np.sin(V * 7))) ** 4 + 0.7 * np.abs(np.sin(V * 17 + U * 9 + 2 * np.sin(U * 13))) ** 6)
R.tag[s] = 4
s, U, V = R.region(A["edge"])
R.h[s] = 0.016 * np.abs(np.cos(U * math.pi * 30)) ** 0.7 * smooth(0.12, 0.2, V) * (1 - smooth(0.8, 0.88, V))
R.tag[s] = 1

T = 0.092  # half thickness


def face_geo(rect):
    g = Geo()
    rings, seg = [0.0001, 0.45, 0.80, 0.935, 0.952, 0.985, 1.0], 96
    ys = [0, 0, 0, 0, -0.026, -0.026, 0.004]
    for r, y in zip(rings, ys):
        g.v += [Vector((r * math.cos(TAU * i / seg), -T + y, r * math.sin(TAU * i / seg))) for i in range(seg)]
    uv = lambda p: (p.x / 2 + 0.5, p.z / 2 + 0.5)
    for k in range(len(rings) - 1):
        for i in range(seg):
            q = [k * seg + i, k * seg + (i + 1) % seg, (k + 1) * seg + (i + 1) % seg, (k + 1) * seg + i][::-1]
            g.f.append(q)
            g.uv.append([uv(g.v[a]) for a in q])
    return g.place(rect)


front = face_geo(A["face"])
back = face_geo(A["lion"]).at(rot=(0, 0, math.pi))
wedge = revolve([(1.0, -T + 0.004), (1.004, -T * 0.7), (1.004, T * 0.7), (1.0, T - 0.004)], -TAU / 16, TAU / 16, 12).place(A["edge"])
edge = [wedge.at(rot=(math.pi / 2, 0, 0)).at(rot=(0, k * TAU / 8, 0)) for k in range(8)]


def cut(geo):
    """Drops everything beyond the fold, keeping UVs."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    vs = [bm.verts.new(p) for p in geo.v]
    for f, uv in zip(geo.f, geo.uv):
        face = bm.faces.new([vs[k] for k in f])
        for loop, c in zip(face.loops, uv):
            loop[uvl].uv = c
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(PX * D, 0, PZ * D), plane_no=(PX, 0, PZ), clear_outer=True)
    bm.verts.index_update()
    out = Geo([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], [[tuple(l[uvl].uv) for l in f.loops] for f in bm.faces])
    bm.free()
    return out


def flap(under):
    """The peeled piece, rolled toward the viewer. under = the inside of the foil."""
    span = 1 - D

    def pt(u, v):
        t0 = u * 2 - 1
        half = math.sqrt(1 - D * D)
        t = t0 * half
        # Out to the coin's rim, a little ragged where it tore.
        reach = max(math.sqrt(max(1 - t * t, 0)) - D, 0) * (1 + 0.05 * math.sin(t * 37) + 0.03 * math.sin(t * 83))
        d = v * reach
        rc = 0.060 + 0.012 * t0
        a = d / rc
        crinkle = 0.006 * math.sin(t * 34 + a * 1.7) * min(1, a) + 0.004 * math.sin(t * 71 - a * 2)* min(1, a)
        x, o = rc * math.sin(a) - crinkle * math.sin(a), rc * (1 - math.cos(a)) + crinkle * math.cos(a)
        return D + x, t, o, d

    def fn(u, v):
        d, t, o, _ = pt(u, v)
        return (d * PX - t * PZ, -T - 0.001 - o + (0.003 if under else 0) * math.cos(v * 3), d * PZ + t * PX)

    g = grid(56, 16, fn, flip=under)
    if under:
        return g.place(A["foil"])
    g.uv = []
    for f in range(len(g.f)):
        j, i = divmod(f, 56)
        c = []
        for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
            _, t, _, d = pt(a / 56, b / 16)
            c.append((((D + d) * PX - t * PZ) / 2 + 0.5, ((D + d) * PZ + t * PX) / 2 + 0.5))
        g.uv.append(c)
    return g.place(A["face"])


def chocolate():
    """The coin inside (stepped rim, short reeds) and the melted runs over the foil."""
    disc = revolve([(0.0001, 0), (0.80, 0), (0.815, 0.012), (0.90, 0.012), (0.915, 0.0), (0.95, 0.0), (0.965, -0.012), (0.982, -0.03), (0.982, -T * 1.7)], 0, TAU, 120,
                   mod=lambda a, z: 1 - (0.006 * abs(math.sin(a * 60)) if z < -0.02 else 0))
    disc = disc.at(rot=(math.pi / 2, 0, 0), loc=(0, -T + 0.022, 0))
    disc.f = [f[::-1] for f in disc.f]  # the profile runs from the centre outward, so faces came out inverted
    disc.uv = [c[::-1] for c in disc.uv]
    solid = to_object("disc", disc, smooth_angle=30)

    blobs = Geo()

    def run(points, r0, r1, bulb, side=-1):
        """Flattened tongue on a face, ending in a fat drop."""
        nonlocal blobs
        path = catmull(points, 14)
        for k, (x, z) in enumerate(path):
            f = k / 14
            r = r0 + (r1 - r0) * smooth(0, 0.5, f) + (bulb - r1) * float(smooth(0.72, 0.97, f))
            blobs += sphere(1, 12, 8).at(scale=(r, r * 0.62, r * 1.15), loc=(x, side * (T + 0.012), z))

    # From the fold, straight down; every run stops short of, or passes beside, the lettering.
    fold = lambda t: (D * PX - t * PZ, D * PZ + t * PX)
    for t, end, r in ((0.42, 0.72, 0.022), (0.26, 0.58, 0.030), (0.12, 0.65, 0.021), (-0.03, 0.55, 0.027), (-0.24, 0.43, 0.030)):
        x, z = fold(t)
        run([(x, z + 0.03), (x + 0.006, (z + end) / 2), (x, end)], r * 1.35, r * 0.72, r * 1.05)
    run([(0.765, 0.32), (0.772, 0.20), (0.766, 0.06)], 0.036, 0.021, 0.033)
    # The longest runs down the right border, over the rim, and hangs.
    run([(0.875, 0.20), (0.888, -0.05), (0.880, -0.30), (0.884, -0.475), (0.884, -0.640)], 0.044, 0.024, 0.044)
    run([(0.835, 0.24), (0.838, 0.10), (0.834, -0.12)], 0.030, 0.017, 0.026)
    for k in range(41):  # the seam where it wells out under the roll
        t = -0.63 + 1.24 * k / 40
        x, z = fold(t)
        r = 0.026 + 0.008 * math.sin(k * 1.9)
        blobs += sphere(1, 10, 6).at(scale=(r, r * 0.7, r), loc=(x - 0.012 * PX, -T - 0.006, z - 0.012 * PZ))
    # A little has run over the top edge and down the reverse, above the lion's mane.
    for x, end, r in ((-0.46, 0.76, 0.026), (-0.30, 0.79, 0.034), (-0.14, 0.86, 0.022), (0.05, 0.84, 0.028)):
        # x is mirrored on the reverse, so these sit behind the peel.
        X = -x
        top = math.sqrt(1 - X * X)
        run([(X, top - 0.015), (X, (top + end) / 2), (X, end)], r * 1.3, r * 0.75, r, side=1)
        for y in np.linspace(-T, T, 7):
            blobs += sphere(1, 10, 6).at(scale=(r * 1.3, 0.030, r * 0.8), loc=(X, float(y), top - 0.004))
    runs = to_object("runs", blobs)
    m = runs.modifiers.new("r", "REMESH")
    m.mode, m.voxel_size = "VOXEL", 0.0075
    k = runs.modifiers.new("s", "SMOOTH")
    k.factor, k.iterations = 0.5, 6
    d = runs.modifiers.new("d", "DECIMATE")
    d.ratio = 0.16
    select(runs)
    for name in ("r", "s", "d"):
        bpy.ops.object.modifier_apply(modifier=name)
    bpy.ops.object.shade_smooth()
    log("melted runs", len(runs.data.polygons), "faces")
    select(solid, runs)
    bpy.ops.object.join()
    solid.name = solid.data.name = "chocolate"
    tri = solid.modifiers.new("t", "TRIANGULATE")
    bpy.ops.object.modifier_apply(modifier=tri.name)
    while solid.data.uv_layers:
        solid.data.uv_layers.remove(solid.data.uv_layers[0])
    solid.data.materials.clear()
    solid.data.materials.append(flat_material("chocolate", (0.045, 0.013, 0.005), 0.22))
    return solid


coin = join([cut(join([front] + edge)), back, flap(False), flap(True)])
swatch = grid(1, 1, lambda u, v: (u * 0.33 + 5, -T, v * 0.33 + 3)).place(A["foil"])
unit = join([front, back, edge[0].at(loc=(5, 0, 0)), swatch])
mat, rig = bake_material(R, [GOLD, LETTER, SCRIPT, LION, FOIL], edge=0.006, ao_distance=0.10)
ob_u = to_object("unit", unit, mat)
images = bake(ob_u, rig, SIZE, "coin")
bpy.data.objects.remove(ob_u)
ob = to_object("coin", coin, export_material("events_coin", images))
choc = chocolate()
check([ob, choc], 16000)
export([ob, choc], os.path.join(ROOT, "public/models/events/coin.glb"), quality=74)
shot = args()
if shot:
    choc.parent = ob
    twin, twin_choc = ob.copy(), choc.copy()  # both faces in one picture
    bpy.context.scene.collection.objects.link(twin_choc)
    twin_choc.parent = twin
    bpy.context.scene.collection.objects.link(twin)
    ob.location, ob.rotation_euler = (-1.08, 0, 0), (0, 0, -0.2)
    twin.location, twin.rotation_euler = (1.08, 0, 0), (0, 0, math.pi + 0.2)
    preview(shot, (0, 0, 0), 5.2, 0.35, lens=42, size=(1400, 760), samples=12)
