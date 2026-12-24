"""Tala gateway and gopuram crown for the /about ascent (public/models/about/gateway.glb).

Same footprint, opening and heights as the layout constants in src/components/about/gopuramArt.ts.
Front faces -Y here (+Z in the scene), base centre at the origin. Mouldings are swept profiles;
everything finer is painted relief, so the module is a quarter of the old triangle count.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403

SIZE = 1536
PLASTER = dict(color="#b79c7a", soot="#2b1d15", wear="#e3cda8", rough=0.80, metal=0.0, grain=0.16)
HALF, OPEN, OPEN_H, DEPTH = 8.2, 4.6, 10.6, 3.2
PIER = HALF - OPEN
A = dict(
    base=(0.004, 0.004, 0.40, 0.262), wall=(0.004, 0.272, 0.318, 0.996), pil=(0.326, 0.272, 0.368, 0.996),
    jamb=(0.376, 0.272, 0.412, 0.60), rail=(0.376, 0.61, 0.412, 0.996), entab=(0.42, 0.004, 0.70, 0.142), kapota=(0.42, 0.152, 0.70, 0.47),
    kudu=(0.71, 0.004, 0.996, 0.30), shrine=(0.42, 0.48, 0.70, 0.70), barrel=(0.71, 0.31, 0.996, 0.60),
    dome=(0.71, 0.61, 0.85, 0.80), plain=(0.86, 0.61, 0.996, 0.80), vault=(0.42, 0.71, 0.56, 0.996),
    griva=(0.57, 0.71, 0.70, 0.996), soffit=(0.71, 0.81, 0.996, 0.996),
)
reset()
R = Relief(SIZE)


def patch(name, w, h):
    s, U, V = R.region(A[name])
    return s, (U - 0.5) * w, V * h


def flower(X, Y, cx, cy, r, n=8, h=0.03):
    d, a = np.hypot(X - cx, Y - cy), np.arctan2(Y - cy, X - cx)
    edge = r * (0.62 + 0.38 * np.abs(np.cos(a * n / 2)) ** 0.7)
    petal = smooth(0, r * 0.18, edge - d) * (0.55 + 0.45 * smooth(0, r, d))
    return h * np.maximum(petal * (1 - 0.35 * np.exp(-((np.abs(np.sin(a * n / 2)) / 0.12) ** 2))), dome(d, r * 0.24) * 1.15)


def band(Y, y, r):
    return dome(np.abs(Y - y), r)


def beads(X, Y, y, pitch, r):
    return dome(np.hypot(((X / pitch) % 1 - 0.5) * pitch, Y - y), r)


def petals(X, Y, y0, y1, pitch, down=False):
    """A row of lotus petals between two heights."""
    t = np.clip((Y - y0) / (y1 - y0), 0, 1)
    t = 1 - t if down else t
    c = np.abs((X / pitch) % 1 - 0.5)
    w = 0.47 * np.sqrt(np.clip(1 - t**2.4, 0, 1))
    inside = (Y > y0) & (Y < y1)
    return inside * smooth(0, 0.12, w - c) * (1 - 0.4 * np.exp(-((c / 0.05) ** 2)))


def frame(X, Y, cx, cy, hw, hh, r):
    return dome(np.abs(np.maximum(np.abs(X - cx) - hw, np.abs(Y - cy) - hh)), r)


# ---------------------------------------------------------------- swept mouldings
def block(profile, w, d, rect, u=(1, 1), cap=True, sides=(0, 1, 2, 3)):
    """Profile of (outset, z) swept round a w x d plan. u repeats the patch along front and side."""
    v = arc_v(profile)
    g = Geo()

    def corner(k, o, z):
        sx, sy = ((-1, -1), (1, -1), (1, 1), (-1, 1))[k % 4]
        return Vector((sx * (w / 2 + o), sy * (d / 2 + o), z))

    for k in sides:
        n = u[k % 2]
        cells = max(1, int(math.ceil(n)))
        for i in range(cells):
            f0, f1 = i / cells, (i + 1) / cells
            span = n / cells  # below 1: a centred crop of the patch
            u0, u1 = 0.5 - span / 2, 0.5 + span / 2
            for j in range(len(profile) - 1):
                q = []
                for f, jj in ((f0, j), (f1, j), (f1, j + 1), (f0, j + 1)):
                    q.append(corner(k, *profile[jj]).lerp(corner(k + 1, *profile[jj]), f))
                b = len(g.v)
                g.v += q
                g.f.append([b, b + 1, b + 2, b + 3])
                g.uv.append([(u0, v[j]), (u1, v[j]), (u1, v[j + 1]), (u0, v[j + 1])])
    g.place(rect)
    if cap:
        for (o, z), order in ((profile[-1], (0, 1, 2, 3)), (profile[0], (3, 2, 1, 0))):
            c = Geo([corner(k, o, z) for k in order], [[0, 1, 2, 3]], [[(0, 0), (1, 0), (1, 1), (0, 1)]])
            g = g + c.place(A["plain"])
    return g


def box(w, h, d, rect, bevel=0.03, u=(1, 1), cap=True, rows=1):
    b = bevel
    pr = [(-b, 0), (0, b)] + [(0, b + (h - 2 * b) * k / rows) for k in range(1, rows)] + [(0, h - b), (-b, h)]
    return block(pr, w, d, rect, u, cap)


# ---------------------------------------------------------------- relief
BASE = [(0.15, 0), (0.15, 0.32), (0.10, 0.36), (0.10, 0.70), (0.04, 0.76), (0.09, 0.84), (0.12, 0.95), (0.09, 1.07), (0.0, 1.14), (-0.08, 1.17), (-0.08, 1.33), (0.08, 1.38), (0.08, 1.54), (0.02, 1.58)]
s, U, V = R.region(A["base"])
Z, X = np.interp(V, arc_v(BASE), [p[1] for p in BASE]), (U - 0.5) * 3.9
H = 0.035 * petals(X, Z, 0.37, 0.70, 0.355, down=True)
H = np.maximum(H, 0.030 * band(Z, 0.05, 0.03) + 0.022 * (frame(X % 0.65 - 0.325, Z, 0, 0.18, 0.26, 0.085, 0.018)))
for k in range(6):
    H = np.maximum(H, flower(X, Z, -1.625 + 0.65 * k, 0.18, 0.075, 8, 0.028))
    H = np.maximum(H, 0.03 * (np.abs(X + 1.625 - 0.65 * k) < 0.16) * (Z > 1.18) * (Z < 1.32))
H = np.maximum(H, 0.028 * beads(X, Z, 1.46, 0.13, 0.05))
H = np.maximum(H, 0.02 * band(Z, 0.95, 0.03))
R.h[s] = H

WALL_H = OPEN_H - 1.58
s, X, Y = patch("wall", 3.5, WALL_H)
H = np.zeros_like(X)
for y in (2.52, 6.97):
    H = np.maximum(H, 0.07 * smooth(0, 0.03, 0.12 - np.abs(Y - y)) + 0.025 * beads(X, Y, y, 0.16, 0.055))
# Lower register: a framed lotus. Upper register: a pierced lattice.
H = np.maximum(H, 0.05 * frame(X, Y, 0, 1.30, 0.95, 0.82, 0.05))
H = np.maximum(H, flower(X, Y, 0, 1.30, 0.66, 12, 0.075))
H = np.maximum(H, 0.03 * dome(np.abs(np.hypot(X, Y - 1.30) - 0.74), 0.03))
for cx in (-0.8, 0.8):
    for cy in (0.63, 1.97):
        H = np.maximum(H, flower(X, Y, cx, cy, 0.11, 6, 0.04))
H = np.maximum(H, 0.05 * frame(X, Y, 0, 7.92, 0.95, 0.62, 0.05))
lat = np.minimum(np.abs(((X + Y) / 0.34) % 1 - 0.5), np.abs(((X - Y) / 0.34) % 1 - 0.5))
lattice = (np.abs(X) < 0.90) & (np.abs(Y - 7.92) < 0.57)
# Middle register: arched niche with a full pot (purna-kumbha) and a scalloped torana.
arch = np.where(Y < 5.25, np.abs(X), np.hypot(X, Y - 5.25))
niche = (arch < 0.62) & (Y > 3.35)
for r, h, w in ((0.70, 0.07, 0.06), (0.84, 0.05, 0.05)):
    H = np.maximum(H, h * dome(np.abs(arch - r), w) * (Y > 3.35) * (~niche))
ang = np.arctan2(Y - 5.25, X)
scallop = 0.98 + 0.13 * np.abs(np.sin(ang * 6.5))
H = np.maximum(H, 0.06 * smooth(0, 0.05, scallop - arch) * smooth(0, 0.03, arch - 0.90) * (Y > 5.25))
H = np.maximum(H, 0.08 * smooth(0, 0.04, 1.10 - np.abs(X)) * smooth(0, 0.03, 0.10 - np.abs(Y - 3.22)))
H = np.maximum(H, 0.05 * petals(X, Y, 2.86, 3.10, 0.22, down=True) * (np.abs(X) < 0.99))
pot = 0.13 * dome(np.hypot(X / 0.34, (Y - 3.86) / 0.30), 1.0)
pot = np.maximum(pot, 0.10 * smooth(0, 0.03, 0.17 - np.abs(X)) * ((Y > 3.38) & (Y < 3.60) | (Y > 4.12) & (Y < 4.24)))
pot = np.maximum(pot, 0.12 * smooth(0, 0.03, 0.25 - np.abs(X)) * ((Y > 4.22) & (Y < 4.31)))
for sgn in (-1, 1):
    for k, (x1, y1, x2, y2) in enumerate(((0.22, 4.72, 0.50, 4.55), (0.20, 4.90, 0.42, 5.12), (0.08, 4.85, 0.16, 5.42))):
        leafp = catmull([(0.0, 4.28), (sgn * x1, y1), (sgn * x2, y2)], 12)
        pot = np.maximum(pot, 0.10 * stroke(X, Y, leafp, np.linspace(0.035, 0.085, len(leafp))))
pot = np.maximum(pot, 0.11 * petals(X, Y, 4.75, 5.55, 0.5) * (np.abs(X) < 0.24))
pot = pot + 0.012 * band(Y, 3.86, 0.05) * (np.abs(X) < 0.33)
# Sunk areas go in last: the raised steps above would clip them back to the surface.
H = np.where(lattice, -0.12 * smooth(0.10, 0.17, lat), H)
H = np.where(niche, -0.20 * smooth(0, 0.05, np.minimum(0.62 - arch, Y - 3.35)) + pot * 1.25, H)
R.h[s] = H

s, X, Y = patch("pil", 0.46, WALL_H)
H = 0.03 * smooth(0.0, 0.02, np.abs(np.abs(X) - 0.075) - 0.018) * smooth(0, 0.2, Y - 0.5) * smooth(0, 0.2, 7.2 - Y)
for y in (0.32, 0.5, 7.25, 7.42, 7.95):
    H = np.maximum(H, 0.05 * band(Y, y, 0.05))
H = np.maximum(H, 0.045 * petals(X, Y, 7.50, 7.90, 0.153))
for y in (2.2, 4.0, 5.8):
    H = np.maximum(H, flower(X, Y, 0, y, 0.18, 8, 0.055))
R.h[s] = H
s, X, Y = patch("rail", 0.3, WALL_H)
R.h[s] = 0.02 * beads(Y, X, 0, 0.18, 0.05)

s, X, Y = patch("jamb", 0.42, 2.65)
vine = [(0.09 * math.sin(TAU * k / 40), 2.65 * k / 40) for k in range(41)]
H = 0.03 * stroke(X, Y, vine, 0.022)
for k in range(2):
    side = 1 if k else -1
    cy = 2.65 * (0.25 + 0.5 * k)
    H = np.maximum(H, flower(X, Y, side * 0.055, cy, 0.095, 6, 0.04))
    sp = spiral(-side * 0.07, cy + 0.42, 0.09, 1.2, 0, side)
    H = np.maximum(H, 0.03 * stroke(X, Y, sp, 0.018))
R.h[s] = np.maximum(H, 0.03 * dome(np.abs(np.abs(X) - 0.185), 0.022))

UNIT = 2.075
ENT = [(0.05, 0), (0.05, 0.52), (0.09, 0.56), (0.09, 0.62), (-0.08, 0.66), (-0.08, 1.05)]
s, U, V = R.region(A["entab"])
Z, X = np.interp(V, arc_v(ENT), [p[1] for p in ENT]), (U - 0.5) * UNIT
H = np.zeros_like(X)
swag = np.abs((X / (UNIT / 2)) % 1 - 0.5) * 2
H = np.maximum(H, 0.035 * dome(np.abs(Z - (0.13 + 0.26 * swag**2)), 0.045) * (Z < 0.5))
for k in (-1, 0, 1):
    H = np.maximum(H, flower(X, Z, k * UNIT / 2, 0.38, 0.10, 8, 0.045))
H = np.maximum(H, 0.02 * beads(X, Z, 0.045, UNIT / 16, 0.035))
block_ = np.abs((X / (UNIT / 4)) % 1 - 0.5) * UNIT / 4
H = np.where(Z > 0.67, 0.12 * smooth(0, 0.03, np.minimum(0.17 - block_, 0.15 - np.abs(Z - 0.86))), H)
for k in range(4):
    H = np.where(Z > 0.67, H + flower(X, Z, (k - 1.5) * UNIT / 4, 0.86, 0.10, 6, 0.03), H)
R.h[s] = H

KAP = [(0.12, 0.05), (0.52, 0.02), (0.80, 0.12), (0.88, 0.30), (0.90, 0.50), (0.84, 0.70), (0.68, 0.87), (0.46, 0.97), (0.26, 1.0), (-0.1, 1.0)]
s, U, V = R.region(A["kapota"])
v = arc_v(KAP)
X, Y = (U - 0.5) * UNIT, V * 2.35
Z = np.interp(V, v, [p[1] for p in KAP])
lip = (V > v[2] - 0.02) & (V < v[4])
H = 0.03 * lip * petals(X, Y, v[2] * 2.35 - 0.03, v[4] * 2.35, UNIT / 10)
H = np.maximum(H, 0.03 * band(Y, v[4] * 2.35 + 0.06, 0.03))
sp1 = spiral(0, v[6] * 2.35 - 0.02, 0.17, 1.4, math.pi, 1)
for e in (-1, 1):
    pts = [(e * UNIT / 2 - (x if e > 0 else -x), y) for x, y in sp1]
    H = np.maximum(H, 0.03 * stroke(X, Y, pts, 0.028))
H = np.maximum(H, 0.012 * smooth(0.3, 0.5, np.abs((X / (UNIT / 6)) % 1 - 0.5)) * (V < v[2]))
R.h[s] = H

KUDU = [(0.34, 0), (0.45, 0.08), (0.40, 0.20), (0.50, 0.36), (0.52, 0.55), (0.43, 0.75), (0.27, 0.90), (0.13, 0.97), (0.09, 1.06), (0.0, 1.22)]
outline = [(x, y) for x, y in KUDU] + [(-x, y) for x, y in reversed(KUDU[:-1])]
s, X, Y = patch("kudu", 1.10, 1.24)
d = np.hypot(X, Y - 0.50)
H = np.maximum(0.0, 0.045 * dome(np.abs(d - 0.335), 0.035))
inset = [(x * 0.90, 0.035 + y * 0.93) for x, y in outline]
H = np.maximum(H, 0.045 * stroke(X, Y, inset, 0.032))
a = np.arctan2(Y - 0.5, X)
H = np.where(d > 0.38, np.maximum(H, 0.03 * dome(np.hypot(((a / (TAU / 26)) % 1 - 0.5) * 0.09, d - 0.405), 0.03)), H)
H = np.maximum(H, 0.04 * petals(X, Y, 0.90, 1.18, 0.2) * (np.abs(X) < 0.1))
H = np.where(d < 0.30, -0.13 * smooth(0, 0.03, 0.30 - d) + flower(X, Y, 0, 0.50, 0.255, 8, 0.12), H)
R.h[s] = H

SHR = [(0, 0), (0, 0.10), (-0.04, 0.13), (-0.04, 0.82), (0, 0.86), (0.13, 0.92), (0.15, 1.02), (0.06, 1.10), (-0.08, 1.12), (-0.08, 1.28)]
s, U, V = R.region(A["shrine"])
Z, X = np.interp(V, arc_v(SHR), [p[1] for p in SHR]), (U - 0.5) * 1.3
H = np.zeros_like(X)
for x in (-0.56, -0.26, 0.26, 0.56):
    H = np.maximum(H, 0.045 * smooth(0, 0.02, 0.055 - np.abs(X - x)) * (Z > 0.12) * (Z < 0.83))
    H = np.maximum(H, 0.06 * smooth(0, 0.02, 0.085 - np.abs(X - x)) * (Z > 0.70) * (Z < 0.80))
bay = np.where(Z < 0.5, np.abs(X), np.hypot(X, Z - 0.5))
H = np.maximum(H, 0.03 * dome(np.abs(bay - 0.18), 0.02) * (Z > 0.18) * (Z < 0.72))
H = np.maximum(H, 0.02 * beads(X, Z, 0.97, 0.13, 0.04) * (Z > 0.9))
H = np.where((bay < 0.16) & (Z > 0.18) & (Z < 0.7), -0.14 * smooth(0, 0.02, 0.16 - bay), H)
R.h[s] = np.where(Z > 1.13, 0.04 * petals(X, Z, 1.13, 1.28, 0.13), H)


def roof(name, w, h, ribs, tiers):
    """Vault and dome skins: ribs, a lotus skirt and rows of scale tiles."""
    s, X, Y = patch(name, w, h)
    t = Y / h
    H = 0.05 * petals(X, Y, h * 0.02, h * 0.20, w / ribs)
    H = np.maximum(H, 0.035 * band(Y, h * 0.225, h * 0.018))
    row = (t - 0.26) / 0.62 * tiers
    k = np.floor(row)
    c = np.abs((X / (w / ribs / 1.5) + 0.5 * (k % 2)) % 1 - 0.5)
    f = row - k
    scale = smooth(0, 0.10, 0.48 * np.sqrt(np.clip(1 - (1 - f) ** 3, 0, 1)) + 0.02 - c * (1 - 0.0 * f)) * (1.0 - 0.75 * f)
    H = np.where((t > 0.26) & (t < 0.88), 0.045 * scale, H)
    H = np.maximum(H, 0.04 * band(Y, h * 0.90, h * 0.02))
    R.h[s] = H


roof("barrel", 1.3, 0.95, 4, 3)
roof("dome", 0.8, 1.0, 3, 3)
roof("vault", 1.77, 3.6, 4, 7)

GRI = [(0.60, 0), (0.60, 0.46), (0.52, 0.50), (0.18, 0.54), (0.18, 1.12), (0.30, 1.18), (0.72, 1.22), (0.80, 1.36), (0.74, 1.52), (0.50, 1.62), (0.0, 1.66)]
s, U, V = R.region(A["griva"])
v = arc_v(GRI)
Z, X = np.interp(V, v, [p[1] for p in GRI]), (U - 0.5) * 1.77
H = 0.05 * petals(X, Z, 0.05, 0.42, 0.295, down=True)
for x in (-0.885, 0, 0.885):
    H = np.maximum(H, 0.06 * smooth(0, 0.02, 0.09 - np.abs(X - x)) * (Z > 0.56) * (Z < 1.10))
for x in (-0.44, 0.44):
    H = np.maximum(H, flower(X, Z, x, 0.83, 0.20, 8, 0.07) * (Z > 0.56) * (Z < 1.10))
R.h[s] = np.maximum(H, 0.03 * beads(X, Z, 1.37, 0.148, 0.055) * (Z > 1.25))

s, X, Y = patch("soffit", 3.2, 3.2)
H = np.maximum(flower(X, Y, 0, 1.6, 1.1, 16, 0.10), 0.06 * frame(X, Y, 0, 1.6, 1.35, 1.35, 0.06))
R.h[s] = np.maximum(H, 0.05 * dome(np.abs(np.hypot(X, Y - 1.6) - 1.2), 0.05))


# ---------------------------------------------------------------- parts
def kudu(depth=0.16):
    n = len(outline)
    front = Geo([Vector((x, -depth, y)) for x, y in outline], [list(range(n))], [[(x / 1.10 + 0.5, y / 1.24) for x, y in outline]]).place(A["kudu"])
    rim = Geo()
    for k in range(n):
        (x0, y0), (x1, y1) = outline[k], outline[(k + 1) % n]
        b = len(rim.v)
        rim.v += [Vector((x1, -depth, y1)), Vector((x0, -depth, y0)), Vector((x0 * 1.04, 0.05, y0)), Vector((x1 * 1.04, 0.05, y1))]
        rim.f.append([b, b + 1, b + 2, b + 3])
        rim.uv.append([(1, 0.5), (0, 0.5), (0, 0.8), (1, 0.8)])
    return front + rim.place(A["plain"])


def vault(length, r, cells, rect, segs=10):
    """Barrel roof along X; the patch runs eave to ridge on both slopes."""
    g = Geo()
    for i in range(cells):
        x0, x1 = -length / 2 + length * i / cells, -length / 2 + length * (i + 1) / cells
        for j in range(segs * 2):
            a0, a1 = math.pi * j / (2 * segs), math.pi * (j + 1) / (2 * segs)
            t0, t1 = j / segs, (j + 1) / segs
            t0, t1 = (t0, t1) if j < segs else (2 - t0, 2 - t1)
            b = len(g.v)
            g.v += [Vector((x, -math.cos(a) * r, math.sin(a) * r)) for x, a in ((x0, a0), (x1, a0), (x1, a1), (x0, a1))]
            g.f.append([b, b + 1, b + 2, b + 3])
            g.uv.append([(0, t0), (1, t0), (1, t1), (0, t1)])
    ends = Geo()
    for sx in (-1, 1):
        ring = [Vector((sx * length / 2, -math.cos(math.pi * k / 10) * r, math.sin(math.pi * k / 10) * r)) for k in range(11)]
        ring = ring if sx > 0 else ring[::-1]
        ends = ends + Geo(ring, [list(range(11))], [[(0.5 + p.y / r / 2, p.z / r) for p in ring]])
    return g.place(rect) + ends.place(A["plain"])


K = kudu()
base = block(BASE, PIER, DEPTH, A["base"], u=(1, 0.9))
ZW = [1.58, 1.9, 2.6, 4.1, 5.6, 7.1, 8.55, 9.6, 10.2, 10.6]
wall = block([(-0.05, z) for z in ZW], PIER, DEPTH, A["wall"], u=(1, 0.9), cap=False)
pil = block([(0, z) for z in ZW], 0.46, 0.30, A["pil"], u=(1, 0.6), cap=False)
rail = block([(0, z) for z in ZW], 0.20, 0.16, A["rail"], cap=False)
CAPITAL = [(0.0, 0), (0.05, 0.05), (0.09, 0.10), (0.05, 0.14), (0.06, 0.20), (0.18, 0.30), (0.20, 0.34), (0.20, 0.46)]
capital = block(CAPITAL, 0.46, 0.30, A["pil"], u=(0.9, 0.6))
jamb = join([block([(0, 2.65 * k), (0, 2.65 * k + 1.3), (0, 2.65 * k + 2.65)], 0.42, 0.40, A["jamb"], cap=False) for k in range(4)])


def pier(s):
    cx = s * (OPEN + PIER / 2)
    zc = DEPTH / 2
    parts = [base.at(loc=(cx, zc, 0)), wall.at(loc=(cx, zc, 0))]
    for px in (-1.42, 1.42):
        parts += [pil.at(loc=(cx + px, -0.04, 0)), capital.at(loc=(cx + px, -0.06, OPEN_H - 0.46))]
    for px in (-1.06, 1.06):
        parts.append(rail.at(loc=(cx + px, 0.0, 0)))
    parts.append(jamb.at(loc=(s * (OPEN + 0.19), -0.10, 0)))
    return join(parts)


W = HALF * 2
beam = block(ENT, W, DEPTH, A["entab"], u=(8, 1.5), cap=False).at(loc=(0, DEPTH / 2, OPEN_H))
# Underside of the lintel, seen while walking through: three carved coffers.
ceiling = join([Geo([Vector((x + 1.6, 0, 0)), Vector((x - 1.6, 0, 0)), Vector((x - 1.6, DEPTH, 0)), Vector((x + 1.6, DEPTH, 0))], [[0, 1, 2, 3]], [[(1, 0), (0, 0), (0, 1), (1, 1)]]).place(A["soffit"]) for x in (-3.2, 0, 3.2)]).at(loc=(0, 0, OPEN_H - 0.004))
under = Geo([Vector((HALF, -0.05, 0)), Vector((-HALF, -0.05, 0)), Vector((-HALF, DEPTH, 0)), Vector((HALF, DEPTH, 0))], [[0, 1, 2, 3]], [[(1, 0), (0, 0), (0, 1), (1, 1)]]).place(A["plain"]).at(loc=(0, 0, OPEN_H))
eave = block(KAP, W, DEPTH, A["kapota"], u=(8, 2)).at(loc=(0, DEPTH / 2, OPEN_H + 1.05))
kudus = [K.at(loc=((k - 3.5) * UNIT, -0.60, OPEN_H + 1.33), rot=(-0.30, 0, 0), scale=0.78) for k in range(8)]

HARA = OPEN_H + 2.05
YH = 0.85 + 0.2
plinth = [box(W - 0.4, 0.28, DEPTH - 0.3, A["entab"], u=(8, 1.5)).at(loc=(0, DEPTH / 2, HARA)), box(W - 1.2, 0.62, DEPTH - 1.3, A["shrine"], u=(12, 1)).at(loc=(0, DEPTH / 2 + 0.2, HARA + 0.28))]
shrine_sq = block(SHR, 1.3, 1.3, A["shrine"])
DOME = [(0.52, 0), (0.62, 0.05), (0.66, 0.16), (0.64, 0.34), (0.54, 0.54), (0.38, 0.70), (0.20, 0.80), (0.10, 0.84), (0.10, 0.92), (0.15, 0.98), (0.08, 1.06), (0.0, 1.22)]
dome_ = join([p for p in spin(revolve([(r / math.cos(math.pi / 8), z) for r, z in DOME], -math.pi / 8, math.pi / 8, 1).place(A["dome"]), 8)])


def kuta(x):
    return join([shrine_sq.at(loc=(x, YH, HARA + 0.28)), dome_.at(loc=(x, YH, HARA + 1.54), scale=(1.12, 1.12, 0.95))] + [K.at(loc=(x, YH - 0.66, HARA + 1.50), scale=0.50)])


def shala(x, length):
    n = max(2, round(length / 1.0))
    return join([block(SHR, length, 1.2, A["shrine"], u=(n, 1)).at(loc=(x, YH, HARA + 0.28)), vault(length * 0.98, 0.56, n, A["barrel"], 6).at(loc=(x, YH, HARA + 1.54), scale=(1, 1, 1.18)), K.at(loc=(x, YH - 0.52, HARA + 1.42), scale=0.72)] + [K.at(loc=(x + e * length / 2 * 0.98, YH, HARA + 1.46), rot=(0, 0, e * math.pi / 2), scale=(1.1, 0.6, 0.72)) for e in (-1, 1)])


hara = plinth + [kuta(-7.3), kuta(7.3), shala(-3.95, 2.5), shala(3.95, 2.5), shala(0, 3.3)] + [K.at(loc=(x, YH - 0.45, HARA + 0.30), scale=0.85) for x in (-5.85, -2.2, 2.2, 5.85)]
gateway = join([pier(-1), pier(1), beam, ceiling, under, eave] + kudus + hara)

LEN, RAD = 12.4, 2.3
griva = block(GRI, LEN, 3.6, A["griva"], u=(7, 2))
big = vault(LEN, RAD, 7, A["vault"], 12).at(loc=(0, 0, 1.6))
ridge = box(LEN + 0.3, 0.30, 0.55, A["entab"], u=(6, 1)).at(loc=(0, 0, 1.6 + RAD - 0.10))
gables = [K.at(loc=(e * (LEN / 2 - 0.05), 0, 1.35), rot=(0, 0, e * math.pi / 2), scale=(4.6, 2.0, 3.05)) for e in (-1, 1)]
nasika = [K.at(loc=(0, -RAD + 0.05, 1.45), rot=(-0.10, 0, 0), scale=(2.3, 3.2, 2.1))] + [K.at(loc=(x, -RAD + 0.02, 1.55), rot=(-0.12, 0, 0), scale=(1.2, 1.8, 1.15)) for x in (-4.45, -2.65, 2.65, 4.45)]
crown = join([griva, big, ridge] + gables + nasika)

# ---------------------------------------------------------------- bake at a tenth scale, where the library's wear and grain are tuned
R.h *= 0.14  # and carved 1.4x deeper than drawn: it has to read from 14 m away
mat, rig = bake_material(R, [PLASTER], edge=0.004, ao_distance=0.045)
one = dict(cap=False, sides=(0,))
unit = [block(BASE, PIER, DEPTH, A["base"], **one), block([(0, z) for z in ZW], PIER, DEPTH, A["wall"], **one), block([(0, z) for z in ZW], 0.46, 0.30, A["pil"], **one), block([(0, z) for z in ZW], 0.20, 0.16, A["rail"], **one), block([(0, 0), (0, 2.65)], 0.42, 0.40, A["jamb"], **one), block(ENT, UNIT, DEPTH, A["entab"], sides=(0,)), block(KAP, UNIT, DEPTH, A["kapota"], sides=(0,)), K, block(SHR, 1.3, 1.3, A["shrine"], sides=(0,)), vault(1.0, 0.56, 1, A["barrel"], 6), dome_, vault(1.77, RAD, 1, A["vault"], 12), block(GRI, 1.77, 3.6, A["griva"], sides=(0,)), ceiling]
unit = join([p.at(loc=(k * 30, 0, 0)) for k, p in enumerate(unit)]).at(scale=0.1)
ob_u = to_object("unit", unit, mat, weld=1e-6)
images = bake(ob_u, rig, SIZE, "gateway")
bpy.data.objects.remove(ob_u)
skin = export_material("lime_stucco", images)
obs = [to_object("gateway", gateway, skin, color=vertex_ao(gateway, 2.6, ground=0)), to_object("crown", crown, skin, color=vertex_ao(crown, 2.0))]
check(obs, 16000)
export(obs, os.path.join(ROOT, "public/models/about/gateway.glb"), quality=72)
if args():
    obs[1].location = (0, 1.6, 15.2)
    preview(args(), (0, 0, 9), 26, 6, lens=38, size=(1000, 1100))
