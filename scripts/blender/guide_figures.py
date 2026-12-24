"""The two figures of the /guide station scene (public/guide/figure-man.webp, figure-woman.webp).
Each is a sculpted relief: closed outlines inflated into layered depth, folds pressed in, then
lit by Cycles. The images store light, not colour: R from the front of the figure, G from behind
and above, B a soft fill that shows the cloth, A coverage. Both face +X here; the woman's image
is mirrored on export because she looks the other way."""
import os
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_lib import *  # noqa: E402,F403


class Relief2D:
    """Depth map over a card of w x h metres; x centred, y from the bottom."""

    def __init__(self, w, h, step=0.0013):
        self.w, self.h = w, h
        self.nx, self.ny = int(w / step), int(h / step)
        self.X, self.Y = np.meshgrid((np.arange(self.nx) + 0.5) / self.nx * w - w / 2, (np.arange(self.ny) + 0.5) / self.ny * h)
        self.Z = np.full(self.X.shape, -1.0, np.float32)

    def window(self, P, pad):
        """Array slice covering a set of points, so each stroke only touches its own area."""
        lo, hi = P.min(0) - pad, P.max(0) + pad
        sx, sy = self.nx / self.w, self.ny / self.h
        x0, x1 = max(0, int((lo[0] + self.w / 2) * sx)), min(self.nx, int((hi[0] + self.w / 2) * sx) + 2)
        y0, y1 = max(0, int(lo[1] * sy)), min(self.ny, int(hi[1] * sy) + 2)
        return slice(y0, max(y0, y1)), slice(x0, max(x0, x1))

    def part(self, pts, round_, base=0.0, detail=0.0, n=160, on_body=False):
        """Inflate a smooth closed outline; round_ is how far in from the edge it keeps curving.
        on_body keeps it from widening the silhouette."""
        P = np.array(catmull(list(pts) + [pts[0]], n))
        s = self.window(P, 0)
        X, Y = self.X[s], self.Y[s]
        d = np.full(X.shape, 9.0, np.float32)
        odd = np.zeros(X.shape, bool)
        for (ax, ay), (bx, by) in zip(P, np.roll(P, -1, 0)):
            L = (bx - ax) ** 2 + (by - ay) ** 2
            if L < 1e-12:
                continue
            t = np.clip(((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / L, 0, 1)
            d = np.minimum(d, (X - ax - t * (bx - ax)) ** 2 + (Y - ay - t * (by - ay)) ** 2)
            if ay != by:
                odd ^= ((ay > Y) != (by > Y)) & (X < (bx - ax) * (Y - ay) / (by - ay) + ax)
        d = np.sqrt(d)
        z = base + round_ * np.sqrt(np.clip(1 - (1 - np.clip(d / round_, 0, 1)) ** 2, 0, 1)) + detail
        if on_body:
            odd &= self.Z[s] > -0.5
        self.Z[s] = np.where(odd, np.maximum(self.Z[s], z), self.Z[s])

    def crease(self, pts, r, depth):
        """Press (negative) or raise a soft fold along a line."""
        P = np.array(catmull(pts, 24))
        s = self.window(P, r)
        k = stroke(self.X[s], self.Y[s], [tuple(p) for p in P], r)
        self.Z[s] = np.where(self.Z[s] > -0.5, self.Z[s] + depth * k * k, self.Z[s])

    def object(self, mat):
        keep = self.Z > -0.5
        idx = np.full(self.Z.shape, -1, np.int64)
        idx[keep] = np.arange(keep.sum())
        v = np.stack([self.X[keep], -self.Z[keep], self.Y[keep]], 1)
        a, b, c, d = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]
        ok = (a >= 0) & (b >= 0) & (c >= 0) & (d >= 0)
        f = np.stack([a[ok], b[ok], c[ok], d[ok]], 1)
        me = bpy.data.meshes.new("figure")
        me.vertices.add(len(v))
        me.vertices.foreach_set("co", v.astype(np.float32).ravel())
        me.loops.add(len(f) * 4)
        me.loops.foreach_set("vertex_index", f.astype(np.int32).ravel())
        me.polygons.add(len(f))
        me.polygons.foreach_set("loop_start", np.arange(len(f), dtype=np.int32) * 4)
        me.update(calc_edges=True)
        me.polygons.foreach_set("use_smooth", np.ones(len(f), bool))
        me.materials.append(mat)
        ob = bpy.data.objects.new("figure", me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def placed(pts, s, dx, dy, lean=0.0):
    c, k = math.cos(lean), math.sin(lean)
    return [(dx + s * (x * c - y * k), dy + s * (x * k + y * c)) for x, y in pts]


def strands(R, pts, s, dx, dy, lean, n, amp, seed=1):
    """Comb a hair part: many thin ridges between two guide lines."""
    rng = np.random.default_rng(seed)
    a, b = [np.array(catmull(placed(p, s, dx, dy, lean), 20)) for p in pts]
    for t in np.linspace(0.05, 0.95, n):
        t = np.clip(t + rng.normal(0, 0.02), 0, 1)
        R.crease(list(a * (1 - t) + b * t), 0.0045 * s / 0.235, amp * rng.uniform(0.5, 1.2))


def man():
    R = Relief2D(0.9, 1.75)
    S, HX, HY, L = 0.232, 0.055, 1.435, -0.05  # head height, position of the ear axis, chin height, lean
    H = lambda p: placed(p, S, HX, HY, L)
    rng = np.random.default_rng(4)
    # Neck, then the head in profile.
    R.part(H([(0.20, 0.12), (0.15, -0.14), (0.20, -0.42), (-0.42, -0.42), (-0.36, -0.10), (-0.36, 0.20)]), 0.05, -0.02)
    face = [(-0.05, 0.98), (0.20, 0.93), (0.335, 0.80), (0.378, 0.66), (0.392, 0.595), (0.362, 0.545), (0.392, 0.49), (0.440, 0.425), (0.462, 0.385), (0.445, 0.350), (0.390, 0.330), (0.402, 0.285), (0.418, 0.262), (0.385, 0.236), (0.405, 0.208), (0.392, 0.175), (0.352, 0.145), (0.372, 0.10), (0.372, 0.045), (0.32, 0.0), (0.22, -0.02), (0.05, 0.05), (-0.16, 0.18), (-0.40, 0.30), (-0.46, 0.60), (-0.32, 0.88)]
    R.part(H(face), 0.075, n=260)
    R.crease(H([(0.02, 0.30), (-0.02, 0.14), (0.14, 0.03), (0.28, 0.0)]), 0.016, 0.006)  # jaw
    R.crease(H([(0.24, 0.60), (0.32, 0.615), (0.375, 0.60)]), 0.010, 0.004)  # brow
    R.crease(H([(0.24, 0.535), (0.30, 0.525), (0.34, 0.53)]), 0.011, -0.006)  # eye socket
    ear = [(-0.05, 0.56), (0.0, 0.52), (-0.01, 0.42), (-0.05, 0.33), (-0.10, 0.35), (-0.125, 0.47), (-0.11, 0.56)]
    R.part(H(ear), 0.010, 0.066)
    R.crease(H([(-0.05, 0.52), (-0.09, 0.47), (-0.06, 0.39)]), 0.006, -0.006)
    # Short hair, swept back from the forehead, with a ragged edge.
    hair = [(0.30, 0.86), (0.285, 0.955), (0.20, 1.045), (0.05, 1.095), (-0.14, 1.085), (-0.34, 0.995), (-0.485, 0.83), (-0.535, 0.62), (-0.505, 0.40), (-0.435, 0.22), (-0.375, 0.10), (-0.30, 0.14), (-0.20, 0.27), (-0.14, 0.36), (-0.14, 0.56), (-0.06, 0.60), (0.0, 0.50), (0.02, 0.36), (0.06, 0.40), (0.07, 0.56), (0.13, 0.72), (0.22, 0.82)]
    hair = [(x + rng.normal(0, 0.006), y + rng.normal(0, 0.006)) for x, y in catmull(hair + [hair[0]], 90)][:-1]
    R.part(H(hair), 0.06, 0.030, n=360)
    strands(R, [[(0.27, 0.95), (0.05, 1.07), (-0.28, 1.0), (-0.48, 0.72), (-0.44, 0.24)], [(0.10, 0.66), (-0.04, 0.74), (-0.18, 0.68), (-0.24, 0.48), (-0.30, 0.18)]], S, HX, HY, L, 70, 0.0026)
    # Long wool coat: body, turned-up collar, near sleeve with the hand in its pocket.
    body = [(0.115, 1.385), (0.150, 1.30), (0.172, 1.18), (0.165, 1.02), (0.160, 0.88), (0.172, 0.70), (0.184, 0.48), (0.194, 0.22), (0.200, -0.06), (-0.222, -0.06), (-0.216, 0.22), (-0.206, 0.50), (-0.192, 0.74), (-0.185, 0.92), (-0.200, 1.10), (-0.192, 1.24), (-0.145, 1.355), (-0.055, 1.42)]
    R.part(body, 0.15, -0.04)
    for a, b, r, k in [((0.10, 0.86), (0.17, 0.05), 0.020, 0.012), ((0.03, 0.84), (0.09, -0.02), 0.024, -0.012), ((-0.10, 0.88), (-0.13, 0.05), 0.026, 0.014), ((-0.16, 0.88), (-0.20, 0.10), 0.018, -0.012), ((-0.04, 0.80), (-0.03, 0.02), 0.022, 0.010)]:
        mid = ((a[0] + b[0]) / 2 + 0.012, (a[1] + b[1]) / 2)
        R.crease([a, mid, b], r, k)
    R.crease([(0.158, 1.30), (0.130, 1.05), (0.135, 0.80), (0.165, 0.40), (0.195, -0.04)], 0.007, -0.010)  # front opening
    for y in (1.12, 0.97, 0.80, 0.62):
        x = 0.098 + 0.05 * max(0, 0.8 - y)
        R.part([(x + 0.012 * math.cos(q * TAU / 8), y + 0.012 * math.sin(q * TAU / 8)) for q in range(8)], 0.005, 0.118, n=24)
    lapel = [(0.108, 1.375), (0.150, 1.33), (0.158, 1.20), (0.128, 1.09), (0.080, 1.20), (0.062, 1.32)]
    R.part(lapel, 0.012, 0.106)
    belt = [(-0.196, 0.945), (0.168, 0.930), (0.170, 0.885), (-0.194, 0.895)]
    R.part(belt, 0.014, 0.104, on_body=True)
    sleeve = [(-0.030, 1.355), (0.040, 1.29), (0.062, 1.16), (0.055, 1.02), (0.088, 0.90), (0.125, 0.80), (0.085, 0.735), (0.020, 0.765), (-0.055, 0.86), (-0.098, 0.99), (-0.112, 1.14), (-0.108, 1.27)]
    R.part(sleeve, 0.075, 0.088)
    for a, b, k in [((-0.085, 1.03), (0.045, 0.985), -0.012), ((-0.080, 0.985), (0.050, 1.01), 0.010), ((-0.055, 0.93), (0.055, 0.955), -0.010), ((-0.09, 1.20), (0.03, 1.12), 0.008), ((-0.07, 1.30), (0.045, 1.22), -0.007), ((0.0, 0.84), (0.085, 0.87), -0.008)]:
        R.crease([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.014), b], 0.013, k)
    pocket = [(0.018, 0.80), (0.128, 0.835), (0.142, 0.795), (0.030, 0.755)]
    R.part(pocket, 0.010, 0.150, on_body=True)
    collar = [(-0.095, 1.392), (-0.098, 1.470), (-0.070, 1.525), (-0.020, 1.500), (0.050, 1.445), (0.112, 1.425), (0.142, 1.375), (0.105, 1.325), (0.020, 1.345), (-0.050, 1.360)]
    R.part(collar, 0.030, 0.062)
    R.crease([(-0.085, 1.415), (-0.01, 1.405), (0.10, 1.372)], 0.007, -0.010)
    return R


def woman():
    R = Relief2D(1.1, 1.1)
    S, HX, HY, L = 0.222, -0.055, 0.652, -0.09
    H = lambda p: placed(p, S, HX, HY, L)
    R.part(H([(0.16, 0.12), (0.10, -0.20), (0.24, -0.52), (-0.40, -0.52), (-0.30, -0.16), (-0.30, 0.20)]), 0.045, -0.02)
    face = [(-0.05, 0.98), (0.18, 0.94), (0.315, 0.82), (0.362, 0.69), (0.362, 0.61), (0.330, 0.552), (0.352, 0.495), (0.392, 0.438), (0.416, 0.405), (0.402, 0.370), (0.354, 0.350), (0.372, 0.302), (0.394, 0.272), (0.358, 0.245), (0.384, 0.215), (0.370, 0.176), (0.325, 0.150), (0.342, 0.105), (0.330, 0.045), (0.275, 0.005), (0.18, -0.005), (0.02, 0.08), (-0.16, 0.20), (-0.38, 0.32), (-0.44, 0.60), (-0.30, 0.88)]
    R.part(H(face), 0.07, n=260)
    R.crease(H([(0.20, 0.535), (0.27, 0.522), (0.312, 0.535)]), 0.010, -0.005)
    R.crease(H([(0.02, 0.30), (0.0, 0.16), (0.12, 0.05), (0.24, 0.01)]), 0.014, 0.004)
    R.part(H([(-0.03, 0.54), (0.01, 0.50), (0.0, 0.41), (-0.04, 0.34), (-0.09, 0.37), (-0.10, 0.49)]), 0.009, 0.062)
    # Hair parted at the front, gathered low, with a thick braid down the back.
    hair = [(0.285, 0.84), (0.25, 0.955), (0.12, 1.045), (-0.06, 1.075), (-0.26, 1.03), (-0.43, 0.90), (-0.52, 0.70), (-0.53, 0.48), (-0.60, 0.30), (-0.62, 0.10), (-0.52, -0.04), (-0.38, 0.0), (-0.28, 0.16), (-0.16, 0.30), (-0.10, 0.44), (-0.04, 0.60), (0.06, 0.62), (0.16, 0.72), (0.23, 0.80)]
    R.part(H(hair), 0.055, 0.028, n=300)
    strands(R, [[(0.26, 0.93), (0.0, 1.05), (-0.34, 0.95), (-0.50, 0.55), (-0.56, 0.12)], [(0.18, 0.72), (0.0, 0.70), (-0.16, 0.52), (-0.28, 0.30), (-0.42, 0.04)]], S, HX, HY, L, 64, 0.0024, 3)
    braid = catmull([(-0.172, 0.675), (-0.190, 0.58), (-0.192, 0.46), (-0.175, 0.32), (-0.150, 0.16)], 19)
    for i, (x, y) in enumerate(braid):
        r = 0.038 - 0.0007 * i
        for sd in (-1, 1):
            a = sd * 0.62
            lobe = [(x + sd * r * 0.42 + r * (0.95 * math.cos(q) * math.cos(a) - 0.52 * math.sin(q) * math.sin(a)), y + (0.010 if sd > 0 else 0) + r * (0.95 * math.cos(q) * math.sin(a) + 0.52 * math.sin(q) * math.cos(a))) for q in np.linspace(0, TAU, 12, endpoint=False)]
            R.part(lobe, r * 0.5, 0.10, n=36)
    # Jasmine wound round the top of the braid.
    rng = np.random.default_rng(8)
    for q in range(26):
        t = q / 25
        cx, cy = H([(-0.66 + 0.30 * t, 0.26 - 0.30 * math.sin(t * math.pi) + 0.06 * (q % 2))])[0]
        rr = 0.0105 * rng.uniform(0.8, 1.15)
        R.part([(cx + rr * (1 + 0.25 * math.cos(q2 * 5)) * math.cos(q2), cy + rr * (1 + 0.25 * math.cos(q2 * 5)) * math.sin(q2)) for q2 in np.linspace(0, TAU, 15, endpoint=False)], rr * 0.8, 0.135, n=45)
    # Jhumka earring.
    ex, ey = H([(-0.045, 0.33)])[0]
    R.part([(ex + 0.004 * math.cos(q), ey - 0.004 + 0.004 * math.sin(q)) for q in np.linspace(0, TAU, 8, endpoint=False)], 0.003, 0.088, n=16)
    R.part([(ex - 0.004, ey - 0.010), (ex + 0.004, ey - 0.010), (ex + 0.013, ey - 0.026), (ex + 0.014, ey - 0.032), (ex - 0.014, ey - 0.032), (ex - 0.013, ey - 0.026)], 0.008, 0.088, n=48)
    # Shoulders, blouse and the pleated saree fall over the near shoulder.
    body = [(-0.030, 0.585), (0.030, 0.550), (0.070, 0.480), (0.096, 0.390), (0.090, 0.290), (0.072, 0.190), (0.095, 0.060), (0.160, -0.05), (-0.270, -0.05), (-0.235, 0.080), (-0.200, 0.200), (-0.205, 0.330), (-0.205, 0.450), (-0.170, 0.545), (-0.105, 0.600)]
    R.part(body, 0.12, -0.04)
    arm = [(-0.105, 0.540), (-0.035, 0.515), (-0.008, 0.420), (0.005, 0.310), (0.060, 0.205), (0.170, 0.160), (0.270, 0.148), (0.272, 0.108), (0.160, 0.100), (0.030, 0.122), (-0.055, 0.200), (-0.100, 0.300), (-0.130, 0.430)]
    R.part(arm, 0.045, 0.062)
    hand = [(0.262, 0.150), (0.310, 0.156), (0.355, 0.140), (0.388, 0.112), (0.380, 0.100), (0.340, 0.112), (0.318, 0.100), (0.268, 0.102)]
    R.part(hand, 0.016, 0.075, n=90)
    for x in (0.215, 0.229, 0.243):
        R.crease([(x, 0.090), (x + 0.003, 0.13), (x, 0.172)], 0.0055, 0.010)
    drape = [(-0.125, 0.585), (-0.045, 0.572), (0.015, 0.500), (0.045, 0.400), (0.060, 0.290), (0.005, 0.272), (-0.045, 0.330), (-0.090, 0.240), (-0.110, 0.05), (-0.100, -0.05), (-0.235, -0.05), (-0.215, 0.120), (-0.190, 0.330), (-0.180, 0.480)]
    R.part(drape, 0.030, 0.082)
    for t in np.linspace(0.08, 0.92, 7):
        R.crease([(-0.125 + 0.10 * t, 0.575 - 0.02 * t), (-0.150 + 0.13 * t, 0.42), (-0.190 + 0.13 * t, 0.22), (-0.215 + 0.12 * t, -0.03)], 0.010, 0.010)
        R.crease([(-0.10 + 0.09 * t, 0.57 - 0.03 * t), (-0.03 + 0.085 * t, 0.42), (0.0 + 0.075 * t, 0.29)], 0.008, 0.007)
    return R


def card(R, name, size, mirror):
    reset()
    sc = bpy.context.scene
    m = bpy.data.materials.new("cloth")
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (0.6, 0.6, 0.6, 1)
    b.inputs["Roughness"].default_value = 0.6
    b.inputs["Sheen Weight"].default_value = 0.5
    R.object(m)

    def sun(color, energy, toward, size=0.25):
        """toward: the direction the light comes from."""
        d = bpy.data.lights.new("l", "SUN")
        d.color, d.energy, d.angle = color, energy, size
        o = bpy.data.objects.new("l", d)
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = Vector(toward).to_track_quat("Z", "Y")
        sc.collection.objects.link(o)

    sun((1, 0, 0), 5.0, (1, 0.30, 0.12))
    sun((0, 1, 0), 4.0, (-0.75, 0.25, 0.75))
    sun((0, 0, 1), 1.6, (0.35, -0.6, 0.9), 0.6)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type, cam.data.ortho_scale = "ORTHO", max(R.w, R.h)
    cam.location, cam.rotation_euler = (0, -3, R.h / 2), (math.pi / 2, 0, 0)
    sc.collection.objects.link(cam)
    sc.camera = cam
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    next(n for n in w.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (0, 0, 0, 1)
    sc.render.engine = "CYCLES"
    sc.cycles.samples, sc.cycles.use_denoising = 48, True
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.view_settings.view_transform = "Raw"
    png = os.path.join(tempfile.mkdtemp(), name + ".png")
    sc.render.filepath = png
    sc.render.image_settings.file_format, sc.render.image_settings.color_mode = "PNG", "RGBA"
    bpy.ops.render.render(write_still=True)
    out = os.path.join(ROOT, f"public/guide/{name}.webp")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    js = "let i=require('sharp')(process.argv[1]);if(process.argv[3]==='1')i=i.flop();i.webp({quality:88,alphaQuality:95}).toFile(process.argv[2]).then(r=>console.log(r.size))"
    subprocess.run(["node", "-e", js, png, out, "1" if mirror else "0"], cwd=ROOT, check=True)
    log("wrote", name)
    return out


log("sculpting")
paths = [card(man(), "figure-man", (896, 1742), False), card(woman(), "figure-woman", (1024, 1024), True)]
if args():
    js = "const s=require('sharp');(async()=>{const a=await s(process.argv[1]).resize({height:1000}).flatten({background:'#556'}).toBuffer(),b=await s(process.argv[2]).resize({height:1000}).flatten({background:'#556'}).toBuffer();await s({create:{width:1520,height:1000,channels:3,background:'#000'}}).composite([{input:a,left:0,top:0},{input:b,left:520,top:0}]).jpeg().toFile(process.argv[3])})()"
    subprocess.run(["node", "-e", js, *paths, args()], cwd=ROOT, check=True)
