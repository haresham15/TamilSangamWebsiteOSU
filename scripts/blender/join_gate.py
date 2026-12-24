"""Forged-iron campus gate and limestone pier for /join (public/models/join/gate.glb).

Same envelope as src/components/join/art/ironwork.ts and masonry.ts: `leaf` is hinge-local (x 0 at
the hinge, 3.3 at the meeting stile; the scene mirrors it for the right side), `overthrow` and
`pier` stand in their scene positions. The half lotus on each leaf closes into a whole one.
"""
import os
import sys
from functools import partial

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403

IRON = dict(color="#211e1d", soot="#0b0807", wear="#77706a", rough=0.44, metal=0.55, grain=0.05)
GILT = dict(color="#c8923a", soot="#2a1608", wear="#ffe0a0", rough=0.30, metal=1.0, grain=0.03)
BRONZE = dict(color="#7a5229", soot="#1b241c", wear="#dca662", rough=0.40, metal=1.0, grain=0.05)
STONE = dict(color="#c9b896", soot="#3b3024", wear="#efe3c8", rough=0.82, metal=0.0, grain=0.10)
A = dict(
    bar=(0.005, 0.005, 0.10, 0.995), rail=(0.11, 0.005, 0.25, 0.995), tube=(0.26, 0.005, 0.34, 0.995),
    spear=(0.35, 0.005, 0.50, 0.30), ball=(0.51, 0.005, 0.66, 0.30), collar=(0.35, 0.31, 0.50, 0.45), lock=(0.51, 0.31, 0.66, 0.45),
    rosette=(0.35, 0.46, 0.65, 0.76), plain=(0.35, 0.77, 0.65, 0.995), plate=(0.67, 0.005, 0.995, 0.24), petal=(0.67, 0.25, 0.80, 0.55), gold=(0.81, 0.25, 0.995, 0.55),
)
reset()
R = Relief(1024)
block = partial(block, plain=A["plain"])


def patch(rel, atlas, name, w, h, tag=0):
    s, U, V = rel.region(atlas[name])
    rel.tag[s] = tag
    return s, (U - 0.5) * w, V * h


rng = np.random.default_rng(4)


def hammered(X, Y, n, r0, r1, depth):
    """Overlapping flats left by the hammer."""
    H = np.zeros_like(X)
    for _ in range(n):
        x, y, r = rng.uniform(X.min(), X.max()), rng.uniform(Y.min(), Y.max()), rng.uniform(r0, r1)
        H = np.maximum(H, dome(np.hypot(X - x, (Y - y) * 0.8), r))
    return -depth * H


s, X, Y = patch(R, A, "bar", 0.13, 1.35)
R.h[s] = hammered(X, Y, 260, 0.02, 0.05, 0.0035)
s, X, Y = patch(R, A, "rail", 0.19, 1.35)
H = hammered(X, Y, 240, 0.02, 0.05, 0.003)
for k in range(4):
    H = np.maximum(H, 0.010 * dome(np.hypot(X, Y - (k + 0.5) * 1.35 / 4), 0.017))
R.h[s] = np.maximum(H, 0.004 * dome(np.abs(np.abs(X) - 0.075), 0.012))
s, X, Y = patch(R, A, "tube", 0.11, 1.35)
R.h[s] = hammered(X, Y, 200, 0.015, 0.03, 0.002)
s, U, V = R.region(A["spear"])
R.tag[s] = 1
x = np.abs(U * 2 - 1)
R.h[s] = 0.006 * np.exp(-((x / 0.12) ** 2)) + 0.003 * smooth(0.6, 0.8, x)
s, U, V = R.region(A["ball"])
R.tag[s] = 1
R.h[s] = 0.004 * np.abs(np.sin(U * 8 * math.pi)) * smooth(0.3, 0.5, V)
s, X, Y = patch(R, A, "collar", 0.05, 0.046, 1)
R.h[s] = 0.004 * np.maximum(band(Y, 0.010, 0.006), np.maximum(band(Y, 0.036, 0.006), band(Y, 0.023, 0.005)))
s, X, Y = patch(R, A, "lock", 0.24, 0.32, 2)
H = np.maximum(0.006 * frame(X, Y, 0, 0.16, 0.10, 0.14, 0.008), flower(X, Y, 0, 0.235, 0.05, 8, 0.008))
key = np.minimum(np.hypot(X, Y - 0.115) - 0.016, np.maximum(np.abs(X) - 0.007, np.abs(Y - 0.085) - 0.03))
H = np.maximum(H, 0.005 * (key < 0.012))
for px in (-0.085, 0.085):
    for py in (0.03, 0.29):
        H = np.maximum(H, 0.007 * dome(np.hypot(X - px, Y - py), 0.011))
R.h[s] = np.where(key < 0, -0.02, H)
s, X, Y = patch(R, A, "rosette", 0.24, 0.24, 1)
R.h[s] = np.maximum(flower(X, Y, 0, 0.12, 0.11, 8, 0.016), flower(X, Y, 0, 0.12, 0.05, 8, 0.024))
s, X, Y = patch(R, A, "plain", 0.5, 0.4)
R.h[s] = hammered(X, Y, 120, 0.02, 0.05, 0.002) * smooth(0, 0.03, np.minimum(0.25 - np.abs(X), np.minimum(Y, 0.4 - Y)))
# Dedication plate: border, lotus and two sprays. No lettering is invented.
s, X, Y = patch(R, A, "plate", 0.78, 0.50, 2)
H = np.maximum(0.008 * frame(X, Y, 0, 0.25, 0.35, 0.21, 0.012), 0.004 * beads(X, Y, 0.075, 0.03, 0.009) * (np.abs(X) < 0.32))
H = np.maximum(H, 0.004 * beads(X, Y, 0.425, 0.03, 0.009) * (np.abs(X) < 0.32))
H = np.maximum(H, flower(X, Y, 0, 0.25, 0.115, 12, 0.014))
for sg in (-1, 1):
    stem = catmull([(sg * 0.13, 0.20), (sg * 0.20, 0.23), (sg * 0.30, 0.31)], 14)
    H = np.maximum(H, 0.008 * stroke(X, Y, stem, 0.005))
    for k in (3, 6, 9, 12):
        px, py = stem[k]
        for up in (-1, 1):
            H = np.maximum(H, 0.010 * stroke(X, Y, [(px, py), (px + sg * 0.030, py + up * 0.042)], np.array([0.006, 0.012])))
for px in (-0.35, 0.35):
    for py in (0.04, 0.46):
        H = np.maximum(H, 0.010 * dome(np.hypot(X - px, Y - py), 0.013))
R.h[s] = H
s, U, V = R.region(A["petal"])
R.tag[s] = 1
x = np.abs(U * 2 - 1)
R.h[s] = 0.006 * (np.exp(-((x / 0.1) ** 2)) + smooth(0.6, 0.75, x) * (1 - smooth(0.9, 1, x)))
s, X, Y = patch(R, A, "gold", 0.1, 0.2, 1)
R.h[s] = 0.002 * np.abs(np.sin((X * 40 + Y * 30) * math.pi))

# ---------------------------------------------------------------- ironwork
LW, LH = 3.3, 4.4
BOT, DOG, LOCK, RING, TOP = 0.12, 0.5, 1.75, 2.05, 3.55
HX, MX, BAYS = 0.04, LW - 0.035, 10
BAY = (MX - HX) / BAYS


def crest(x):
    return 3.86 + 0.4 * math.sin(min(1, max(0, x / LW)) * math.pi / 2)


def vbar(x, z0, z1, w=0.03, d=None, rect="bar", y=0.0):
    """Upright square bar with eased arrises."""
    n = max(1, round((z1 - z0) / 1.35))
    pr = [(-0.004, z0), (0, z0 + 0.004)] + [(0, z0 + (z1 - z0) * k / n) for k in range(1, n)] + [(0, z1 - 0.004), (-0.004, z1)]
    return block(pr, w, d or w, A[rect]).at(loc=(x, y, 0))


def hbar(x0, x1, z, h, d, rect="rail"):
    return vbar(0, x0, x1, h, d, rect).at(rot=(0, math.pi / 2, 0)).at(loc=(0, 0, z))


def twisted(x, z0, z1, w=0.032, turns=2.5, n=22):
    g = Geo()
    c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for k in range(4):
        for j in range(n):
            q = []
            for m, jj in ((k, j), (k + 1, j), (k + 1, j + 1), (k, j + 1)):
                a = turns * TAU * jj / n
                px, py = c[m % 4]
                q.append(Vector(((px * math.cos(a) - py * math.sin(a)) * w / 2, (px * math.sin(a) + py * math.cos(a)) * w / 2, z0 + (z1 - z0) * jj / n)))
            b = len(g.v)
            g.v += q
            g.f.append([b, b + 1, b + 2, b + 3])
            g.uv.append([(0, j / n), (1, j / n), (1, (j + 1) / n), (0, (j + 1) / n)])
    return g.place(A["bar"]).at(loc=(x, 0, 0))


def swapuv(g):
    """tube() runs its U along the path; the bar patches run V along the length."""
    g.uv = [[(v, u) for u, v in c] for c in g.uv]
    return g


def rod(points, r, sides=6, rect="tube"):
    f = r if callable(r) else (lambda t: r)
    return swapuv(tube([(x, 0, z) for x, z in points], f, sides)).place(A[rect])


SPEAR = [(0.020, 0), (0.028, 0.012), (0.028, 0.028), (0.016, 0.042), (0.014, 0.055)]
spear_base = revolve(SPEAR, 0, TAU, 8).place(A["gold"])
blade = leaf(0.082, 0.205, 0.016, nu=4, nv=6).at(loc=(0, 0, 0.05)).place(A["spear"])
spear = spear_base + blade + blade.at(rot=(0, 0, math.pi / 2), scale=(0.62, 0.62, 1))
BALL = [(0.045, 0), (0.05, 0.02), (0.03, 0.045), (0.028, 0.06), (0.048, 0.085), (0.058, 0.115), (0.05, 0.15), (0.025, 0.172), (0.0, 0.18)]
ball = revolve(BALL, 0, TAU, 12).place(A["ball"])
collar = block([(-0.004, 0), (0.002, 0.006), (0.002, 0.040), (-0.004, 0.046)], 0.050, 0.050, A["collar"])
# Cut to the flower's own outline: eight lobes.
lobes = [(math.sin(k * TAU / 16) * r, math.cos(k * TAU / 16) * r) for k in range(16) for r in [0.46 if k % 2 == 0 else 0.36]][::-1]
ros = Geo([Vector((x * 0.115, 0, z * 0.115)) for x, z in lobes], [list(range(16))], [[(x + 0.5, z + 0.5) for x, z in lobes]]).place(A["rosette"])


def curl(cx, cz, r, turns, d, n=13):
    return [(cx + math.cos(math.pi + d * t * turns * TAU) * r * (1 - 0.74 * t), cz + math.sin(math.pi + d * t * turns * TAU) * r * (1 - 0.74 * t)) for t in (k / n for k in range(n + 1))]


def cscroll(h, way, bar_r=0.0115):
    r = min(h * 0.26, 0.085)
    zc = h / 2 - r
    pts = curl(r, zc, r, 1.05, -1)[::-1] + curl(r, -zc, r, 1.05, 1)
    eye0, eye1 = pts[0], pts[-1]
    g = rod([(way * x, z) for x, z in pts], lambda t: bar_r * (0.62 + 0.38 * min(1, 5 * min(t, 1 - t))), 5)
    for x, z in (eye0, eye1):
        g = g + sphere(0.0165, 6, 4).place(A["gold"]).at(loc=(way * x, 0, z))
    return g


def ring(cx, cz, r, br, a0=0, a1=TAU, n=18, rect="tube", sides=5):
    return rod([(cx + math.cos(a0 + (a1 - a0) * k / n) * r, cz + math.sin(a0 + (a1 - a0) * k / n) * r) for k in range(n + 1)], br, sides, rect)


P = [vbar(HX, 0, LH, 0.078, 0.064, "rail"), ball.at(loc=(HX, 0, LH), scale=1.2), vbar(MX, 0, crest(MX) + 0.08, 0.066, 0.058, "rail"), ball.at(loc=(MX, 0, crest(MX) + 0.08), scale=1.1)]
KN = [(0.05, 0), (0.058, 0.008), (0.058, 0.022), (0.048, 0.026), (0.048, 0.154), (0.058, 0.158), (0.058, 0.172), (0.05, 0.18)]
for z in (0.55, 3.75):
    P += [revolve([(0.0, 0)] + KN + [(0.0, 0.18)], 0, TAU, 10).place(A["plain"]).at(loc=(HX - 0.05, 0, z)), hbar(HX, HX + 0.62, z + 0.09, 0.052, 0.074)]
    P.append(blade.at(rot=(0, math.pi / 2, 0), scale=1.1).at(loc=(HX + 0.58, -0.012, z + 0.09)))
for z, h, d in ((BOT, 0.078, 0.052), (DOG, 0.05, 0.042), (LOCK, 0.075, 0.05), (RING, 0.05, 0.042), (TOP, 0.066, 0.052)):
    P.append(hbar(HX, MX, z, h, d))
P.append(rod([(HX + (MX - HX) * k / 16, crest(HX + (MX - HX) * k / 16)) for k in range(17)], 0.027, 8))
for k in range(1, BAYS):
    x, top = HX + k * BAY, crest(HX + k * BAY) + 0.05
    if k % 2:
        P += [vbar(x, BOT, DOG), twisted(x, DOG, LOCK), vbar(x, LOCK, top)]
        P += [collar.at(loc=(x, 0, z - 0.023)) for z in (DOG + 0.07, LOCK - 0.08, (DOG + LOCK) / 2)]
    else:
        P.append(vbar(x, BOT, top))
    P.append(spear.at(loc=(x, 0, top)))
mid = (LOCK + RING) / 2
for k in range(BAYS):
    x = HX + (k + 0.5) * BAY
    P.append(vbar(x, BOT, DOG, 0.02))
    P.append(ring(x, mid, (RING - LOCK - 0.06) / 2, 0.012))
    P += [ros.at(loc=(x, -0.010, mid)), ros.at(rot=(0, 0, math.pi)).at(loc=(x, 0.010, mid))]
    z0, z1 = TOP + 0.04, crest(x) - 0.03
    if z1 - z0 > 0.18:
        P += [cscroll(z1 - z0, 1).at(loc=(x + 0.010, 0, (z0 + z1) / 2)), cscroll(z1 - z0, -1).at(loc=(x - 0.010, 0, (z0 + z1) / 2)), collar.at(loc=(x, 0, (z0 + z1) / 2 - 0.023))]
MZ = (RING + TOP) / 2
P += [ring(MX, MZ, r, b, math.pi / 2, 1.5 * math.pi, 26, sides=6) for r, b in ((0.60, 0.020), (0.52, 0.011), (0.24, 0.012))]
big = leaf(0.115, 0.27, 0.020, curl=0.05, nu=4, nv=6).place(A["petal"])
for k in range(8):
    a = -(k + 0.5) * math.pi / 8  # fan over the hinge-side half
    P.append(big.at(loc=(0, -0.004, 0.245)).at(rot=(0, a, 0)).at(loc=(MX, 0, MZ)))
    P.append(sphere(0.017, 6, 4).place(A["gold"]).at(loc=(MX + -math.sin((k + 0.5) * math.pi / 8) * 0.56, 0, MZ + math.cos((k + 0.5) * math.pi / 8) * 0.56)))
    P.append(big.at(scale=0.62).at(loc=(0, -0.016, 0.045)).at(rot=(0, a, 0)).at(loc=(MX, 0, MZ)))
for k in range(1, BAYS):
    dx = MX - (HX + k * BAY)
    if 0.05 < dx < 0.6:
        P += [collar.at(loc=(MX - dx, 0, MZ + sg * math.sqrt(0.36 - dx * dx) - 0.023)) for sg in (-1, 1)]
leaf_g = join(P)
lock = block([(-0.006, 0), (0, 0.006), (0, 0.314), (-0.006, 0.32)], 0.24, 0.085, A["lock"]).at(loc=(MX - 0.13, 0, LOCK - 0.17))
handle = swapuv(tube(catmull([(MX - 0.20, -0.045, LOCK + 0.26), (MX - 0.20, -0.11, LOCK + 0.30), (MX - 0.20, -0.125, LOCK + 0.42), (MX - 0.20, -0.11, LOCK + 0.54), (MX - 0.20, -0.045, LOCK + 0.58)], 12), lambda t: 0.011 + 0.006 * math.sin(math.pi * t), 6)).place(A["gold"])
lock = lock + handle + vbar(MX - 0.07, 0.0, 0.9, 0.026, rect="tube", y=-0.045) + collar.at(loc=(MX - 0.07, -0.04, 0.8))

CY, OUT, INN, TZ, PZ, PWID, PH = 1.4, 5.2, 4.72, 5.15, 5.15, 4.8, 0.56
O = [hbar(-3.5, 3.5, TZ, 0.115, 0.092), hbar(-3.4, 3.4, TZ + 0.12, 0.045, 0.05)]


def arc(r, br, n=40):
    m = math.acos((TZ - 0.05 - CY) / r)
    O.append(rod([(math.sin(-m + 2 * m * k / n) * r, CY + math.cos(-m + 2 * m * k / n) * r) for k in range(n + 1)], br, 8))
    return m


arc(OUT, 0.052)
m = arc(INN, 0.032)
rr = (OUT - INN) / 2 - 0.045
for i in range(15):
    a = -m * 0.92 + m * 1.84 * (i + 0.5) / 15
    c = (math.sin(a) * (OUT + INN) / 2, CY + math.cos(a) * (OUT + INN) / 2)
    O.append(ring(*c, rr, 0.013, n=20))
    O += [ros.at(scale=1.9).at(rot=(0, a, 0)).at(loc=(c[0], -0.012, c[1])), ros.at(scale=1.9).at(rot=(0, a, math.pi)).at(loc=(c[0], 0.012, c[1]))]
for x in (-2.5, -2.05, -1.45, -1.0, 1.0, 1.45, 2.05, 2.5):
    z1, z0 = CY + math.sqrt(INN**2 - x * x), PZ + PH / 2 if abs(x) < PWID / 2 else TZ + 0.08
    if z1 - z0 > 0.1:
        O += [vbar(x, z0, z1, 0.026), collar.at(loc=(x, 0, (z0 + z1) / 2 - 0.023))]
z0, z1 = PZ + PH / 2 + 0.02, CY + INN - 0.03
O += [cscroll(z1 - z0, w, 0.014).at(loc=(w * 0.013, 0, (z0 + z1) / 2)) for w in (1, -1)] + [collar.at(loc=(0, 0, (z0 + z1) / 2 - 0.023), scale=(1.2, 1.2, 1))]
# Name board: gilt-framed, with a rosette at each end. The scene paints the inscription on it.
board = block([(-0.01, 0), (0, 0.01), (0, PH - 0.01), (-0.01, PH)], PWID, 0.06, A["plain"], u=(8, 1)).at(loc=(0, -0.08, PZ - PH / 2))
O.append(board)
for z in (PZ - PH / 2 + 0.03, PZ + PH / 2 - 0.03):
    O.append(vbar(0, -PWID / 2 + 0.02, PWID / 2 - 0.02, 0.022, 0.022, "gold").at(rot=(0, math.pi / 2, 0)).at(loc=(0, -0.115, z)))
for x in (-PWID / 2 + 0.03, PWID / 2 - 0.03):
    O.append(vbar(x, PZ - PH / 2 + 0.03, PZ + PH / 2 - 0.03, 0.022, 0.022, "gold", -0.115))
    O.append(ros.at(scale=2.1).at(loc=(x - math.copysign(0.17, x), -0.116, PZ)))
over = join(O)
plate = block([(-0.008, 0), (0, 0.008), (0, 0.492), (-0.008, 0.5)], 0.78, 0.035, A["plate"]).at(loc=(0, 0, -0.25))

# ---------------------------------------------------------------- limestone pier
B = dict(course=(0.005, 0.005, 0.60, 0.40), base=(0.005, 0.41, 0.60, 0.70), cap=(0.005, 0.71, 0.60, 0.995), finial=(0.62, 0.005, 0.995, 0.40), plain=(0.62, 0.42, 0.995, 0.80))
S = Relief(1024)
W, Z0, Z1, N = 1.1, 0.6, 4.78, 12
CHT = (Z1 - Z0) / N
s, X, Y = patch(S, B, "course", W, CHT * 2)
yy = Y % CHT
row = Y > CHT
joint = np.where(row, 0.11, -0.11)
edge = np.minimum(np.minimum(yy, CHT - yy), np.minimum(np.abs(X - joint), W / 2 - np.abs(X)))
pick = np.zeros_like(X)
for _ in range(5200):  # punch marks
    x, y, r = rng.uniform(X.min(), X.max()), rng.uniform(0, CHT * 2), rng.uniform(0.006, 0.014)
    d = np.abs(X[0] - x) < r
    e = np.abs(Y[:, 0] - y) < r
    if d.any() and e.any():
        ix = np.ix_(e, d)
        pick[ix] = np.maximum(pick[ix], dome(np.hypot(X[ix] - x, Y[ix] - y), r) * r)
draft = smooth(0.040, 0.052, edge)
comb = 0.0012 * np.sin(np.where(np.minimum(yy, CHT - yy) < 0.045, X, Y) * 620)
S.h[s] = np.where(edge < 0.006, -0.022, 0.0) - 0.010 * (1 - smooth(0.006, 0.020, edge)) + draft * (0.012 - 0.55 * pick) + (1 - draft) * smooth(0.02, 0.026, edge) * comb
PB = [(0.14, 0), (0.14, 0.40), (0.125, 0.44), (0.085, 0.45), (0.105, 0.475), (0.085, 0.52), (0.05, 0.535), (0.03, 0.58), (0.0, 0.60)]
s, U, V = S.region(B["base"])
Z, X = np.interp(V, arc_v(PB), [p[1] for p in PB]), (U - 0.5) * 1.3
H = 0.010 * smooth(0.035, 0.045, np.minimum(np.minimum(Z, 0.40 - Z), 0.62 - np.abs(X)))
S.h[s] = np.where(Z < 0.4, H, 0.006 * beads(X, Z, 0.49, 0.05, 0.016))
PC = [(0.0, 4.78), (0.03, 4.80), (0.03, 4.85), (0.085, 4.86), (0.085, 4.95), (0.12, 4.99), (0.16, 5.02), (0.16, 5.12), (0.13, 5.145), (0.12, 5.20), (0.01, 5.23), (0.01, 5.37), (-0.02, 5.39)]
s, U, V = S.region(B["cap"])
Z, X = np.interp(V, arc_v(PC), [p[1] for p in PC]), (U - 0.5) * 1.35
H = 0.016 * petals(X, Z, 4.862, 4.945, 0.0845, down=True)
H = np.maximum(H, 0.008 * beads(X, Z, 4.825, 0.045, 0.014))
S.h[s] = np.maximum(H, 0.010 * (np.abs((X / 0.12) % 1 - 0.5) < 0.3) * (np.abs(Z - 5.07) < 0.032))
FIN = [(0.25, 5.38), (0.25, 5.44), (0.21, 5.45), (0.21, 5.485), (0.14, 5.51), (0.095, 5.55), (0.10, 5.58), (0.17, 5.63), (0.215, 5.705), (0.20, 5.79), (0.13, 5.865), (0.05, 5.885), (0.0, 5.89)]
FIN = FIN[:4] + catmull(FIN[4:], 18)
s, U, V = S.region(B["finial"])
Z = np.interp(V, arc_v(FIN), [p[1] for p in FIN])
S.h[s] = 0.010 * np.abs(np.sin(U * 12 * math.pi)) ** 0.7 * smooth(5.60, 5.66, Z) * (1 - smooth(5.80, 5.87, Z))
sblock = partial(block, plain=B["plain"])
course = [sblock([(0, Z0 + CHT * 2 * k), (0, Z0 + CHT * 2 * k + CHT), (0, Z0 + CHT * 2 * (k + 1))], W, W, B["course"], cap=False) for k in range(N // 2)]
base_ = sblock(PB, W, W, B["base"])
cap_ = sblock(PC, W, W, B["cap"])
fin = revolve(FIN, 0, TAU, 24).place(B["finial"])
pier = join(course + [base_, cap_, fin])

# ---------------------------------------------------------------- bake
flat = lambda k, g: g.at(loc=(k * 9, 0, 0))  # noqa: E731
one = dict(sides=(0,), cap=False)
unit = [block([(0, 0), (0, 1.35)], 0.13, 0.13, A["bar"], **one), block([(0, 0), (0, 1.35)], 0.19, 0.19, A["rail"], **one), rod([(0, 0), (0, 0.6), (0, 1.35)], 0.018, 8), blade, big, ball, collar, ros, spear_base, block([(0, 0), (0, 0.32)], 0.24, 0.1, A["lock"], **one), block([(0, 0), (0, 0.5)], 0.78, 0.1, A["plate"], **one), block([(0, 0), (0, 0.4)], 0.5, 0.1, A["plain"], **one)]
R.h *= 0.6
mat, rig = bake_material(R, [IRON, GILT, BRONZE], edge=0.003, ao_distance=0.04)
ob = to_object("unit", join([flat(k, g) for k, g in enumerate(unit)]).at(scale=0.6), mat, weld=1e-6)
iron = export_material("forged_iron", bake(ob, rig, 1024, "iron"))
bpy.data.objects.remove(ob)
S.h *= 0.4
mat, rig = bake_material(S, [STONE], edge=0.004, ao_distance=0.04)
unit = [sblock([(0, 0), (0, CHT * 2)], W, W, B["course"], **one), sblock(PB, W, W, B["base"], **one), sblock(PC, W, W, B["cap"], **one), fin, Geo([Vector((-0.5, 0, 0)), Vector((0.5, 0, 0)), Vector((0.5, 0, 1)), Vector((-0.5, 0, 1))], [[0, 1, 2, 3]], [[(0, 0), (1, 0), (1, 1), (0, 1)]]).place(B["plain"])]
ob = to_object("unit", join([flat(k, g) for k, g in enumerate(unit)]).at(scale=0.4), mat, weld=1e-6)
lime = export_material("limestone", bake(ob, rig, 1024, "stone"))
bpy.data.objects.remove(ob)
obs = [to_object("leaf", leaf_g, iron), to_object("lock", lock, iron), to_object("overthrow", over, iron), to_object("plate", plate, iron), to_object("pier", pier, lime, color=vertex_ao(pier, 0.7, ground=0))]
check(obs, 40000)
export(obs, os.path.join(ROOT, "public/models/join/gate.glb"), quality=76)
if args():
    obs[0].location = obs[1].location = (-3.3, 0, 0.1)
    obs[3].location = (-3.85, -0.57, 2.35)
    obs[4].location = (-3.85, 0, 0)
    preview(args(), (-1.7, 0, 3.0), 10.5, 3.2, lens=52, size=(1000, 1100))
