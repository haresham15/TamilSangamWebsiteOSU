"""Drafting-desk props for /suggestions (public/models/suggestions/desk.glb).

Each object is in the prop-local frame of PROP_LAYOUT in src/components/suggestions/blueprintProps.ts
(scene x, y, z = here x, z, -y): `coin`, `compass`, `scrolls`, `pencil`, `ruler`, plus the brass lamp:
`lamp_head` hangs from its swivel at the origin and shines down -Z, `lamp_arm` is in scene position.
"""
import os
import sys
from functools import partial

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403

BRASS = dict(color="#b88a3e", soot="#2a1708", wear="#f5d58e", rough=0.27, metal=1.0, grain=0.03)
STEEL = dict(color="#8b9098", soot="#1a1a1e", wear="#dfe5ec", rough=0.26, metal=1.0, grain=0.02)
PAPER = dict(color="#dccfb2", soot="#6b5230", wear="#f3ead4", rough=0.85, metal=0.0, grain=0.05)
LACQUER = dict(color="#c9962c", soot="#4a2c0c", wear="#e9c878", rough=0.30, metal=0.0, grain=0.03)
INK = dict(color="#1c1a1c", soot="#060506", wear="#5a5450", rough=0.55, metal=0.0, grain=0.05)
A = dict(
    coin=(0.005, 0.005, 0.37, 0.37), rim=(0.38, 0.005, 0.99, 0.045), rule=(0.38, 0.055, 0.99, 0.125), brush=(0.38, 0.135, 0.99, 0.205), knurl=(0.38, 0.215, 0.68, 0.285),
    steel=(0.69, 0.215, 0.99, 0.285), scroll=(0.38, 0.295, 0.99, 0.50), end=(0.005, 0.38, 0.19, 0.565), black=(0.20, 0.38, 0.37, 0.565), barrel=(0.38, 0.51, 0.99, 0.565),
    wood=(0.38, 0.575, 0.52, 0.665), shade=(0.005, 0.575, 0.37, 0.80), inner=(0.005, 0.81, 0.37, 0.99), scale=(0.38, 0.675, 0.99, 0.80), stamp=(0.53, 0.575, 0.99, 0.665), plain=(0.38, 0.81, 0.68, 0.99), shagreen=(0.69, 0.81, 0.99, 0.99),
)
reset()
R = Relief(1024)
rng = np.random.default_rng(9)
block = partial(block, plain=A["plain"])


def patch(name, w, h, tag=0):
    s, U, V = R.region(A[name])
    R.tag[s] = tag
    return s, (U - 0.5) * w, V * h


# Coin face: value and lotus sprays inside a beaded ring.
s, X, Y = patch("coin", 1.1, 1.1)
Y = Y - 0.55
r = np.hypot(X, Y)
a = np.arctan2(Y, X)
H = 0.012 * dome(np.hypot(((a / TAU * 64) % 1 - 0.5) * (TAU * 0.465 / 64), r - 0.465), 0.017)
five = catmull([(0.105, 0.225), (-0.06, 0.225), (-0.075, 0.06), (0.02, 0.085), (0.115, 0.01), (0.09, -0.12), (-0.02, -0.165), (-0.115, -0.115)], 10)
H = np.maximum(H, 0.020 * stroke(X, Y, five, 0.031))
for sg in (-1, 1):
    stem = catmull([(sg * 0.10, -0.36), (sg * 0.27, -0.27), (sg * 0.355, -0.06), (sg * 0.32, 0.16)], 14)
    H = np.maximum(H, 0.010 * stroke(X, Y, stem, 0.009))
    for k in range(6, len(stem) - 3, 6):
        px, py = stem[k]
        for t in (0.5, 2.2):
            ang = math.atan2(stem[k + 1][1] - py, stem[k + 1][0] - px) + t - 1.35
            H = np.maximum(H, 0.012 * stroke(X, Y, [(px, py), (px + 0.075 * math.cos(ang), py + 0.075 * math.sin(ang))], np.array([0.019, 0.006])))
    H = np.maximum(H, flower(X, Y, sg * 0.30, 0.235, 0.075, 8, 0.016))
H = np.maximum(H, flower(X, Y, 0, -0.33, 0.08, 10, 0.014))
R.h[s] = H * (r < 0.5)
s, X, Y = patch("rim", 3.4, 0.07)
R.h[s] = 0.006 * np.abs(np.sin(X * 60 * math.pi / 3.4 * 2))
s, X, Y = patch("rule", 2.2, 0.11)  # engraved scale down the compass leg
R.h[s] = -0.006 * ((np.abs((X / 0.055) % 1 - 0.5) < 0.07) & (Y < np.where(np.round(X / 0.055 - 0.5) % 5 == 0, 0.06, 0.035)) & (np.abs(X) < 0.75)) + 0.004 * band(Y, 0.092, 0.006)
s, X, Y = patch("brush", 2.2, 0.11)
R.h[s] = 0.0006 * np.sin(Y * 900 + rng.random((1, X.shape[1])) * 2)
s, X, Y = patch("knurl", 0.8, 0.2)
R.h[s] = 0.010 * np.abs(np.sin((X + Y) * 95)) * np.abs(np.sin((X - Y) * 95))
patch("steel", 1, 1, 1)
s, X, Y = patch("scroll", 4.2, 1.4, 2)
R.h[s] = 0.004 * np.sin(Y * 9 + 0.6 * np.sin(X * 2.1)) + 0.012 * smooth(0.0, 0.01, Y - 0.62 - 0.02 * np.sin(X * 1.7))
s, U, V = R.region(A["end"])
R.tag[s] = 2
r = np.hypot(U - 0.5, V - 0.5) * 2
turn = (r * 7 - np.arctan2(V - 0.5, U - 0.5) / TAU) % 1
R.h[s] = np.where(r < 0.16, -0.06, -0.022 * smooth(0.55, 0.7, turn) * (1 - smooth(0.9, 1, turn)))
patch("black", 1, 1, 4)
s, X, Y = patch("barrel", 2.3, 0.27, 3)
R.tag[s] = np.where(np.abs(X - 0.92) < 0.03, 4, 3)
s, X, Y = patch("wood", 0.4, 0.3, 2)
R.h[s] = 0.002 * np.sin(Y * 120 + X * 8)
s, X, Y = patch("shade", 6.0, 2.2)  # spun rings, a beaded hem and a lotus collar
H = 0.0012 * np.sin(Y * 230)
H = np.maximum(H, 0.022 * petals(X, Y, 1.62, 2.02, 0.375))
H = np.maximum(H, 0.016 * beads(X, Y, 0.12, 0.10, 0.034))
R.h[s] = np.maximum(H, 0.014 * np.maximum(band(Y, 0.22, 0.022), band(Y, 1.56, 0.026)))
patch("inner", 1, 1, 2)
s, X, Y = patch("scale", 3.8, 0.3, 2)
u = (X / 0.0475) % 1 - 0.5
n = np.round(X / 0.0475 - 0.5)
tick = (np.abs(u) < 0.10) & (Y < np.where(n % 10 == 0, 0.13, np.where(n % 5 == 0, 0.10, 0.065))) & (np.abs(X) < 1.8)
R.h[s] = np.where(tick, -0.004, 0)
R.tag[s] = np.where(tick, 4, 2)
s, X, Y = patch("shagreen", 1, 0.6, 4)
R.h[s] = 0.004 * np.abs(np.sin(X * 160) * np.sin(Y * 160))


def swapuv(g):
    g.uv = [[(v, u) for u, v in c] for c in g.uv]
    return g


turn = lambda pr, n, rect: revolve(pr, 0, TAU, n).place(A[rect])  # noqa: E731
south = lambda g: g.at(rot=(math.pi / 2, 0, 0))  # noqa: E731  +Z part laid along -Y (scene +z)


def disc(rad, z, rect, n=40, flip=False):
    c = [(math.cos(k * TAU / n), math.sin(k * TAU / n)) for k in range(n)]
    c = c[::-1] if flip else c
    return Geo([Vector((x * rad, y * rad, z)) for x, y in c], [list(range(n))], [[(0.5 + x / 2, 0.5 + y / 2) for x, y in c]]).place(A[rect])


# ---------------------------------------------------------------- coin, scrolls, pencil, scale
coin = turn([(0.52, 0), (0.55, 0.012), (0.55, 0.055), (0.54, 0.068)], 56, "rim") + turn([(0.54, 0.068), (0.525, 0.074), (0.505, 0.07), (0.495, 0.055)], 56, "brush") + disc(0.495, 0.055, "coin", 56)
P = []
for r, length, (x, z, y), tw in ((0.22, 4.2, (0, 0.22, 0), 0), (0.18, 3.8, (0.3, 0.18, 0.44), 1.3), (0.16, 3.5, (0.12, 0.52, 0.22), 2.1)):
    e = 0.012
    g = turn([(r - e, -length / 2), (r, -length / 2 + e), (r, 0), (r, length / 2 - e), (r - e, length / 2)], 28, "scroll")
    g = swapuv(revolve([(r - e, -length / 2), (r, -length / 2 + e), (r, length / 2 - e), (r - e, length / 2)], 0, TAU, 28)).place(A["scroll"])
    g = g + disc(r - e, length / 2, "end", 28) + disc(r - e, -length / 2, "end", 28, True)
    for t in (-0.3, 0.3):
        b = r * 1.0
        g = g + turn([(b, t * length - 0.045), (b + 0.016, t * length - 0.038), (b + 0.016, t * length + 0.038), (b, t * length + 0.045)], 28, "knurl")
    P.append(g.at(rot=(0, 0, tw)).at(rot=(0, math.pi / 2, 0)).at(loc=(x, -y, z)))
scrolls = join(P)
R6 = 0.05
lac = swapuv(revolve([(R6, 0), (R6, 2.3)], 0, TAU, 6)).place(A["barrel"])
pencil = lac + turn([(R6, 2.3), (0.052, 2.31), (0.052, 2.35), (0.049, 2.36), (0.052, 2.37), (0.052, 2.42), (0.048, 2.43)], 16, "knurl") + turn([(0.046, 2.43), (0.046, 2.51), (0.035, 2.53), (0.0, 2.53)], 14, "black")
pencil = pencil + turn([(0.013, -0.22), (R6, 0)], 12, "wood") + turn([(0.0, -0.30), (0.004, -0.29), (0.013, -0.22)], 8, "black")
pencil = pencil.at(rot=(0, 0, math.pi / 6)).at(rot=(math.pi / 2, 0, 0)).at(loc=(0, 1.15, 0.0435))
tri = [(-0.15, 0.0), (0.15, 0.0), (0.158, 0.012), (0.012, 0.252), (-0.012, 0.252), (-0.158, 0.012)]
g = Geo()
for k in range(6):
    (x0, z0), (x1, z1) = tri[k], tri[(k + 1) % 6]
    b = len(g.v)
    face = k in (2, 4)
    g.v += [Vector((x0, -1.9, z0)), Vector((x1, -1.9, z1)), Vector((x1, 1.9, z1)), Vector((x0, 1.9, z0))]
    g.f.append([b, b + 1, b + 2, b + 3][::-1])
    lo, hi = (0, 1) if k == 2 else (1, 0)
    q = [(0, lo), (0, hi), (1, hi), (1, lo)] if face else [(0, 0.95), (0, 1), (1, 1), (1, 0.95)]
    g.uv.append(q[::-1])
g.place(A["scale"])
ends = Geo([Vector((x, -1.9, z)) for x, z in tri], [list(range(6))], [[(0.5 + x, 0.3 + z) for x, z in tri]]).place(A["plain"])
ruler = g + ends + ends.at(rot=(0, 0, math.pi))

# ---------------------------------------------------------------- compass (hinge at the origin, legs along -Y)
LEG, SPREAD = 2.2, 0.24
C = []
for sg in (-1, 1):
    n = 5
    leg = Geo()
    sec = [(-0.5, 0.0), (0.5, 0.0), (0.5, 0.68), (0.36, 1.0), (-0.36, 1.0), (-0.5, 0.68)]
    for j in range(n):
        for k in range(6):
            b = len(leg.v)
            (xa, za), (xb, zb) = sec[k], sec[(k + 1) % 6]
            for (x, z), t in (((xa, za), j / n), ((xb, zb), j / n), ((xb, zb), (j + 1) / n), ((xa, za), (j + 1) / n)):
                leg.v.append(Vector((x * 0.13 * (1 - 0.45 * t), -(0.08 + LEG * t), 0.015 + z * 0.062 * (1 - 0.25 * t))))
            leg.f.append([b, b + 1, b + 2, b + 3])
            v0, v1 = (0.0, 1.0) if k == 3 else (0.9, 1.0)
            leg.uv.append([(j / n, v0), (j / n, v1), ((j + 1) / n, v1), ((j + 1) / n, v0)])
    leg.place(A["rule"])
    leg = leg + south(turn([(0.035, 0), (0.052, 0.008), (0.052, 0.13), (0.035, 0.145)], 14, "knurl")).at(loc=(0, -(LEG + 0.02), 0.045))
    leg = leg + turn([(0.03, 0), (0.042, 0.006), (0.042, 0.03), (0.03, 0.036)], 12, "knurl").at(loc=(0, -(LEG + 0.09), 0.09))
    leg = leg + south(turn([(0.017, 0), (0.016, 0.16), (0.003, 0.34), (0.0, 0.345)], 8, "steel" if sg < 0 else "black")).at(loc=(0, -(LEG + 0.16), 0.042))
    C.append(leg.at(rot=(0, 0, sg * SPREAD)))
C.append(turn([(0.19, 0.0), (0.215, 0.015), (0.215, 0.07), (0.195, 0.092), (0.12, 0.096), (0.105, 0.115)], 32, "brush"))
C.append(turn([(0.105, 0.105), (0.115, 0.115), (0.115, 0.15), (0.10, 0.165), (0.0, 0.168)], 24, "knurl"))
C.append(turn([(0.03, 0.166), (0.045, 0.17), (0.04, 0.186), (0.0, 0.19)], 12, "steel"))
C.append(turn([(0.05, 0), (0.062, 0.02), (0.05, 0.05), (0.072, 0.09), (0.074, 0.36), (0.05, 0.40), (0.058, 0.43), (0.04, 0.47), (0.0, 0.48)], 18, "knurl").at(rot=(-math.pi / 2, 0, 0)).at(loc=(0, 0.17, 0.05)))
sp = math.sin(SPREAD) * 1.05 + 0.10
rod = swapuv(revolve([(0.0, -sp), (0.02, -sp), (0.02, sp), (0.0, sp)], 0, TAU, 10)).place(A["steel"])
wheel = turn([(0.03, -0.045), (0.12, -0.045), (0.138, -0.03), (0.138, 0.03), (0.12, 0.045), (0.03, 0.045)], 28, "knurl")
C.append((rod + wheel + turn([(0.02, sp - 0.02), (0.04, sp - 0.01), (0.04, sp + 0.03), (0.0, sp + 0.04)], 12, "brush")).at(rot=(0, math.pi / 2, 0)).at(loc=(0, -1.0, 0.105)))
compass = join(C)

# ---------------------------------------------------------------- lamp
# Shade: bell profile opening down; the swivel is at the origin.
bell = catmull([(1.62, -2.05), (1.60, -1.98), (1.50, -1.72), (1.28, -1.30), (0.92, -0.92), (0.52, -0.70), (0.40, -0.62)], 5)
lip = [(1.58, -2.07), (1.62, -2.09), (1.655, -2.075), (1.65, -2.04)]
head = turn(lip + [tuple(p) for p in bell], 56, "shade")
head = head + turn([(0.40, -0.63), (0.44, -0.60), (0.42, -0.56), (0.34, -0.54), (0.34, -0.22), (0.38, -0.20), (0.38, -0.14), (0.26, -0.08), (0.16, -0.05), (0.0, -0.04)], 28, "brush")
for z in (-0.46, -0.38, -0.30):  # cooling fins
    head = head + turn([(0.34, z - 0.02), (0.42, z - 0.012), (0.42, z + 0.012), (0.34, z + 0.02)], 28, "brush")
inner = revolve([(r - 0.035, z) for r, z in [(1.60, -2.07)] + [tuple(p) for p in bell]], 0, TAU, 40).place(A["inner"])
inner.f = [f[::-1] for f in inner.f]
inner.uv = [c[::-1] for c in inner.uv]
ball = sphere(0.17, 16, 10).place(A["brush"])
yoke = swapuv(revolve([(0.05, -0.30), (0.09, -0.30), (0.09, 0.30), (0.05, 0.30)], 0, TAU, 14)).place(A["knurl"]).at(rot=(0, math.pi / 2, 0))
lamp_head = head + ball + yoke
bulb = sphere(0.34, 18, 12).at(loc=(0, 0, -1.28), scale=(1, 1, 1.15)).place(A["inner"])
to3 = lambda p: (p[0], -p[2], p[1])  # noqa: E731  scene -> Blender
HEAD, ELBOW, BASE = to3((4.0, 8.9, -8.4)), to3((10.2, 12.7, -11.8)), to3((12.2, 0.0, -14.2))


def bar(a, b, r, off=(0, 0, 0)):
    a, b = Vector(a) + Vector(off), Vector(b) + Vector(off)
    L = (b - a).length
    pr = [(0.0, 0), (r, 0.0), (r, L), (0.0, L)]
    g = swapuv(revolve(pr, 0, TAU, 12)).place(A["brush"])
    q = Vector((0, 0, 1)).rotation_difference(b - a)
    g.v = [q @ v + a for v in g.v]
    return g


L = []
for o in (-0.16, 0.16):
    L += [bar(HEAD, ELBOW, 0.062, (0, o, 0)), bar(ELBOW, BASE, 0.075, (o * 0.7, o, 0))]
L += [sphere(0.24, 18, 12).place(A["brush"]).at(loc=ELBOW), turn([(0.0, -0.42), (0.17, -0.42), (0.20, -0.38), (0.20, 0.38), (0.17, 0.42), (0.0, 0.42)], 20, "knurl").at(rot=(math.pi / 2, 0, 0)).at(loc=ELBOW)]
mid = Vector(HEAD).lerp(Vector(ELBOW), 0.5)
L.append(turn([(0.0, -0.3), (0.10, -0.3), (0.10, 0.3), (0.0, 0.3)], 14, "knurl").at(rot=(math.pi / 2, 0, 0)).at(loc=mid))
L.append(turn([(1.35, 0), (1.42, 0.04), (1.42, 0.16), (1.30, 0.24), (0.7, 0.34), (0.35, 0.5), (0.3, 0.8), (0.0, 0.85)], 40, "brush").at(loc=BASE))
lamp_arm = join(L)

# ---------------------------------------------------------------- bake: the props themselves are the unit
parts = [("coin", coin), ("compass", compass), ("scrolls", scrolls), ("pencil", pencil), ("ruler", ruler), ("lamp_head", lamp_head), ("lamp_arm", lamp_arm)]
flat = []
K = 0.35
for k, (name, (x0, y0, x1, y1)) in enumerate(A.items()):
    w, h = (x1 - x0) * 3, (y1 - y0) * 3
    flat.append(Geo([Vector((-w / 2, 0, 0)), Vector((w / 2, 0, 0)), Vector((w / 2, 0, h)), Vector((-w / 2, 0, h))], [[0, 1, 2, 3]], [[(0, 0), (1, 0), (1, 1), (0, 1)]]).place((x0, y0, x1, y1)).at(loc=(k * 4, 0, 0)))
R.h *= K
mat, rig = bake_material(R, [BRASS, STEEL, PAPER, LACQUER, INK], edge=0.004, ao_distance=0.04)
ob = to_object("unit", join(flat).at(scale=K), mat, weld=1e-6)
desk = export_material("desk", bake(ob, rig, 1024, "desk"))
bpy.data.objects.remove(ob)
obs = [to_object(n, g, desk, color=vertex_ao(g, 0.5, ground=0 if n not in ("lamp_head", "lamp_arm") else None)) for n, g in parts]
obs += [to_object("lamp_inner", inner, flat_material("lamp_inner", (1, 0.9, 0.7), 0.4)), to_object("lamp_bulb", bulb, flat_material("lamp_bulb", (1, 0.9, 0.7), 0.4))]
check(obs, 30000)
export(obs, os.path.join(ROOT, "public/models/suggestions/desk.glb"), quality=80)
if args():
    obs[-1].hide_render = False
    for o, loc, s in zip(obs, ((-1.6, -1, 1.4), (0.6, 0.6, 1.2), (0, 0, 0), (2.0, -1.0, 0.2), (-2.0, -0.8, 0.2), (0, 2.0, 4.6), (0, 90, 0), (0, 2.0, 4.6), (0, 2.0, 4.6)), (1, 1, 1, 1, 1, 0.9, 1, 0.9, 0.9)):
        o.location, o.scale = loc, (s,) * 3
    obs[0].rotation_euler = (math.pi / 2.4, 0, 0)
    obs[1].rotation_euler = (math.pi / 2.4, 0, 0.4)
    obs[3].rotation_euler = (0.5, 0, 0.9)
    obs[4].rotation_euler = (0.6, 0, 1.2)
    preview(args(), (0, 0, 1.9), 9.5, 3.4, lens=50, size=(1000, 1000))
