"""Granite pillar and side-aisle wall bay for the /board corridor (public/models/board/hall.glb).

Both face +X (the aisle) with their origin on the floor; the scene instances them and turns the
right-hand copies half a turn. The pillar carries its own plinth, capital and potika bracket.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403

SIZE = 1024
STONE = dict(color="#8a6a50", soot="#1c120c", wear="#a58668", rough=0.72, metal=0.0, grain=0.12)
A = dict(
    shaft=(0.005, 0.005, 0.17, 0.995), plinth=(0.18, 0.005, 0.42, 0.33), capital=(0.18, 0.345, 0.34, 0.60),
    abacus=(0.18, 0.615, 0.42, 0.72), petal=(0.35, 0.345, 0.42, 0.47), bracket=(0.18, 0.735, 0.42, 0.87),
    plain=(0.18, 0.885, 0.42, 0.995), field=(0.43, 0.005, 0.80, 0.62), pil=(0.81, 0.005, 0.90, 0.62),
    niche=(0.905, 0.005, 0.995, 0.30), pot=(0.905, 0.315, 0.995, 0.62), base=(0.43, 0.635, 0.995, 0.76),
    cornice=(0.43, 0.775, 0.995, 0.90), arch=(0.43, 0.915, 0.995, 0.995),
)
reset()
R = Relief(SIZE)


def flower(X, Y, cx, cy, r, n=8, h=0.012):
    d, a = np.hypot(X - cx, Y - cy), np.arctan2(Y - cy, X - cx)
    edge = r * (0.62 + 0.38 * np.abs(np.cos(a * n / 2)) ** 0.7)
    petal = smooth(0, r * 0.18, edge - d) * (0.55 + 0.45 * smooth(0, r, d))
    return h * np.maximum(petal * (1 - 0.35 * np.exp(-((np.abs(np.sin(a * n / 2)) / 0.12) ** 2))), dome(d, r * 0.24) * 1.15)


# ---------------------------------------------------------------- pillar
PLINTH = [(0.37, -0.02), (0.37, 0.30), (0.355, 0.335), (0.325, 0.345), (0.325, 0.40), (0.335, 0.42), (0.335, 0.455), (0.30, 0.475), (0.27, 0.485), (0.27, 0.93), (0.255, 0.955), (0.20, 0.975)]
pv, pL = arc_v(PLINTH), sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(PLINTH, PLINTH[1:]))
s, U, V = R.region(A["plinth"])
Z = np.interp(V, pv, [p[1] for p in PLINTH])
H = np.zeros_like(U)
low, up = V < pv[1], (V > pv[8]) & (V < pv[9])
X1, X2 = (U - 0.5) * 0.74, (U - 0.5) * 0.54
for cx in (-0.24, 0, 0.24):
    H = np.where(low, np.maximum(H, flower(X1, Z, cx, 0.145, 0.088, 8, 0.014)), H)
H = np.where(low & ((np.abs(Z - 0.032) < 0.008) | (np.abs(Z - 0.262) < 0.008)), 0.010, H)
H = np.where(up, np.maximum(H, flower(X2, Z, 0, 0.71, 0.145, 12, 0.020)), H)
sq = np.maximum(np.abs(X2), np.abs(Z - 0.71))
H = np.where(up, np.maximum(H, 0.012 * (np.abs(sq - 0.19) < 0.008)), H)
H = np.where(up, np.maximum(H, 0.010 * dome(np.hypot((sq - 0.165), ((np.where(np.abs(X2) > np.abs(Z - 0.71), Z - 0.71, X2) / 0.033) % 1 - 0.5) * 0.033), 0.010)), H)
R.h[s] = H

SHAFT = [(0.232, 0.96), (0.262, 0.975), (0.27, 1.0), (0.262, 1.025), (0.236, 1.04), (0.246, 1.06), (0.238, 1.08)]
SHAFT += [(0.236 - 0.014 * k / 8 + 0.004 * math.sin(math.pi * k / 8), 1.10 + 1.66 * k / 8) for k in range(9)]
SHAFT += [(0.226, 2.775), (0.244, 2.795), (0.248, 2.82), (0.244, 2.845), (0.22, 2.862), (0.216, 2.96), (0.216, 3.06), (0.238, 3.075), (0.246, 3.095), (0.238, 3.115), (0.208, 3.13), (0.20, 3.17), (0.215, 3.20)]


def flute(a, z):
    k = min(1, max(0, (z - 1.12) / 0.10)) * min(1, max(0, (2.72 - z) / 0.10))
    return 1 - 0.10 * k * (1 - abs(math.cos(a * 8)) ** 1.4)


sv = arc_v(SHAFT)
s, U, V = R.region(A["shaft"])
Z = np.interp(V, sv, [p[1] for p in SHAFT])
arc = 0.232 * TAU / 8
X = (U - 0.5) * arc
H = np.zeros_like(U)
necking = (Z > 2.87) & (Z < 3.06)
# Garland band under the capital: pearl loops with hanging tassels.
loop = [((k / 16 - 0.5) * arc, 3.035 - 0.085 * math.sin(math.pi * k / 16)) for k in range(17)]
H = np.where(necking, np.maximum(H, 0.010 * stroke(X, Z, loop, 0.009)), H)
for e in (-0.5, 0.5):
    H = np.where(necking, np.maximum(H, 0.011 * stroke(X, Z, [(e * arc, 3.04), (e * arc, 2.92)], 0.010)), H)
    H = np.where(necking, np.maximum(H, 0.013 * dome(np.hypot(X - e * arc, Z - 2.905), 0.016)), H)
H = np.where(necking, np.maximum(H, flower(X, Z, 0, 2.905, 0.03, 6, 0.012)), H)
for zz, n in ((1.0, 6), (2.82, 6), (3.095, 6)):
    H = np.maximum(H, 0.009 * dome(np.hypot(((U * n) % 1 - 0.5) * arc / n, Z - zz), 0.0125))
R.h[s] = H

CAP = [(0.205, 3.19), (0.24, 3.20), (0.31, 3.225), (0.365, 3.265), (0.385, 3.305), (0.372, 3.345), (0.33, 3.372), (0.27, 3.385), (0.265, 3.40), (0.30, 3.42), (0.38, 3.455), (0.42, 3.475)]
s, U, V = R.region(A["capital"])
Z = np.interp(V, arc_v(CAP), [p[1] for p in CAP])
c = (U * 3) % 1 - 0.5
petal = smooth(0, 0.10, 0.46 * np.sqrt(np.clip(1 - np.clip((Z - 3.20) / 0.17, 0, 1) ** 2.2, 0, 1)) - np.abs(c))
R.h[s] = np.where(Z < 3.375, 0.013 * petal * (1 - 0.35 * np.exp(-((c / 0.05) ** 2))), 0.005 * np.abs(np.sin(U * 9 * math.pi)))
ABAC = [(0.20, 3.47), (0.47, 3.475), (0.50, 3.49), (0.50, 3.55), (0.485, 3.565), (0.40, 3.59), (0.10, 3.592)]
s, U, V = R.region(A["abacus"])
Z = np.interp(V, arc_v(ABAC), [p[1] for p in ABAC])
R.h[s] = np.where((Z > 3.492) & (Z < 3.548), 0.008 * dome(np.hypot(((U * 14) % 1 - 0.5) * 0.071, Z - 3.52), 0.024), 0)
s, U, V = R.region(A["petal"])
x = np.abs(U * 2 - 1)
R.h[s] = 0.006 * (smooth(0.6, 0.75, x) * (1 - smooth(0.9, 1, x)) + np.exp(-((x / 0.1) ** 2)))

half = math.pi / 8
shaft = revolve(SHAFT, -half, half, 8, flute).place(A["shaft"])
plinth = prism(PLINTH).place(A["plinth"])
cap = revolve(CAP, -half, half, 5).place(A["capital"])
abacus = prism(ABAC).place(A["abacus"])
leafp = leaf(0.15, 0.17, 0.02, curl=0.5, nu=4, nv=5).place(A["petal"])
corner = [leafp.at(rot=(0.75, 0, 0)).at(loc=(math.sin(a) * 0.33, -math.cos(a) * 0.33, 3.375), rot=(0, 0, a)) for a in (TAU * (k + 0.5) / 8 for k in range(8))]


def extrude_y(profile, y0, y1, rect, flip=False):
    """Moulding: a closed-side profile of (x, z) run along Y."""
    v = arc_v(profile)
    g = Geo()
    for y in (y0, y1):
        g.v += [Vector((x, y, z)) for x, z in profile]
    n = len(profile)
    for k in range(n - 1):
        q, c = [k, k + 1, n + k + 1, n + k], [(0, v[k]), (0, v[k + 1]), (1, v[k + 1]), (1, v[k])]
        g.f.append(q if flip else q[::-1])
        g.uv.append(c if flip else c[::-1])
    return g.place(rect)


# Potika bracket: stepped rolls on both ends, offset toward the aisle, with carved cheeks.
roll = [(0.55, 0.16), (0.55, 0.075), (0.54, 0.035), (0.51, 0.018), (0.41, 0.018), (0.395, -0.02), (0.36, -0.042), (0.27, -0.042), (0.255, -0.08), (0.22, -0.10), (0.13, -0.10), (0.12, -0.16)]
prof = [(x, z) for x, z in roll] + [(-x, z) for x, z in reversed(roll)]
prof = [(x + 0.2, z + 3.75) for x, z in prof]
under = extrude_y(prof, -0.25, 0.25, A["plain"])
cheek = Geo([Vector((x, -0.25, z)) for x, z in prof], [list(range(len(prof)))[::-1]], [[((x - 0.2 + 0.55) / 1.1, (z - 3.59) / 0.32) for x, z in prof][::-1]]).place(A["bracket"])
s, U, V = R.region(A["bracket"])
X, Y = (U - 0.5) * 1.1, V * 0.32
B = np.zeros_like(U)
for d in (-1, 1):
    sp = spiral(d * 0.40, 0.235, 0.062, 1.6, 0.0 if d > 0 else math.pi, d)
    B = np.maximum(B, 0.013 * stroke(X, Y, sp, np.linspace(0.015, 0.008, len(sp))))
    B = np.maximum(B, 0.013 * stroke(X, Y, catmull([(d * 0.34, 0.24), (d * 0.24, 0.20), (d * 0.13, 0.14)], 10), 0.012))
R.h[s] = np.maximum(B, flower(X, Y, 0, 0.17, 0.095, 8, 0.016))
cheek2 = cheek.at(loc=(0.4, 0, 0), rot=(0, 0, math.pi))

# `under` (the shared plain patch) and the pilaster face are reused in many places, so they bake
# in open air: contact soot from one spot would otherwise be stamped on every copy.
unit_p = [shaft, plinth, cap, abacus, corner[0], under.at(loc=(0, 20, 0)), cheek]
pillar = join(spin(shaft, 8) + spin(plinth, 4) + spin(cap, 8) + spin(abacus, 4) + corner + [under, cheek, cheek2])

# ---------------------------------------------------------------- wall: half a bay (y 0..2.5), mirrored
TOP = 4.35


def face(p0, du, dv, rect, uv=(0, 0, 1, 1)):
    """Quad p0, p0+du, p0+du+dv, p0+dv."""
    p0, du, dv = Vector(p0), Vector(du), Vector(dv)
    a, b, c, d = uv
    return Geo([p0, p0 + du, p0 + du + dv, p0 + dv], [[0, 1, 2, 3]], [[(a, b), (c, b), (c, d), (a, d)]]).place(rect)


F0, F1, Z0, Z1 = 0.62, 2.5, 0.42, 3.72
s, U, V = R.region(A["field"])
Y, Z = U * 2.5, V * (Z1 - Z0) + Z0
W = np.zeros_like(U)
# Lotus-vine panel between niche and pilaster, inside a moulded frame.
px, pw = 1.10, 0.34
inside = np.maximum(np.abs(Y - px) / pw, np.abs(Z - 2.05) / 1.42)
W = np.maximum(W, 0.022 * (np.abs(np.maximum(np.abs(Y - px) - pw, np.abs(Z - 2.05) - 1.42)) < 0.022))
stem = [(px + 0.13 * math.sin(k / 60 * TAU * 2), 0.68 + 2.74 * k / 60) for k in range(61)]
W = np.maximum(W, 0.022 * stroke(Y, Z, stem, 0.020) * (inside < 1))
for k in range(4):
    zc = 0.68 + 2.74 * (k + 0.5) / 4
    d = 1 if k % 2 else -1
    W = np.maximum(W, flower(Y, Z, px + d * 0.12, zc, 0.155, 10, 0.028) * (inside < 0.96))
    sp = spiral(px - d * 0.17, zc + 0.30, 0.075, 1.4, 0.5, d)
    W = np.maximum(W, 0.018 * stroke(Y, Z, sp, 0.014) * (inside < 0.96))
# Coursed masonry elsewhere.
course = (np.abs((Z % 0.55) - 0.275) > 0.268) | (np.abs(((Y + 0.4 * (np.floor(Z / 0.55) % 2)) % 0.9) - 0.45) > 0.444)
W = np.where(course & (inside > 1.08), -0.012, W)
R.h[s] = W


def field_quad(y0, y1, z0, z1):
    return face((0, y0, z0), (0, y1 - y0, 0), (0, 0, z1 - z0), A["field"], (y0 / 2.5, (z0 - Z0) / (Z1 - Z0), y1 / 2.5, (z1 - Z0) / (Z1 - Z0)))


NY, NZ0, NZ1, DEEP = 0.46, 1.02, 2.62, -0.34
half_wall = [field_quad(NY, 2.5, Z0, Z1), field_quad(0, NY, Z0, NZ0), field_quad(0, NY, NZ1, Z1)]
niche = [face((DEEP, 0, NZ0), (0, NY, 0), (0, 0, NZ1 - NZ0), A["niche"]), face((DEEP, NY, NZ0), (-DEEP, 0, 0), (0, 0, NZ1 - NZ0), A["plain"]),
         face((DEEP, 0, NZ0), (-DEEP, 0, 0), (0, NY, 0), A["plain"]), face((DEEP, 0, NZ1), (0, NY, 0), (-DEEP, 0, 0), A["plain"])]
s, U, V = R.region(A["niche"])
a = np.arctan2((V - 0.62) * 1.6, U * 0.46)
R.h[s] = 0.012 * np.abs(np.sin(a * 9)) * smooth(0.10, 0.2, np.hypot(U * 0.46, (V - 0.62) * 1.6)) * (np.hypot(U * 0.46, (V - 0.62) * 1.6) < 0.40)

BASEM = [(0.0, 0.62), (0.07, 0.60), (0.085, 0.575), (0.07, 0.55), (0.09, 0.52), (0.19, 0.46), (0.22, 0.40), (0.19, 0.34), (0.12, 0.30), (0.12, 0.26), (0.20, 0.24), (0.21, 0.0)]
s, U, V = R.region(A["base"])
bz = np.interp(V, arc_v(BASEM), [p[1] for p in BASEM])
c = (U * 14) % 1 - 0.5
R.h[s] = np.where((bz > 0.31) & (bz < 0.52), 0.016 * smooth(0, 0.12, 0.46 * np.sqrt(np.clip(1 - np.clip((0.52 - bz) / 0.21, 0, 1) ** 2.4, 0, 1)) - np.abs(c)), 0)
base = extrude_y(BASEM, 0, 2.5, A["base"], flip=True)
CORN = [(0.0, 3.50), (0.06, 3.52), (0.075, 3.56), (0.06, 3.60), (0.13, 3.63), (0.27, 3.60), (0.31, 3.64), (0.29, 3.76), (0.21, 3.88), (0.10, 3.94), (0.10, 4.0), (0.16, 4.02), (0.16, 4.10), (0.0, 4.12), (0.0, TOP)]
s, U, V = R.region(A["cornice"])
cz = V * sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(CORN, CORN[1:]))
Yc = U * 2.5
C = np.zeros_like(U)
for k in range(4):  # kudu arches on the curved kapota
    cy = 0.3125 + 0.625 * k
    d = np.hypot(Yc - cy, (cz - 0.70) * 1.0)
    C = np.maximum(C, 0.020 * dome(np.abs(d - 0.115), 0.028) * (cz > 0.60))
    C = np.maximum(C, flower(Yc, cz, cy, 0.71, 0.062, 6, 0.018))
R.h[s] = np.maximum(C, 0.012 * dome(np.hypot(((Yc / 0.0625) % 1 - 0.5) * 0.0625, cz - 0.115), 0.022))
cornice = extrude_y(CORN, 0, 2.5, A["cornice"], flip=True)

s, U, V = R.region(A["pil"])
Yp, Zp = (U - 0.5) * 0.36, V * 2.9
P = 0.014 * (np.abs(np.abs(Yp) - 0.135) < 0.010)
for k in range(5):
    P = np.maximum(P, flower(Yp, Zp, 0, 0.35 + k * 0.55, 0.10, 8, 0.018))
    P = np.maximum(P, 0.012 * stroke(Yp, Zp, [(0, 0.35 + k * 0.55 + 0.13), (0, 0.35 + (k + 1) * 0.55 - 0.13)], 0.013) if k < 4 else 0)
R.h[s] = P


def block(x, y0, y1, z0, z1, rect, side):
    """Front, two cheeks and top/bottom of a slab standing proud of the wall by x."""
    return [face((x, y0, z0), (0, y1 - y0, 0), (0, 0, z1 - z0), rect), face((0, y0, z0), (x, 0, 0), (0, 0, z1 - z0), side),
            face((x, y1, z0), (-x, 0, 0), (0, 0, z1 - z0), side), face((0, y0, z1), (x, 0, 0), (0, y1 - y0, 0), side), face((0, y0, z0), (0, y1 - y0, 0), (x, 0, 0), side)]


pil = block(0.13, 1.60, 1.96, 0.60, 3.50, A["pil"], A["plain"])
pcap = block(0.20, 1.53, 2.03, 3.24, 3.36, A["abacus"], A["plain"]) + block(0.165, 1.57, 1.99, 3.12, 3.24, A["plain"], A["plain"])
jamb = block(0.10, 0.46, 0.60, 0.98, 2.62, A["pil"], A["plain"]) + block(0.17, -0.0, 0.70, 2.62, 2.74, A["abacus"], A["plain"]) + block(0.22, -0.0, 0.70, 0.88, 1.02, A["abacus"], A["plain"])
arch_path = [(0.06, 0.56 * math.sin(math.pi / 2 * k / 12), 2.74 + 0.46 * math.cos(math.pi / 2 * k / 12)) for k in range(13)]
s, U, V = R.region(A["arch"])
R.h[s] = 0.016 * dome((U * 11) % 1 - 0.5, 0.42)
arch = [tube(arch_path, lambda t: 0.055, 8).place(A["arch"])]
arch += [leafp.at(scale=(1.0, 1.2, 1.05)).at(loc=(0.06, 0.58 * math.sin(a), 2.74 + 0.48 * math.cos(a)), rot=(0, 0, math.pi / 2)).at() for a in (0.0,)]
for k in range(1, 5):
    a = k * 0.33
    g = leafp.at(rot=(0, 0, math.pi / 2)).at(rot=(-a, 0, 0))
    arch.append(g.at(loc=(0.06, 0.58 * math.sin(a), 2.74 + 0.48 * math.cos(a))))

POT = [(0.0001, 0.0), (0.17, 0.0), (0.18, 0.03), (0.13, 0.06), (0.10, 0.08), (0.17, 0.13), (0.215, 0.21), (0.21, 0.30), (0.15, 0.37), (0.09, 0.40), (0.085, 0.43), (0.13, 0.455), (0.135, 0.475), (0.07, 0.49), (0.075, 0.55), (0.055, 0.62), (0.0001, 0.68)]
s, U, V = R.region(A["pot"])
R.h[s] = 0.010 * np.abs(np.sin(U * 6 * math.pi)) * smooth(0.28, 0.34, V) * (1 - smooth(0.52, 0.58, V)) + 0.012 * np.abs(np.sin(U * 4 * math.pi)) * smooth(0.80, 0.84, V)
potw = revolve(POT, -math.pi / 4, math.pi / 4, 5).place(A["pot"])
pot = [g.at(loc=(-0.15, 0, NZ0)) for g in spin(potw, 4)]

half_parts = half_wall + niche + [base, cornice] + pil + pcap + jamb + arch
wall = join(half_parts + [g.at(scale=(1, -1, 1)) for g in half_parts] + pot)
SHIFT = (6.0, 0, 0)
unit_w = [g.at(loc=SHIFT) for g in half_wall + [niche[0], base, cornice, arch[0], pot[0]]]
unit_w.append(pil[0].at(loc=(0, 30, 0)))
log("geometry ready")

mat, rig = bake_material(R, [STONE], edge=0.012, ao_distance=0.4)
plain = flat_material("occluder")
ob_p, ob_w = to_object("pillar", pillar, plain), to_object("wall", wall.at(loc=SHIFT), plain)
ob_u = to_object("unit", join(unit_p + unit_w), mat)
for v in ob_u.data.vertices:
    v.co += v.normal * 0.0015
images = bake(ob_u, rig, SIZE, "hall")
bpy.data.objects.remove(ob_u)
final = export_material("board_stone", images)
for o in (ob_p, ob_w):
    o.data.materials[0] = final
for v in ob_w.data.vertices:
    v.co.x -= SHIFT[0]
check([ob_p, ob_w], 12000)
export([ob_p, ob_w], os.path.join(ROOT, "public/models/board/hall.glb"))
shot = args()
if shot:
    ob_p.rotation_euler = (0, 0, -math.pi / 2)
    ob_p.location = (-1.6, -0.6, 0)
    ob_w.rotation_euler = (0, 0, -math.pi / 2)
    ob_w.location = (1.4, 0.3, 0)
    preview(shot, (0.4, 0, 2.0), 9.5, 2.2, lens=60)
