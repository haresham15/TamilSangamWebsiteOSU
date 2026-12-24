"""Struck gold Sangam coin for the /events stage (public/models/events/coin.glb).
Radius 1 m (the scene scales it), faces along -Y and +Y here (+Z and -Z in the scene)."""
import os
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403

SIZE = 1024
GOLD = dict(color="#7a4c14", soot="#1a0d04", wear="#ffd98a", rough=0.40, metal=1.0, grain=0.03)
LETTER = dict(color="#f4c65c", soot="#4a2a08", wear="#fff0c0", rough=0.27, metal=1.0, grain=0.015)
SCRIPT = dict(color="#86561a", soot="#1a0d04", wear="#ffd98a", rough=0.32, metal=1.0, grain=0.02)
A = dict(face=(0.004, 0.124, 0.876, 0.996), edge=(0.004, 0.012, 0.996, 0.108))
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
R.h[s] = H
tag = np.zeros_like(letters, np.int8)
tag[(script > 0.4) & (rad < 0.85) & (blur(words, 40) < 0.05)] = 2
tag[(letters > 0.5) | (words > 0.45) | (rad > 0.94) | (np.abs(rad - 0.905) < 0.019)] = 1
R.tag[s] = tag
s, U, V = R.region(A["edge"])
R.h[s] = 0.016 * np.abs(np.cos(U * math.pi * 30)) ** 0.7 * smooth(0.12, 0.2, V) * (1 - smooth(0.8, 0.88, V))
R.tag[s] = 1

T = 0.072  # half thickness


def face_geo():
    g = Geo()
    rings, seg = [0.0001, 0.45, 0.80, 0.935, 0.952, 0.985, 1.0], 96
    ys = [0, 0, 0, 0, -0.010, -0.010, 0.004]
    for r, y in zip(rings, ys):
        g.v += [Vector((r * math.cos(TAU * i / seg), -T + y, r * math.sin(TAU * i / seg))) for i in range(seg)]
    uv = lambda p: (p.x / 2 + 0.5, p.z / 2 + 0.5)
    for k in range(len(rings) - 1):
        for i in range(seg):
            q = [k * seg + i, k * seg + (i + 1) % seg, (k + 1) * seg + (i + 1) % seg, (k + 1) * seg + i][::-1]
            g.f.append(q)
            g.uv.append([uv(g.v[a]) for a in q])
    return g.place(A["face"])


front = face_geo()
# Same UVs, so the reverse reads the right way round too.
back = front.at(rot=(0, 0, math.pi))
wedge = revolve([(1.0, -T + 0.004), (1.004, -T * 0.7), (1.004, T * 0.7), (1.0, T - 0.004)], -TAU / 16, TAU / 16, 12).place(A["edge"])
edge = [wedge.at(rot=(math.pi / 2, 0, 0)).at(rot=(0, k * TAU / 8, 0)) for k in range(8)]
coin = join([front, back] + edge)
unit = join([front, edge[0].at(loc=(5, 0, 0))])
mat, rig = bake_material(R, [GOLD, LETTER, SCRIPT], edge=0.006, ao_distance=0.10)
ob_u = to_object("unit", unit, mat)
images = bake(ob_u, rig, SIZE, "coin")
bpy.data.objects.remove(ob_u)
ob = to_object("coin", coin, export_material("events_coin", images))
check([ob], 6000)
export([ob], os.path.join(ROOT, "public/models/events/coin.glb"))
shot = args()
if shot:
    ob.rotation_euler = (0, 0, -0.45)
    preview(shot, (0, 0, 0), 4.2, 0.35, lens=70)
