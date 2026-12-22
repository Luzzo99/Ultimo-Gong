"""Paints the shared skin masks in UV space: web/assets/head_a.png, head_b.png, body.png.

Regions are defined in 3D on the reference head (centimetres) and rasterised
through the UV map, so they land in the right place on every boxer.
  head_a: scalp hair, eyebrows, lips        head_b: moustache, chin, cheeks/jaw
  body:   areola, blush, body hair
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

sys.path.insert(0, os.path.dirname(__file__))
from build_boxers import Builder, normals
from roster import ROSTER

OUT = os.path.join(os.path.dirname(__file__), "..", "web", "assets")
# The head island is symmetric, so its masks are folded along the middle of the face:
# u starts at HEAD[0], |v - HEAD[1]| starts at 0, both span HEAD[2].
HEAD = (0.636, 0.4833, 0.36)


def head_faces(fu, uv):
    """Quads of the UV island that contains the nose."""
    n = len(uv)
    a = np.repeat(fu[:, 0], 3)
    g = coo_matrix((np.ones(len(a)), (a, fu[:, 1:].ravel())), shape=(n, n))
    lab = connected_components(g, directed=False)[1]
    nose = np.argmin(np.where(np.isin(np.arange(n), fu), np.hypot(uv[:, 0] - 0.879, uv[:, 1] - 0.484), 9))
    return lab[fu[:, 0]] == lab[nose]


def raster(uv, tri_uv, tri_p, attrs, size, crop):
    """Interpolates per-vertex attributes over UV triangles."""
    out = np.zeros((size, size, attrs.shape[1]), np.float32)
    hit = np.zeros((size, size), bool)
    t = (uv - np.array(crop[:2])) / crop[2] * size
    for tu, tp in zip(tri_uv, tri_p):
        a, b, c = t[tu]
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1
        x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, size - 1), min(y1, size - 1)
        if x0 > x1 or y0 > y1:
            continue
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9:
            continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        w0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den
        w1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den
        w2 = 1 - w0 - w1
        e = -0.02
        ok = (w0 >= e) & (w1 >= e) & (w2 >= e)
        val = w0[..., None] * attrs[tp[0]] + w1[..., None] * attrs[tp[1]] + w2[..., None] * attrs[tp[2]]
        out[y0:y1 + 1, x0:x1 + 1][ok] = val[ok]
        hit[y0:y1 + 1, x0:x1 + 1] |= ok
    return out, hit


def ramp(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def fill(img, hit):
    i = distance_transform_edt(~hit, return_distances=False, return_indices=True)
    return img[i[0], i[1]]


def curve_dist(x, y, pts, width):
    """Distance to a polyline divided by a width that varies along it."""
    pts = np.asarray(pts, float)
    best = np.full(x.shape, 9.0)
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        ab = b - a
        t = np.clip(((x - a[0]) * ab[0] + (y - a[1]) * ab[1]) / (ab @ ab), 0, 1)
        d = np.hypot(x - a[0] - t * ab[0], y - a[1] - t * ab[1])
        best = np.minimum(best, d / (width[i] + (width[i + 1] - width[i]) * t))
    return best


def save(name, *ch):
    im = np.stack([np.clip(c, 0, 1) for c in ch], -1)
    im = np.round(im[::-1] * 255).astype(np.uint8)
    path = os.path.join(OUT, name)
    Image.fromarray(im).save(path, optimize=True)
    print("wrote", name, os.path.getsize(path) // 1024, "KB")


def main():
    bd = Builder()
    v = bd.shape(ROSTER["p_nino"])
    n = normals(v, bd.f)
    v = (v - [0, v[np.unique(bd.f)][:, 1].min(), 0]) * 100
    f, fu = bd.f, bd.fuv
    tp = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
    tu = np.concatenate([fu[:, [0, 1, 2]], fu[:, [0, 2, 3]]])
    at = np.concatenate([v, n], 1).astype(np.float32)
    uv = bd.b.uv

    # ---- head -----------------------------------------------------------------
    hq = head_faces(fu, uv)
    hd = np.concatenate([hq, hq])
    mid = uv[fu[hq]][np.abs(v[f[hq]][:, :, 0]) < 1e-3][:, 1]
    print("middle of the face: v = %.4f (%.4f..%.4f)" % (np.median(mid), mid.min(), mid.max()))
    fold = np.stack([uv[:, 0], np.abs(uv[:, 1] - HEAD[1])], 1)
    print("head island reaches", fold[np.unique(fu[hq])].min(0).round(3), fold[np.unique(fu[hq])].max(0).round(3))
    img, hit = raster(fold, tu[hd], tp[hd], at, 1024, (HEAD[0], 0, HEAD[2]))
    img = fill(img, hit)
    x, y, z, nx, ny, nz = np.moveaxis(img, -1, 0)
    ax = np.abs(x)
    rng = np.random.default_rng(3)
    rough = lambda s: gaussian_filter(rng.standard_normal(x.shape), s) * s * 3.5
    az = np.rad2deg(np.arctan2(ax, z - 4.5))
    ear = (ax > 7.75) & (y < 169.9) & (y > 163.8)

    line = np.interp(az, [0, 14, 27, 37, 45, 55, 63, 65, 79, 81, 97, 101, 112, 180],
                     [176.2, 176.5, 177.2, 175.4, 173.2, 171.3, 170.4, 167.2, 166.6, 169.9, 169.9, 165.5, 162.6, 161.6])
    scalp = ramp(y - line + rough(6) * 0.07, -1.0, 1.25) * ~ear

    brow_d = curve_dist(ax, y, [(1.5, 170.0), (2.5, 170.3), (3.9, 170.75), (5.0, 170.7), (6.0, 170.15)],
                        [0.30, 0.40, 0.36, 0.25, 0.12])
    brow = (1 - ramp(brow_d + rough(1.4) * 0.12, 0.25, 1.5)) * (z > 9) * ramp(ax, 1.1, 2.1)

    # Lips: the red of the mouth between two bow-shaped edges.
    up = np.interp(ax, [0, 0.35, 0.8, 1.6, 2.3, 2.7], [162.28, 162.42, 162.52, 162.25, 161.95, 161.72])
    lo = np.interp(ax, [0, 0.8, 1.6, 2.3, 2.7], [160.35, 160.42, 160.78, 161.35, 161.72])
    lips = ramp(up - y, -0.10, 0.10) * ramp(y - lo, -0.12, 0.12) * (z > 11.5) * (1 - ramp(ax, 2.45, 2.8))
    save("head_a.png", scalp, brow, lips)

    r = rough(2.5) * 0.25
    must = ramp(163.95 - y + r, -0.2, 0.7) * ramp(y - up + 0.02, -0.02, 0.15) * (1 - ramp(ax + r, 2.3, 3.7)) * (z > 11)
    side = (1 - ramp(np.abs(ax - 3.15) + r, 0.35, 0.95)) * ramp(162.9 - y, -0.3, 0.6) * ramp(y - 158.5, 0, 1.2) * (z > 9)
    must = np.maximum(must, side * ramp(y - 160.4, -0.6, 0.6))
    chin = (1 - ramp(ax + r + (y - 159) * 0.12, 2.5, 3.5)) * ramp(lo - 0.12 - y, 0, 0.3) * ramp(y - 156.0 + r, 0, 0.8) * (z > 8.5)
    chin *= 1 - 0.65 * np.exp(-((ax - 1.35) / 0.5) ** 2 - ((y - 159.8) / 0.45) ** 2)
    chin = np.maximum(chin, side * ramp(160.9 - y, -0.6, 0.6))
    hi = np.interp(az, [0, 20, 32, 45, 58, 66, 78, 82], [160.0, 160.8, 161.4, 162.3, 164.3, 167.6, 167.6, 165.5])
    lw = np.interp(az, [0, 30, 55, 70, 80, 86], [156.2, 156.3, 157.2, 158.6, 160.4, 164.5])
    jaw = ramp(hi - y + r, -0.4, 1.7) * ramp(y - lw + r, -0.2, 0.9) * (1 - ramp(az, 80, 86)) * (z > 3) * ~ear
    # Hair does not grow from the lips.
    keep = 1 - ramp(lips, 0.1, 0.6)
    save("head_b.png", must * keep, chin * keep, jaw * keep)

    # ---- whole body -------------------------------------------------------------
    img, hit = raster(uv, tu, tp, at, 1024, (0, 0, 1))
    img = fill(img, hit)
    x, y, z, nx, ny, nz = np.moveaxis(img, -1, 0)
    ax = np.abs(x)
    U, V = np.meshgrid((np.arange(1024) + 0.5) / 1024, (np.arange(1024) + 0.5) / 1024)
    areola = np.zeros_like(x)
    for c in ((0.325, 0.699), (0.436, 0.699)):
        areola = np.maximum(areola, 1 - ramp(np.hypot(U - c[0], V - c[1]) * 1024, 6.0, 9.5))
    j = {k: a * 100 for k, a in bd.joints(v / 100).items()}
    d = lambda name: np.minimum(np.linalg.norm(img[..., :3] - j[name + "L"], axis=-1), np.linalg.norm(img[..., :3] - j[name + "R"], axis=-1))
    blush = 0.9 * np.exp(-(d("fore") / 5.5) ** 2) * (z < j["foreL"][2]) + 0.7 * np.exp(-(d("shin") / 7) ** 2) * (nz > 0)
    blush += 0.55 * np.exp(-(d("arm") / 8) ** 2) * (ny > 0) + 0.8 * ((ax > 7.6) & (y > 164) & (y < 170))
    blush += 0.9 * np.exp(-((x / 1.7) ** 2 + ((y - 165) / 1.6) ** 2)) * (z > 13) + 0.6 * np.exp(-(((ax - 4.6) / 2) ** 2 + ((y - 165.6) / 1.8) ** 2)) * (z > 8)
    blush += 0.35 * np.exp(-((x / 8) ** 2 + ((y - 146) / 5) ** 2)) * (nz > 0)
    front = ramp(nz, 0.1, 0.6)
    hair = front * np.exp(-(((ax - 4.5) / 6) ** 2 + ((y - 136) / 7) ** 2)) + front * np.exp(-((x / 1.3) ** 2)) * ramp(y, 98, 104) * (1 - ramp(y, 122, 132)) * 0.8
    el, wr = j["foreL"], j["handL"]
    q = np.stack([ax, y, z], -1)
    t = ((q - el) @ (wr - el)) / ((wr - el) @ (wr - el))
    hair += 0.6 * ((ax > 34) & (t > 0.1)) * ramp(t, 0.1, 0.4) * ramp(ny + nx * np.sign(x), -0.2, 0.6)
    hair += 0.5 * (y < 48) * ramp(y, 14, 22)
    save("body.png", areola, gaussian_filter(blush, 2), gaussian_filter(hair, 2))


if __name__ == "__main__":
    main()
