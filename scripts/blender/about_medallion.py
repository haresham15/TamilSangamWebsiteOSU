"""Cast-bronze Brahma Mudi medallion for /about (public/models/about/medallion.glb).

`frame` is the static prabha, `knot` turns inside it: same radii as the code-built one. Both lie in
the XZ plane here (XY in the scene) and face -Y. The knot is the PRD 3.1 curve, unchanged.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403

SIZE = 1024
BRONZE = dict(color="#8f5f2c", soot="#1a2a22", wear="#f0bd74", rough=0.36, metal=1.0, grain=0.07)
A = dict(ring=(0.005, 0.005, 0.40, 0.60), flame=(0.41, 0.005, 0.70, 0.36), knot=(0.005, 0.61, 0.70, 0.80), boss=(0.71, 0.005, 0.995, 0.40), halo=(0.005, 0.81, 0.50, 0.995), petal=(0.41, 0.37, 0.70, 0.60), rod=(0.71, 0.41, 0.85, 0.80), bead=(0.86, 0.41, 0.995, 0.60), fig=(0.51, 0.81, 0.995, 0.995))
FL = 20
reset()
R = Relief(SIZE)
face = lambda g: g.at(rot=(math.pi / 2, 0, 0))  # noqa: E731  turned about Z -> facing -Y

# Band section, inner lip to outer lip: bead, sunk scroll field, bead.
RING = [(3.66, -0.08), (3.62, 0.0), (3.65, 0.09), (3.73, 0.13), (3.81, 0.09), (3.83, 0.05), (4.00, 0.05), (4.02, 0.10), (4.10, 0.15), (4.19, 0.10), (4.22, 0.0), (4.17, -0.08), (3.66, -0.08)]
v = arc_v(RING)
s, U, V = R.region(A["ring"])
L = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(RING, RING[1:]))
X, Y = (U - 0.5) * 4 * TAU / FL, V * L
c = (v[5] + v[6]) / 2 * L
H = np.zeros_like(X)
vine = [((k / 24 - 0.5) * 4 * TAU / FL, c + 0.035 * math.sin(TAU * k / 24)) for k in range(25)]
H = np.maximum(H, 0.016 * stroke(X, Y, vine, 0.013))
for sg in (-1, 1):
    H = np.maximum(H, 0.016 * stroke(X, Y, spiral(sg * 0.31, c - sg * 0.02, 0.05, 1.3, 0, sg), 0.011))
for y, n, r in ((v[3] * L, 12, 0.036), (v[8] * L, 10, 0.045)):
    H = np.maximum(H, 0.024 * dome(np.hypot(((U * n) % 1 - 0.5) * 4 * TAU / FL / n, Y - y), r))
R.h[s] = H
def outward(g):
    """These sections run clockwise, which revolve() turns inside out."""
    return Geo(g.v, [f[::-1] for f in g.f], [c[::-1] for c in g.uv])


seg = outward(revolve(RING, -math.pi / FL, math.pi / FL, 6)).place(A["ring"])
ring = face(join(spin(seg, FL)))

s, U, V = R.region(A["flame"])
x = (U * 2 - 1)
H = 0.018 * np.exp(-((x / 0.10) ** 2)) + 0.012 * smooth(0.62, 0.75, np.abs(x)) * (1 - smooth(0.88, 1, np.abs(x)))
for k in range(4):
    H = np.maximum(H, 0.012 * dome(np.abs(np.abs(x) - 0.9 * np.clip(V * 4 - k * 0.8, 0, 1) ** 0.7 * 0.6), 0.06) * (V > k * 0.2) * (V < k * 0.2 + 0.25))
R.h[s] = H
flame = leaf(0.44, 0.86, 0.085, curl=0.10, nu=4, nv=7).place(A["flame"])
small = leaf(0.24, 0.46, 0.05, curl=0.12, nu=2, nv=4).place(A["flame"])
flames = []
for f in range(FL):
    a = (f + 0.5) / FL * TAU
    k = 0.92 + 0.16 * abs(math.cos(a * 2))
    flames.append(flame.at(scale=k).at(loc=(0, 0, 4.14)).at(rot=(0, a, 0)))
    flames.append(small.at(loc=(0, 0, 4.16)).at(rot=(0, f / FL * TAU, 0)))

HALO = [(1.78, 0.0), (1.80, 0.06), (1.85, 0.085), (1.90, 0.06), (1.92, 0.0), (1.85, -0.06), (1.78, 0.0)]
s, U, V = R.region(A["halo"])
R.h[s] = 0.012 * dome(np.hypot(((U * 6) % 1 - 0.5) * 0.12, (V - arc_v(HALO)[2]) * 0.42), 0.035)
halo = face(join(spin(outward(revolve(HALO, -TAU / 32, TAU / 32, 4)).place(A["halo"]), 16)))

BOSS = [(0.0, -0.14), (0.40, -0.12), (0.46, 0.0), (0.44, 0.10), (0.36, 0.20), (0.24, 0.27), (0.20, 0.33), (0.12, 0.41), (0.0, 0.44)]
s, U, V = R.region(A["boss"])
c = (U * 2) % 1 - 0.5
H = 0.020 * smooth(0, 0.12, 0.46 * np.sqrt(np.clip(1 - np.clip((V - 0.45) / 0.27, 0, 1) ** 2.4, 0, 1)) - np.abs(c)) * (V > 0.45) * (V < 0.72)
R.h[s] = np.maximum(H, 0.016 * dome(np.hypot(((U * 3) % 1 - 0.5) * 0.09, V - 0.76), 0.03))
boss = face(join(spin(revolve(BOSS, -math.pi / 8, math.pi / 8, 3).place(A["boss"]), 8)))
s, U, V = R.region(A["petal"])
x = np.abs(U * 2 - 1)
R.h[s] = 0.014 * (np.exp(-((x / 0.1) ** 2)) + smooth(0.6, 0.75, x) * (1 - smooth(0.9, 1, x)))
petal = leaf(0.34, 0.46, 0.06, curl=0.22, nu=4, nv=5).place(A["petal"])
lotus = [petal.at(loc=(0, -0.04 - 0.05 * (k % 2), 0.40)).at(rot=(0, k * TAU / 16, 0), scale=1.0 if k % 2 else 0.96) for k in range(16)]
bead = sphere(0.085, 8, 5).place(A["bead"])
beads = [bead.at(loc=(math.sin(k * TAU / 16) * 0.98, 0, math.cos(k * TAU / 16) * 0.98)) for k in range(16)]
SPOKE = [(0.05, 0), (0.05, 0.60), (0.09, 0.68), (0.12, 0.80), (0.12, 1.07), (0.09, 1.19), (0.05, 1.27), (0.05, 1.87)]
s, U, V = R.region(A["rod"])
R.h[s] = 0.010 * np.abs(np.sin((U * 4 + V * 8) * math.pi)) * ((V < 0.3) | (V > 0.7))
spoke = revolve(SPOKE, 0, TAU, 8).place(A["rod"])
spokes = [spoke.at(loc=(0, 0.25, 1.85)).at(rot=(0, (k + 0.5) * TAU / 4, 0)) for k in range(4)]
hook = [revolve([(0.0, 0), (0.17, 0.05), (0.21, 0.18), (0.10, 0.30), (0.06, 0.36)], 0, TAU, 10).place(A["bead"]).at(loc=(0, 0, 4.80)), revolve([(0.06, 0), (0.06, 1.2), (0.06, 2.4)], 0, TAU, 8).place(A["rod"]).at(loc=(0, 0, 4.95))]
frame_ = join([ring, halo, boss] + flames + lotus + beads + spokes + hook)

# The knot: a cable of twisted strands, cast in one piece.
R0, AMP, P, Q, D = 3.0, 0.25, 3, 8, 0.45
N, SIDES, CELLS = 336, 9, 28


def curve(t):
    u = t * P * TAU
    r = R0 * (1 + AMP * math.cos(Q / P * u))
    return Vector((r * math.cos(u), -D * math.sin(Q / P * u), r * math.sin(u)))


pts = [curve(k / N) for k in range(N)]
frames = []
for k in range(N):
    t = (pts[(k + 1) % N] - pts[k - 1]).normalized()
    side = t.cross(Vector((0, -1, 0))).normalized()
    frames.append((side, t.cross(side)))
knot = Geo()
for k in range(N):
    for i in range(SIDES):
        a = TAU * i / SIDES
        knot.v.append(pts[k] + (frames[k][0] * math.cos(a) + frames[k][1] * math.sin(a)) * 0.085)
per = N // CELLS
for k in range(N):
    for i in range(SIDES):
        n, j = (k + 1) % N, (i + 1) % SIDES
        u0 = (k % per) / per
        knot.f.append([k * SIDES + i, k * SIDES + j, n * SIDES + j, n * SIDES + i])
        knot.uv.append([(u0, i / SIDES), (u0, (i + 1) / SIDES), (u0 + 1 / per, (i + 1) / SIDES), (u0 + 1 / per, i / SIDES)])
knot.place(A["knot"])
s, U, V = R.region(A["knot"])
R.h[s] = 0.020 * np.abs(np.cos((U * 4 + V * 3) * math.pi)) ** 0.6

R.h *= 0.25
mat, rig = bake_material(R, [BRONZE], edge=0.004, ao_distance=0.05)
first = Geo(knot.v, knot.f[: per * SIDES], knot.uv[: per * SIDES])
unit = [face(seg), flame, face(outward(revolve(HALO, -TAU / 32, TAU / 32, 4)).place(A["halo"])), face(revolve(BOSS, -math.pi / 8, math.pi / 8, 3).place(A["boss"])), petal, bead, spoke, first]
ob_u = to_object("unit", join([p.at(loc=(k * 20, 0, 0)) for k, p in enumerate(unit)]).at(scale=0.25), mat, weld=1e-6)
images = bake(ob_u, rig, SIZE, "medallion")
bpy.data.objects.remove(ob_u)
skin = export_material("cast_bronze", images)
obs = [to_object("frame", frame_, skin, color=vertex_ao(frame_, 0.8)), to_object("knot", knot, skin, smooth_angle=60)]
check(obs, 24000)
export(obs, os.path.join(ROOT, "public/models/about/medallion.glb"), quality=78)
if args():
    preview(args(), (0, 0, 0.6), 15, 2.5, lens=48)
