"""Coach window for the /guide station scene (public/models/guide/window.glb): pressed-steel
surround with rubber gasket, rivets, louvred rain shutter and a sill with a drip lip.
Origin at the centre of the 1.38 x 0.94 m opening; the platform is toward -Y here."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403

SIZE = 1024
PAINT = dict(color="#31465a", soot="#0a0d11", wear="#a9b4ba", rough=0.42, metal=0.55, grain=0.05)
RUBBER = dict(color="#121315", soot="#050505", wear="#2c2e30", rough=0.62, metal=0.0, grain=0.03)
STEEL = dict(color="#8d9499", soot="#1a1715", wear="#dfe4e6", rough=0.30, metal=1.0, grain=0.03)
A = dict(frame=(0.004, 0.70, 0.996, 0.996), gasket=(0.004, 0.62, 0.996, 0.69), sill=(0.004, 0.40, 0.996, 0.61), slat=(0.004, 0.22, 0.996, 0.39), rivet=(0.004, 0.02, 0.18, 0.20), hook=(0.20, 0.02, 0.60, 0.20))
reset()
R = Relief(SIZE)
s, U, V = R.region(A["frame"])
# Runs where water has dried, and a pressed bead along the flange.
R.h[s] = 0.0012 * np.exp(-(((V - 0.62) / 0.05) ** 2)) + 0.0004 * np.sin(U * 90 + 3 * np.sin(U * 17)) * smooth(0.3, 0.9, V)
s, U, V = R.region(A["slat"])
R.h[s] = 0.0006 * np.sin(U * 60 + 2 * np.sin(U * 13))
R.tag[R.region(A["gasket"])[0]] = 1
for k in ("rivet", "hook"):
    R.tag[R.region(A[k])[0]] = 2
W, H = 1.38, 0.94


def sweep(profile, radius=0.035, seg=5, split=8):
    """Turn an (outward, height) section round the rounded opening. Facing -Y."""
    path = []
    for cx, cz, a0 in ((W / 2 - radius, H / 2 - radius, 0), (-W / 2 + radius, H / 2 - radius, 1), (-W / 2 + radius, -H / 2 + radius, 2), (W / 2 - radius, -H / 2 + radius, 3)):
        for i in range(seg + 1):
            a = (a0 + i / seg) * math.pi / 2
            path.append((cx, cz, math.cos(a), math.sin(a)))
    n = len(path)
    vs = arc_v(profile)
    pos = [0.0]
    for i in range(n):
        p, q = path[i], path[(i + 1) % n]
        pos.append(pos[-1] + math.hypot(q[0] + q[2] * radius - p[0] - p[2] * radius, q[1] + q[3] * radius - p[1] - p[3] * radius))
    g = Geo()
    for o, z in profile:
        g.v += [Vector((cx + dx * (radius + o), -z, cz + dz * (radius + o))) for cx, cz, dx, dz in path]
    for j in range(len(profile) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            g.f.append([a, a + n, b + n, b])
            u0, u1 = pos[i] / pos[-1], pos[i + 1] / pos[-1]
            g.uv.append([(u0, vs[j]), (u0, vs[j + 1]), (u1, vs[j + 1]), (u1, vs[j])])
    return g


gasket = sweep([(-0.002, -0.06), (-0.004, 0.004), (0.000, 0.013), (0.008, 0.016), (0.015, 0.012), (0.018, 0.002)]).place(A["gasket"])
frame = sweep([(0.016, 0.0), (0.018, 0.022), (0.022, 0.029), (0.030, 0.032), (0.052, 0.032), (0.058, 0.028), (0.062, 0.014), (0.068, 0.010), (0.084, 0.010), (0.088, 0.006), (0.089, -0.04)]).place(A["frame"])


def bar(section, x0, x1):
    """Closed section (y, z) extruded along X, with end caps."""
    n, vs = len(section), arc_v(section + [section[0]])
    g = Geo([Vector((x, y, z)) for x in (x0, x1) for y, z in section])
    for i in range(n):
        j = (i + 1) % n
        g.f.append([i, i + n, j + n, j])
        g.uv.append([(0, vs[i]), (1, vs[i]), (1, vs[i + 1]), (0, vs[i + 1])])
    for base, flip in ((0, False), (n, True)):
        f = [base + i for i in range(n)]
        uv = [(0.02 + 0.03 * i / n, 0.1 * (i % 2)) for i in range(n)]
        g.f.append(f[::-1] if flip else f)
        g.uv.append(uv[::-1] if flip else uv)
    return g


def outward(section):
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(section, section[1:] + section[:1]))
    return section if area > 0 else section[::-1]


zb = -H / 2
sill = bar(outward([(0.02, zb + 0.004), (-0.030, zb - 0.002), (-0.072, zb - 0.014), (-0.080, zb - 0.020), (-0.080, zb - 0.040), (-0.074, zb - 0.046), (-0.066, zb - 0.042), (-0.062, zb - 0.030), (-0.030, zb - 0.030), (0.02, zb - 0.034)]), -0.80, 0.80).place(A["sill"])
slats = []
for i in range(4):
    z = H / 2 - 0.018 - i * 0.034
    slats.append(bar(outward([(0.004, z + 0.012), (0.000, z + 0.014), (-0.026, z - 0.016), (-0.026, z - 0.022), (-0.021, z - 0.022), (0.004, z + 0.005)]), -W / 2 + 0.006, W / 2 - 0.006).place(A["slat"]))
rivet = revolve([(0.0085, 0.0), (0.0083, 0.003), (0.0062, 0.0058), (0.0032, 0.0070), (0.0001, 0.0074)], 0, TAU, 12).place(A["rivet"]).at(rot=(math.pi / 2, 0, 0))
o = 0.041
spots = [(x, sg * (H / 2 + o)) for sg in (1, -1) for x in np.linspace(-W / 2, W / 2, 12)] + [(sg * (W / 2 + o), z) for sg in (1, -1) for z in np.linspace(-H / 2 + 0.05, H / 2 - 0.05, 7)]
rivets = [rivet.at(loc=(x, -0.0315, z)) for x, z in spots if z > zb or True]
# Lift latches on the shutter, one each side.
hook = tube(catmull([(0, -0.020, 0), (0, -0.040, -0.004), (0, -0.046, -0.022), (0, -0.032, -0.036), (0, -0.024, -0.030)], 12), lambda t: 0.0052, 7).place(A["hook"])
hooks = [hook.at(loc=(x, 0, H / 2 - 0.128)) for x in (-0.30, 0.30)]
window = join([frame, gasket, sill] + slats + rivets + hooks)
unit = join([frame, gasket, sill.at(loc=(0, 0, -1))] + [slats[0].at(loc=(0, 0, 1)), rivet.at(loc=(2, 0, 0)), hook.at(loc=(2.5, 0, 0))])
mat, rig = bake_material(R, [PAINT, RUBBER, STEEL], edge=0.004, ao_distance=0.05)
ob_u = to_object("unit", unit, mat)
images = bake(ob_u, rig, SIZE, "window")
bpy.data.objects.remove(ob_u)
ob = to_object("window", window, export_material("coach_window", images))
check([ob], 14000)
os.makedirs(os.path.join(ROOT, "public/models/guide"), exist_ok=True)
export([ob], os.path.join(ROOT, "public/models/guide/window.glb"))
if args():
    ob.rotation_euler = (0, 0, 0.5)
    preview(args(), (0, 0, 0), 2.6, 0.3, lens=60)
