"""Cast-brass அ for the home hero (public/models/home/letter.glb).
The outline is read from the site's own font file, so the letterform is exactly the one the
page has always used. Built at a font size of 1 with the scene's bevel: the scene scales it.
Front faces -Y here; origin at the centre of the bounding box, as drei's <Center> had it."""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403
from mathutils.geometry import tessellate_polygon

SIZE = 1024
BRASS = dict(color="#a8803f", soot="#1d1006", wear="#ffe3a4", rough=0.34, metal=1.0, grain=0.05)
FIELD = dict(color="#7d5a2a", soot="#170c04", wear="#e9c27c", rough=0.52, metal=1.0, grain=0.10)
# The same proportions the scene used at font size 1.85.
K = 1 / 1.85
DEPTH, BEVEL_T, BEVEL_S = 0.105 * K, 0.029 * K, 0.016 * K
A = dict(face=(0.004, 0.204, 0.996, 0.996), side=(0.004, 0.016, 0.996, 0.186))
reset()
font = json.load(open(os.path.join(ROOT, "public/fonts/mukta-malar-tamil.json"), encoding="utf-8"))
tok = font["glyphs"]["அ"]["o"].split()
em = 1 / font["resolution"]
contours, i = [], 0
CURVE = 10
while i < len(tok):
    c = tok[i]
    if c == "m":
        contours.append([])
        n = 2
    elif c == "l":
        n = 2
    elif c == "q":
        n = 4
    elif c == "b":
        n = 6
    else:
        i += 1
        continue
    v = [float(x) * em for x in tok[i + 1 : i + 1 + n]]
    i += 1 + n
    path = contours[-1]
    if n == 2:
        path.append((v[0], v[1]))
        continue
    p0, p1 = path[-1], (v[0], v[1])
    for k in range(1, CURVE + 1):
        t, s = k / CURVE, 1 - k / CURVE
        if n == 4:
            path.append(tuple(s * s * p0[a] + 2 * s * t * v[2 + a] + t * t * p1[a] for a in (0, 1)))
        else:
            path.append(tuple(s**3 * p0[a] + 3 * s * s * t * v[2 + a] + 3 * s * t * t * v[4 + a] + t**3 * p1[a] for a in (0, 1)))


def clean(path):
    out = []
    for p in path:
        if not out or math.dist(p, out[-1]) > 1e-5:
            out.append(p)
    if math.dist(out[0], out[-1]) < 1e-5:
        out.pop()
    return out


def area(p):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) / 2


contours = [clean(c) for c in contours]
contours.sort(key=lambda c: -abs(area(c)))
outer = 1 if area(contours[0]) > 0 else -1
P = np.array([p for c in contours for p in c])
cx, cy = (P.min(0) + P.max(0)) / 2
log("contours", [len(c) for c in contours], "size", P.max(0) - P.min(0))


def offset(path, d):
    """Move a closed outline outward from the metal by d, mitred."""
    n = len(path)
    out = []
    for k in range(n):
        a, b, c = path[k - 1], path[k], path[(k + 1) % n]
        e0 = Vector((b[0] - a[0], b[1] - a[1])).normalized()
        e1 = Vector((c[0] - b[0], c[1] - b[1])).normalized()
        n0, n1 = Vector((e0.y, -e0.x)) * outer, Vector((e1.y, -e1.x)) * outer
        m = (n0 + n1).normalized()
        k_ = d / max(0.45, m.dot(n0))
        out.append((b[0] + m.x * k_, b[1] + m.y * k_))
    return out


# Section of the wall, front to back: (offset outward, depth from the front face).
CH = 4
bevel = [(BEVEL_S * math.sin(k / CH * math.pi / 2), BEVEL_T * (1 - math.cos(k / CH * math.pi / 2))) for k in range(CH + 1)]
total = DEPTH + 2 * BEVEL_T
S = 1 / 1.07  # atlas metres to UV: the letter spans the face rectangle


def face_uv(x, y):
    return ((x - cx) * S + 0.5, ((y - cy) * S / 0.8 + 0.5))


g = Geo()
face_rect, side_rect = A["face"], A["side"]


def put(rect, uv):
    return (rect[0] + uv[0] * (rect[2] - rect[0]), rect[1] + uv[1] * (rect[3] - rect[1]))


rings_front = []
for path in contours:
    n = len(path)
    rings = [[(*p, d) for p in offset(path, o)] for o, d in bevel]
    rings.append([(x, y, total) for x, y, _ in rings[-1]])
    base = len(g.v)
    for ring in rings:
        g.v += [Vector((x - cx, d - total / 2, y - cy)) for x, y, d in ring]
    rings_front.append((base, path))
    run = [0.0]
    for a, b in zip(path, path[1:] + path[:1]):
        run.append(run[-1] + math.dist(a, b))
    laps = max(1, round(run[-1] / 1.0))
    for j in range(len(rings) - 1):
        for k in range(n):
            a, b = j * n + k, j * n + (k + 1) % n
            q = [base + a, base + b, base + b + n, base + a + n]
            if j < CH:
                uv = [put(face_rect, face_uv(*rings[r][m][:2])) for r, m in ((j, k), (j, (k + 1) % n), (j + 1, (k + 1) % n), (j + 1, k))]
            else:
                u0, u1 = run[k] / run[-1] * laps, run[k + 1] / run[-1] * laps
                f = math.floor((u0 + u1) / 2)
                u0, u1 = min(max(u0 - f, 0), 1), min(max(u1 - f, 0), 1)
                uv = [put(side_rect, x) for x in ((u0, 1), (u1, 1), (u1, 0), (u0, 0))]
            if outer < 0:
                q, uv = q[::-1], uv[::-1]
            g.f.append(q[::-1])
            g.uv.append(uv[::-1])
flat = [Vector((*p, 0)) for c in contours for p in c]
index = [base + k for base, c in rings_front for k in range(len(c))]
for t in tessellate_polygon([[Vector((*p, 0)) for p in c] for c in contours]):
    a, b, c = [flat[k] for k in t]
    order = t if (b - a).cross(c - a).z > 0 else t[::-1]
    g.f.append([index[k] for k in order])
    g.uv.append([put(face_rect, face_uv(flat[k].x, flat[k].y)) for k in order])

# Relief on the face: a burnished rim, a sunk hammered field.
R = Relief(SIZE)
s, U, V = R.region(face_rect)
X, Y = (U - 0.5) / S + cx, (V - 0.5) * 0.8 / S + cy
d = np.full(X.shape, 9.0, np.float32)
odd = np.zeros(X.shape, bool)
for path in contours:
    for (ax, ay), (bx, by) in zip(path, path[1:] + path[:1]):
        L = (bx - ax) ** 2 + (by - ay) ** 2
        t = np.clip(((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / L, 0, 1)
        d = np.minimum(d, (X - ax - t * (bx - ax)) ** 2 + (Y - ay - t * (by - ay)) ** 2)
        if ay != by:
            odd ^= ((ay > Y) != (by > Y)) & (X < (bx - ax) * (Y - ay) / (by - ay) + ax)
d = np.sqrt(d) * np.where(odd, 1, -1)
log("distance field", float(d.max()))
sink = smooth(0.021, 0.029, d)
rng = np.random.default_rng(6)
dent = np.zeros_like(X)
for _ in range(2600):
    px, py, r = rng.uniform(X.min(), X.max()), rng.uniform(Y.min(), Y.max()), rng.uniform(0.010, 0.020)
    k = int((py - Y.min()) / (Y.max() - Y.min()) * X.shape[0]), int((px - X.min()) / (X.max() - X.min()) * X.shape[1])
    w = int(r / (X.max() - X.min()) * X.shape[1]) + 2
    b = (slice(max(0, k[0] - w), k[0] + w), slice(max(0, k[1] - w), k[1] + w))
    dent[b] = np.maximum(dent[b], dome(np.hypot(X[b] - px, Y[b] - py), r) * r)
R.h[s] = -0.0075 * sink - 0.16 * dent * sink + 0.0022 * dome(d - 0.0135, 0.0065) * odd
R.tag[s] = (sink > 0.5).astype(np.int8)
s, U, V = R.region(side_rect)
# Draw-file strokes down the wall.
R.h[s] = 0.0002 * np.sin(U * 900 + 6 * np.sin(U * 41)) * (0.5 + 0.5 * np.sin(U * 23))

mat, rig = bake_material(R, [BRASS, FIELD], edge=0.005, ao_distance=0.05)
ob_u = to_object("unit", g, mat)
images = bake(ob_u, rig, SIZE, "letter")
bpy.data.objects.remove(ob_u)
ob = to_object("letter", g, export_material("cast_brass", images))
check([ob], 12000)
os.makedirs(os.path.join(ROOT, "public/models/home"), exist_ok=True)
export([ob], os.path.join(ROOT, "public/models/home/letter.glb"))
if args():
    ob.rotation_euler = (0.5, 0, 0.35)
    preview(args(), (0, 0, 0), 2.6, 0.5, lens=65)
