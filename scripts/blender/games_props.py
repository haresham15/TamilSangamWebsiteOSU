"""Games beach props: truck, dry fountain and coconut palm (public/models/games/props.glb).

  blender -b --factory-startup --python scripts/blender/games_props.py -- [--preview out.jpg]

Geometry only. The beach's own materials (src/gl/art/surface.ts) add dust, stone grain and cavity
shading in world space, so the file carries no textures. Each prop stands at the origin, facing
the camera (-Y here, +Z in three.js); beachLayout.ts places the copies.

Palm UVs are sway data, not texture coordinates: v = 0..1 up the trunk, 1..2 out along a frond.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403
import bmesh  # noqa: E402

reset()
rng = np.random.default_rng(31)
R = lambda a, b: float(rng.uniform(a, b))  # noqa: E731


def lerp(a, b, t):
    return a + (b - a) * t


def solid(outline, half, cuts=(), warp=None, bevel=0.03, seg=2):
    """Side outline of (y, z) extruded across x, cut into strips at the given heights and warped."""
    bm = bmesh.new()
    rows = [[bm.verts.new((x, y, z)) for y, z in outline] for x in (-half, half)]
    n = len(outline)
    bm.faces.new(rows[0][::-1])
    bm.faces.new(rows[1])
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((rows[0][i], rows[0][j], rows[1][j], rows[1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        sharp = [e for e in bm.edges if e.calc_face_angle(0) > 0.6]
        bmesh.ops.bevel(bm, geom=sharp, offset=bevel, segments=seg, profile=0.6, affect="EDGES", clamp_overlap=True)
    for axis, at in cuts:
        no = [0, 0, 0]
        no["xyz".index(axis)] = 1
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=[c * at for c in no], plane_no=no)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.verts.ensure_lookup_table()
    v = [Vector(warp(*p.co)) if warp else p.co.copy() for p in bm.verts]
    f = [[q.index for q in face.verts] for face in bm.faces]
    bm.free()
    return Geo(v, f, [[(0, 0)] * 3 for _ in f])


def box(w, d, h, at=(0, 0, 0), bevel=0.02, rot=(0, 0, 0), seg=1):
    g = solid([(-d / 2, -h / 2), (d / 2, -h / 2), (d / 2, h / 2), (-d / 2, h / 2)], w / 2, bevel=min(bevel, w * 0.45, d * 0.45, h * 0.45), seg=seg)
    return g.at(loc=at, rot=rot)


def mirror(g):
    return g + g.at(scale=(-1, 1, 1))


# ---------------------------------------------------------------- truck: 2.2 m wide, 4.3 m long

AXLES, HUB, ARCH = (-1.3, 1.3), 0.47, 0.6


def arch(y, r=ARCH, n=9):
    """Points over a wheel, front to back."""
    a0 = math.asin((0.5 - HUB) / r)
    return [(y - r * math.cos(a), HUB + r * math.sin(a)) for a in [a0 + (math.pi - 2 * a0) * k / n for k in range(n + 1)]]


def panel(x, y, z):
    """Body sides belly out at the shoulder; the nose narrows and rounds in plan."""
    s = 1 - 0.13 * max(0, z - 1.0) ** 1.5 - 0.1 * max(0, 0.95 - z) ** 1.6
    nose = max(0.0, (-y - 1.5) / 0.65)
    tail = max(0.0, (y - 1.75) / 0.4)
    s *= 1 - 0.085 * nose**2 - 0.05 * tail**2
    return (x * s, y + 0.1 * (x / 1.02) ** 2 * nose - 0.05 * (x / 1.02) ** 2 * tail, z)


under = [(-2.1, 0.62)] + arch(-1.3) + arch(1.3) + [(2.1, 0.62)]
tub = under + [(2.15, 0.8), (2.13, 1.3), (1.5, 1.36), (-0.75, 1.36), (-1.25, 1.35), (-1.85, 1.29), (-2.08, 1.2), (-2.15, 0.95)]
body = [solid(tub, 1.02, [("z", 0.78), ("z", 0.95), ("z", 1.1), ("z", 1.22), ("y", -1.95), ("y", -1.7), ("y", 0), ("x", -0.55), ("x", 0), ("x", 0.55)], panel, 0.06, 3)]
# Bonnet: a raised centre panel with two pressed ribs.
body.append(solid([(-1.92, 1.24), (-0.72, 1.3), (-0.72, 1.42), (-1.3, 1.405), (-1.75, 1.345), (-1.92, 1.28)], 0.66, [("x", 0)], None, 0.035, 2))
for s in (-1, 1):
    body.append(box(0.07, 1.0, 0.05, (s * 0.42, -1.25, 1.405), 0.02, (0.035, 0, 0)))


def flare(y, r0=ARCH - 0.02, r1=ARCH + 0.09):
    """Wheel-arch lip: a rounded band standing off the body side."""
    g = Geo()
    prof = [(r0, 0.94), (r0, 1.085), (r0 + 0.035, 1.105), (r1 - 0.02, 1.08), (r1, 1.0)]
    vs = arc_v(prof)
    n = 14
    for k in range(n + 1):
        a = -0.12 + (math.pi + 0.24) * k / n
        g.v += [Vector((x, y - r * math.cos(a), HUB + r * math.sin(a))) for r, x in prof]
    m = len(prof)
    for k in range(n):
        for j in range(m - 1):
            q = [k * m + j, k * m + j + 1, (k + 1) * m + j + 1, (k + 1) * m + j]
            g.f.append(q[::-1])
            g.uv.append([(0, vs[j])] * 4)
    return g


for y in AXLES:
    body.append(mirror(flare(y)))

# Glasshouse: glass volume, with pillars and roof standing proud of it.
BELT, ROOF = 1.32, 2.1
FRONT, BACK = (-0.98, -0.52), (1.72, 1.56)  # y at belt, y at roof


def house(x, y, z):
    t = (z - BELT) / (ROOF - BELT)
    bow = 0.05 * (1 - abs(x) ** 2) * max(0.0, -y) ** 2
    return (x * (1 - 0.13 * t - 0.02 * max(0, y - 0.8)), y - bow, z)


glass = [solid([(FRONT[0], BELT - 0.05), (BACK[0], BELT - 0.05), (BACK[1], ROOF), (FRONT[1], ROOF)], 0.915, [("z", 1.7), ("x", 0), ("y", 0.4)], house, 0.04, 2)]


def pillar(y0, y1, w, x=0.925, depth=0.07):
    """Post from belt to roof between two y positions."""
    pts = []
    for t in (0, 0.5, 1):
        z = lerp(BELT - 0.04, ROOF, t)
        y = lerp(y0, y1, t)
        ring = [(x - depth, y - w / 2), (x + 0.018, y - w / 2), (x + 0.03, y), (x + 0.018, y + w / 2), (x - depth, y + w / 2)]
        pts += [Vector(house(a, b, z)) for a, b in ring]
    g = Geo(pts)
    for j in range(2):
        for i in range(4):
            a = j * 5 + i
            g.f.append([a, a + 1, a + 6, a + 5])
            g.uv.append([(0, 0)] * 4)
    return g


for y0, y1, w in ((FRONT[0] + 0.04, FRONT[1] + 0.05, 0.1), (0.2, 0.22, 0.1), (1.0, 0.98, 0.09), (BACK[0] - 0.09, BACK[1] - 0.09, 0.2)):
    body.append(mirror(pillar(y0, y1, w)))
roof = solid(
    [(-0.62, 2.06), (1.68, 2.06), (1.7, 2.11), (1.5, 2.165), (0.4, 2.185), (-0.3, 2.16), (-0.6, 2.105)], 0.86,
    [("x", -0.5), ("x", 0), ("x", 0.5), ("y", 0.9)], lambda x, y, z: (x, y - 0.06 * (1 - x * x) * (y < 0), z - 0.05 * x * x * (z > 2.08)), 0.03, 2,
)
body.append(roof)
body.append(solid([(1.62, 2.1), (1.9, 2.08), (1.88, 2.12), (1.62, 2.16)], 0.78, (), None, 0.01, 1))  # rear spoiler
# Belt moulding, mirrors, handles.
trim = [mirror(box(0.03, 2.62, 0.035, (0.985, 0.4, 1.355), 0.01))]
mir = solid([(-0.13, -0.11), (0.09, -0.1), (0.07, 0.11), (-0.09, 0.1)], 0.075, [("x", 0)], lambda x, y, z: (x, y * (1 - 0.8 * abs(x)), z), 0.035, 2)
body.append(mirror(mir.at(loc=(1.13, -0.66, 1.5))))
trim.append(mirror(box(0.2, 0.07, 0.04, (1.0, -0.66, 1.42), 0.015, (0, -0.25, 0))))
for y in (0.02, 0.83):
    trim.append(mirror(box(0.035, 0.2, 0.035, (1.03, y, 1.16), 0.012)))
# Shut lines: doors, bonnet and wings, as dark slivers a few millimetres proud of the panel.
for y in (-0.66, 0.22, 0.98):
    trim.append(mirror(tube([panel(1.021, y, z) for z in (0.66, 0.85, 1.05, 1.2, 1.32)], lambda t: 0.007, 4)))
trim.append(mirror(tube([panel(1.021, y, 0.68) for y in (-0.66, 0.22, 0.7)], lambda t: 0.007, 4)))
trim.append(mirror(tube([(0.8, -2.0, 1.262), (0.83, -1.5, 1.335), (0.84, -0.78, 1.368)], lambda t: 0.008, 4)))

# Nose: a deep grille opening with upright bars between recessed lamp clusters.
chrome, lamps = [], []
trim.append(box(1.12, 0.1, 0.33, (0, -2.125, 1.0), 0.03))
chrome.append(box(1.18, 0.05, 0.035, (0, -2.185, 1.18), 0.012))
chrome.append(box(1.18, 0.05, 0.03, (0, -2.185, 0.83), 0.012))
for i in range(9):
    chrome.append(box(0.04, 0.05, 0.3, ((i - 4) * 0.125, -2.18, 1.005), 0.012))
bowl = [(0.02, -0.05), (0.07, -0.03), (0.1, 0.012), (0.125, 0.02), (0.13, 0.0)]
for s in (-1, 1):
    trim.append(box(0.36, 0.12, 0.27, (s * 0.77, -2.05, 1.03), 0.04, (0, 0, s * 0.16), 2))
    chrome.append(revolve(bowl, 0, TAU, 18).at(rot=(math.pi / 2, 0, 0)).at(loc=(s * 0.74, -2.122, 1.035), rot=(0, 0, s * 0.16)))
    lamps.append(sphere(0.085, 12, 6).at(loc=(s * 0.74, -2.095, 1.035), scale=(1, 0.45, 1)))
    lamps.append(box(0.06, 0.05, 0.2, (s * 0.905, -2.07, 1.03), 0.02, (0, 0, s * 0.3)))
# Bumper wraps the corners; fog lamps sit in pockets; skid plate and tow hooks below.
bump = solid(
    [(-0.16, -0.15), (0.12, -0.12), (0.12, 0.13), (-0.12, 0.13), (-0.18, 0.04)], 1.1, [("x", k) for k in (-0.95, -0.7, 0, 0.7, 0.95)],
    lambda x, y, z: (x, y + 0.42 * max(0, abs(x) - 0.62) ** 1.7, z), 0.03, 2,
)
trim.append(bump.at(loc=(0, -2.16, 0.66)))
trim.append(bump.at(rot=(0, 0, math.pi)).at(loc=(0, 2.12, 0.66)))
trim.append(solid([(-2.2, 0.52), (-1.75, 0.3), (-1.7, 0.33), (-2.2, 0.57)], 0.62, (), None, 0.01, 1))
for s in (-1, 1):
    lamps.append(sphere(0.05, 10, 5).at(loc=(s * 0.68, -2.33, 0.66), scale=(1, 0.5, 1)))
    chrome.append(tube([(s * 0.42, -2.26, 0.5), (s * 0.42, -2.36, 0.52), (s * 0.42, -2.37, 0.58), (s * 0.42, -2.28, 0.6)], lambda t: 0.014, 6))
chrome.append(box(0.42, 0.02, 0.11, (0, -2.352, 0.68), 0.008))  # blank plate
# Underbody, sills with steps, roof rails and cross bars, aerial, wipers.
trim.append(box(1.7, 3.6, 0.3, (0, 0, 0.55), 0.05))
trim.append(mirror(box(0.2, 1.42, 0.05, (1.05, 0, 0.47), 0.018)))
for y in (-0.5, 0.5):
    trim.append(mirror(box(0.12, 0.05, 0.12, (0.94, y, 0.53), 0.01)))
trim.append(mirror(tube([(0.72, -0.42, 2.14), (0.72, -0.32, 2.225), (0.72, 0.5, 2.245), (0.72, 1.35, 2.225), (0.72, 1.45, 2.14)], lambda t: 0.022, 6)))
for y in (0.0, 1.0):
    trim.append(tube([(-0.72, y, 2.24), (0, y, 2.262), (0.72, y, 2.24)], lambda t: 0.018, 5))
trim.append(tube([(-0.78, -0.7, 1.4), (-0.8, -0.6, 1.8), (-0.8, -0.42, 2.45)], lambda t: 0.009 * (1 - 0.5 * t), 4))
for x in (-0.38, 0.3):
    trim.append(tube([(x, -1.03, 1.35), (x + 0.2, -0.95, 1.46), (x + 0.44, -0.9, 1.52)], lambda t: 0.01, 4))

# Wheels: lugged tread, rounded shoulders, six-spoke rim set back in the tyre.
tyre_profile = [(0.245, -0.1), (0.29, -0.125), (0.38, -0.142), (0.44, -0.13), (0.462, -0.1), (0.466, -0.035), (0.466, 0.035), (0.462, 0.1), (0.44, 0.13), (0.38, 0.142), (0.29, 0.125), (0.245, 0.1)]


def lug(a, z):
    if abs(z) > 0.131:
        return 1
    k = int(round(a / TAU * 44)) + (2 if z > 0 else 0)
    return 1.012 if k % 4 < 2 else 0.968


def spun(profile, segs, mod=None):
    """Turned part with its axle along x, outer face toward +x."""
    return revolve(profile, 0, TAU, segs, mod).at(rot=(0, math.pi / 2, 0))


tyre = spun(tyre_profile, 44, lug)
rim = spun([(0.25, -0.09), (0.25, 0.085), (0.235, 0.1), (0.222, 0.085), (0.21, 0.01), (0.06, -0.01), (0.0, -0.01)], 24)
spokes = [box(0.05, 0.062, 0.17, (0.045, 0, 0.14), 0.016, (0, 0.18, 0)).at(rot=(k * TAU / 6, 0, 0)) for k in range(6)]
cap = spun([(0.075, 0.0), (0.07, 0.075), (0.045, 0.095), (0.0, 0.1)], 14)
nuts = [box(0.03, 0.022, 0.022, (0.075, 0, 0.092), 0.006).at(rot=((k + 0.5) * TAU / 6, 0, 0)) for k in range(6)]
wheel = join([rim, cap] + spokes + nuts)
corner = lambda g: join([g.at(scale=(s, 1, 1)).at(loc=(s * 0.965, y, HUB)) for s in (-1, 1) for y in AXLES])  # noqa: E731

# ---------------------------------------------------------------- fountain: 1.7 m wide, 2.6 m tall

lobes = lambda n, k: (lambda a, z: 1 + k * abs(math.cos(a * n / 2)) ** 0.7)  # noqa: E731
step = lambda w, z0, z1: solid([(-w / 2, z0), (w / 2, z0), (w / 2, z1), (-w / 2, z1)], w / 2, (), None, 0.035, 2)  # noqa: E731
stone = [step(1.72, -0.05, 0.16), step(1.56, 0.14, 0.3)]
stone.append(join([prism([(0.66, 0.29), (0.66, 0.34), (0.6, 0.38), (0.565, 0.42), (0.565, 0.66), (0.6, 0.7), (0.67, 0.73), (0.69, 0.79), (0.66, 0.82), (0.3, 0.83)], 8).at(rot=(0, 0, k * TAU / 8)) for k in range(8)]))
for k in range(8):  # a sunk lotus panel on each face of the die
    a = k * TAU / 8
    petal = join([leaf(0.13, 0.19, 0.035, 0.12, nu=4, nv=5).at(rot=(0, t, 0)) for t in (-0.75, 0, 0.75)])
    stone.append(petal.at(loc=(0, -0.56, 0.44)).at(rot=(0, 0, a)))
# Lower basin: gadrooned bowl with a thick rolled lip, dished and empty.
stone.append(revolve([(0.2, 0.8), (0.3, 0.83), (0.5, 0.87), (0.7, 0.95), (0.79, 1.02)], 0, TAU, 72, lobes(24, 0.045)))
stone.append(revolve([(0.79, 1.0), (0.85, 1.02), (0.872, 1.055), (0.85, 1.09), (0.8, 1.1), (0.76, 1.08), (0.66, 1.0), (0.4, 0.94), (0.16, 0.93)], 0, TAU, 40))
# Baluster, upper basin and lotus-bud finial.
stone.append(revolve([(0.24, 0.92), (0.25, 0.97), (0.19, 1.0), (0.15, 1.06), (0.2, 1.18), (0.265, 1.32), (0.27, 1.42), (0.2, 1.56), (0.125, 1.68), (0.12, 1.73), (0.18, 1.76), (0.2, 1.79)], 0, TAU, 40, lambda a, z: 1 + (0.05 * abs(math.cos(a * 6)) if 1.1 < z < 1.6 else 0)))
stone.append(revolve([(0.12, 1.78), (0.26, 1.82), (0.46, 1.89), (0.58, 1.97)], 0, TAU, 60, lobes(20, 0.05)))
stone.append(revolve([(0.58, 1.95), (0.63, 1.975), (0.645, 2.005), (0.62, 2.035), (0.58, 2.03), (0.46, 1.97), (0.1, 1.94)], 0, TAU, 36))
stone.append(revolve([(0.13, 1.93), (0.11, 2.0), (0.075, 2.06), (0.08, 2.14), (0.15, 2.2), (0.15, 2.23), (0.08, 2.26)], 0, TAU, 20))
stone += [leaf(0.15, 0.24, 0.04, 0.35, nu=4, nv=5).at(loc=(0, -0.085, 2.22)).at(rot=(0, 0, k * TAU / 8)) for k in range(8)]
stone.append(revolve([(0.07, 2.24), (0.105, 2.33), (0.095, 2.42), (0.045, 2.52), (0.0, 2.58)], 0, TAU, 16))
stone = join(stone)
for p in stone.v:  # weather: slow swell plus small chips, seeded by position so shared corners stay shut
    k = math.sin(p.x * 13.1 + p.z * 7.7) * math.sin(p.y * 12.3 - p.z * 9.1) + 0.6 * math.sin(p.x * 41 + p.y * 37 + p.z * 29)
    p.x *= 1 + 0.004 * k
    p.y *= 1 + 0.004 * k

# ---------------------------------------------------------------- palm: 8 m to the crown

H = 8.0
line = catmull([(0, 0, -0.1), (-0.12, -0.03, 1.6), (-0.27, -0.09, 4.0), (-0.14, -0.05, 6.3), (0.1, 0, H)], 58)
CROWN = Vector(line[-1])


def girth(t):
    ring = (t * 58 / 2) % 1  # leaf scars: each ring steps out, then tapers in
    return 0.185 - 0.075 * t + 0.15 * math.exp(-t * 26) + 0.034 * (1 - ring) + 0.03 * smooth(0.95, 1.0, t)


def sway(g, v):
    g.uv = [[(0.5, v(g.v[i]) if callable(v) else v) for i in face] for face in g.f]
    return g


trunk = [sway(tube(line, girth, 10), lambda p: min(1.0, max(0.0, p.z / H)))]
for k in range(16):  # cut frond bases under the crown
    a, z = k * 2.4, H - 0.04 - 0.03 * k
    trunk.append(sway(tube([(0, -0.08, 0), (0, -0.17, 0.09), (0, -0.22, 0.24)], lambda t: 0.05 * (1 - 0.6 * t), 5).at(rot=(0, 0, a)).at(loc=(CROWN.x, CROWN.y, z)), 1.0))
for k in range(7):
    a, r = k * TAU / 7 + 0.3, 0.2 + 0.05 * (k % 2)
    trunk.append(sway(sphere(0.125, 9, 6).at(scale=(1, 1, 1.18)).at(loc=(CROWN.x + math.sin(a) * r, CROWN.y - math.cos(a) * r, H - 0.24 - 0.1 * (k % 3))), 1.0))


def frond(length, rise, droop, twist, pairs=24):
    """Feather frond along -Y from the origin: keeled stem, split leaflets hanging off both sides."""
    stem = [Vector((0.05 * twist * math.sin(3 * t), -length * (t - 0.12 * droop * t**3), length * (rise * t - (rise * 0.55 + droop) * t**2.1))) for t in (k / 12 for k in range(13))]
    at = lambda t: stem[min(int(t * 12), 11)].lerp(stem[min(int(t * 12), 11) + 1], t * 12 - min(int(t * 12), 11))  # noqa: E731
    g = Geo()
    uv = []
    st = tube(stem, lambda t: 0.034 * (1 - 0.88 * t), 3)
    uv += [1 + min(1, -p.y / length) for p in st.v]
    g = g + st
    for k in range(pairs):
        t = 0.13 + 0.87 * (k + 0.5) / pairs
        p = at(t)
        size = 0.8 * math.sin(math.pi * (0.12 + 0.8 * t)) ** 0.8 + 0.05
        for s in (-1, 1):
            L = size * R(0.82, 1.12)
            sweep, sag = R(0.4, 0.62) + 0.5 * t, R(0.35, 0.75)
            d = Vector((s * math.cos(sweep), -math.sin(sweep), 0.22)).normalized()
            wide = Vector((0, 1, 0.35)).normalized() * 0.034
            pts = [p + d * (L * u) + Vector((0, 0, -sag * L * u * u)) for u in (0.0, 0.42, 0.78, 1.0)]
            n = len(g.v)
            g.v += [pts[0] + wide * 0.35, pts[0] - wide * 0.35, pts[1] + wide, pts[1] - wide, pts[2] + wide * 0.7, pts[2] - wide * 0.7, pts[3]]
            uv += [1 + t] * 4 + [1 + min(1, t + 0.05)] * 3
            for q in ([0, 1, 3], [0, 3, 2], [2, 3, 5], [2, 5, 4], [4, 5, 6]):
                g.f.append([n + i for i in q])
                g.uv.append([(0, 0)] * 3)
    g.uv = [[(0.5, uv[i]) for i in face] for face in g.f]
    return g


leaves = []
for count, length, rise, droop, tilt in ((5, 2.3, 1.05, 0.35, 0.0), (8, 2.95, 0.62, 0.5, 0.35), (8, 2.8, 0.2, 0.62, 0.1), (4, 2.2, -0.35, 0.75, 0.6)):
    for k in range(count):
        a = (k + tilt) * TAU / count + R(-0.16, 0.16)
        f = frond(length * R(0.9, 1.08), rise * R(0.85, 1.15), droop * R(0.85, 1.2), R(-1, 1))
        leaves.append(f.at(rot=(0, R(-0.25, 0.25), a)).at(loc=(CROWN.x + 0.08 * math.sin(a), CROWN.y - 0.08 * math.cos(a), H + 0.02)))

# ---------------------------------------------------------------- export

plain = flat_material("prop")
obs = [
    to_object("TruckBody", join(body), plain, 32, 1e-4),
    to_object("TruckGlass", join(glass), plain, 32, 1e-4),
    to_object("TruckTrim", join(trim), plain, 32),
    to_object("TruckChrome", join(chrome), plain, 40),
    to_object("TruckLamps", join(lamps), plain, 60),
    to_object("TruckTyres", corner(tyre), plain, 30),
    to_object("TruckRims", corner(wheel), plain, 35),
    to_object("Fountain", stone, plain, 34, 1e-4),
    to_object("PalmTrunk", join(trunk), plain, 50, 1e-6),
    to_object("PalmFronds", join(leaves), plain, 180, 1e-7),
]
check(obs, 46000)
export(obs, os.path.join(ROOT, "public/models/games/props.glb"))

shot = args()
if shot:
    colors = dict(Body=(0.09, 0.11, 0.08), Glass=(0.02, 0.03, 0.035), Trim=(0.015, 0.015, 0.015), Chrome=(0.6, 0.6, 0.6), Lamps=(0.9, 0.88, 0.8), Tyres=(0.02, 0.02, 0.02), Rims=(0.45, 0.45, 0.45), Fountain=(0.5, 0.44, 0.33), Trunk=(0.2, 0.14, 0.09), Fronds=(0.08, 0.16, 0.04))
    for o in obs:
        key = next(k for k in colors if o.name.endswith(k))
        o.data.materials[0] = flat_material(key, colors[key], 0.25 if key in ("Body", "Glass", "Chrome", "Rims", "Lamps") else 0.85)
        o.location = (-2.6, 0, 0) if o.name.startswith("Truck") else (1.0, 0, 0) if o.name == "Fountain" else (5.6, 3, 0)
        if o.name.startswith("Truck"):
            o.rotation_euler = (0, 0, 0.5)
    preview(shot, (1.2, 0, 2.6), 17, 3.4, 45, (1400, 1000), 20)
