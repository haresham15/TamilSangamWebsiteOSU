"""Shared helpers for building hero assets in headless Blender.

  blender -b --factory-startup --python scripts/blender/<asset>.py -- [--preview out.png]

Geometry is authored as plain vertex/face lists with an explicit atlas rectangle per part, so
repeated parts (petals, wedges) share texels. Fine relief is painted as a height field in atlas
space with numpy, then baked by Cycles together with rounded edges, cavity soot and edge wear.
Units: metres, Z up here; the exporter writes Y up.
"""
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Matrix, Vector

TAU = math.tau
_T0 = time.time()


def log(*a):
    print(f"[hero {time.time() - _T0:5.1f}s]", *a, flush=True)


# ---------------------------------------------------------------- geometry


class Geo:
    """Vertices, faces and per-corner UVs (0..1 inside the part until place() maps them)."""

    def __init__(self, v=None, f=None, uv=None):
        self.v, self.f, self.uv = v or [], f or [], uv or []

    def copy(self):
        return Geo([Vector(p) for p in self.v], [list(x) for x in self.f], [list(x) for x in self.uv])

    def at(self, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
        """Transformed copy. rot is XYZ Euler, applied before loc."""
        s = (scale,) * 3 if isinstance(scale, (int, float)) else scale
        m = Matrix.Translation(loc) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X") @ Matrix.Diagonal((*s, 1))
        g = self.copy()
        g.v = [m @ p for p in g.v]
        if s[0] * s[1] * s[2] < 0:
            g.f = [x[::-1] for x in g.f]
            g.uv = [x[::-1] for x in g.uv]
        return g

    def place(self, rect):
        """Map part UVs into an atlas rectangle (x0, y0, x1, y1)."""
        x0, y0, x1, y1 = rect
        self.uv = [[(x0 + u * (x1 - x0), y0 + v * (y1 - y0)) for u, v in c] for c in self.uv]
        return self

    def __add__(self, o):
        n = len(self.v)
        return Geo(self.v + o.v, self.f + [[i + n for i in x] for x in o.f], self.uv + o.uv)


def join(parts):
    out = Geo()
    for p in parts:
        n = len(out.v)
        out.v += p.v
        out.f += [[i + n for i in x] for x in p.f]
        out.uv += p.uv
    return out


def grid(nu, nv, fn, flip=False):
    """Surface patch from fn(u, v) -> point."""
    g = Geo()
    for j in range(nv + 1):
        for i in range(nu + 1):
            g.v.append(Vector(fn(i / nu, j / nv)))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            q = [a, a + 1, a + nu + 2, a + nu + 1]
            c = [(i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv)]
            if flip:
                q, c = q[::-1], c[::-1]
            g.f.append(q)
            g.uv.append(c)
    return g


def arc_v(profile):
    """Normalised arc length at each profile point: the V coordinate revolve() gives it."""
    d = [0.0]
    for (r0, z0), (r1, z1) in zip(profile, profile[1:]):
        d.append(d[-1] + math.hypot(r1 - r0, z1 - z0))
    return [x / d[-1] for x in d]


def revolve(profile, a0, a1, segs, mod=None):
    """Turned surface between two angles; profile is (radius, z), bottom to top. Faces outward.
    mod(angle, z) scales the radius, e.g. for flutes."""
    vs = arc_v(profile)
    g = Geo()
    for r, z in profile:
        for i in range(segs + 1):
            a = a0 + (a1 - a0) * i / segs
            k = r * (mod(a, z) if mod else 1)
            g.v.append(Vector((math.sin(a) * k, -math.cos(a) * k, z)))
    for j in range(len(profile) - 1):
        for i in range(segs):
            a = j * (segs + 1) + i
            g.f.append([a, a + 1, a + segs + 2, a + segs + 1])
            g.uv.append([(i / segs, vs[j]), ((i + 1) / segs, vs[j]), ((i + 1) / segs, vs[j + 1]), (i / segs, vs[j + 1])])
    return g


def tube(path, radius, sides=8):
    """Tube along a list of points; radius(t) tapers it. Capped by collapsing where radius is 0."""
    pts = [Vector(p) for p in path]
    n = len(pts)
    g = Geo()
    ref = Vector((1, 0, 0))
    for k, p in enumerate(pts):
        t = (pts[min(k + 1, n - 1)] - pts[max(k - 1, 0)]).normalized()
        side = ref - t * ref.dot(t)
        if side.length < 1e-4:
            side = Vector((0, 1, 0)) - t * t.y
        side.normalize()
        ref = side
        up = t.cross(side)
        r = radius(k / (n - 1))
        for i in range(sides + 1):
            a = TAU * i / sides
            g.v.append(p + side * math.cos(a) * r + up * math.sin(a) * r)
    for k in range(n - 1):
        for i in range(sides):
            a = k * (sides + 1) + i
            g.f.append([a, a + 1, a + sides + 2, a + sides + 1])
            g.uv.append([(k / (n - 1), i / sides), (k / (n - 1), (i + 1) / sides), ((k + 1) / (n - 1), (i + 1) / sides), ((k + 1) / (n - 1), i / sides)])
    return g


def sphere(r, seg=10, rings=6):
    return revolve([(max(r * math.sin(math.pi * k / rings), 1e-5), -r * math.cos(math.pi * k / rings)) for k in range(rings + 1)], 0, TAU, seg)


def leaf(width, height, bulge, curl=0.0, tip=1.0, nu=6, nv=10):
    """Closed flame/lotus leaf standing on +Z, facing -Y. curl bends the tip toward -Y (outward)."""

    def w(v):
        return width * 0.5 * (math.sin(math.pi * min(1, v * 0.86 + 0.14) ** 0.8) ** (0.75 * tip)) if v < 1 else 0.0

    def pt(side):
        def fn(u, v):
            x = (u * 2 - 1) * w(v)
            dome = (1 - (u * 2 - 1) ** 2) * bulge * math.sin(math.pi * min(1, 0.12 + v * 0.88)) ** 0.6 if v < 1 else 0
            return (x, -side * dome - curl * v**2.4 * height, height * (v - 0.12 * max(0, curl) * v**3))

        return fn

    front = grid(nu, nv, pt(1.0))
    back = grid(nu, nv, pt(-0.55), flip=True)
    return front + back


def prism(profile, sides=4):
    """One side of an n-sided block with a turned profile; radius means distance to the flat."""
    h = math.pi / sides
    return revolve([(r / math.cos(h), z) for r, z in profile], -h, h, 1)


def spin(part, count):
    return [part.at(rot=(0, 0, k * TAU / count)) for k in range(count)]


def catmull(points, n):
    """Dense samples through control points (2D or 3D)."""
    P = [np.array(p, float) for p in points]
    P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
    out = []
    spans = len(P) - 3
    for k in range(n + 1):
        t = min(k / n * spans, spans - 1e-9)
        i = int(t)
        f = t - i
        a, b, c, d = P[i : i + 4]
        out.append(tuple(0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3)))
    return out


def block(profile, w, d, rect, u=(1, 1), cap=True, sides=(0, 1, 2, 3), plain=None):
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
            g = g + c.place(plain or rect)
    return g


def to_object(name, geo, material=None, smooth_angle=38, weld=1e-5, color=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(p) for p in geo.v], [], geo.f)
    uvl = me.uv_layers.new(name="UVMap")
    flat = [c for face in geo.uv for c in face]
    uvl.data.foreach_set("uv", [x for c in flat for x in c])
    if color is not None:
        att = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        att.data.foreach_set("color", [x for c in color for x in (*c, 1.0)])
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if material:
        me.materials.append(material)
    import bmesh

    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=weld)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    select(ob)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth_angle), keep_sharp_edges=False)
    mod = ob.modifiers.new("wn", "WEIGHTED_NORMAL")
    mod.keep_sharp = True
    bpy.ops.object.modifier_apply(modifier="wn")
    return ob


def vertex_ao(geo, distance, rays=40, floor=0.35, ground=None):
    """Large-scale occlusion per vertex (grey, for `color`): what shared atlas texels cannot hold."""
    from mathutils.bvhtree import BVHTree

    v, f = list(geo.v), list(geo.f)
    if ground is not None:
        n = len(v)
        v += [Vector((x, y, ground)) for x, y in ((-99, -99), (99, -99), (99, 99), (-99, 99))]
        f = f + [[n, n + 1, n + 2, n + 3]]
    tree = BVHTree.FromPolygons(v, f)
    nor, mid, cnt = [Vector() for _ in geo.v], [Vector() for _ in geo.v], [0] * len(geo.v)
    for face in geo.f:
        p = [geo.v[i] for i in face]
        fn = sum(((p[k] - p[0]).cross(p[k + 1] - p[0]) for k in range(1, len(p) - 1)), Vector()).normalized()
        c = sum(p, Vector()) / len(p)
        for i in face:
            nor[i] += fn
            mid[i] += c
            cnt[i] += 1
    golden = math.pi * (3 - math.sqrt(5))
    dirs = [Vector((math.cos(k * golden) * math.sqrt(1 - z * z), math.sin(k * golden) * math.sqrt(1 - z * z), z)) for k in range(rays * 2) for z in [1 - (k + 0.5) / rays]]
    out = []
    for p, n, m, k in zip(geo.v, nor, mid, cnt):
        if not k or n.length < 1e-6:
            out.append((1.0, 1.0, 1.0))
            continue
        n = n.normalized()
        # Step off the surface and a little into the face, away from the seams parts meet at.
        o = p + n * distance * 0.012 + (m / k - p) * 0.04
        got = tot = 0.0
        for d in dirs:
            w = d.dot(n)
            if w <= 0.05:
                continue
            tot += w
            hit = tree.ray_cast(o, d, distance)
            got += w * (1 if hit[0] is None else hit[3] / distance)
        a = floor + (1 - floor) * got / tot
        out.append((a, a, a))
    return out


def select(*obs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]


# ---------------------------------------------------------------- height painting (atlas space)


class Relief:
    """Height field over the atlas, in metres. Row 0 is V = 0."""

    def __init__(self, size):
        self.n = size
        self.h = np.zeros((size, size), np.float32)
        self.tag = np.zeros((size, size), np.int8)

    def region(self, rect):
        """(slice, U, V) for a rectangle, U and V being 0..1 inside it."""
        x0, y0, x1, y1 = [int(round(c * self.n)) for c in rect]
        V, U = np.mgrid[y0:y1, x0:x1].astype(np.float32) + 0.5
        return (slice(y0, y1), slice(x0, x1)), (U - x0) / (x1 - x0), (V - y0) / (y1 - y0)


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0 + 1e-9), 0, 1)
    return t * t * (3 - 2 * t)


def dome(d, r):
    """Hemispherical bump, 1 at the centre."""
    return np.sqrt(np.clip(1 - (d / r) ** 2, 0, 1))


def stroke(X, Y, pts, r):
    """Rounded ridge along a polyline; r is one radius or one per point."""
    out = np.zeros_like(X)
    rs = np.broadcast_to(r, len(pts))
    for (a, b, ra) in zip(pts, pts[1:], rs):
        ax, ay, bx, by = a[0], a[1], b[0], b[1]
        L = (bx - ax) ** 2 + (by - ay) ** 2 + 1e-12
        t = np.clip(((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / L, 0, 1)
        out = np.maximum(out, dome(np.hypot(X - ax - t * (bx - ax), Y - ay - t * (by - ay)), ra))
    return out


def spiral(cx, cy, r0, turns, a0, hand=1, n=30):
    return [(cx + r0 * (1 - k / n) ** 0.8 * math.cos(a0 + hand * TAU * turns * k / n), cy + r0 * (1 - k / n) ** 0.8 * math.sin(a0 + hand * TAU * turns * k / n)) for k in range(n + 1)]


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


# ---------------------------------------------------------------- baking


def np_image(name, arr, colorspace="Non-Color"):
    n = arr.shape[0]
    im = bpy.data.images.new(name, n, n, float_buffer=True, is_data=colorspace != "sRGB")
    px = np.ones((n, n, 4), np.float32)
    px[..., :3] = arr[..., None] if arr.ndim == 2 else arr
    im.pixels.foreach_set(px.ravel())
    im.update()
    return im


def bake_material(relief, tones, edge=0.006, ao_distance=0.12, samples=12):
    """Procedural source material. tones: list of dicts indexed by relief.tag:
    color, soot, wear (sRGB hex), rough, metal, noise (cycles/m)."""
    mat = bpy.data.materials.new("bake")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    N, L = nt.nodes.new, nt.links.new

    def lin(h):
        c = np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])
        return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

    def lut(key, conv=float):
        table = np.array([np.ones(3) * conv(t[key]) if conv is float else conv(t[key]) for t in tones], np.float32)
        node = N("ShaderNodeTexImage")
        node.image = np_image("t_" + key, table[relief.tag])
        node.interpolation = "Closest"
        return node.outputs[0]

    def math_(op, a, b=None, clamp=False):
        m = N("ShaderNodeMath")
        m.operation = op
        m.use_clamp = clamp
        for i, x in enumerate((a, b)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                m.inputs[i].default_value = x
            else:
                L(x, m.inputs[i])
        return m.outputs[0]

    def mix(fac, a, b):
        m = N("ShaderNodeMix")
        m.data_type = "RGBA"
        L(fac, m.inputs["Factor"])
        for s, x in (("A", a), ("B", b)):
            L(x, next(i for i in m.inputs if i.name == s and i.type == "RGBA"))
        return next(o for o in m.outputs if o.type == "RGBA")

    himg = N("ShaderNodeTexImage")
    himg.image = np_image("height", relief.h * 100)
    himg.interpolation = "Cubic"
    bevel = N("ShaderNodeBevel")
    bevel.samples = 6
    bevel.inputs["Radius"].default_value = edge
    noise = N("ShaderNodeTexNoise")
    coord = N("ShaderNodeTexCoord")
    L(coord.outputs["Object"], noise.inputs["Vector"])
    noise.inputs["Scale"].default_value = 9
    noise.inputs["Detail"].default_value = 6
    fine = N("ShaderNodeTexNoise")
    L(coord.outputs["Object"], fine.inputs["Vector"])
    fine.inputs["Scale"].default_value = 70
    fine.inputs["Detail"].default_value = 4
    grainy = lut("grain")
    height = math_("ADD", himg.outputs[0], math_("MULTIPLY", math_("SUBTRACT", fine.outputs[0], 0.5), grainy))
    bump = N("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 1
    bump.inputs["Distance"].default_value = 0.01
    L(height, bump.inputs["Height"])
    L(bevel.outputs[0], bump.inputs["Normal"])

    # Curvature of the painted relief + bevel deviation = exposed edges; AO + relief hollows = soot.
    h = relief.h
    blur = h.copy()
    for _ in range(3):
        for ax in (0, 1):
            blur = (np.roll(blur, 3, ax) + np.roll(blur, -3, ax) + np.roll(blur, 1, ax) + np.roll(blur, -1, ax) + blur) / 5
    curv = (h - blur) / 0.0022
    cimg = N("ShaderNodeTexImage")
    cimg.image = np_image("curv", np.clip(curv * 0.5 + 0.5, 0, 1))
    geo = N("ShaderNodeNewGeometry")
    dot = N("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    L(bevel.outputs[0], dot.inputs[0])
    L(geo.outputs["Normal"], dot.inputs[1])
    edge_m = math_("MULTIPLY", math_("SUBTRACT", 1.0, dot.outputs["Value"]), 5.0, True)
    high = math_("MULTIPLY", math_("SUBTRACT", cimg.outputs[0], 0.55), 2.6, True)
    low = math_("MULTIPLY", math_("SUBTRACT", 0.47, cimg.outputs[0]), 2.6, True)
    ao = N("ShaderNodeAmbientOcclusion")
    ao.samples = samples
    ao.inputs["Distance"].default_value = ao_distance
    aov = ao.outputs["AO"]
    broken = math_("ADD", 0.35, math_("MULTIPLY", noise.outputs[0], 1.3))
    wear = math_("MULTIPLY", math_("MULTIPLY", math_("MAXIMUM", edge_m, high), broken, True), math_("POWER", aov, 0.7), True)
    soot = math_("MULTIPLY", math_("MAXIMUM", math_("POWER", math_("SUBTRACT", 1.0, aov, True), 1.15), math_("MULTIPLY", low, 0.75)), broken, True)

    mottled = N("ShaderNodeMix")
    mottled.data_type = "RGBA"
    mottled.blend_type = "MULTIPLY"
    ramp = N("ShaderNodeMapRange")
    L(noise.outputs[0], ramp.inputs["Value"])
    ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = 0.3, 0.7
    ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = 0.68, 1.12
    base = N("ShaderNodeVectorMath")
    base.operation = "SCALE"
    L(lut("color", lin), base.inputs[0])
    L(ramp.outputs[0], base.inputs["Scale"])
    color = mix(soot, mix(wear, base.outputs[0], lut("wear", lin)), lut("soot", lin))

    rough = math_("ADD", lut("rough"), math_("MULTIPLY", math_("SUBTRACT", noise.outputs[0], 0.5), 0.34))
    rough = math_("ADD", rough, math_("MULTIPLY", soot, 0.38))
    rough = math_("SUBTRACT", rough, math_("MULTIPLY", wear, 0.12), True)
    metal = math_("MULTIPLY", lut("metal"), math_("SUBTRACT", 1.0, math_("MULTIPLY", soot, 0.55)), True)
    orm = N("ShaderNodeCombineColor")
    L(aov, orm.inputs[0])
    L(math_("MAXIMUM", rough, 0.08), orm.inputs[1])
    L(metal, orm.inputs[2])

    bsdf = N("ShaderNodeBsdfPrincipled")
    L(bump.outputs[0], bsdf.inputs["Normal"])
    em = N("ShaderNodeEmission")
    out = N("ShaderNodeOutputMaterial")
    target = N("ShaderNodeTexImage")
    nt.nodes.active = target
    return mat, dict(nt=nt, bsdf=bsdf.outputs[0], em=em, color=color, orm=orm.outputs[0], out=out.inputs[0], target=target)


def bake(ob, rig, size, name):
    """Bakes color, orm and tangent normal for `ob`. Returns three packed images."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.use_denoising = False
    nt, images = rig["nt"], {}
    select(ob)
    for kind in ("color", "orm", "normal"):
        im = bpy.data.images.new(f"{name}_{kind}", size, size, is_data=kind != "color")
        rig["target"].image = im
        nt.nodes.active = rig["target"]
        if kind == "normal":
            nt.links.new(rig["bsdf"], rig["out"])
        else:
            nt.links.new(rig[kind], rig["em"].inputs[0])
            nt.links.new(rig["em"].outputs[0], rig["out"])
        sc.cycles.samples = 8 if kind == "normal" else 5
        bpy.ops.object.bake(type="NORMAL" if kind == "normal" else "EMIT", margin=6, use_clear=True)
        im.pack()
        images[kind] = im
        log("baked", kind)
    return images


def export_material(name, images):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")

    def tex(im):
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = im
        return t.outputs[0]

    nt.links.new(tex(images["color"]), p.inputs["Base Color"])
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(tex(images["orm"]), sep.inputs[0])
    nt.links.new(sep.outputs[1], p.inputs["Roughness"])
    nt.links.new(sep.outputs[2], p.inputs["Metallic"])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(tex(images["normal"]), nm.inputs["Color"])
    nt.links.new(nm.outputs[0], p.inputs["Normal"])
    # glTF reads occlusion from a group with this name.
    grp = bpy.data.node_groups.get("glTF Material Output")
    if not grp:
        grp = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
        grp.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    g = nt.nodes.new("ShaderNodeGroup")
    g.node_tree = grp
    nt.links.new(sep.outputs[0], g.inputs["Occlusion"])
    return mat


def flat_material(name, color=(1, 1, 1), rough=0.3):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = rough
    return mat


def check(obs, max_tris):
    total = 0
    for o in obs:
        tris = len(o.data.polygons)
        total += tris
        assert all(abs(s - 1) < 1e-6 for s in o.scale), f"{o.name}: unapplied scale"
        assert not any(math.isnan(c) for v in o.data.vertices for c in v.co), f"{o.name}: NaN"
        log(f"{o.name}: {tris} tris, size {[round(d, 3) for d in o.dimensions]}")
    assert total <= max_tris, f"{total} tris is over the {max_tris} budget"
    return total


def export(obs, path, quality=82):
    select(*obs)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_apply=True, export_extras=True,
        export_image_format="WEBP", export_image_quality=quality, export_tangents=False, export_animations=False,
        export_vertex_color="ACTIVE", export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14, export_draco_normal_quantization=10, export_draco_texcoord_quantization=12,
    )
    log("wrote", path, f"{os.path.getsize(path) / 1024:.0f} KB")


def preview(path, target, distance, height, lens=60, size=(900, 900), samples=24):
    """Studio check render: warm key strip, cool violet kicker, dark room."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.02, 0.014, 0.012, 1)

    def area(loc, sx, sy, power, color):
        d = bpy.data.lights.new("a", "AREA")
        d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", sx, sy, power, color
        o = bpy.data.objects.new("a", d)
        o.location = loc
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(o)

    k = distance / 3
    area((-2.2 * k, -2.0 * k, 2.4 * k), 0.4 * k, 2.4 * k, 130 * k * k, (1, 0.74, 0.45))
    area((2.4 * k, -1.2 * k, 1.4 * k), 0.25 * k, 2.2 * k, 60 * k * k, (1, 0.8, 0.6))
    area((1.4 * k, 2.4 * k, 1.8 * k), 1.2 * k, 1.6 * k, 110 * k * k, (0.55, 0.42, 1))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = lens
    cam.location = (0.0, target[1] - distance, height)
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.view_settings.view_transform = "AgX"
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.filepath = path
    sc.render.image_settings.file_format = "JPEG"
    bpy.ops.render.render(write_still=True)
    log("preview", path)


def args():
    a = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    return a[a.index("--preview") + 1] if "--preview" in a else None


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
