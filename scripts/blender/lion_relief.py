"""Roaring lion head (height field), an original drawing for the reverse of the Events coin.

Same method as tiger_relief.py: heights(n) returns an n x n array over [-0.55, 0.55], row 0 at
the bottom. The face is mirror-symmetric; the mane is three rings of tapering, swept locks.
"""
import math

import numpy as np

import tiger_relief
from tiger_relief import SPAN, blur, curve, fill, inflate

FACE = [(0, 0.225), (0.085, 0.225), (0.15, 0.185), (0.185, 0.115), (0.18, 0.035), (0.155, -0.045), (0.145, -0.13), (0.125, -0.215), (0.075, -0.285), (0, -0.305)]
MOUTH = [(0, -0.062), (0.045, -0.078), (0.092, -0.085), (0.112, -0.125), (0.102, -0.185), (0.07, -0.232), (0, -0.248)]
NOSE = [(0, 0.022), (0.038, 0.026), (0.052, 0.008), (0.034, -0.018), (0.012, -0.036), (0, -0.038)]
EYE = [(0.052, 0.092), (0.075, 0.108), (0.104, 0.114), (0.128, 0.110), (0.108, 0.090), (0.078, 0.083)]
TONGUE = [(0, -0.150), (0.042, -0.160), (0.052, -0.195), (0.036, -0.228), (0, -0.236)]
EAR = [(0.128, 0.215), (0.150, 0.285), (0.195, 0.305), (0.232, 0.270), (0.225, 0.205), (0.180, 0.165)]


def taper(X, Y, pts, r0, r1, per=14):
    """tiger_relief.taper on just the box the limb covers."""
    c, r = curve(pts, 6, closed=False), max(r0, r1)
    box = (X > c[:, 0].min() - r) & (X < c[:, 0].max() + r) & (Y > c[:, 1].min() - r) & (Y < c[:, 1].max() + r)
    out = np.zeros(X.shape, np.float32)
    out[box] = tiger_relief.taper(X[box], Y[box], pts, r0, r1, per)
    return out


def both(pts):
    """Closed outline from its right half (which starts and ends on the centre line)."""
    return pts + [(-x, y) for x, y in pts[-2:0:-1]]


def heights(n=480):
    t = (np.arange(n) + 0.5) / n * 2 * SPAN - SPAN
    X, Y = np.meshgrid(t, t)
    A = np.abs(X)
    H = np.zeros((n, n), np.float32)

    def lay(h, base, height):
        nonlocal H
        H = np.maximum(H, np.where(h > 0.02, base + height * h, 0))

    def cover(h, base, height, edge=0.05):
        """Like lay(), but sinks a crease round the part so it reads as in front."""
        nonlocal H
        m = np.clip(h / edge, 0, 1)
        H = H * (1 - m) + (base + height * h) * m

    # Mane, back ring to front. Locks sweep down the sides and stand up on the crown.
    for count, r0, r1, width, base, rise, off, sweep in ((22, 0.27, 0.500, 0.050, 0.02, 0.36, 0.0, 0.20), (20, 0.22, 0.425, 0.047, 0.14, 0.40, 0.5, 0.17), (18, 0.17, 0.335, 0.043, 0.27, 0.42, 0.0, 0.13)):
        for k in range(count):
            a = math.pi * (k + 0.25 + off * 0.5) / count  # 0 = crown, pi = chin
            wob = 1 + 0.055 * math.sin(k * 2.4 + count)
            pts = []
            for f in (0, 0.35, 0.7, 1):
                b = a + sweep * math.sin(a) * f * f + 0.05 * math.sin(k * 1.7) * f
                r = (r0 + (r1 - r0) * f) * wob
                pts.append((math.sin(b) * r, math.cos(b) * r * (1.0 if a < 1.6 else 1.03) - 0.005))
            h = taper(A, Y, pts, width, 0.006, per=12)
            line = taper(A, Y, [(p[0] * 0.995, p[1]) for p in pts], width * 0.30, 0.003, per=12)
            cover(h, base, rise)
            H = np.where(line > 0.05, H - 0.075 * line, H)

    lion = lambda pts: fill(X, Y, curve(both(pts)))
    side = lambda pts: fill(A, Y, curve(pts))
    cover(inflate(side(EAR), steps=70), 0.42, 0.30)
    H = np.where(side([(0.165, 0.222), (0.178, 0.265), (0.202, 0.268), (0.208, 0.225)]), H - 0.16, H)
    face = inflate(lion(FACE), flat=0.6)
    cover(face, 0.44, 0.42, 0.12)
    # Crown locks rising from the hairline, longest in the middle.
    for x, dx, y0, y1, w in ((0.168, 0.075, 0.150, 0.262, 0.026), (0.135, 0.062, 0.178, 0.318, 0.030), (0.095, 0.046, 0.192, 0.362, 0.032), (0.050, 0.026, 0.198, 0.395, 0.032), (0.0, 0.0, 0.196, 0.418, 0.031)):
        lock = [(x, y0), (x + dx * 0.25, y0 + (y1 - y0) * 0.4), (x + dx * 0.6, y0 + (y1 - y0) * 0.75), (x + dx, y1)]
        cover(taper(A, Y, lock, w, 0.005), 0.46, 0.40)
        H -= 0.07 * taper(A, Y, lock, w * 0.28, 0.003)
    # Forehead, heavy brows knitted toward the nose, cheekbones.
    lay(taper(A, Y, [(0.022, 0.165), (0.026, 0.140), (0.030, 0.110)], 0.024, 0.022), 0.52, 0.36)
    lay(taper(A, Y, [(0.028, 0.104), (0.075, 0.138), (0.130, 0.156), (0.165, 0.135)], 0.027, 0.015), 0.56, 0.48)
    lay(taper(A, Y, [(0.145, 0.055), (0.120, 0.010), (0.112, -0.050)], 0.040, 0.026), 0.44, 0.42)
    # Bridge of the nose, wrinkles of the snarl.
    lay(taper(X, Y, [(0, 0.130), (0, 0.075), (0, 0.020)], 0.030, 0.044), 0.60, 0.42)
    for y in (0.066, 0.045):
        g = taper(A, Y, [(0.020, y), (0.052, y - 0.008), (0.074, y - 0.028)], 0.007, 0.004)
        H -= 0.13 * g
    # Muzzle pads, then the open mouth cut below them.
    lay(taper(A, Y, [(0.030, -0.040), (0.066, -0.052), (0.094, -0.078)], 0.048, 0.030), 0.60, 0.50)
    lay(taper(A, Y, [(0, -0.268), (0.05, -0.258), (0.092, -0.215)], 0.034, 0.020), 0.56, 0.40)
    H = np.where(H > 0, blur(blur(H, 2)), H)
    mouth = lion(MOUTH)
    H = np.where(mouth, 0.12, H)
    cover(inflate(lion(TONGUE), steps=60), 0.20, 0.34)
    H = np.where(mouth & (np.abs(X) < 0.004) & (Y > -0.225) & (Y < -0.155), H - 0.09, H)
    # Eyes: deep socket, bright ball, slit pupil.
    H = np.where(blur(blur(side(EYE).astype(np.float32), 2), 2) > 0.02, np.minimum(H, 0.55), H)
    cover(inflate(side(EYE), steps=40), 0.58, 0.26)
    H = np.where(np.hypot(A - 0.092, Y - 0.101) < 0.0075, 0.46, H)
    cover(inflate(lion(NOSE), steps=60), 0.80, 0.30)
    H = np.where(np.hypot((A - 0.026) / 1.4, Y + 0.004) < 0.009, 0.62, H)
    H = np.where((np.abs(X) < 0.0035) & (Y < -0.034) & (Y > -0.066), 0.70, H)
    # Teeth: long canines, short incisors between them.
    for x0, y0, y1, r in ((0.060, -0.076, -0.152, 0.0165), (0.052, -0.232, -0.176, 0.0135)):
        cover(taper(A, Y, [(x0, y0), (x0 - 0.001, (y0 + y1) / 2), (x0 - 0.006, y1)], r, 0.003), 0.66, 0.44)
    for x in (0.010, 0.029):
        cover(taper(A, Y, [(x, -0.072), (x, -0.090)], 0.0095, 0.007), 0.60, 0.32)
        cover(taper(A, Y, [(x * 0.9, -0.237), (x * 0.9, -0.224)], 0.008, 0.006), 0.52, 0.26)
    # Whisker dots.
    for x, y in ((0.052, -0.040), (0.070, -0.050), (0.060, -0.060), (0.084, -0.066)):
        H = np.where(np.hypot(A - x, Y - y) < 0.0045, H - 0.10, H)
    return blur(np.maximum(H, 0))


if __name__ == "__main__":
    # python lion_relief.py            writes the wall banner's stencil (public/events/lion-stencil.webp)
    # python lion_relief.py <out.png>  writes a shaded check picture instead
    import os
    import sys

    from PIL import Image

    h = heights()
    if len(sys.argv) < 2:
        # Painted-stencil look: raised planes catch the paint, creases stay bare.
        low = h.copy()
        for _ in range(6):
            low = blur(low, 5)
        ink = np.clip((h - low) * 5 + 0.62, 0, 1) * (h > 0.06)
        out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/events/lion-stencil.webp")
        Image.fromarray((ink[::-1] * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(out, quality=80)
        sys.exit()
    gy, gx = np.gradient(h * 30)
    nrm = np.dstack([-gx, -gy, np.ones_like(h)])
    nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    l = np.array([-0.5, 0.65, 0.6]) / np.linalg.norm([-0.5, 0.65, 0.6])
    s = np.clip(nrm @ l, 0, 1)
    img = (np.clip(0.1 + 0.25 * h + 0.6 * s + 0.45 * s**24, 0, 1)[::-1] * 255).astype(np.uint8)
    Image.fromarray(img).resize((800, 800)).save(sys.argv[1])
