"""Small signed-distance toolkit: shapes, blends and a surface-nets mesher."""
import numpy as np


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def ellipsoid(p, c, r):
    q = (p - c) / r
    k0 = np.linalg.norm(q, axis=-1)
    k1 = np.linalg.norm(q / r, axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)


def capsule(p, a, b, ra, rb):
    a, b = np.asarray(a, float), np.asarray(b, float)
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + t[..., None] * ab), axis=-1) - (ra + (rb - ra) * t)


def chain(p, pts, rad, k=0.0):
    """Tube through several points with a radius at each of them."""
    d = None
    for i in range(len(pts) - 1):
        c = capsule(p, pts[i], pts[i + 1], rad[i], rad[i + 1])
        d = c if d is None else (np.minimum(d, c) if k <= 0 else smin(d, c, k))
    return d


def curve(points, n):
    """Catmull-Rom through the points, n samples per span."""
    q = np.asarray(points, float)
    q = np.vstack([2 * q[0] - q[1], q, 2 * q[-1] - q[-2]])
    out = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = q[i - 1:i + 3]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [q[-2]])


def grid(lo, hi, step):
    ax = [np.arange(l, h + step, step) for l, h in zip(lo, hi)]
    return ax, np.stack(np.meshgrid(*ax, indexing="ij"), -1)


def surface_nets(d, ax):
    """Quads on the zero level of a sampled field. Returns vertices and faces."""
    nx, ny, nz = d.shape
    ins = d < 0
    step = ax[0][1] - ax[0][0]
    org = np.array([a[0] for a in ax])
    acc = np.zeros((nx - 1, ny - 1, nz - 1, 3))
    cnt = np.zeros((nx - 1, ny - 1, nz - 1))
    I, J, K = np.meshgrid(np.arange(nx - 1), np.arange(ny - 1), np.arange(nz - 1), indexing="ij")
    base = np.stack([I, J, K], -1).astype(float)
    corner = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    for a in corner:
        for b in corner:
            if sum(b) - sum(a) == 1 and all(y >= x for x, y in zip(a, b)):
                da = d[a[0]:nx - 1 + a[0], a[1]:ny - 1 + a[1], a[2]:nz - 1 + a[2]]
                db = d[b[0]:nx - 1 + b[0], b[1]:ny - 1 + b[1], b[2]:nz - 1 + b[2]]
                on = (da < 0) != (db < 0)
                t = np.where(on, da / np.where(on, da - db, 1), 0)
                pt = base + np.array(a) + t[..., None] * (np.array(b) - np.array(a))
                acc += pt * on[..., None]
                cnt += on
    used = cnt > 0
    idx = -np.ones(used.shape, int)
    idx[used] = np.arange(used.sum())
    v = acc[used] / cnt[used][:, None] * step + org
    faces = []
    for axis in range(3):
        o = [i for i in range(3) if i != axis]
        sl0, sl1 = [slice(None)] * 3, [slice(None)] * 3
        sl0[axis], sl1[axis] = slice(0, -1), slice(1, None)
        a, b = ins[tuple(sl0)], ins[tuple(sl1)]
        cross = a != b
        pos = np.argwhere(cross)
        ok = (pos[:, o[0]] > 0) & (pos[:, o[1]] > 0) & (pos[:, o[0]] < used.shape[o[0]]) & (pos[:, o[1]] < used.shape[o[1]])
        pos = pos[ok]
        flip = a[tuple(pos.T)]
        e0, e1 = np.zeros(3, int), np.zeros(3, int)
        e0[o[0]], e1[o[1]] = 1, 1
        q = [idx[tuple((pos - x).T)] for x in (e0 * 0, e0, e0 + e1, e1)]
        q = np.stack(q, 1)
        if axis == 1:
            flip = ~flip
        q[~flip] = q[~flip][:, ::-1]
        faces.append(q)
    f = np.concatenate(faces)
    return v, f[(f >= 0).all(1)]


def gradient(fn, p, e=5e-4):
    g = np.stack([fn(p + np.eye(3)[i] * e) - fn(p - np.eye(3)[i] * e) for i in range(3)], -1)
    return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)
