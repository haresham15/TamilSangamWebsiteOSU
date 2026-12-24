"""Karanda makuta (tiered Chola crown), lotus pedestal and stone dais for the /board hero.

Same parts and proportions as the scene's original procedural crown: jewelled diadem, stacked
karanda tiers with flame-leaf rings, kirtimukha crest, makara scrolls, sirascakra wheel, kalasam
finial. Output: public/models/board/crown.glb with meshes crown, pedestal, gems, pearls.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403

SIZE = 1024
FLOOR = -0.65 / 0.88  # scene floor in crown units (group at y 0.65, scale 0.88)
WEDGES = 8
GOLD, BRONZE, STONE = 0, 1, 2
TONES = [
    dict(color="#e0a848", soot="#2a1408", wear="#ffe0a0", rough=0.30, metal=1.0, grain=0.010),
    dict(color="#a8763c", soot="#160c06", wear="#ecc27c", rough=0.40, metal=1.0, grain=0.018),
    dict(color="#6b5140", soot="#120b07", wear="#a88d74", rough=0.74, metal=0.0, grain=0.10),
]
ATLAS = dict(
    body=(0.005, 0.005, 0.45, 0.995), leaf=(0.465, 0.005, 0.62, 0.30), crest=(0.465, 0.315, 0.73, 0.755),
    petal=(0.635, 0.005, 0.80, 0.30), base=(0.745, 0.315, 0.995, 0.62), dais=(0.745, 0.635, 0.995, 0.995),
    tube=(0.465, 0.77, 0.73, 0.86), wheel=(0.465, 0.875, 0.73, 0.995), bezel=(0.815, 0.005, 0.995, 0.14), spoke=(0.815, 0.155, 0.995, 0.30),
)

reset()
relief = Relief(SIZE)


def tier(z0, z1, r_in, bulge, r_out, n=9):
    """One karanda: springs from a tight neck, swells, and turns in under a rolled lip."""
    pts = [(r_in, z0)]
    h = z1 - z0
    for k in range(1, n):
        t = k / n
        swell = math.sin(math.pi * t**0.8) ** 0.7
        pts.append(((r_in * (1 - t) + r_out * t) * (1 - swell) + bulge * swell, z0 + h * 0.8 * t))
    pts += [(r_out, z0 + h * 0.80), (r_out + 0.022, z0 + h * 0.835), (r_out + 0.029, z0 + h * 0.875), (r_out + 0.022, z0 + h * 0.915), (r_out, z0 + h * 0.95)]
    return pts


BAND = [(0.44, -0.112), (0.51, -0.108), (0.54, -0.098), (0.549, -0.082), (0.54, -0.066), (0.523, -0.060), (0.523, 0.060), (0.54, 0.066), (0.549, 0.082), (0.54, 0.098), (0.50, 0.106)]
SPANS = [(0.112, 0.318), (0.318, 0.512), (0.512, 0.684), (0.684, 0.828), (0.828, 0.940)]
RADII = [(0.425, 0.478, 0.372), (0.345, 0.396, 0.298), (0.272, 0.322, 0.232), (0.208, 0.252, 0.170), (0.150, 0.186, 0.118)]
TIERS = [tier(z0, z1, *r) for (z0, z1), r in zip(SPANS, RADII)]
FINIAL = [(0.12, 0.79), (0.158, 0.803), (0.168, 0.816), (0.15, 0.828), (0.09, 0.842), (0.072, 0.852), (0.098, 0.872), (0.117, 0.9), (0.112, 0.93), (0.082, 0.955), (0.046, 0.97), (0.042, 0.98), (0.06, 0.993), (0.044, 1.007), (0.032, 1.02), (0.052, 1.05), (0.059, 1.08), (0.049, 1.115), (0.026, 1.15), (0.0001, 1.18)]
FINIAL = [(r, z + 0.150) for r, z in FINIAL]
PROFILE = BAND + [p for t in TIERS for p in t] + FINIAL
VS = arc_v(PROFILE)


def v_of(z):
    return float(np.interp(z, [p[1] for p in PROFILE], VS))


# ---------------------------------------------------------------- relief
s, U, V = relief.region(ATLAS["body"])
relief.tag[s] = GOLD
H = np.zeros_like(U)
Z = np.interp(V, VS, [p[1] for p in PROFILE])
Rr = np.interp(V, VS, [p[0] for p in PROFILE])
arc = Rr * TAU / WEDGES  # wedge width in metres at this height


def cell(n, offset=0.0):
    """Metres from the centre of the nearest of n repeats across the wedge."""
    c = (U * n + offset) % 1.0 - 0.5
    return c * arc / n


# Diadem: scrolling vine between the stones, beaded borders.
y = Z
for hand in (-1, 1):
    x = (U - 0.5) * arc
    for cx, a0 in ((0.108, 0.4), (0.168, 3.4)):
        sp = spiral(hand * cx, 0.0 + (0.012 if cx > 0.15 else -0.008), 0.034, 1.35, a0 if hand > 0 else math.pi - a0, hand)
        H = np.maximum(H, 0.0075 * stroke(x, y, sp, np.linspace(0.0075, 0.004, len(sp))))
    for zz in (-0.04, 0.04):
        H = np.maximum(H, 0.005 * dome(np.hypot(x - hand * 0.075, y - zz), 0.0085))
for zz, n in ((-0.052, 20), (0.052, 20)):
    H = np.maximum(H, 0.0065 * dome(np.hypot(cell(n), y - zz), 0.0072))

# Karandas: overlapping repoussé lotus petals with midribs, a beaded girdle, reeded lip.
for (z0, z1), n in zip(SPANS, (4, 4, 3, 3, 2)):
    h = z1 - z0
    t = (Z - z0) / h
    on = smooth(0.0, 0.03, t) * (1 - smooth(0.77, 0.80, t))
    for off, lift, top in ((0.5, 0.0045, 0.76), (0.0, 0.0085, 0.62)):
        c = cell(n, off)
        half = arc / n * 0.5 * np.sqrt(np.clip(1 - (np.clip((t - 0.06) / (top - 0.06), 0, 1)) ** 2.6, 0, 1))
        d = half - np.abs(c)
        petal = smooth(0, 0.007, d)
        rim = petal * (1 - smooth(0.006, 0.013, d))
        H = np.where((petal > 0.02) & (on > 0), on * (lift * petal + 0.0045 * rim + 0.004 * dome(np.abs(c), 0.004) * smooth(0.012, 0.03, d)), H)
    H = np.maximum(H, 0.006 * dome(np.hypot(cell(n * 4), Z - (z0 + 0.795 * h)), 0.0068))
    lip = (t > 0.835) & (t < 0.93)
    H = np.where(lip, 0.0025 * np.sin(TAU * U * n * 7), H)
kal = (Z > 1.01) & (Z < 1.11)
H = np.where(kal, 0.004 * np.abs(np.sin(math.pi * U * 2)) ** 0.5, H)
relief.h[s] = H

# Flame leaf: raised border, midrib, side veins.
def paint_leaf(rect, tag, depth):
    s, U, V = relief.region(rect)
    relief.tag[s] = tag
    x = np.abs(U * 2 - 1)
    border = smooth(0.70, 0.78, x) * (1 - smooth(0.92, 1.0, x))
    rib = np.exp(-((x / 0.075) ** 2)) * (1 - V * 0.6)
    inner = smooth(0.40, 0.46, x + V * 0.25) * (1 - smooth(0.54, 0.60, x + V * 0.25))  # nested flame line
    relief.h[s] = depth * (border + rib + 0.55 * inner)


paint_leaf(ATLAS["leaf"], GOLD, 0.0035)
paint_leaf(ATLAS["petal"], BRONZE, 0.0055)

# Kirtimukha crest: flame fringe, brow scrolls, eyes, stone setting.
s, U, V = relief.region(ATLAS["crest"])
relief.tag[s] = GOLD
x, yy = (U * 2 - 1), V
ax = np.abs(x)
fringe = smooth(0.66, 0.74, ax + 0.10 * np.abs(np.sin(V * 11 * math.pi))) * (1 - smooth(0.93, 1.0, ax))
C = 0.006 * fringe
X, Y = x * 0.5, yy * 1.25
for hand in (-1, 1):
    brow = spiral(hand * 0.17, 0.74, 0.12, 1.3, -0.6 if hand > 0 else math.pi + 0.6, hand)
    C = np.maximum(C, 0.010 * stroke(X, Y, brow, np.linspace(0.028, 0.012, len(brow))))
    C = np.maximum(C, 0.011 * dome(np.hypot(X - hand * 0.13, Y - 0.56), 0.040))
    whisk = spiral(hand * 0.19, 0.24, 0.10, 1.2, 1.2 if hand > 0 else math.pi - 1.2, -hand)
    C = np.maximum(C, 0.008 * stroke(X, Y, whisk, np.linspace(0.024, 0.010, len(whisk))))
for k in range(16):
    a = TAU * k / 16
    C = np.maximum(C, 0.007 * dome(np.hypot(X - 0.105 * math.cos(a), Y - 0.40 - 0.105 * math.sin(a)), 0.016))
C = np.maximum(C, 0.008 * stroke(X, Y, [(0, 0.80), (0, 1.12)], 0.022))
relief.h[s] = C

for key, tag in (("base", BRONZE), ("tube", GOLD), ("wheel", GOLD), ("bezel", GOLD), ("spoke", GOLD)):
    s, U, V = relief.region(ATLAS[key])
    relief.tag[s] = tag
    if key == "tube":
        relief.h[s] = 0.003 * np.abs(np.sin(U * 34 * math.pi)) ** 0.6 * smooth(0.05, 0.2, U)
    elif key == "wheel":
        relief.h[s] = 0.004 * dome(np.abs((U * 5) % 1 - 0.5), 0.42)
    elif key == "base":
        relief.h[s] = 0.004 * dome(np.hypot(((U * 9) % 1 - 0.5), (V - 0.42) * 14), 0.45)

# Dais riser: framed panel with a running lotus scroll, cut into granite.
s, U, V = relief.region(ATLAS["dais"])
relief.tag[s] = STONE
X = U * 0.76
D = np.zeros_like(U)
DAIS = [(1.02, FLOOR), (1.02, FLOOR + 0.06), (1.0, FLOOR + 0.075), (0.92, FLOOR + 0.085), (0.90, FLOOR + 0.10), (0.90, FLOOR + 0.235), (0.92, FLOOR + 0.25), (0.96, FLOOR + 0.26), (0.965, FLOOR + 0.295), (0.93, FLOOR + 0.31), (0.80, -0.415), (0.10, -0.415)]
dv = arc_v(DAIS)
L = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(DAIS, DAIS[1:]))
Y = V * L
yc = (dv[4] + dv[5]) / 2 * L
wave = [(0.05 + 0.66 * k / 60, yc + 0.026 * math.sin(TAU * 2.5 * k / 60)) for k in range(61)]
D = np.maximum(D, 0.010 * stroke(X, Y, wave, 0.007))
for k in range(5):
    cx = 0.05 + 0.66 * (k + 0.5) / 5
    up = 1 if k % 2 else -1
    for j in range(6):
        a = TAU * j / 6
        D = np.maximum(D, 0.012 * stroke(X, Y, [(cx + 0.008 * math.cos(a), yc + up * 0.018 + 0.008 * math.sin(a)), (cx + 0.026 * math.cos(a), yc + up * 0.018 + 0.026 * math.sin(a))], 0.008))
frame = (np.abs(np.abs(Y - yc) - 0.058) < 0.005)
D = np.where(frame, 0.008, D)
relief.h[s] = D
log("relief painted")


# ---------------------------------------------------------------- parts
def ring(part, count, radius, z, lean, offset=0.0, scale=1.0):
    out = []
    for i in range(count):
        a = (i + offset) / count * TAU
        out.append(part.at(rot=(lean, 0, 0), scale=scale).at(loc=(math.sin(a) * radius, -math.cos(a) * radius, z), rot=(0, 0, a)))
    return out


half = math.pi / WEDGES
wedge = revolve(PROFILE, -half, half, 8).place(ATLAS["body"])
flame = leaf(0.088, 0.165, 0.018, curl=0.30, tip=1.25, nu=4, nv=8).place(ATLAS["leaf"])
crest = leaf(0.27, 0.50, 0.034, curl=0.10, tip=0.85, nu=8, nv=12).place(ATLAS["crest"])
bezel = revolve([(0.030, -0.012), (0.043, -0.008), (0.045, 0.004), (0.040, 0.011), (0.034, 0.010), (0.031, 0.003)], 0, TAU, 12).place(ATLAS["bezel"])

# Gem seats: (position, yaw, pitch, scale, ruby)
gems = []
for i in range(12):
    a = (i + 0.5) / 12 * TAU
    gems.append(((0.527, 0.0), a, 0.0, 1.0, i % 2 == 0))
for i in range(8):
    gems.append(((0.479, 0.196), i / 8 * TAU, 0.08, 0.72, i % 2 == 1))
for i in range(6):
    gems.append(((0.398, 0.394), (i + 0.5) / 6 * TAU, 0.10, 0.62, i % 2 == 0))


def seat(part, g):
    (r, z), a, pitch, scale, _ = g
    m = part.at(rot=(math.pi / 2 - pitch, 0, 0), scale=scale)  # +Z of the part faces -Y (outward)
    return m.at(loc=(math.sin(a) * r, -math.cos(a) * r, z), rot=(0, 0, a))


body = [wedge.at(rot=(0, 0, k * TAU / WEDGES)) for k in range(1, WEDGES)]
flames = [f for (z0, z1), rad, n, k in zip(SPANS, RADII, (16, 14, 12, 10, 8), range(5)) for f in ring(flame, n, rad[2] + 0.022, z0 + 0.86 * (z1 - z0), 0.26 - 0.02 * k, 0.5 * (k % 2), 1.0 - 0.1 * k)]
crest0 = crest.at(loc=(0, -0.545, 0.045), rot=(-0.16, 0, 0))
wings = [crest.at(scale=(d * 0.56, 0.7, 0.58)).at(loc=(d * 0.155, -0.525, 0.05), rot=(-0.14, d * 0.42, d * 0.28)) for d in (-1, 1)]
crest_gem = ((0.0, -0.592, 0.205), 0.0, -0.02, 1.45, True)
back_gem = ((0.0, 0.52, 0.56), math.pi, 0.0, 1.2, True)


def seat3(part, g):
    loc, a, pitch, scale, _ = g
    return part.at(rot=(math.pi / 2 - pitch, 0, 0), scale=scale).at(loc=loc, rot=(0, 0, a))


bezels = [seat(bezel, g) for g in gems] + [seat3(bezel, crest_gem), seat3(bezel, back_gem)]

# Makara scrolls: a neck rising from the temple into a tight curl, with a hanging drop.
makara = []
for d in (-1, 1):
    path = catmull([(d * 0.50, -0.10, 0.02), (d * 0.60, -0.08, 0.05), (d * 0.665, -0.03, 0.14), (d * 0.655, 0.0, 0.245), (d * 0.59, 0.0, 0.29), (d * 0.545, -0.01, 0.245), (d * 0.565, -0.02, 0.20), (d * 0.60, -0.02, 0.21)], 26)
    makara.append(tube(path, lambda t: 0.026 * (1 - t) ** 0.55 + 0.005, 8).place(ATLAS["tube"]))
    makara.append(flame.at(scale=(0.8, 0.8, 0.95)).at(loc=(d * 0.655, -0.02, 0.17), rot=(0, d * 1.05, 0)))
    makara.append(flame.at(scale=(0.7, 0.7, 0.8)).at(loc=(d * 0.625, -0.02, 0.265), rot=(0, d * 0.45, 0)))
    drop = revolve([(0.0001, -0.10), (0.018, -0.085), (0.025, -0.062), (0.016, -0.035), (0.006, -0.012), (0.008, 0.0), (0.0001, 0.008)], 0, TAU, 10).place(ATLAS["bezel"])
    makara.append(drop.at(loc=(d * 0.60, -0.08, 0.035)))


# Sirascakra wheel behind the crown.
def torus(R, r, seg, sides):
    return grid(seg, sides, lambda u, v: ((R + r * math.cos(TAU * v)) * math.cos(TAU * u), r * math.sin(TAU * v), (R + r * math.cos(TAU * v)) * math.sin(TAU * u)), flip=True)


wheel = [torus(0.30, 0.022, 48, 6).place(ATLAS["wheel"]), torus(0.17, 0.012, 32, 5).place(ATLAS["wheel"])]
hub = revolve([(0.10, -0.02), (0.105, 0.0), (0.09, 0.016), (0.05, 0.028), (0.0001, 0.032)], 0, TAU, 16).place(ATLAS["bezel"])
wheel += [hub.at(rot=(math.pi / 2, 0, 0)), hub.at(rot=(-math.pi / 2, 0, 0))]
spoke = tube([(0, 0, 0.08), (0, 0, 0.15), (0, 0, 0.22), (0, 0, 0.30)], lambda t: 0.009 + 0.012 * math.sin(math.pi * t), 6).place(ATLAS["spoke"])
wheel += [spoke.at(rot=(0, k * TAU / 12, 0)) for k in range(12)]
for k in range(20):
    a = k / 20 * TAU
    if abs(math.cos(a) + 1) > 0.10:
        wheel.append(flame.at(scale=0.78).at(loc=(math.sin(a) * 0.312, 0, math.cos(a) * 0.312), rot=(0, a, 0)))
wheel = [w.at(loc=(0, 0.47, 0.56), rot=(-0.20, 0, 0)) for w in wheel]
strut = tube([(0, 0.30, 0.46), (0, 0.38, 0.51), (0, 0.46, 0.55)], lambda t: 0.03, 6).place(ATLAS["spoke"])

# Pedestal: turned base, double lotus; octagonal dais.
BASE = [(0.10, -0.415), (0.70, -0.415), (0.752, -0.402), (0.765, -0.378), (0.742, -0.358), (0.69, -0.35), (0.655, -0.332), (0.63, -0.302), (0.645, -0.288), (0.60, -0.274), (0.40, -0.262), (0.36, -0.20), (0.44, -0.135), (0.50, -0.112)]
base_w = revolve(BASE, -half, half, 8).place(ATLAS["base"])
lotus = leaf(0.215, 0.27, 0.034, curl=0.36, nu=6, nv=9).place(ATLAS["petal"])
petals = ring(lotus, 16, 0.555, -0.295, 0.62) + ring(lotus, 16, 0.455, -0.28, 0.30, 0.5, 0.94)
dais_w = revolve([(r / math.cos(math.pi / 8), z) for r, z in DAIS], -half, half, 1).place(ATLAS["dais"])

unit = join([wedge, flames[0], crest0, bezels[0], makara[0], wheel[0], wheel[4], base_w, petals[0], dais_w])
crown = join([wedge] + body + flames + [crest0] + wings + bezels + makara + wheel + [strut])
pedestal = join([base_w.at(rot=(0, 0, k * TAU / 8)) for k in range(8)] + petals + [dais_w.at(rot=(0, 0, k * TAU / 8)) for k in range(8)])

mat, rig = bake_material(relief, TONES, edge=0.007, ao_distance=0.14)
plain = flat_material("occluder")
ob_crown = to_object("crown", crown, plain)
ob_ped = to_object("pedestal", pedestal, plain)
ob_unit = to_object("unit", unit, mat)
# Pull the target a hair outward so it does not self-shadow against its own occluder copy.
for v in ob_unit.data.vertices:
    v.co += v.normal * 0.0008
images = bake(ob_unit, rig, SIZE, "crown")
bpy.data.objects.remove(ob_unit)
final = export_material("board_crown", images)
for o in (ob_crown, ob_ped):
    o.data.materials[0] = final

# Stones: step-cut, flat-shaded, coloured per vertex. One draw.
cut = revolve([(0.031, 0.0), (0.030, 0.008), (0.021, 0.019), (0.0001, 0.021)], 0, TAU, 8)
stones, colors = [], []
RUBY, EMERALD = (0.42, 0.008, 0.028), (0.008, 0.20, 0.085)
for g, fn in [(g, seat) for g in gems] + [(crest_gem, seat3), (back_gem, seat3)]:
    p = fn(cut, g)
    stones.append(p)
    colors += [RUBY if g[4] else EMERALD] * len(p.v)
ob_gems = to_object("gems", join(stones), flat_material("board_gem"), smooth_angle=1, weld=0, color=colors)

pearl, pearls = sphere(0.0165, 8, 6), []
for z in (-0.082, 0.082):
    pearls += [pearl.at(loc=(math.sin(a) * 0.560, -math.cos(a) * 0.560, z)) for a in (k / 48 * TAU for k in range(48))]
for d in (-1, 1):
    for swag, dip in ((0, 0.075), (1, 0.06)):
        for k in range(9):
            t = k / 8
            a = d * (0.10 + swag * 0.55 + t * 0.55)
            pearls.append(pearl.at(loc=(math.sin(a) * 0.572, -math.cos(a) * 0.572, -0.10 - math.sin(t * math.pi) * dip), scale=0.9))
ob_pearls = to_object("pearls", join(pearls), flat_material("board_pearl"), smooth_angle=180)

obs = [ob_crown, ob_ped, ob_gems, ob_pearls]
check(obs, 60000)
export(obs, os.path.join(ROOT, "public/models/board/crown.glb"))
shot = args()
if shot:
    for o, c, r in ((ob_gems, None, 0.08), (ob_pearls, (0.9, 0.84, 0.74), 0.25)):
        p = next(n for n in o.data.materials[0].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        p.inputs["Roughness"].default_value = r
        if c:
            p.inputs["Base Color"].default_value = (*c, 1)
        else:
            a = o.data.materials[0].node_tree.nodes.new("ShaderNodeVertexColor")
            o.data.materials[0].node_tree.links.new(a.outputs[0], p.inputs["Base Color"])
    preview(shot, (0, 0, 0.30), 4.0, 0.95, lens=62)
