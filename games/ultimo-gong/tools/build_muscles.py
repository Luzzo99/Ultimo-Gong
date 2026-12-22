"""Sculpts the muscles every boxer shares and stores them as relief maps in UV space.

    python tools/build_muscles.py [--preview folder]

Each muscle is an outline drawn on the reference body, seen straight on (from the
back, the front, the side) or unrolled around a limb. Inside its outline it swells
like a cushion, so neighbours meet in a groove, the way real ones do. The maps cover
the left half of the body in the layout of build_uv.py; the right half mirrors it.

Output, all greyscale tiles stacked in one lossy WebP so nothing bleeds between them:
  web/assets/relief.webp    slope along u, slope along v, cavity     (1024 x 2048 each)
  web/assets/relief_h.png   the height itself, small, for moving vertices
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

sys.path.insert(0, os.path.dirname(__file__))
from build_boxers import BI, Builder, normals
from build_masks import fill, ramp
from roster import ROSTER

HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, "..", "web", "assets")


def split(quads, *attrs):
    """Every quad in four, attributes interpolated; vertices are not shared."""
    out = []
    for a in attrs:
        c = a[quads] if len(a) != len(quads) or a.ndim == 2 else a
        m = [(c[:, i] + c[:, (i + 1) % 4]) / 2 for i in range(4)]
        f = c.mean(1)
        out.append(np.concatenate([np.stack([c[:, i], m[i], f, m[i - 1]], 1) for i in range(4)]))
    return out


def raster_half(cuv, attr, w, h):
    """Interpolates corner attributes (faces, 4, k) over the left half of the layout."""
    out = np.zeros((h, w, attr.shape[2]), np.float32)
    hit = np.zeros((h, w), bool)
    t = np.stack([(cuv[..., 0] * 2 - 1) * w, cuv[..., 1] * h], -1)
    for tri in ((0, 1, 2), (0, 2, 3)):
        for q in range(len(t)):
            a, b, c = t[q][list(tri)]
            x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1
            x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1
            x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, w - 1), min(y1, h - 1)
            den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if x0 > x1 or y0 > y1 or abs(den) < 1e-9:
                continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            w0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den
            w1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den
            w2 = 1 - w0 - w1
            ok = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
            A = attr[q][list(tri)]
            val = w0[..., None] * A[0] + w1[..., None] * A[1] + w2[..., None] * A[2]
            out[y0:y1 + 1, x0:x1 + 1][ok] = val[ok]
            hit[y0:y1 + 1, x0:x1 + 1] |= ok
    return out, hit


class Body:
    """Position, normal and limb coordinates of every texel of the half map."""

    def __init__(self, w=1024):
        self.w, self.h = w, w * 2
        bd = Builder()
        ref = bd.shape(ROSTER["p_nino"])
        lift = ref[np.unique(bd.f)][:, 1].min()
        self.j = {k: v - [0, lift, 0] for k, v in bd.joints(ref).items()}
        n = normals(ref, bd.f)
        p = ref - [0, lift, 0]
        z = np.load(os.path.join(HERE, "_uv.npz"))
        cuv, isle = z["cuv"], z["isle"]
        left = np.where((isle >= 0) & (cuv[:, 0, 0] >= 0.5) & (isle < 4))[0]
        wt = bd.weights(ref)
        limb = np.stack([wt[:, [BI["armL"], BI["shoL"]]].sum(1), wt[:, [BI["foreL"], BI["twiL"], BI["handL"]]].sum(1) + 0.5 * wt[:, BI["elbL"]],
                         wt[:, [BI["thighL"], BI["hipL"]]].sum(1), wt[:, [BI["shinL"], BI["footL"]]].sum(1) + 0.5 * wt[:, BI["kneL"]]], 1)
        f = bd.f[left]
        at = np.concatenate([p, n, limb], 1)
        c2 = cuv[left]
        (uv1,), (at1,) = split(None or np.arange(len(f) * 4).reshape(-1, 4), c2.reshape(-1, 2)), split(np.arange(len(f) * 4).reshape(-1, 4), at[f].reshape(-1, at.shape[1]))
        img, hit = raster_half(uv1, at1, self.w, self.h)
        (il,), = [split(np.arange(len(f) * 4).reshape(-1, 4), np.repeat(isle[left].astype(float), 4)[:, None])]
        lab, _ = raster_half(uv1, il, self.w, self.h)
        self.hit = hit
        self.isle = np.where(hit, np.round(lab[..., 0]).astype(int), -1)
        img = fill(img, hit)
        self.p = img[..., :3]
        self.n = img[..., 3:6] / np.maximum(np.linalg.norm(img[..., 3:6], axis=-1, keepdims=True), 1e-6)
        self.limb = img[..., 6:10]


# ---- the sculpture ------------------------------------------------------------------
# space, outline, height (mm), edge (mm: how far the swelling takes to rise), fibres (mm)
#   B back view (x, y)      F front view (x, y)      W torso unrolled (degrees from the spine, y)
#   A upper arm, E forearm, T thigh, C calf: (metres from the joint above, degrees around)
#   A: 0 outside, 90 front, -90 back    E: 0 thumb side, 90 back of the hand    T, C: 0 front, 90 outside
M = [
    # -- back
    ("B", [(.003, 1.60), (.038, 1.60), (.056, 1.548), (.100, 1.515), (.160, 1.500), (.188, 1.486), (.150, 1.464), (.112, 1.443), (.093, 1.424), (.079, 1.386), (.064, 1.345), (.047, 1.298), (.029, 1.243), (.011, 1.198), (.003, 1.188)], 4.6, 19, .30),
    ("B", [(.004, 1.585), (.034, 1.585), (.056, 1.540), (.100, 1.508), (.150, 1.494), (.170, 1.484), (.132, 1.466), (.090, 1.452), (.050, 1.446), (.004, 1.456)], 3.6, 27, 0),
    ("B", [(.004, 1.446), (.048, 1.436), (.090, 1.436), (.084, 1.404), (.070, 1.366), (.046, 1.352), (.004, 1.366)], 3.6, 26, 0),
    ("B", [(.004, 1.352), (.030, 1.342), (.055, 1.338), (.044, 1.300), (.028, 1.250), (.008, 1.206)], 2.0, 18, 0),
    ("B", [(.086, 1.426), (.124, 1.438), (.160, 1.430), (.196, 1.404), (.212, 1.386), (.170, 1.374), (.124, 1.354), (.092, 1.344), (.074, 1.366)], 4.6, 27, .30),
    ("B", [(.090, 1.335), (.124, 1.345), (.168, 1.364), (.212, 1.377), (.216, 1.360), (.170, 1.334), (.124, 1.306), (.094, 1.312)], 4.0, 21, .25),
    ("W", [(24, 1.345), (36, 1.350), (50, 1.335), (62, 1.330), (76, 1.342), (92, 1.352), (101, 1.322), (100, 1.275), (93, 1.225), (81, 1.180), (65, 1.143), (47, 1.112), (31, 1.092), (25, 1.180)], 5.4, 30, .30),
    ("B", [(.006, .960), (.036, .960), (.054, 1.050), (.056, 1.130), (.048, 1.200), (.034, 1.270), (.018, 1.300), (.006, 1.200)], 4.8, 22, .12),
    ("B", [(.006, 1.50), (.026, 1.505), (.030, 1.56), (.026, 1.63), (.006, 1.63)], 1.6, 12, 0),
    # -- sides
    ("W", [(52, 1.108), (66, 1.135), (84, 1.170), (100, 1.205), (117, 1.200), (128, 1.165), (134, 1.110), (134, 1.050), (112, 1.025), (84, 1.030), (60, 1.050)], 4.4, 24, .30),
    ("W", [(103, 1.345), (112, 1.352), (126, 1.332), (133, 1.316), (124, 1.312), (110, 1.322)], 2.8, 10, .1),
    ("W", [(102, 1.316), (112, 1.316), (127, 1.302), (137, 1.284), (127, 1.279), (110, 1.290)], 3.4, 10, .1),
    ("W", [(100, 1.284), (111, 1.284), (127, 1.271), (138, 1.252), (127, 1.247), (108, 1.257)], 3.4, 10, .1),
    ("W", [(98, 1.251), (109, 1.251), (125, 1.240), (137, 1.221), (125, 1.216), (106, 1.224)], 3.0, 10, .1),
    ("W", [(94, 1.217), (106, 1.218), (121, 1.209), (133, 1.193), (121, 1.187), (102, 1.192)], 2.2, 10, .1),
    # -- chest
    ("F", [(.006, 1.446), (.055, 1.458), (.110, 1.450), (.158, 1.432), (.200, 1.408), (.228, 1.386), (.205, 1.378), (.150, 1.394), (.090, 1.408), (.030, 1.418), (.006, 1.420)], 5.0, 17, .35),
    ("F", [(.006, 1.414), (.030, 1.411), (.090, 1.401), (.150, 1.387), (.205, 1.371), (.196, 1.352), (.172, 1.326), (.142, 1.302), (.104, 1.290), (.060, 1.290), (.026, 1.302), (.006, 1.325)], 6.6, 22, .40),
    # -- belly
    ("F", [(.005, 1.284), (.030, 1.287), (.052, 1.276), (.066, 1.250), (.062, 1.236), (.034, 1.236), (.005, 1.240)], 4.4, 16, .08),
    ("F", [(.005, 1.234), (.034, 1.230), (.064, 1.230), (.068, 1.206), (.064, 1.184), (.034, 1.182), (.005, 1.186)], 5.2, 16, .08),
    ("F", [(.005, 1.180), (.034, 1.176), (.064, 1.178), (.067, 1.152), (.062, 1.130), (.034, 1.126), (.005, 1.130)], 5.2, 16, .08),
    ("F", [(.005, 1.124), (.034, 1.120), (.062, 1.124), (.062, 1.080), (.052, 1.020), (.040, .980), (.005, .975)], 3.8, 15, .1),
    # -- shoulder
    ("A", [(-.052, 52), (-.040, 92), (-.004, 108), (.030, 98), (.066, 70), (.100, 40), (.136, 10), (.100, 24), (.050, 40), (.000, 46), (-.036, 44)], 5.4, 14, .40),
    ("A", [(-.050, 38), (-.030, 40), (.000, 41), (.050, 34), (.098, 17), (.138, 2), (.098, -16), (.050, -34), (.000, -42), (-.030, -42), (-.050, -38)], 5.6, 14, .45),
    ("A", [(-.050, -52), (-.036, -48), (.000, -50), (.050, -42), (.100, -24), (.136, -6), (.106, -44), (.072, -74), (.036, -100), (-.004, -116), (-.040, -112)], 5.4, 14, .40),
    # -- upper arm
    ("A", [(.050, 112), (.072, 84), (.110, 62), (.160, 54), (.206, 62), (.244, 84), (.250, 100), (.210, 124), (.160, 136), (.110, 136), (.068, 128)], 6.4, 18, .20),
    ("A", [(.128, 26), (.160, 18), (.214, 20), (.246, 34), (.246, 54), (.206, 50), (.160, 44)], 3.8, 11, .15),
    ("A", [(.066, -62), (.096, -34), (.136, -14), (.176, -12), (.206, -30), (.212, -58), (.186, -76), (.140, -84), (.092, -84)], 6.2, 15, .30),
    ("A", [(.036, -132), (.062, -98), (.110, -91), (.160, -90), (.204, -88), (.214, -112), (.186, -140), (.130, -156), (.072, -154)], 5.6, 16, .25),
    # -- forearm
    ("E", [(-.052, 14), (-.020, -14), (.030, -26), (.080, -22), (.126, -6), (.160, 6), (.116, 20), (.060, 27), (.006, 28), (-.030, 26)], 4.8, 12, .20),
    ("E", [(-.022, 46), (.010, 36), (.060, 33), (.110, 28), (.160, 30), (.206, 48), (.170, 68), (.110, 80), (.050, 84), (.004, 76)], 4.4, 12, .22),
    ("E", [(.010, 100), (.050, 92), (.110, 88), (.170, 78), (.204, 92), (.160, 116), (.100, 132), (.040, 136)], 3.6, 11, .18),
    ("E", [(-.004, -62), (.040, -36), (.090, -32), (.140, -20), (.196, -36), (.160, -62), (.100, -84), (.036, -90)], 4.0, 12, .18),
    ("E", [(.000, -118), (.040, -99), (.100, -92), (.160, -72), (.204, -88), (.150, -122), (.090, -148), (.030, -154)], 4.2, 13, .18),
    # -- thigh and knee
    ("T", [(.05, 24), (.05, -20), (.20, -24), (.32, -15), (.392, 0), (.33, 17), (.20, 28)], 4.6, 18, .25),
    ("T", [(.10, 72), (.20, 38), (.30, 27), (.372, 26), (.412, 50), (.38, 78), (.29, 100), (.15, 112)], 5.4, 19, .30),
    ("T", [(.24, -34), (.31, -22), (.378, -16), (.424, -34), (.426, -62), (.380, -84), (.310, -80), (.25, -58)], 6.4, 17, .25),
    ("T", [(.10, 128), (.22, 120), (.34, 116), (.43, 112), (.44, 126), (.36, 150), (.24, 172), (.10, 176)], 4.2, 17, .20),
    ("T", [(.10, -176), (.24, -173), (.36, -152), (.44, -124), (.43, -108), (.33, -112), (.22, -118), (.10, -124)], 4.2, 17, .20),
    # -- calf
    ("C", [(.036, 14), (.090, 9), (.20, 7), (.31, 4), (.26, 28), (.18, 45), (.09, 50), (.044, 40)], 4.2, 12, .20),
    ("C", [(.050, 60), (.110, 56), (.20, 60), (.28, 68), (.22, 82), (.12, 84), (.056, 82)], 3.0, 10, .15),
    ("C", [(.004, 168), (.004, 128), (.050, 100), (.110, 94), (.160, 106), (.188, 134), (.192, 160), (.160, 174), (.080, 176)], 6.8, 18, .25),
    ("C", [(.004, -168), (.004, -128), (.060, -96), (.130, -88), (.180, -100), (.214, -128), (.218, -156), (.180, -174), (.080, -176)], 7.2, 18, .25),
    ("C", [(.120, 88), (.180, 96), (.220, 124), (.300, 150), (.330, 120), (.290, 96), (.200, 84)], 2.6, 12, .10),
]
# space, points, half width (mm), height (mm; below zero = a groove), softness
LINES = [
    ("F", [(.010, 1.474), (.050, 1.486), (.095, 1.482), (.140, 1.490), (.178, 1.497)], 7, 2.6),           # collar bone
    ("F", [(.040, 1.504), (.080, 1.506), (.120, 1.508)], 14, -2.6),                                         # hollow above it
    ("F", [(.012, 1.480), (.026, 1.520), (.046, 1.565), (.066, 1.610)], 10, 3.0),                           # sternomastoid
    ("F", [(.000, 1.455), (.000, 1.36), (.000, 1.29), (.000, 1.18), (.000, 1.05)], 5, -1.8),                # sternum, linea alba
    ("F", [(.014, 1.292), (.045, 1.272), (.078, 1.238), (.100, 1.200)], 8, 1.4),                            # edge of the ribs
    ("B", [(.000, 1.43), (.000, 1.30), (.000, 1.20), (.000, 1.08), (.000, .98)], 14, -2.0),                 # spine
    ("B", [(.108, 1.448), (.150, 1.468), (.188, 1.486)], 10, -0.8),                                         # ridge of the shoulder blade
    ("B", [(.080, 1.430), (.072, 1.385), (.074, 1.345), (.088, 1.322)], 13, -0.9),                          # inner edge of the shoulder blade
    ("A", [(.215, -72), (.245, -82), (.262, -88)], 13, -1.6),                                               # triceps tendon
    ("A", [(.258, -92), (.276, -92)], 10, 3.6),                                                             # elbow
    ("A", [(.246, -140), (.262, -146)], 8, 2.4),
    ("T", [(.434, 0), (.452, 0)], 20, 4.6),                                                                 # knee cap
    ("T", [(.420, 26), (.446, 30), (.468, 24)], 8, -2.0),
    ("T", [(.420, -26), (.446, -30), (.468, -24)], 8, -2.0),
    ("C", [(.020, 0), (.052, 0)], 9, 2.6),                                                                  # tendon below it
    ("C", [(.050, -4), (.14, -5), (.26, -4), (.34, -2)], 7, 1.6),                                           # shin
]
VEINS = [  # space, points, half width, height
    ("A", [(.080, 47), (.120, 53), (.150, 47), (.190, 57), (.225, 54), (.255, 66)], 1.5, 1.0),
    ("A", [(.150, 47), (.165, 66), (.200, 78), (.232, 92)], 1.2, .8),
    ("A", [(.110, 141), (.150, 146), (.200, 139), (.250, 131)], 1.3, .8),
    ("E", [(.010, -34), (.040, -29), (.070, -14), (.110, -12), (.150, -5), (.200, 4), (.250, 14)], 1.5, 1.1),
    ("E", [(.070, -14), (.095, 8), (.130, 24), (.170, 26), (.215, 38), (.255, 52)], 1.3, 1.0),
    ("E", [(.006, -46), (.045, -58), (.085, -49), (.130, -60), (.175, -52), (.225, -62)], 1.3, 1.0),
    ("E", [(.045, -58), (.075, -80), (.120, -96), (.170, -99), (.230, -106)], 1.4, .9),
    ("E", [(.130, 24), (.150, 52), (.190, 72), (.235, 84)], 1.2, .9),
    ("B", [(.176, 1.462), (.205, 1.452), (.232, 1.458)], 1.1, .4),
    ("F", [(.178, 1.452), (.196, 1.432), (.214, 1.396), (.236, 1.372)], 1.3, .7),
    ("F", [(.030, 1.085), (.044, 1.066), (.040, 1.036), (.054, 1.010)], 1.2, .6),
    ("C", [(.030, -62), (.080, -54), (.130, -61), (.190, -49), (.250, -41), (.310, -46)], 1.4, .9),
    ("C", [(.130, -61), (.160, -80), (.205, -84)], 1.2, .7),
    ("T", [(.320, -96), (.370, -92), (.420, -98), (.446, -91)], 1.4, .8),
]


class Spaces:
    """Flat coordinates (metres) of every texel in each drawing space, with a weight for where it holds."""

    def __init__(self, b):
        self.b = b
        j, p, n = b.j, b.p, b.n
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        body = np.isin(b.isle, (0, 1))
        self.map = {
            "B": (np.stack([x, y], -1), ramp(-n[..., 2], -.30, .10) * (b.isle != 3), 0),
            "F": (np.stack([x, y], -1), ramp(n[..., 2], -.30, .10) * (b.isle != 3), 0),
        }
        phi = np.rad2deg(np.arctan2(x, -(z - .030)))
        self.map["W"] = (np.stack([phi, y], -1), ramp(1 - b.limb[..., 0] - b.limb[..., 1], .25, .60) * body, .150)

        def limb(a, c, zero, front, r0, w):
            ax = (c - a) / np.linalg.norm(c - a)
            u = zero - (zero @ ax) * ax
            u /= np.linalg.norm(u)
            v = front - (front @ ax) * ax - (front @ u) * u
            v /= np.linalg.norm(v)
            q = p - a
            return np.stack([q @ ax, np.rad2deg(np.arctan2(q @ v, q @ u))], -1), w, r0

        arm, fore, thigh, shin = np.moveaxis(b.limb, -1, 0)
        up = np.array([0, 1.0, 0])
        self.map["A"] = limb(j["armL"], j["foreL"], np.array([.7, .7, 0]), np.array([0, 0, 1.0]), .050,
                             ramp(arm + fore * .8, .16, .45) * (b.isle != 3))
        thumb = j["thumbL"] - j["pinkyL"]
        ax = j["handL"] - j["foreL"]
        back = np.cross(ax, thumb)
        back *= np.sign(back @ np.array([1, 1, 0]))
        self.map["E"] = limb(j["foreL"], j["handL"], thumb, back, .042, ramp(fore + arm * .55, .30, .60) * (b.isle == 2))
        self.map["T"] = limb(j["thighL"], j["shinL"], np.array([0, 0, 1.0]), np.array([1.0, 0, 0]), .075, (b.isle == 3) * ramp(thigh + shin * .7, .2, .5))
        self.map["C"] = limb(j["shinL"], j["footL"], np.array([0, 0, 1.0]), np.array([1.0, 0, 0]), .052, (b.isle == 3) * ramp(shin + thigh * .5, .3, .6))

    def flat(self, space, pts, margin=.02):
        """Texels near an outline, in flat metres, and the outline in the same units."""
        c, w, r0 = self.map[space]
        pts = np.asarray(pts, float)
        ang = {"W": 0, "A": 1, "E": 1, "T": 1, "C": 1}.get(space)
        ok = (w > 0.01) & self.b.hit
        q = c[ok].astype(np.float64)
        if ang is not None:
            mid = pts[:, ang].mean()
            q[:, ang] = (q[:, ang] - mid + 180) % 360 - 180
            pts = pts.copy()
            pts[:, ang] -= mid
            q[:, ang] *= np.pi / 180 * r0
            pts[:, ang] *= np.pi / 180 * r0
        lo, hi = pts.min(0) - margin, pts.max(0) + margin
        near = ((q > lo) & (q < hi)).all(1)
        idx = np.flatnonzero(ok)[near]
        return idx, q[near], pts, w.ravel()[idx]


def spline(pts, closed, k=6):
    p = np.asarray(pts, float)
    n = len(p)
    out = []
    for i in range(n if closed else n - 1):
        a, b, c, d = (p[(i + o) % n] if closed else p[min(max(i + o, 0), n - 1)] for o in (-1, 0, 1, 2))
        for t in np.arange(k) / k:
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed:
        out.append(p[-1])
    return np.array(out)


def segdist(q, pts, closed):
    """Distance to a polyline, position along it, and (closed) whether the point is inside."""
    m = len(pts) if closed else len(pts) - 1
    best = np.full(len(q), 9.0)
    along = np.zeros(len(q))
    inside = np.zeros(len(q), bool)
    s = 0.0
    for i in range(m):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        ab = b - a
        L = np.hypot(*ab) + 1e-12
        t = np.clip(((q[:, 0] - a[0]) * ab[0] + (q[:, 1] - a[1]) * ab[1]) / (L * L), 0, 1)
        d = np.hypot(q[:, 0] - a[0] - t * ab[0], q[:, 1] - a[1] - t * ab[1])
        m2 = d < best
        best[m2] = d[m2]
        along[m2] = s + t[m2] * L
        s += L
        if closed:
            cross = (a[1] > q[:, 1]) != (b[1] > q[:, 1])
            xi = a[0] + (q[:, 1] - a[1]) * ab[0] / (ab[1] if abs(ab[1]) > 1e-12 else 1e-12)
            inside ^= cross & (q[:, 0] < xi)
    return best, along, inside


def value_noise(rng, x, y):
    g = rng.random((256, 256))
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    G = lambda a, b: g[a & 255, b & 255]
    return (G(xi, yi) * (1 - fx) + G(xi + 1, yi) * fx) * (1 - fy) + (G(xi, yi + 1) * (1 - fx) + G(xi + 1, yi + 1) * fx) * fy - .5


def blur(b, img, mm):
    """Gaussian blur in millimetres, island by island, without leaking over the borders."""
    out = np.zeros_like(img)
    for i, k in enumerate(DENSITY_ISLES):
        m = (b.isle == i).astype(np.float32)
        s = mm * k * b.w / 1024
        w = gaussian_filter(m, s)
        out += m * gaussian_filter(img * m, s) / np.maximum(w, 1e-4)
    return out


DENSITY_ISLES = [1.86, 1.43, 1.57, .95]  # texels per millimetre at full size (build_uv.py)


def sculpt(b):
    """Height in metres."""
    sp = Spaces(b)
    rng = np.random.default_rng(11)
    acc = np.zeros(b.w * b.h)
    fib = np.zeros(b.w * b.h)
    P = 3.0
    for space, pts, h, edge, fibre in M:
        idx, q, fl, w = sp.flat(space, pts)
        if not len(idx):
            print("  empty outline", space, pts[0])
            continue
        curve = spline(fl, True)
        d, _, ins = segdist(q, curve, True)
        e = edge / 1000
        t = np.clip(d / e, 0, 1) * ins
        deep = np.clip(d / max(d[ins].max(), 1e-4), 0, 1) * ins if ins.any() else 0
        c = (1 - (1 - t) ** 2.1) * .80 + .20 * deep
        acc[idx] += (np.maximum(c * h * w, 0)) ** P
        if fibre:  # strands along the long side of the outline
            u, _, vt = np.linalg.svd(fl - fl.mean(0), full_matrices=False)
            a = (q - fl.mean(0)) @ vt.T
            bend = a[:, 1] / (1 + np.abs(a[:, 0]) * 2.5)
            f = value_noise(rng, a[:, 0] / .050 + 90, bend / .0048 + 90) + .6 * value_noise(rng, a[:, 0] / .030 + 90, bend / .0026 + 90)
            fib[idx] += f * fibre * t * w
    H = acc.reshape(b.h, b.w) ** (1 / P) + fib.reshape(b.h, b.w)
    H = blur(b, H, 1.5)
    lines = np.zeros(b.w * b.h)
    for space, pts, hw, h in LINES:
        idx, q, fl, w = sp.flat(space, pts, hw * .003)
        d, s, _ = segdist(q, spline(fl, False), False)
        lines[idx] += np.exp(-(d / (hw / 1000)) ** 2) * h * w
    H = H + lines.reshape(b.h, b.w)
    # spinous processes: barely there, or they read as a row of stitches
    y, x = b.p[..., 1], b.p[..., 0]
    H += .22 * np.exp(-(x / .011) ** 2) * ramp(-b.n[..., 2], .2, .6) * ramp(y, 1.05, 1.12) * (1 - ramp(y, 1.46, 1.50)) * (.5 + .5 * np.cos(y / .0262 * 2 * np.pi))
    H += 3.0 * np.exp(-(x / .011) ** 2 - ((y - 1.502) / .012) ** 2) * (b.n[..., 2] < 0)
    # keep the size of the body: bulges out, grooves in
    H -= blur(b, H, 42) * .78
    veins = np.zeros(b.w * b.h)
    for space, pts, hw, h in VEINS:
        idx, q, fl, w = sp.flat(space, pts)
        c = spline(fl, False, 10)
        d, s, _ = segdist(q, c, False)
        L = s.max()
        taper = np.clip(np.minimum(s, L - s) / .012, 0, 1)
        veins[idx] = np.maximum(veins[idx], np.exp(-(d / (hw / 1000)) ** 2) * h * w * taper * (.75 + .5 * np.sin(s * 160 + hw * 9)))
    H += veins.reshape(b.h, b.w)
    return H / 1000 * b.hit, veins.reshape(b.h, b.w)


def bent(b, H):
    """Normals of the sculpted surface: the smooth ones, tilted by the slope of the relief."""
    du, dv = np.gradient(b.p, axis=1), np.gradient(b.p, axis=0)
    hu, hv = np.gradient(H, axis=1), np.gradient(H, axis=0)
    n = b.n
    r1, r2 = np.cross(dv, n), np.cross(n, du)
    det = (du * r1).sum(-1, keepdims=True)
    det = np.where(np.abs(det) < 1e-12, 1e-12, det)
    N = n - (r1 * hu[..., None] + r2 * hv[..., None]) / det
    return N / np.linalg.norm(N, axis=-1, keepdims=True)


def view(b, H, yaw=0.0, px=1.0, box=(-0.62, 0.62, 0.0, 1.85), light=(0.5, 0.65, 0.6), grid=0.0, col=(0.80, 0.62, 0.50), arm=True):
    """Shaded orthographic picture of the sculpted body (both halves), px pixels per millimetre."""
    N = bent(b, H)
    P = b.p + b.n * H[..., None]
    ok = b.hit
    P, N = P[ok], N[ok]
    P = np.concatenate([P, P * [-1, 1, 1]])
    N = np.concatenate([N, N * [-1, 1, 1]])
    c, s = np.cos(yaw), np.sin(yaw)
    R = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])
    P2, N2 = P @ R.T, N @ R.T
    L = np.array(light) / np.linalg.norm(light)
    w, h = int((box[1] - box[0]) * 1000 * px), int((box[3] - box[2]) * 1000 * px)
    ix = ((P2[:, 0] - box[0]) * 1000 * px).astype(int)
    iy = ((box[3] - P2[:, 1]) * 1000 * px).astype(int)
    m = (N2[:, 2] > 0.02) & (ix >= 0) & (ix < w) & (iy >= 0) & (iy < h)
    ix, iy, P2, N2, P = ix[m], iy[m], P2[m], N2[m], P[m]
    o = np.argsort(P2[:, 2])
    ix, iy, P2, N2, P = ix[o], iy[o], P2[o], N2[o], P[o]
    d = np.clip(N2 @ L, 0, 1)
    hv = L + [0, 0, 1]
    hv = hv / np.linalg.norm(hv)
    sp = np.clip(N2 @ hv, 0, 1) ** 28 * 0.35
    rim = np.clip(N2 @ np.array([-0.85, 0.2, -0.2]), 0, 1) * 0.35
    amb = 0.16 + 0.10 * N2[:, 1]
    sh = (d * 0.95 + amb + rim)[:, None] * np.array(col) + sp[:, None]
    if grid:
        for k in (0, 1):
            g = np.abs(P[:, k] / grid - np.round(P[:, k] / grid)) * grid < 0.0008
            big = np.abs(P[:, k] / (grid * 2) - np.round(P[:, k] / (grid * 2))) * grid * 2 < 0.0008
            sh[g] = sh[g] * 0.45
            sh[big] = [0.1, 0.25, 0.9] if k == 0 else [0.85, 0.1, 0.1]
    im = np.full((h, w, 3), 0.13)
    im[iy, ix] = sh
    got = np.zeros((h, w), bool)
    got[iy, ix] = True
    # close pin holes
    i = distance_transform_edt(~got, return_distances=True, return_indices=True)
    near = i[0] < 1.6
    im[near] = im[i[1][0][near], i[1][1][near]]
    return Image.fromarray((np.clip(im, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))


def sheet(b, H, path, px=1.0, legs=False):
    """Turned views on one picture."""
    if legs:
        a = [view(b, H, y, px * 1.6, (-.36, .36, .30, .80)) for y in (0, .9, np.pi, np.pi - .9)] + [view(b, H, y, px * 1.6, (x, x + .36, 1.0, 1.52)) for y, x in ((0, .20), (.8, .20), (np.pi, -.56), (np.pi - .8, -.46))]
    else:
        a = [view(b, H, y, px, (-.40, .40, .96, 1.62)) for y in (np.pi, np.pi - .6, 0, .7)]
    k = len(a) // 2
    o = Image.new("RGB", (sum(x.width for x in a[:k]), a[0].height + a[-1].height))
    for i, x in enumerate(a):
        o.paste(x, (sum(q.width for q in a[i // k * k:i]), i // k * a[0].height))
    o.save(path)


SLOPE = 0.7  # range of the stored slopes: height change per 1024 texels, in metres


def inside_grad(img, m, axis):
    """Differences that never look across the border of an island."""
    a, b = np.roll(img, 1, axis), np.roll(img, -1, axis)
    ma, mb = np.roll(m, 1, axis) == m, np.roll(m, -1, axis) == m
    d = np.where(ma & mb, (b - a) / 2, np.where(mb, b - img, np.where(ma, img - a, 0)))
    return d


def export(b, H, V):
    """Slopes and cavity as greyscale tiles, plus the small height map for the vertices."""
    k = b.w
    su, sv = inside_grad(H, b.isle, 1) * k, inside_grad(H, b.isle, 0) * k
    ok = b.isle >= 0
    print("slopes: 99.9%% within %.2f, clipped %.3f%%" % (np.quantile(np.abs(su[ok]), .999), (np.maximum(np.abs(su), np.abs(sv))[ok] > SLOPE).mean() * 100))
    cav = (blur(b, H, 7) - H) / .0032 * .6 + (blur(b, H, 2.5) - H) / .0011 * .4
    tiles = [fill(t, ok) for t in (su / SLOPE * .5 + .5, sv / SLOPE * .5 + .5, cav * .5 + .5)]
    im = np.concatenate([t[::-1] for t in tiles])
    path = os.path.join(OUT, "relief.webp")
    Image.fromarray(np.round(np.clip(im, 0, 1) * 255).astype(np.uint8)).convert("RGB").save(path, quality=90, method=6)
    print("wrote relief.webp", im.shape, os.path.getsize(path) // 1024, "KB")
    s = b.w // 256
    small = fill(blur(b, H, 2.2), ok)
    small = small.reshape(b.h // s, s, b.w // s, s).mean((1, 3))
    path = os.path.join(OUT, "relief_h.png")
    Image.fromarray(np.round(np.clip(small / .016 + .5, 0, 1)[::-1] * 255).astype(np.uint8)).save(path, optimize=True)
    print("wrote relief_h.png", os.path.getsize(path) // 1024, "KB")


if __name__ == "__main__":
    look = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
    b = Body(512 if look else 1024)
    H, V = sculpt(b)
    print("height %.1f .. %.1f mm" % (H.min() * 1000, H.max() * 1000))
    if look:
        sheet(b, H, look + "_a.png", b.w / 512)
        sheet(b, H, look + "_b.png", b.w / 512, True)
    else:
        export(b, H, V)
