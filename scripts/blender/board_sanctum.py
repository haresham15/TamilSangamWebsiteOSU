"""Tiger medallion, prabha aureole and wall sconce for /board (public/models/board/sanctum.glb).

Medallion and aureole face -Y here (+Z in the scene) and are centred on the disc. The sconce's
local frame matches boardArt.ts: +Z (scene) faces the aisle, flame base at (0, 0.035, 0.2).
The seated tiger is a generic relief after the Chola royal emblem, drawn for this site.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tiger_relief  # noqa: E402
from hero_lib import *  # noqa: E402,F403

SIZE = 1024
GOLD = dict(color="#dca243", soot="#241006", wear="#ffe2a4", rough=0.31, metal=1.0, grain=0.02)
BRASS = dict(color="#9c7236", soot="#120a05", wear="#ecc680", rough=0.38, metal=1.0, grain=0.012)
A = dict(disc=(0.005, 0.005, 0.70, 0.70), ring=(0.005, 0.715, 0.45, 0.995), flame=(0.46, 0.715, 0.60, 0.995), petal=(0.61, 0.715, 0.70, 0.995),
         dish=(0.715, 0.005, 0.995, 0.40), arm=(0.715, 0.415, 0.995, 0.50), plate=(0.715, 0.515, 0.995, 0.995))
reset()
R = Relief(SIZE)
RAD = 1.15


TIGER = tiger_relief.heights()


def tiger(X, Y):
    """Bilinear lookup into the drawn relief."""
    n, span = TIGER.shape[0], tiger_relief.SPAN
    fx, fy = ((np.clip(c, -span, span * 0.999) + span) / (2 * span) * (n - 1) for c in (X, Y))
    x, y = np.floor(fx).astype(int), np.floor(fy).astype(int)
    x1, y1, fx, fy = np.minimum(x + 1, n - 1), np.minimum(y + 1, n - 1), fx - x, fy - y
    return (TIGER[y, x] * (1 - fx) + TIGER[y, x1] * fx) * (1 - fy) + (TIGER[y1, x] * (1 - fx) + TIGER[y1, x1] * fx) * fy


def disc_height(X, Y):
    """Medallion surface height in metres above the back plane."""
    r, a = np.hypot(X, Y), np.arctan2(X, Y)
    h = 0.045 + 0.030 * smooth(0.60, 0.64, r) * (1 - smooth(0.665, 0.70, r)) + 0.055 * smooth(1.02, 1.06, r) * (1 - smooth(1.11, 1.15, r))
    h = h + 0.105 * tiger(X / 1.16 + 0.045, Y / 1.16 + 0.04) * (r < 0.61)
    c = ((a / TAU * 24) % 1) - 0.5
    edge = np.sqrt(np.clip(1 - np.clip((r - 0.71) / 0.27, 0, 1) ** 2.4, 0, 1)) * 0.46 - np.abs(c)
    petal = smooth(0, 0.10, edge) * (r > 0.70)
    h = h + 0.034 * petal * (1 - 0.3 * np.exp(-((c / 0.05) ** 2))) + 0.012 * petal * (1 - smooth(0.05, 0.15, edge))
    c2 = ((a / TAU * 24 + 0.5) % 1) - 0.5
    h = h + 0.022 * dome(np.hypot(c2 * TAU * 0.975 / 24, r - 0.975), 0.030)
    h = h + 0.018 * dome(np.hypot((((a / TAU * 64) % 1) - 0.5) * TAU * 0.682 / 64, r - 0.682), 0.024)
    return h + 0.016 * dome(np.hypot((((a / TAU * 72) % 1) - 0.5) * TAU * 1.085 / 72, r - 1.085), 0.034)


s, U, V = R.region(A["disc"])
X, Y = (U * 2 - 1) * RAD, (V * 2 - 1) * RAD
full = disc_height(X, Y)
RINGS, SEG = 40, 112
radii = [RAD * k / RINGS for k in range(1, RINGS + 1)]


g = Geo([Vector((0, -float(disc_height(np.zeros(1), np.zeros(1))[0]), 0))])
ang, rad = np.meshgrid(TAU * np.arange(SEG) / SEG, radii)
px, pz = (np.sin(ang) * rad).ravel(), (np.cos(ang) * rad).ravel()
ph = np.where(rad.ravel() < RAD * 0.999, disc_height(px, pz), 0.0)
g.v += [Vector((float(x), -float(h), float(z))) for x, z, h in zip(px, pz, ph)]


def uvp(i):
    p = g.v[i]
    return ((p.x / RAD + 1) / 2, (p.z / RAD + 1) / 2)


for i in range(SEG):
    j = (i + 1) % SEG
    g.f.append([0, 1 + j, 1 + i])
    for k in range(RINGS - 1):
        a, b = 1 + k * SEG, 1 + (k + 1) * SEG
        g.f.append([a + i, a + j, b + j, b + i])
g.uv = [[uvp(i) for i in f] for f in g.f]
medallion = g.place(A["disc"])
# The mesh already carries the broad form; the normal map adds what its vertices cannot.
coarse = full.copy()
for _ in range(10):
    for ax in (0, 1):
        coarse = (np.roll(coarse, 4, ax) + np.roll(coarse, -4, ax) + 2 * coarse) / 4
R.h[s] = np.clip((full - coarse) * 0.9, -0.02, 0.02)

# Aureole: a moulded ring with a running scroll, flame fringe, and a lotus socket at its foot.
RING = [(1.17, 0.05), (1.19, -0.02), (1.215, -0.045), (1.24, -0.02), (1.262, -0.012), (1.33, -0.012), (1.352, -0.02), (1.378, -0.05), (1.405, -0.02), (1.42, 0.05)]
N = 24


def ring_pt(u, v):
    a = (u - 0.5) * TAU / N
    k = v * (len(RING) - 1)
    i = min(int(k), len(RING) - 2)
    f = k - i
    r, y = (RING[i][c] * (1 - f) + RING[i + 1][c] * f for c in (0, 1))
    return (math.sin(a) * r, y - 0.03, math.cos(a) * r)


ringw = grid(5, len(RING) - 1, ring_pt).place(A["ring"])
s, U, V = R.region(A["ring"])
X, Y = (U - 0.5) * 0.34, (V - 0.5) * 0.30
wave = [((k / 24 - 0.5) * 0.34, 0.020 * math.sin(TAU * k / 24)) for k in range(25)]
S = 0.011 * stroke(X, Y, wave, 0.008)
for d in (-1, 1):
    sp = spiral(d * 0.085, -d * 0.012, 0.028, 1.2, 0, d, 20)
    S = np.maximum(S, 0.011 * stroke(X, Y, sp, 0.006))
R.h[s] = np.where(np.abs(Y) < 0.055, S, 0.006 * np.abs(np.sin(U * 6 * math.pi)) * (np.abs(np.abs(Y) - 0.095) < 0.02))
s, U, V = R.region(A["flame"])
x = np.abs(U * 2 - 1)
R.h[s] = 0.008 * (smooth(0.62, 0.74, x) * (1 - smooth(0.92, 1, x)) + np.exp(-((x / 0.09) ** 2)) + 0.6 * smooth(0.30, 0.36, x) * (1 - smooth(0.42, 0.50, x)))
s, U, V = R.region(A["petal"])
x = np.abs(U * 2 - 1)
R.h[s] = 0.007 * (smooth(0.62, 0.74, x) * (1 - smooth(0.92, 1, x)) + np.exp(-((x / 0.09) ** 2)))

flame = leaf(0.15, 0.27, 0.030, curl=0.12, tip=1.2, nu=4, nv=7).place(A["flame"])
fringe = []
for i in range(36):
    a = i / 36 * TAU
    if math.cos(a) > -0.90:
        fringe.append(flame.at(scale=(1, 1, 1.0 + 0.32 * (i % 2 == 0))).at(loc=(math.sin(a) * 1.395, -0.01, math.cos(a) * 1.395), rot=(0, a, 0)))
FOOT = -1.35  # altar top relative to the disc centre
petal = leaf(0.17, 0.24, 0.028, curl=0.35, nu=4, nv=6).place(A["petal"])
lotus = [petal.at(rot=(0.75, 0, 0)).at(loc=(math.sin(a) * 0.27, -math.cos(a) * 0.27, FOOT + 0.05), rot=(0, 0, a)) for a in (k / 14 * TAU for k in range(14))]
socket = revolve([(0.10, 0), (0.44, 0), (0.46, 0.025), (0.42, 0.055), (0.30, 0.075), (0.22, 0.11), (0.26, 0.15), (0.24, 0.19), (0.0001, 0.20)], 0, TAU, 24).place(A["dish"]).at(loc=(0, 0, FOOT))
aureole = join([ringw.at(rot=(0, k * TAU / N, 0)) for k in range(N)] + fringe + lotus + [socket])

# Sconce: lotus back plate, S-arm with a leaf, knopped stem and a five-lipped oil dish.
s, U, V = R.region(A["plate"])
x, yv = np.abs(U * 2 - 1), V
P = 0.0035 * (smooth(0.72, 0.8, x) * (1 - smooth(0.92, 1, x)))
X, Y = (U - 0.5) * 0.2, V * 0.44
for cy, hh in ((0.13, 1), (0.27, -1)):
    for d in (-1, 1):
        P = np.maximum(P, 0.0045 * stroke(X, Y, spiral(d * 0.030, cy, 0.024, 1.4, 0, d * hh, 20), 0.0055))
P = np.maximum(P, 0.006 * dome(np.hypot(X, Y - 0.20), 0.020))
R.h[s] = P
s, U, V = R.region(A["dish"])
R.h[s] = 0.0025 * np.abs(np.sin(U * 24 * math.pi)) * smooth(0.45, 0.5, V) * (1 - smooth(0.62, 0.66, V))
BACK = 0.105  # plate distance behind the lamp origin (+Y here)
plate = leaf(0.21, 0.46, 0.022, curl=0.0, tip=0.7, nu=6, nv=9).place(A["plate"]).at(loc=(0, BACK, -0.21))
arm = tube(catmull([(0, 0.09, -0.12), (0, 0.05, -0.19), (0, -0.01, -0.215), (0, -0.06, -0.20)], 14), lambda t: 0.013, 7).place(A["arm"])
curl = tube(catmull([(0, 0.09, 0.03), (0, 0.045, 0.00), (0, 0.02, -0.05), (0, 0.045, -0.085), (0, 0.062, -0.055), (0, 0.045, -0.04)], 18), lambda t: 0.010 * (1 - 0.6 * t), 6).place(A["arm"])
DISH = [(0.0001, -0.225), (0.022, -0.222), (0.033, -0.205), (0.024, -0.188), (0.013, -0.176), (0.012, -0.14), (0.028, -0.122), (0.014, -0.104), (0.013, -0.078), (0.034, -0.052), (0.082, -0.030), (0.128, -0.008), (0.150, 0.014), (0.155, 0.028), (0.147, 0.033), (0.132, 0.018), (0.085, 0.000), (0.0001, -0.008)]
dish = revolve(DISH, 0, TAU, 24).place(A["dish"])
spout = grid(6, 5, lambda u, v: (0.030 * (1 - 0.55 * v) * math.cos(math.pi * u + math.pi), -(0.128 + 0.075 * v), 0.026 + 0.010 * v + 0.022 * (1 - 0.4 * v) * math.sin(math.pi * u + math.pi))).place(A["arm"])
bowl = [dish] + [spout.at(rot=(0, 0, k * TAU / 5)) for k in range(5)]
sconce = join([plate, arm, curl] + [b.at(loc=(0, -0.06, 0)) for b in bowl])

for key in ("dish", "arm", "plate"):
    R.tag[R.region(A[key])[0]] = 1
D1, D2 = (4, 0, 0), (8, 0, 0)
unit = join([medallion] + [p.at(loc=D1) for p in (ringw, fringe[0], lotus[0])] + [p.at(loc=D2) for p in (plate, arm, dish.at(loc=(0, -0.06, 0)))])
mat, rig = bake_material(R, [GOLD, BRASS], edge=0.006, ao_distance=0.16)
plain = flat_material("occluder")
obs = [to_object("medallion", medallion, plain), to_object("aureole", aureole.at(loc=D1), plain), to_object("sconce", sconce.at(loc=D2), plain)]
ob_u = to_object("unit", unit, mat)
for v in ob_u.data.vertices:
    v.co += v.normal * 0.0008
images = bake(ob_u, rig, SIZE, "sanctum")
bpy.data.objects.remove(ob_u)
final = export_material("board_brass", images)
for o, d in zip(obs, (0, 4, 8)):
    o.data.materials[0] = final
    # Spouts are open shells; everything else is closed.
    for v in o.data.vertices:
        v.co.x -= d
check(obs, 24000)
export(obs, os.path.join(ROOT, "public/models/board/sanctum.glb"))
shot = args()
if shot:
    obs[2].location, obs[2].scale = (1.75, -0.6, -0.7), (2, 2, 2)
    obs[2].rotation_euler = (0, 0, 0.7)
    preview(shot, (0.25, 0, 0.1), 7.2, 0.6, lens=62)
