"""Seated tiger relief (height field), drawn for this site after the Chola royal emblem.

heights(n) returns an n x n array over x, y in [-0.55, 0.55]; row 0 is the bottom. Each body part
is a closed outline "inflated" into a rounded form, layered back to front, then engraved.
"""
import numpy as np

SPAN = 0.55


def curve(pts, per=10, closed=True):
    P = np.array(pts, float)
    n = len(P)
    out = []
    for i in range(n if closed else n - 1):
        a, b, c, d = (P[(i + k) % n] if closed else P[min(max(i + k, 0), n - 1)] for k in (-1, 0, 1, 2))
        for f in np.arange(per) / per:
            out.append(0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3))
    return np.array(out if closed else out + [P[-1]])


def fill(X, Y, poly):
    inside = np.zeros(X.shape, bool)
    for (x0, y0), (x1, y1) in zip(poly, np.roll(poly, -1, 0)):
        if y0 != y1:
            inside ^= ((y0 > Y) != (y1 > Y)) & (X < (x1 - x0) * (Y - y0) / (y1 - y0) + x0)
    return inside


def blur(h, k=1):
    p = np.pad(h, k, mode="edge")
    return (p[k:-k, k:-k] * 2 + p[2 * k :, k:-k] + p[: -2 * k, k:-k] + p[k:-k, 2 * k :] + p[k:-k, : -2 * k]) / 6


def inflate(mask, flat=0.55, steps=150):
    """Rounded relief from a silhouette: a membrane pushed up from inside, 0..1."""
    m = mask.astype(np.float32)
    h = m.copy()
    for i in range(steps):
        h = (blur(h, 3 if i < steps * 0.6 else 1) + 0.004) * m
    h = np.sqrt(h / max(h.max(), 1e-6))
    return np.minimum(h, flat + (h - flat) * 0.6)


def taper(X, Y, pts, r0, r1, per=14):
    """Rounded limb whose radius runs smoothly from r0 to r1."""
    c = curve(pts, per, closed=False)
    out = np.zeros(X.shape, np.float32)
    for k, (x, y) in enumerate(c):
        r = r0 + (r1 - r0) * k / (len(c) - 1)
        out = np.maximum(out, np.sqrt(np.clip(1 - ((X - x) ** 2 + (Y - y) ** 2) / r**2, 0, 1)) * (0.6 + 0.4 * r / max(r0, r1)))
    return out


BODY = [(-0.02, 0.27), (0.07, 0.20), (0.135, 0.09), (0.20, -0.02), (0.275, -0.14), (0.305, -0.26), (0.27, -0.345), (0.12, -0.36), (0.0, -0.30), (-0.03, -0.20), (-0.10, -0.12), (-0.165, -0.02), (-0.185, 0.09), (-0.16, 0.19), (-0.10, 0.27)]
HAUNCH = [(0.12, -0.06), (0.215, -0.08), (0.28, -0.17), (0.295, -0.28), (0.25, -0.35), (0.10, -0.355), (0.03, -0.27), (0.045, -0.15)]
HEAD = [(0.045, 0.325), (0.02, 0.395), (-0.045, 0.425), (-0.115, 0.42), (-0.175, 0.385), (-0.225, 0.352), (-0.285, 0.338), (-0.322, 0.312), (-0.318, 0.275), (-0.275, 0.258), (-0.215, 0.252), (-0.19, 0.236), (-0.225, 0.205), (-0.262, 0.182), (-0.245, 0.150), (-0.185, 0.146), (-0.115, 0.162), (-0.05, 0.175), (0.02, 0.215), (0.055, 0.265)]
EAR = [(-0.045, 0.40), (-0.055, 0.462), (-0.02, 0.482), (0.015, 0.455), (0.025, 0.395)]
FAR_EAR = [(-0.115, 0.405), (-0.125, 0.452), (-0.095, 0.468), (-0.065, 0.42)]
STRIPES = [
    [(0.085, 0.175), (0.035, 0.125), (0.00, 0.10)], [(0.125, 0.105), (0.065, 0.055), (0.015, 0.045)], [(0.165, 0.035), (0.095, -0.005), (0.04, -0.005)],
    [(0.205, -0.035), (0.16, -0.055), (0.125, -0.045)], [(0.27, -0.145), (0.215, -0.135), (0.165, -0.155)], [(0.295, -0.215), (0.235, -0.20), (0.185, -0.215)],
    [(0.295, -0.28), (0.24, -0.265), (0.195, -0.275)], [(0.03, 0.335), (-0.01, 0.325), (-0.045, 0.335)], [(0.045, 0.285), (0.0, 0.28), (-0.035, 0.29)],
    [(0.03, 0.235), (-0.015, 0.238), (-0.045, 0.25)], [(-0.02, 0.405), (-0.05, 0.385), (-0.065, 0.36)], [(-0.075, 0.418), (-0.09, 0.392), (-0.095, 0.37)],
    [(-0.04, 0.06), (-0.075, 0.045), (-0.105, 0.055)], [(-0.045, -0.005), (-0.08, -0.018), (-0.11, -0.008)], [(0.405, -0.285), (0.385, -0.315), (0.375, -0.34)], [(0.465, -0.20), (0.44, -0.20), (0.415, -0.205)], [(0.43, -0.07), (0.40, -0.085), (0.375, -0.09)], [(0.395, 0.03), (0.365, 0.02), (0.335, 0.025)],
    [(-0.055, -0.13), (-0.09, -0.142), (-0.125, -0.132)], [(-0.065, -0.205), (-0.095, -0.216), (-0.125, -0.207)],
]


def snub(pts):
    """Shortens and deepens the muzzle: everything left of the cheek is pulled back."""
    return [(-0.13 + (x + 0.13) * 0.60, y + (0.012 if y > 0.27 else -0.010 if y < 0.2 else 0)) if x < -0.13 else (x, y) for x, y in pts]


def heights(n=360):
    t = (np.arange(n) + 0.5) / n * 2 * SPAN - SPAN
    X, Y = np.meshgrid(t, t)
    H = np.zeros((n, n), np.float32)
    seam = np.zeros((n, n), np.float32)

    def lay(h, base, height):
        """Stack a part; a soft crease forms where it overlaps what is behind it."""
        nonlocal H
        top = np.where(h > 0.02, base + height * h, 0)
        H = np.maximum(H, top)

    tail = [(0.24, -0.30), (0.36, -0.315), (0.445, -0.235), (0.43, -0.12), (0.365, -0.03), (0.365, 0.075), (0.43, 0.125), (0.485, 0.085)]
    lay(taper(X, Y, tail, 0.036, 0.024), 0.0, 0.52)
    lay(taper(X, Y, [(0.43, 0.125), (0.485, 0.085), (0.478, 0.045)], 0.030, 0.034), 0.02, 0.54)
    lay(taper(X, Y, [(-0.10, 0.02), (-0.20, -0.045), (-0.285, 0.005), (-0.325, 0.075)], 0.058, 0.036), 0.10, 0.55)
    for dx, dy in ((-0.352, 0.098), (-0.322, 0.118), (-0.292, 0.108)):
        lay(taper(X, Y, [(-0.318, 0.07), (dx, dy)], 0.026, 0.019), 0.16, 0.52)
    lay(inflate(fill(X, Y, curve(FAR_EAR))), 0.10, 0.45)
    lay(inflate(fill(X, Y, curve(BODY))), 0.10, 0.72)
    lay(taper(X, Y, [(-0.075, 0.02), (-0.095, -0.13), (-0.09, -0.25), (-0.10, -0.335)], 0.070, 0.036), 0.16, 0.70)
    for dx in (-0.165, -0.138, -0.108):
        lay(taper(X, Y, [(-0.10, -0.325), (dx, -0.345)], 0.026, 0.019), 0.16, 0.50)
    lay(inflate(fill(X, Y, curve(HAUNCH))), 0.24, 0.66)
    lay(taper(X, Y, [(0.14, -0.325), (0.04, -0.342), (-0.03, -0.342)], 0.036, 0.026), 0.20, 0.56)
    lay(inflate(fill(X, Y, curve(snub(HEAD)))), 0.30, 0.66)
    lay(taper(X, Y, [(-0.160, 0.312), (-0.218, 0.302)], 0.056, 0.046), 0.42, 0.58)
    lay(inflate(fill(X, Y, curve(EAR))), 0.40, 0.55)
    lay(taper(X, Y, [(-0.105, 0.392), (-0.165, 0.372)], 0.020, 0.015), 0.62, 0.42)  # brow
    H = np.where(H > 0, blur(blur(H)), H)
    body = H > 0.05

    def groove(pts, w, depth):
        c = curve(pts, 12, closed=False)
        g = np.zeros((n, n), np.float32)
        for k, (x, y) in enumerate(c):
            r = w * (0.35 + 0.65 * np.sin(np.pi * min(1, 0.15 + 0.85 * (1 - k / len(c)))))
            g = np.maximum(g, np.clip(1 - np.hypot(X - x, Y - y) / r, 0, 1))
        return depth * np.minimum(g * 1.6, 1)

    cut = np.zeros((n, n), np.float32)
    for s in STRIPES:
        cut = np.maximum(cut, groove(s, 0.0125, 0.11))
    cut = np.maximum(cut, groove([(-0.240, 0.268), (-0.205, 0.250), (-0.160, 0.236)], 0.014, 0.30))
    cut = np.maximum(cut, groove([(-0.035, 0.408), (-0.018, 0.455)], 0.016, 0.16))
    cut = np.maximum(cut, groove([(-0.182, 0.352), (-0.158, 0.360), (-0.130, 0.346)], 0.013, 0.24))
    H = np.where(body, np.maximum(H - cut, 0.06), H)
    H += 0.22 * np.sqrt(np.clip(1 - ((X + 0.156) ** 2 + (Y - 0.351) ** 2) / 0.011**2, 0, 1))
    H = np.maximum(H, np.where(((X + 0.250) / 1.25) ** 2 + (Y - 0.326) ** 2 < 0.0155**2, 1.02, 0))
    for x in (-0.232, -0.206):
        H = np.maximum(H, np.where((np.abs(X - x) < 0.010 * np.clip((Y - 0.222) / 0.036, 0, 1)) & (Y < 0.262), 0.86, 0))
    return blur(H)


if __name__ == "__main__":
    import sys

    from PIL import Image

    h = heights()
    gy, gx = np.gradient(h * 26)
    n = np.dstack([-gx, -gy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    l = np.array([-0.55, 0.6, 0.6]) / np.linalg.norm([-0.55, 0.6, 0.6])
    s = np.clip(n @ l, 0, 1)
    img = (np.clip(0.12 + 0.75 * s + 0.5 * s**24, 0, 1)[::-1] * 255).astype(np.uint8)
    Image.fromarray(img).resize((720, 720)).save(sys.argv[1])
