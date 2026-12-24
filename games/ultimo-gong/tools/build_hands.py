"""Hands in boxing wraps: a loosely closed fist and the bandage wound round it, strip by strip -> web/assets/hands.js

The hand is the CC0 base mesh of MakeHuman (see mh.py), the fingers are bent with its CC0 finger weights. Everything else is made here:
  1. the fist: fingers and thumb closed, the flesh folded where a joint bends and kept apart between finger and finger;
  2. two smooth forms the cloth can lie on, taken from distance volumes: the hand with and without its thumb, hollows bridged like taut cloth does;
  3. the strips: each one a way round the hand. It lies on everything wound before it, pulled tight, and lifts the ground for the next one;
  4. the light that reaches every point from all around, baked; what no eye can see is thrown away;
  5. packing: strips as grids of small steps, the skin of the fingers as a cage the game refines once.

    MAKEHUMAN_DATA=/path/to/makehuman/data python3 tools/build_hands.py        (two minutes; numpy and scipy)

Space of the hand, the one of the gloves: the wrist at the origin, +Z to the middle knuckle, +Y the back of the hand, thumb at -X (left hand), metres.
"""
import base64
import json
import os
import sys
import time

import numpy as np
import scipy.sparse as sp
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mh
from build_boxers import Builder, normals
from roster import ROSTER
from sdf import curve, smax, smin, surface_nets

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "assets", "hands.js")
T0 = time.time()
DEG = np.pi / 180


def say(*a):
    print(f"{time.time() - T0:6.1f}s", *a, flush=True)


def unit(a):
    a = np.asarray(a, float)
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


# ---- 1. the fist ---------------------------------------------------------------------------------------------------
# Bend of the three joints in degrees, then how the finger fans out and rolls; the thumb by the way its three bones point.
FINGERS = {2: ((75, 94, 46), 4.0, 13), 3: ((76, 96, 46), 0.5, 3), 4: ((77, 96, 46), -3.0, -5), 5: ((79, 93, 46), -7.0, -13)}
THUMB = ((-0.20, -0.80, 0.56), (0.36, -0.50, 0.785), (0.80, 0.13, 0.58))
SHIFT = {2: (0.0015, 0, 0), 4: (-0.0005, 0, 0), 5: (-0.0025, 0, 0)}  # knuckles closer together than on the open hand

bd = Builder()
base = bd.b
weights = json.load(open(mh.DATA + "/rigs/default_weights.mhw"))["weights"]


def group(v, n):
    return v[base.group_verts("joint-l-" + n)].mean(0)


def hand_frame(v):
    h, k, p = group(v, "hand"), group(v, "finger-3-1"), group(v, "finger-5-1")
    z = unit(k - h)
    x = unit(np.cross(np.cross(k - p, k - h), z))
    return h, np.stack([x, np.cross(z, x), z], 1), np.linalg.norm(k - h)


body = bd.shape(ROSTER["p_nino"])
wrist, axes, LENGTH = hand_frame(body)
H = (body - wrist) @ axes  # the open hand
J = {f: [H[base.group_verts(f"joint-l-finger-{f}-{k}")].mean(0) for k in (1, 2, 3, 4)] for f in range(1, 6)}
keep = (H[bd.f][..., 2] > -0.10).all(1) & (body[bd.f][..., 0] > 0.3).all(1)
F = bd.f[keep]
USED, inv = np.unique(F, return_inverse=True)
F = inv.reshape(F.shape)
near_ = bd.adj[USED][:, USED]
AVG = sp.diags(1 / np.maximum(np.asarray(near_.sum(1)).ravel(), 1)) @ near_


def bone_frame(axis, d):
    d = unit(d)
    a = unit(axis - d * (axis @ d))
    return np.stack([a, np.cross(d, a), d], 1)


def qmul(a, b):
    w1, x1, y1, z1 = np.moveaxis(a, -1, 0)
    w2, x2, y2, z2 = np.moveaxis(b, -1, 0)
    return np.stack([w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2, w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2, w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2, w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2], -1)


def close(fingers=FINGERS):
    """The hand with its fingers bent: vertices USED, and the joints of each finger."""
    bones, path = {}, {}
    for f in range(1, 6):
        j = J[f]
        d = [j[k + 1] - j[k] for k in range(3)]
        a0 = unit(np.cross(d[2], d[0]))
        if f > 1:
            bends, yaw, roll = fingers[f]
            turn = Rotation.from_rotvec([0, yaw * DEG, 0]).as_matrix() @ Rotation.from_rotvec([0, 0, roll * DEG]).as_matrix()
            to = [(turn @ np.array([-1.0, 0, 0]), turn @ np.array([0, -np.sin(a), np.cos(a)])) for a in np.cumsum(bends) * DEG]
            a0 = -a0 if a0[0] > 0 else a0
        else:
            dd = [unit(x) for x in THUMB]
            to = [(unit(np.cross(dd[2], dd[1])), x) for x in dd]
        pts = [j[0] + np.array(SHIFT.get(f, (0, 0, 0)))]
        frames = [bone_frame(*t) for t in to]
        for k in range(3):
            bones[f"finger{f}-{k + 1}.L"] = (j[k], frames[k] @ bone_frame(a0, d[k]).T, pts[-1])
            pts.append(pts[-1] + frames[k][:, 2] * np.linalg.norm(d[k]))
        path[f] = (np.array(pts), frames)
    # dual quaternions: a joint that bends 90 degrees keeps its thickness
    n = bd.n
    acc, ws, best, ref, T = np.zeros((n, 8)), np.zeros(n), np.zeros(n), np.zeros((n, 4)), []
    ref[:, 0] = 1
    for name, lst in weights.items():
        if not name.endswith(".L"):
            continue
        i, w = np.array([x[0] for x in lst]), np.array([x[1] for x in lst])
        c, Q, to = bones.get(name, (np.zeros(3), np.eye(3), np.zeros(3)))
        q = Rotation.from_matrix(Q).as_quat()[[3, 0, 1, 2]]
        q = q if q[0] >= 0 else -q
        T.append((i, w, np.r_[q, 0.5 * qmul(np.r_[0, to - Q @ c], q)]))
        m = w > best[i]
        best[i[m]], ref[i[m]] = w[m], q
    for i, w, dq in T:
        s = np.sign((ref[i] * dq[:4]).sum(1))
        s[s == 0] = 1
        acc[i] += dq[None] * (w * s)[:, None]
        ws[i] += w
    ln = np.maximum(np.linalg.norm(acc[:, :4], axis=1, keepdims=True), 1e-9)
    r, t = acc[:, :4] / ln, acc[:, 4:] / ln
    cj = r * [1, -1, -1, -1]
    v = qmul(qmul(r, np.c_[np.zeros(n), H]), cj)[:, 1:] + 2 * qmul(t, cj)[:, 1:]
    v = np.where((ws > 0)[:, None], v, H)
    own = np.zeros((n, 16))  # three bones of five fingers, then the hand
    for f in range(1, 6):
        for k in range(3):
            for i, w in weights[f"finger{f}-{k + 1}.L"]:
                own[i, (f - 1) * 3 + k] = w
    own[:, 15] = np.clip(1 - own[:, :15].sum(1), 0, 1)
    p, own = v[USED], own[USED]

    def fold(gap=0.0002):  # the inner side of a bent joint meets at the plane that halves the angle
        for f in range(1, 6):
            P, fr = path[f]
            for k in (1, 2):
                a = own[:, 15] + own[:, (f - 1) * 3:(f - 1) * 3 + k].sum(1)
                b = own[:, (f - 1) * 3 + k:f * 3].sum(1)
                d0, d1 = fr[k - 1][:, 2], fr[k][:, 2]
                m, inner = unit(d0 + d1), unit(d1 - d0)
                t, i = (p - P[k]) @ m, (p - P[k]) @ inner
                for side, o in ((-1, a), (1, b)):
                    bad = (a + b > 0.6) & (b > 0.02) & (o > 0.5) & (t * side < gap) & (i > 0.0005)
                    p[bad] -= np.outer(t[bad] - side * gap, m)

    def apart(gap=0.00015):  # fingers side by side press on each other: neither goes past the plane between them
        for f in range(2, 5):
            (P, fr), (Q, gr) = path[f], path[f + 1]
            for k in range(3):
                for kk in range(3):
                    c0, c1 = (P[k] + P[k + 1]) / 2, (Q[kk] + Q[kk + 1]) / 2
                    if np.linalg.norm(c0 - c1) > 0.034:
                        continue
                    n = unit(-fr[k][:, 0] - gr[kk][:, 0])
                    n = n if n[0] > 0 else -n
                    for ff, sg, kq in ((f, 1, k), (f + 1, -1, kk)):
                        t = (p - (c0 + c1) / 2) @ n * sg
                        bad = (own[:, (ff - 1) * 3 + kq] > 0.5) & (t > -gap)
                        p[bad] -= np.outer((t[bad] + gap) * sg, n)

    for _ in range(2):
        apart()
        fold()
    mix = np.zeros(len(p))  # the flesh evens out where joints fold
    for f in range(1, 6):
        o = own[:, (f - 1) * 3:f * 3]
        mix = np.maximum(mix, np.maximum(np.minimum(o[:, 0], o[:, 1]), np.minimum(o[:, 1], o[:, 2])) * 2)
        mix = np.maximum(mix, np.minimum(own[:, 15], o[:, 0]) * 1.2)
    mix = np.clip(mix, 0, 1)[:, None]
    for _ in range(2):
        p = p + 0.5 * mix * (AVG @ p - p)
        p = p - 0.35 * mix * (AVG @ p - p)
    apart()
    fold()
    return p, path


def nails():
    """Vertices of the five nails: flat islands of the last bone, framed by the groove round them (found on the open hand)."""
    p = H[USED]
    fc = p[F].mean(1)
    fn = unit(np.cross(p[F[:, 2]] - p[F[:, 0]], p[F[:, 3]] - p[F[:, 1]]))
    sides = {}
    for i, q in enumerate(F):
        for k in range(4):
            sides.setdefault(tuple(sorted((q[k], q[(k + 1) % 4]))), []).append(i)
    nb = [[] for _ in F]
    for a in sides.values():
        if len(a) == 2:
            hollow = (fc[a[1]] - fc[a[0]]) @ (fn[a[0]] - fn[a[1]]) > 0
            nb[a[0]].append((a[1], hollow))
            nb[a[1]].append((a[0], hollow))
    mark = np.zeros(len(p))
    for f in range(1, 6):
        d = J[f][3] - J[f][2]
        t = (fc - J[f][2]) @ d / (d @ d)
        best = []
        for i in np.nonzero((np.linalg.norm(np.cross(fc - J[f][2], unit(d)), axis=1) < 0.013) & (t > 0.5) & (t < 0.95))[0]:
            grow, seen = [i], {i}
            while grow and len(seen) < 60:
                a = grow.pop()
                for b, hollow in nb[a]:
                    if b not in seen and fn[a] @ fn[b] > np.cos((10 if hollow else 36 if f == 2 else 22) * DEG) and fn[b] @ fn[i] > np.cos((50 if f == 2 else 40) * DEG):
                        seen.add(b)
                        grow.append(b)
            if len(best) < len(seen) <= 40 and t[list(seen)].min() >= 0.30:
                best = list(seen)
        mark[np.unique(F[best])] = 1
    return mark


def refine(p, f):
    """One Catmull-Clark step, as mesh.js does it: old points, edges, faces."""
    n = len(p)
    fc = p[f].mean(1)
    e = np.sort(np.concatenate([f[:, [i, (i + 1) % 4]] for i in range(4)]), 1)
    q = np.tile(np.arange(len(f)), 4)
    E, ei = np.unique(e, axis=0, return_inverse=True)
    ei = ei.ravel()
    cnt = np.bincount(ei)
    add = lambda i, a, m: np.stack([np.bincount(i, a[:, k], m) for k in range(3)], 1)
    mid = p[E].mean(1)
    ep = np.where((cnt == 2)[:, None], (p[E].sum(1) + add(ei, fc[q], len(E))) / 4, mid)
    val, fv = np.bincount(E.ravel(), minlength=n), np.bincount(f.ravel(), minlength=n)
    fm = add(f.ravel(), np.repeat(fc, 4, 0), n) / np.maximum(fv, 1)[:, None]
    rm = add(E.ravel(), np.repeat(mid, 2, 0), n) / np.maximum(val, 1)[:, None]
    rim = np.zeros(n, bool)
    rim[E[cnt == 1].ravel()] = True
    rs = add(E[cnt == 1].ravel(), np.repeat(mid[cnt == 1], 2, 0), n)
    vp = (fm + 2 * rm + (val - 3)[:, None] * p) / np.maximum(val, 1)[:, None]
    vp[rim] = p[rim] * 0.5 + rs[rim] / 2 * 0.5
    el = ei.reshape(4, -1).T
    o = n + len(E) + np.arange(len(f))
    nf = np.stack([np.stack([f[:, i], n + el[:, i], o, n + el[:, (i + 3) % 4]], 1) for i in range(4)], 1).reshape(-1, 4)
    return np.concatenate([vp, ep, fc]), nf


# ---- 2. the forms the cloth lies on --------------------------------------------------------------------------------
STEP = 0.001
LO, HI = np.array([-0.066, -0.080, -0.098]), np.array([0.066, 0.040, 0.158])
AX = [np.arange(l, h + STEP / 2, STEP) for l, h in zip(LO, HI)]
VOX = np.stack(np.meshgrid(*AX, indexing="ij"), -1).reshape(-1, 3)


class Vol:
    """A distance volume: negative inside."""

    def __init__(s, a):
        s.a = a.astype(np.float32)
        s.g = np.stack(np.gradient(s.a, STEP), 0)

    def look(s, a, p):
        q = (np.asarray(p) - LO) / STEP
        return map_coordinates(a, q.reshape(-1, 3).T, order=1, mode="nearest").reshape(q.shape[:-1])

    def at(s, p):
        return s.look(s.a, p)

    def grad(s, p):
        return unit(np.stack([s.look(g, p) for g in s.g], -1))

    def snap(s, p, h=0.0):
        for _ in range(6):
            p = p - s.grad(p) * (s.at(p) - h)[..., None] * 0.9
        return p


def field(p, f):
    for _ in range(2):
        p, f = refine(p, f)
    n = normals(p, f)
    d, i = cKDTree(p).query(VOX, workers=2)
    s = ((VOX - p[i]) * n[i]).sum(1)
    return np.where(d < 0.004, s, np.sign(s) * d).reshape([len(a) for a in AX])


def taut(d, r):
    """Hollows narrower than r are bridged, the way taut cloth does."""
    big = d < r
    return r - np.where(big, distance_transform_edt(big) * STEP, -distance_transform_edt(~big) * STEP)


def capsule(a, b, r):
    p = VOX.reshape([len(x) for x in AX] + [3])
    t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(p - (a + t[..., None] * (b - a)), axis=-1) - r


def forms():
    """The hand with straight fingers and without thumb, and the same with the root of the thumb."""
    v, path = close({f: ((b[0], 6, 4), y, r) for f, (b, y, r) in FINGERS.items()})
    d, P = field(v, F), path[1][0]
    t = unit(P[2] - P[1])
    core = smax(d, -capsule(P[1] + t * 0.004, P[3] + t * 0.03, 0.0165), 0.004)
    core = gaussian_filter(np.maximum(np.minimum(taut(core, 0.013), core), -0.03), 1.8)
    root = smax(gaussian_filter(d, 1.0), capsule(P[1] - t * 0.004, P[2] + t * 0.002, 0.0150), 0.002)
    both = gaussian_filter(smin(core, root, 0.006), 1.28)
    return {"core": Vol(gaussian_filter(core, 1.0)), "both": Vol(both)}


# ---- 3. the strips -------------------------------------------------------------------------------------------------
YP, ZP, RF = -0.020, 0.0925, 0.034  # the fold of the fist: from here on the cuts through the hand fan out around it
WIDE, THICK = 0.044, 0.0011  # the bandage


class Tube:
    """The hand as a tube bent at the knuckles. Turn round it: 0 the back of the hand, 90 the little finger, 180 the palm, -90 the thumb.
    Station along it: metres from the fold, negative towards the wrist."""

    def __init__(t, form):
        t.form, t.S = form, np.arange(-0.19, 0.0001, 0.002)
        c = []
        for s in t.S:
            i, j = np.nonzero(form.a[:, :, int(round((min(max(ZP + s, LO[2] + 0.001), HI[2]) - LO[2]) / STEP))] < 0)
            x, y = LO[0] + i * STEP, LO[1] + j * STEP
            g = (np.abs(x) < 0.055) & (y > -0.05)
            c.append((x[g].mean(), y[g].mean()))
        t.c = np.stack([gaussian_filter(np.array(c)[:, k], 4) for k in range(2)], 1)

    def at(t, turn, s):
        th, s = np.broadcast_arrays(np.asarray(turn, float) * DEG, np.asarray(s, float))
        ph, o = np.clip(s, 0, None) / RF, t.c[-1]
        ey = np.stack([0 * ph, np.cos(ph), np.sin(ph)], -1)
        lo = np.stack([np.interp(s, t.S, t.c[:, 0]), np.interp(s, t.S, t.c[:, 1]), ZP + np.minimum(s, 0)], -1)
        c = np.where((s > 0)[..., None], np.array([o[0], YP, ZP]) + (o[1] - YP) * ey, lo)
        d = np.cos(th)[..., None] * ey + np.sin(th)[..., None] * np.array([1.0, 0, 0])
        R = np.arange(0.004, 0.066, 0.0006)
        out = np.stack([t.form.at(c + d * r) for r in R], -1) > 0
        r = R[np.where(out.any(-1), np.argmax(out, -1), len(R) - 1)]
        return t.form.snap(c + d * np.where(s > 0, np.minimum(r, (o[1] - YP) / np.maximum(-np.cos(th), 1e-3)), r)[..., None])


rng = np.random.default_rng(7)


class Strip:
    """keys: points the middle of the strip goes through; wide: its width there, both halves apart (1 = the whole bandage)."""

    def __init__(b, ground, form, keys, wide=1.0, closed=False, w=WIDE, step=0.0046, columns=9, tau=THICK, even=3, sink=None, kind=0, cut=False):
        b.closed, b.w, b.kind = closed, w, kind
        around = "wrap" if closed else "nearest"
        wide = np.asarray(wide, float)
        wide = wide if wide.ndim == 2 else np.broadcast_to(wide, (len(keys),))[:, None].repeat(2, 1)
        q = curve(np.c_[keys, wide], 24)
        C, wf = form.snap(q[:, :3]), q[:, 3:]
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
        n = max(6, int(round(L[-1] / step)))
        u = np.linspace(0, L[-1], n + 1)
        if cut:  # an end that is sewn, not tucked in: two rows close together
            u = np.r_[0, 0.0012, u[1:-1], L[-1] - 0.0012, L[-1]]
            n += 2
        C = np.stack([np.interp(u, L, C[:, k]) for k in range(3)], 1)
        wf = np.stack([np.interp(u, L, wf[:, k]) for k in range(2)], 1)
        if not cut:  # nobody winds a bandage evenly
            wob = gaussian_filter(rng.standard_normal((n + 1, 2)), (2.2, 0), mode=around)
            wf = wf * (1 + 0.028 * wob / max(wob.std(), 1e-6))
            for _ in range(3):
                C[1:-1] = C[1:-1] * 0.5 + (C[:-2] + C[2:]) * 0.25
                C = form.snap(C)
        if closed:
            wf[-1], C[-1] = wf[0], C[0]
        tg = np.gradient(C, u, axis=0)
        if closed:
            tg[0] = tg[-1] = C[1] - C[-2]
        tg = unit(tg)
        v, hw = np.linspace(-1, 1, columns), wf * w / 2
        side = unit(np.cross(form.grad(C), tg))
        bend = gaussian_filter((np.gradient(tg, u, axis=0) * side).sum(1), 2.0, mode=around)
        for k, sg in ((0, 1), (1, -1)):  # where the way turns sharply the inner half gathers
            q = np.minimum(hw[:, k], 0.62 / np.maximum(bend * sg, 1e-3))
            q = np.minimum(q, gaussian_filter(q, 2.0, mode=around))
            hw[:, k] = np.maximum(gaussian_filter(q, 1.0, mode=around), 0.004)
        P, mid = np.repeat(C[:, None], columns, 1), columns // 2
        for sg in (1, -1):  # outwards from the middle, step by step over the form
            for k in range(1, mid + 1):
                i, j = mid + sg * k, mid + sg * (k - 1)
                P[:, i] = form.snap(P[:, j] + unit(np.cross(form.grad(P[:, j]), tg)) * (hw[:, 0 if sg > 0 else 1] * (v[i] - v[j]))[:, None])
        for it in range(0 if cut else even):  # neighbours even out, first of all along the strip
            Q = P.copy()
            Q[1:-1] = P[1:-1] * 0.5 + (P[:-2] + P[2:]) * 0.25
            if closed:
                Q[0] = Q[-1] = P[0] * 0.5 + (P[1] + P[-2]) * 0.25
            if it >= 3:
                Q[:, 1:-1] = Q[:, 1:-1] * 0.7 + (Q[:, :-2] + Q[:, 2:]) * 0.15
            P = form.snap(Q)
        N = form.grad(P)
        for _ in range(2):  # cloth does not follow every bump
            M = N.copy()
            M[1:-1] = N[1:-1] * 0.5 + (N[:-2] + N[2:]) * 0.25
            M[:, 1:-1] = M[:, 1:-1] * 0.5 + (M[:, :-2] + M[:, 2:]) * 0.25
            N = unit(M)
        under = np.zeros(P.shape[:2])
        for _ in range(6):
            under = np.clip(under - ground.at(P + N * under[..., None]) * 0.9, -0.001, 0.02)
        X = P + N * (under + tau)[..., None]
        flat = X.copy()
        for _ in range(240):  # pulled tight: along the strip the cloth touches only what stands out
            if closed:
                d = (((np.roll(X[:-1], 1, 0) + np.roll(X[:-1], -1, 0)) / 2 - X[:-1]) * N[:-1]).sum(-1)
                X[:-1] += N[:-1] * np.maximum(d, 0)[..., None] * 0.9
                X[-1] = X[0]
            else:
                d = (((X[:-2] + X[2:]) / 2 - X[1:-1]) * N[1:-1]).sum(-1)
                X[1:-1] += N[1:-1] * np.maximum(d, 0)[..., None] * 0.9
        h = under + tau + ((X - flat) * N).sum(-1) * 0.8
        if cut:
            h[0], h[-1] = under[0] - 0.0002, under[-1] - 0.0002
        elif not closed:  # the ends sink under what is there
            k = np.clip(np.minimum(u, u[-1] - u) / 0.010, 0, 1)[:, None]
            k = k * k * (3 - 2 * k)
            h = h * k + (under - 0.0012) * (1 - k)
        if sink is not None:  # pressed in, where the fingers close over it
            h = h - np.interp(u, np.linspace(0, u[-1], len(sink)), sink)[:, None]
        b.P, b.N, b.u, b.hw, b.tg, b.v, b.h, b.before = P, N, u, hw, tg, v, h, ground

    def over(b, G, reach):
        """For points G: height over this strip, and whether they lie within it."""
        X = b.P + b.N * b.h[..., None]
        m = X.shape[1]
        d, i = cKDTree(X.reshape(-1, 3)).query(G, distance_upper_bound=0.0105, workers=2)
        ok = np.isfinite(d)
        i = np.where(ok, i, 0)
        r, q = i // m, i % m
        rel, n = G - X.reshape(-1, 3)[i], b.N.reshape(-1, 3)[i]
        side = unit(np.cross(n, b.tg[r]))
        hh, u = (rel * n).sum(1), (rel * b.tg[r]).sum(1)
        v = (rel * side).sum(1) + b.v[q] * b.hw[r, (b.v[q] < 0).astype(int)]
        room = np.where(v > 0, b.hw[r, 0], b.hw[r, 1]) - np.abs(v)
        ok &= (room > 0) & (np.abs(u) < 0.0045) & (np.abs(hh) < reach)
        if not b.closed:
            ok &= ~(((r == 0) & (u < 0)) | ((r == len(X) - 1) & (u > 0)))
        return ok, hh, i


def wind():
    """The whole bandage, in the order a hand is wrapped."""
    form = forms()
    say("forms")
    tube, both = Tube(form["core"]), form["both"]
    ground, strips = dict(form), []
    p, path = close()
    fist = field(p, F)  # bent fingers bulge at their root, more than the straight ones of the form: the turns round the knuckles go over that
    root = np.min([capsule(P[0], P[0] + (P[1] - P[0]) * 0.72, 0.0135) for P in (path[f][0] for f in range(2, 6))], 0)
    ground["core"] = Vol(np.minimum(form["core"].a, smax(fist, root, 0.003)))
    P = path[1][0]
    ax = unit(P[2] - P[1])
    e1 = unit(np.array([0, -1.0, 0]) + ax * ax[1])
    e2 = np.cross(ax, e1)

    def hand(*k):  # (turn, station in cm)
        k = np.array(k, float)
        return tube.at(k[:, 0], k[:, 1] / 100)

    def thumb(*k):  # (turn: 0 away from the palm, 90 the palm, 180 the index finger; cm past its knuckle)
        out = []
        for a, s in k:
            o, d, R = P[1] + ax * s / 100, e1 * np.cos(a * DEG) + e2 * np.sin(a * DEG), np.arange(0.004, 0.019, 0.0004)
            v = both.at(o + d * R[:, None]) > 0
            out.append(o + d * (R[np.argmax(v)] if v.any() else 0.017))
        return np.array(out)

    def lay(keys, on="both", **k):
        s = Strip(ground[on], form[on], keys, **k)
        s.on = on
        strips.append(s)
        for key in ground:  # the ground rises where it lies
            a = ground[key].a
            near = np.nonzero(np.abs(a.ravel()) < 0.009)[0]
            ok, hh, i = s.over(VOX[near], 0.009)
            if key != on:  # only where the two forms are the same
                q = s.P.reshape(-1, 3)[i]
                ok &= np.abs(form["core"].at(q) - form["both"].at(q)) < 0.0008
            f = a.ravel().copy()
            f[near[ok]] = np.minimum(f[near[ok]], hh[ok])
            ground[key] = Vol(f.reshape(a.shape))
        return s

    def round_(s0, lean, at):  # a whole turn at station s0, leaning towards the angle `at`
        a = np.arange(180, 541, 30)
        return hand(*[(t, s0 + lean * np.cos((t - at) * DEG)) for t in a])

    ends = [1, 1, 1, 1, 1, 1]
    # over the back of the hand, one way and the other, and twice round the thumb
    lay(hand((-128, -8.6), (-100, -8.2), (-70, -6.8), (-30, -4.6), (10, -2.9), (50, -1.9), (85, -1.5), (112, -1.6)), wide=ends + [0.9, 0.7])
    lay(hand((128, -8.6), (105, -8.0), (70, -6.4), (30, -4.2), (-10, -2.0), (-50, -0.5), (-78, -0.1), (-100, -0.2)), wide=ends + [0.8, 0.6], on="core")
    lay(np.r_[hand((100, -9.6), (80, -9.2), (35, -7.6), (-15, -5.6), (-55, -4.4)), thumb((150, 0.5), (90, 0.9), (20, 1.0), (-50, 0.5)), hand((-108, -6.6), (-135, -8.2))], wide=[1, 1, 1, 1, 0.8, 0.62, 0.6, 0.62, 0.75, 0.95, 1], step=0.0038, even=16)
    lay(hand((128, -9.8), (110, -9.2), (70, -7.8), (30, -5.6), (-10, -3.4), (-50, -1.9), (-75, -1.4), (-95, -1.3)), wide=ends + [0.8, 0.6], on="core")
    lay(np.r_[hand((100, -10.8), (80, -10.4), (35, -8.8), (-15, -6.6), (-55, -4.9)), thumb((150, 1.3), (90, 1.8), (20, 1.9), (-50, 1.3)), hand((-100, -5.8), (-130, -7.6))], wide=[1, 1, 1, 1, 0.8, 0.6, 0.58, 0.6, 0.75, 0.95, 1], step=0.0038, even=16)
    # round the knuckles: in at the crease under the index finger, over, and back into the palm under the fingers
    A = np.array([-118, -100, -80, -55, -30, 0, 30, 60, 85, 105, 130, 160, 190])
    for s0, lean, at, up, begin in ((1.35, 0.75, -75, (1, 0.50, 0.25), -92), (0.35, 1.0, -60, (1, 0.55, 0.25), -108), (1.0, 0.95, -95, (0.95, 0.45, 0.25), -94)):
        a = np.r_[np.linspace(begin, -80, 3)[:2], A[2:]]
        halves = lambda q: np.interp(np.cos(a * DEG), [-1, 0, 1], q[::-1])  # at the back, at the sides, in the palm
        lay(hand(*[(t, s0 + lean * np.cos((t - at) * DEG)) for t in a]), wide=np.stack([halves((1, 0.95, 0.4)), halves(up)], 1), on="core", sink=[0] * 9 + [0.0004, 0.002, 0.0034, 0.004])
    # round the wrist, down the forearm and back
    for s0, lean, at in ((-7.4, 0.5, -40), (-9.4, 0.6, 20), (-11.8, 0.5, 80), (-10.2, 0.8, -20)):
        lay(round_(s0, lean, at), closed=True)
    # the hook-and-loop tab that holds the end
    a = np.array([-72, -56, -36, -14, 6, 22])
    lay(hand(*[(t, -10.25 + 0.8 * np.cos((t + 20) * DEG) - 0.75) for t in a]), w=0.036, columns=7, tau=0.0016, kind=1, cut=True, wide=[0.86, 1, 1, 1, 1, 0.86])
    # nothing shows through what is laid over it
    for i, s in enumerate(strips):
        X, down = (s.P + s.N * s.h[..., None]).reshape(-1, 3), np.zeros(s.h.size)
        for c in strips[i + 1:]:
            ok, hh, _ = c.over(X, 0.006)
            down = np.maximum(down, np.where(ok & (hh < 0.004), np.maximum(hh + 0.0009, 0), 0))
        s.h = s.h - np.minimum(down, 0.004).reshape(s.h.shape)
    return strips, p, path


UNIT, DROP, LEAP = 0.0001, 0.00005, 32  # lattice of the strips, steps of the depth of their edges, the largest correction
SKIRT = ((0.00028, 0.0, 0.00042), (-0.00012, 1.0, 0.00060), (0.00030, 1.0, 0.0014))  # down by a + b * drop, outwards by c


def lattice(s):
    """The strip as the game will have it: a grid on a lattice, and how deep its two edges go."""
    X = np.round((s.P + s.N * s.h[..., None]) / UNIT).astype(int)
    if s.closed:
        X[-1] = X[0]
    N, L, R = edge_ways(X * UNIT, s.closed)
    s.flip = (N * s.N).sum() < 0
    N = -N if s.flip else N
    drops = []
    for i, o in ((0, L), (-1, R)):
        p, n = X[:, i] * UNIT + o * 0.0011, N[:, i]
        d = np.clip(s.before.at(p), 0.0006, 0.006)
        for _ in range(3):
            d = np.clip(d + s.before.at(p - n * d[:, None]) * 0.8, 0.0006, 0.0065)
        q = np.r_[d[-7:-1], d, d[1:7]] if s.closed else np.r_[[d[0]] * 6, d, [d[-1]] * 6]
        q = np.max([q[k:len(q) - 4 + k] for k in range(5)], 0)
        drops.append(gaussian_filter(np.r_[[q[0]] * 2, q, [q[-1]] * 2], 1.2)[6:-6])
    s.X, s.D = X, np.round(np.stack(drops, 1) / DROP).astype(int)


def edge_ways(X, closed):
    """Normals of a grid, and the way out of the strip at its two edges."""
    du = np.empty_like(X)
    du[1:-1] = X[2:] - X[:-2]
    du[0], du[-1] = (X[1] - X[-2],) * 2 if closed else (X[1] - X[0], X[-1] - X[-2])
    dv = np.empty_like(X)
    dv[:, 1:-1] = X[:, 2:] - X[:, :-2]
    dv[:, 0], dv[:, -1] = X[:, 1] - X[:, 0], X[:, -1] - X[:, -2]
    t = unit(du)
    out = lambda a, i: unit(a - t[:, i] * (a * t[:, i]).sum(1, keepdims=True))
    return unit(np.cross(dv, du)), out(-dv[:, 0], 0), out(dv[:, -1], -1)


def whole(s):
    """Points and faces of a strip with its edges."""
    X = s.X * UNIT
    N, L, R = edge_ways(X, s.closed)
    N = -N if s.flip else N
    rows = [X]
    for i, o, d in ((0, L, s.D[:, 0]), (-1, R, s.D[:, 1])):
        edge = [X[:, i] - N[:, i] * (a + b * d * DROP)[:, None] + o * c for a, b, c in SKIRT]
        rows = [np.stack(edge[::-1], 1)] + rows if i == 0 else rows + [np.stack(edge, 1)]
    V = np.concatenate(rows, 1)
    n, m = V.shape[:2]
    i = np.arange((n - 1) * m).reshape(n - 1, m)[:, :-1].ravel()
    f = np.stack([i, i + 1, i + m + 1, i + m], 1)
    return V.reshape(-1, 3), f[:, ::-1] if s.flip else f, m


# ---- 4. light and sight --------------------------------------------------------------------------------------------
def dust(p, f, gap=0.0006):
    """Points all over a mesh of quads, one every `gap` or closer."""
    a, b, c, d = [p[f[:, k]] for k in range(4)]
    far = lambda x, y: np.linalg.norm(x - y, axis=1)
    nu = np.clip(np.ceil(np.maximum(far(b, a), far(c, d)) / gap).astype(int), 1, 24)
    nv = np.clip(np.ceil(np.maximum(far(d, a), far(c, b)) / gap).astype(int), 1, 24)
    out = []
    for u in np.unique(nu):
        for v in np.unique(nv[nu == u]):
            m = (nu == u) & (nv == v)
            s, t = [x.ravel()[None, :, None] for x in np.meshgrid((np.arange(u) + 0.5) / u, (np.arange(v) + 0.5) / v, indexing="ij")]
            out.append(((a[m][:, None] * (1 - s) + b[m][:, None] * s) * (1 - t) + (d[m][:, None] * (1 - s) + c[m][:, None] * s) * t).reshape(-1, 3))
    return np.concatenate(out)


def seen(cloud, q, dirs, cell=0.0010, bias=0.0012):
    """For each point and each direction: is it in the open that way? A depth picture made of points for every direction."""
    out = np.zeros((len(q), len(dirs)), bool)
    for k, d in enumerate(dirs):
        x = unit(np.cross(d, [0, 1, 0] if abs(d[1]) < 0.9 else [1, 0, 0])).astype(np.float32)
        y = np.cross(d, x)
        uv = np.stack([cloud @ x, cloud @ y], 1)
        lo = uv.min(0) - 0.003
        n = np.ceil((uv.max(0) - lo) / cell).astype(int) + 4
        ij, h = ((uv - lo) / cell).astype(int), cloud @ d
        o = np.argsort(h, kind="stable")
        Z = np.full(n[0] * n[1], -9.0)
        Z[(ij[:, 0] * n[1] + ij[:, 1])[o]] = h[o]
        w = np.clip(((np.stack([q @ x, q @ y], 1) - lo) / cell).astype(int), 0, n - 1)
        out[:, k] = (q @ d) > Z[w[:, 0] * n[1] + w[:, 1]] - bias
    return out


def even(ao, count, f):
    """What lies hidden takes the light of its neighbours, a little less of it: no black fans along the edges."""
    known, val = count >= 6, np.where(count >= 6, ao, 0.0)
    e = np.concatenate([f[:, [i, (i + 1) % 4]] for i in range(4)])
    e = np.concatenate([e, e[:, ::-1]])
    for _ in range(4):
        k = known[e[:, 1]].astype(float)
        num, den = np.bincount(e[:, 0], val[e[:, 1]] * k, len(ao)), np.bincount(e[:, 0], k, len(ao))
        new = ~known & (den > 0)
        val[new] = 0.72 * num[new] / den[new]
        known = known | new
    return np.where(known, val, 0.3)


def light(meshes, n=120, least=3):
    """Light from all around on every point of every mesh, and which of their faces can be seen at all."""
    i = np.arange(n) + 0.5
    ph, th = np.arccos(1 - 2 * i / n), np.pi * (1 + 5 ** 0.5) * i
    D = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1).astype(np.float32)
    cloud = np.concatenate([dust(p, f) for p, f in meshes]).astype(np.float32)
    P, N, at = [], [], [0]
    for p, f in meshes:
        for q, m in ((p, normals(p, f)), (p[f].mean(1), unit(np.cross(p[f[:, 2]] - p[f[:, 0]], p[f[:, 3]] - p[f[:, 1]])))):
            P.append(q + m * 0.0009)
            N.append(m)
            at.append(at[-1] + len(q))
    c = np.concatenate(N).astype(np.float32) @ D.T
    S = seen(cloud, np.concatenate(P).astype(np.float32), D)
    ao, count = (S * np.clip(c, 0, None)).sum(1) / np.maximum(np.clip(c, 0, None).sum(1), 1e-6), (S & (c > 0)).sum(1)
    out = []
    for k, (p, f) in enumerate(meshes):
        a, b, e = at[2 * k:2 * k + 3]
        out.append((even(ao[a:b], count[a:b], f), (count[a:b][f].max(1) >= least) | (count[b:e] >= least)))
    return out


# ---- 5. packing ----------------------------------------------------------------------------------------------------
def pack(a, bits=None):
    """Whole numbers in as few bits as the largest needs: [bits, smallest, base64]."""
    a = np.asarray(a).astype(int).ravel()
    low = int(a.min())
    a = a - low
    bits = bits or max(1, int(a.max()).bit_length())
    b = ((a[:, None] >> np.arange(bits)) & 1).astype(np.uint8).ravel()
    return [bits, low, base64.b64encode(np.packbits(b, bitorder="little").tobytes()).decode()]


def main():
    strips, cage, path = wind()
    say("wound", len(strips))
    for s in strips:
        lattice(s)
    parts = [whole(s) for s in strips]
    skin, sf = refine(cage, F)
    lit = light([(p, f) for p, f, _ in parts] + [(skin, sf)])
    say("light")
    meta, E, P, D, A, M, off = [], [], [], [], [], [], 0.0
    for s, (p, f, m), (ao, vis) in zip(strips, parts, lit):
        n = len(s.X)
        rows = vis.reshape(n - 1, m - 1).any(1)
        X, d, a, v, u, closed = s.X, s.D, ao.reshape(n, m), vis.reshape(n - 1, m - 1), s.u, s.closed
        # the longest stretch nobody sees is left out
        run, best = 0, (0, 0)
        for i in range(2 * (n - 1) if closed else 0):
            run = 0 if rows[i % (n - 1)] else run + 1
            best = max(best, (min(run, n - 1), i + 1))
        if best[0] >= 2:
            k = best[1] % (n - 1)
            roll = lambda q: np.roll(q[:-1], -k, 0)
            size = n - best[0]
            u = np.r_[u[:-1], u + u[-1]][k:k + size]
            X, d, a, v, closed = roll(X)[:size], roll(d)[:size], roll(a)[:size], np.roll(v, -k, 0)[:size - 1], False
        elif not closed:
            on = np.nonzero(rows)[0]
            i, j = on[0], on[-1] + 2
            X, d, a, v, u = X[i:j], d[i:j], a[i:j], v[i:j - 1], u[i:j]
        # The first row and the first column as steps. Every other point is guessed from three neighbours (the fourth corner of a parallelogram)
        # and corrected by a small step; a jump too large for it is caught up with by the points that follow.
        E.append(np.concatenate([np.diff(X[0], axis=0), np.diff(X[:, 0], axis=0)]).ravel())
        Y = X.copy()
        for i in range(1, len(X)):
            for j in range(1, X.shape[1]):
                guess = Y[i - 1, j] + Y[i, j - 1] - Y[i - 1, j - 1]
                Y[i, j] = guess + np.clip(X[i, j] - guess, -LEAP, LEAP - 1)
                P.append(Y[i, j] - guess)
        lost = np.abs(Y - X)[:-1][v.any(1)].max() * UNIT * 1000
        off = max(off, lost)
        D.append(d.ravel())
        A.append(np.round(np.clip(a, 0, 1) * 15).astype(int).ravel())
        M.append(v.ravel())
        meta.append([len(X), X.shape[1], int(closed), int(s.flip), s.kind, int(round(s.w * 1e4)), *X[0, 0].tolist()])
        say("strip", len(meta), "rows", n, "->", len(X), "faces seen", int(v.sum()), "packing moved it by", round(float(lost), 2), "mm")
    # the skin: only the faces of the cage that can be seen, and of their quarters only those
    ao, vis = lit[-1]
    vis &= skin[sf][:, :, 2].min(1) > 0.012  # the body has a forearm of its own
    quarter = vis.reshape(-1, 4)
    on = quarter.any(1)
    f = F[on]
    ids, f = np.unique(f, return_inverse=True)
    f = f.reshape(-1, 4)
    nail = nails()[ids]
    v = cage[ids]
    lo = v.min(0)
    grain_ = 0.00006
    J3 = np.concatenate([path[k][0][1:] for k in range(1, 6)])
    dist = np.linalg.norm(v[:, None] - J3[None], axis=-1)
    warm = np.exp(-(dist.min(1) / 0.011) ** 2)  # joints and fingertips are redder
    say("skin", len(ids), "points", len(f), "faces, quarters seen", int(quarter[on].sum()))
    data = {
        "length": round(float(LENGTH), 5), "unit": UNIT, "drop": DROP, "skirt": SKIRT, "strips": meta,
        "e": pack(np.concatenate(E)), "p": pack(np.concatenate(P)), "d": pack(np.concatenate(D)), "a": pack(np.concatenate(A), 4), "m": pack(np.concatenate(M), 1),
        "skin": {"n": len(ids), "nq": len(f), "lo": lo.round(5).tolist(), "unit": grain_, "v": pack(np.round((v - lo) / grain_)), "q": pack(f), "m": pack(quarter[on], 1),
                 "a": pack(np.round(np.clip(ao[ids], 0, 1) * 15), 4), "nail": pack(nail, 1), "warm": pack(np.round(warm * 7), 3)},
    }
    text = "// Generated by tools/build_hands.py. Do not edit by hand.\nexport const HANDS = " + json.dumps(data, separators=(",", ":")) + ";\n"
    with open(OUT, "w") as fh:
        fh.write(text)
    say("written", len(text), "bytes; packing moved the cloth by at most", round(off, 2), "mm")


if __name__ == "__main__":
    main()
