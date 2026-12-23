"""Boxing trunks draped with Blender's cloth solver: web/assets/shorts.js.

A tube with two legs is gathered into the waistband and falls on the reference
body, so the folds are real. Other boxers get the same garment moved by a small
cage of body points. Units: metres. Pattern coordinates: u = 0 front centre,
+0.25 left side, +-0.5 back; v = 0 waist seam to 1 hem, negative on the band.
"""
import json
import os
import sys

import numpy as np
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(__file__))
from build_boxers import BI, BONES, Builder, b64, normals, occlusion
from build_gloves import quant
from roster import MORE, ROSTER

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "assets")
if os.environ.get("GONG_MORE"):  # the second wave of boxers: see build_more.py
    ROSTER, OUT = {"p_nino": ROSTER["p_nino"], **MORE}, os.environ["GONG_OUT"]

HERE = os.path.dirname(__file__)
N = 104         # points around the hips
K = 15          # points across the inseam
ROWS_T, ROWS_L = 11, 21
FULL = 1.34     # how much cloth is gathered into the band
CACHE = os.path.join(HERE, "_shorts.npz")


def drape():
    import bpy
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree

    bd = Builder()
    ref = bd.shape(ROSTER["p_nino"])
    ground = ref[np.unique(bd.f)][:, 1].min()
    ref = ref - [0, ground, 0]
    j = bd.joints(ref)
    used = np.unique(bd.f)
    tree = BVHTree.FromPolygons([tuple(p) for p in ref], [tuple(int(i) for i in q) for q in bd.f])
    body = ref[used]
    mid = body[(np.abs(body[:, 0]) < 0.012) & (body[:, 1] > 0.6)]
    crotch = mid[:, 1].min()
    hem = j["shinL"][1] + 0.095
    y0 = j["pelvis"][1] + 0.034                    # where the cloth meets the band
    print(f"crotch {crotch:.3f}  waist seam {y0:.3f}  hem {hem:.3f}")

    def ray(c, ang, reach, out):
        """Distance from an axis point to the skin, looking outwards from outside."""
        d = np.array([np.sin(ang), 0, np.cos(ang)])
        loc, *_ = tree.ray_cast(Vector(c + d * reach), Vector(-d), reach)
        return np.linalg.norm(np.array(loc) - c) if loc is not None else out

    zc = lambda y: np.interp(y, [crotch, y0, y0 + 0.08], [-0.012, -0.005, 0.0])
    th = np.arange(N) / N * 2 * np.pi              # 0 front, pi/2 = +X
    rows, rest = [], []
    yb = crotch - 0.022
    for r in range(ROWS_T):
        t = r / (ROWS_T - 1)
        y = y0 + (yb - y0) * t
        c = np.array([0, y, zc(y)])
        rad = np.array([ray(np.array([0, max(y, crotch + 0.012), zc(y)]), a, 0.3, 0.17) for a in th])
        # Cloth spans hollows, so follow the widest neighbour before smoothing.
        rad = np.max([np.roll(rad, k) * np.cos(2 * np.pi * k / N) for k in range(-13, 14)], 0)
        for _ in range(8):
            rad = 0.5 * rad + 0.25 * (np.roll(rad, 1) + np.roll(rad, -1))
        a = rad + 0.004 + 0.028 * np.sqrt(t)
        b = rad * (FULL + (1.16 - FULL) * t) + 0.004
        ring = lambda q: np.stack([c[0] + q * np.sin(th), np.full(N, y), c[2] + q * np.cos(th)], 1)
        rows.append(ring(np.maximum(a, 0)))
        rest.append(ring(np.maximum(a, b)))
    P, R = [np.concatenate(rows)], [np.concatenate(rest)]
    H = N // 2
    fz, bz = rows[-1][0][2], rows[-1][H][2]
    # Inseam: from the back centre to the front centre, under the body.
    s = np.linspace(0, 1, K + 2)[1:-1]
    seam = np.stack([np.zeros(K), yb - 0.010 * np.sin(np.pi * s), bz + (fz - bz) * s], 1)
    P.append(seam)
    R.append(seam)
    base_seam = ROWS_T * N
    leg_len = yb - hem
    M = H + 1 + K
    legs = {}
    for sg in (1, -1):
        outer = np.arange(H + 1) if sg > 0 else (N - np.arange(H + 1)) % N
        top = np.concatenate([rows[-1][outer], seam])
        idx_prev = np.concatenate([outer + (ROWS_T - 1) * N, base_seam + np.arange(K)])
        ids = [idx_prev]
        for r in range(1, ROWS_L + 1):
            t = r / ROWS_L
            y = yb - leg_len * t
            sel = body[(np.abs(body[:, 1] - y) < 0.02) & (body[:, 0] * sg > 0.0)]
            c = np.array([(sel[:, 0].max() + sel[:, 0].min()) / 2, y, (sel[:, 2].max() + sel[:, 2].min()) / 2])
            c[0] = c[0] + sg * 0.012
            rb = max(np.ptp(sel[:, 0]), np.ptp(sel[:, 2])) / 2
            rad = rb + 0.022 + 0.036 * t
            # Front centre sits on the inner front of the leg; go around the outside.
            a0 = -sg * np.deg2rad(42)
            ang = a0 + sg * 2 * np.pi * np.arange(M) / M
            circ = np.stack([c[0] + rad * np.sin(ang), np.full(M, y), c[2] + rad * np.cos(ang)], 1)
            k = np.clip(r / 7, 0, 1)
            k = k * k * (3 - 2 * k)
            ring = top * (1 - k) + circ * k
            ring[:, 1] = y - 0.010 * np.sin(np.pi * np.clip((np.arange(M) - H) / (K + 1), 0, 1)) * (1 - k)
            ring[:, 0] = np.where(sg * ring[:, 0] < 0.004, sg * 0.004, ring[:, 0])
            ids.append(sum(len(x) for x in P) + np.arange(M))
            P.append(ring)
            R.append(ring)
        legs[sg] = ids
    P, R = np.concatenate(P), np.concatenate(R)
    F = []
    for r in range(ROWS_T - 1):
        for i in range(N):
            a, b = r * N + i, r * N + (i + 1) % N
            F.append((a, a + N, b + N, b))
    for sg, ids in legs.items():
        for r in range(ROWS_L):
            for i in range(M):
                a, b, c, d = ids[r][i], ids[r + 1][i], ids[r + 1][(i + 1) % M], ids[r][(i + 1) % M]
                F.append((a, b, c, d) if sg > 0 else (d, c, b, a))
    print("cloth:", len(P), "vertices")

    # ---- simulation ------------------------------------------------------------
    sc = bpy.context.scene
    bm = bpy.data.meshes.new("body")
    # Blender is Z-up: (x, y, z) -> (x, -z, y)
    up = lambda q: np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1)
    bm.from_pydata(up(ref).tolist(), [], bd.f.tolist())
    bo = bpy.data.objects.new("body", bm)
    sc.collection.objects.link(bo)
    col = bo.modifiers.new("c", "COLLISION")
    bo.collision.thickness_outer = 0.004
    bo.collision.cloth_friction = 3
    cm = bpy.data.meshes.new("cloth")
    cm.from_pydata(up(P).tolist(), [], F)
    co = bpy.data.objects.new("cloth", cm)
    sc.collection.objects.link(co)
    co.shape_key_add(name="start")
    key = co.shape_key_add(name="rest")
    key.value = 0.0
    for i, q in enumerate(up(R)):
        key.data[i].co = q
    pin = co.vertex_groups.new(name="pin")
    pin.add(list(range(N)), 1.0, "REPLACE")
    md = co.modifiers.new("cloth", "CLOTH")
    st = md.settings
    st.rest_shape_key = key
    st.vertex_group_mass = "pin"
    st.quality = 10
    st.mass = 0.12
    st.tension_stiffness = st.compression_stiffness = 14
    st.shear_stiffness = 3
    st.bending_stiffness = 0.12
    st.air_damping = 1.2
    md.collision_settings.distance_min = 0.004
    md.collision_settings.collision_quality = 4
    md.collision_settings.use_self_collision = True
    md.collision_settings.self_distance_min = 0.003
    sc.frame_end = 90
    md.point_cache.frame_end = 90
    for fr in range(1, 91):
        sc.frame_set(fr)
    ev = co.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    V = np.array([x.co for x in ev.vertices])
    V = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1)
    F = np.array(F)
    move = np.linalg.norm(V - P, axis=1)
    print(f"draped: mean move {move.mean() * 100:.1f} cm, max {move.max() * 100:.1f} cm, lowest {V[:, 1].min():.3f}")
    np.savez_compressed(CACHE, V=V, F=F, L=np.array(legs[1]), R=np.array(legs[-1]), y0=y0, yb=yb)


def export():
    """Adds the waistband, pattern coordinates, skin weights and the fitting cage."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree

    d = np.load(CACHE)
    V, F, y0 = d["V"], d["F"], float(d["y0"])
    bd = Builder()
    raw = bd.shape(ROSTER["p_nino"])
    ground = raw[np.unique(bd.f)][:, 1].min()
    ref = raw - [0, ground, 0]
    used = np.unique(bd.f)
    H = N // 2
    # Pattern coordinates. Quads that cross the back seam get their own copies.
    u, vv, inner = np.zeros(len(V)), np.zeros(len(V)), np.zeros(len(V))
    ang = lambda i: ((i / N + 0.5) % 1.0) - 0.5
    for r in range(ROWS_T):
        u[r * N:(r + 1) * N] = ang(np.arange(N))
        vv[r * N:(r + 1) * N] = r / (ROWS_T + ROWS_L - 1)
    seam = ROWS_T * N + np.arange(K)
    inner[seam], vv[seam] = 1, (ROWS_T - 1) / (ROWS_T + ROWS_L - 1)
    for sg, ids in ((1, d["L"]), (-1, d["R"])):
        for r in range(1, ROWS_L + 1):
            q = ids[r]
            u[q[:H + 1]] = sg * np.arange(H + 1) / N
            inner[q[H + 1:]] = 1
            u[q[H + 1:]] = sg * 0.5 * (np.arange(K) < K / 2)
            vv[q] = (ROWS_T - 1 + r) / (ROWS_T + ROWS_L - 1)

    # Waistband: a padded elastic ring that hides the gathers.
    tree = BVHTree.FromPolygons([tuple(p) for p in ref], [tuple(int(i) for i in q) for q in bd.f])
    th = np.arange(N) / N * 2 * np.pi
    prof = [(-0.010, 0.004, 0.0), (-0.0085, 0.0095, -0.04), (0.008, 0.0112, -0.25), (0.026, 0.0100, -0.5),
            (0.044, 0.0086, -0.75), (0.0585, 0.0062, -0.96), (0.060, -0.002, -1.0)]
    band = []
    for dy, out, v in prof:
        y = y0 + dy
        rad = np.empty(N)
        for i, a in enumerate(th):
            dd = np.array([np.sin(a), 0, np.cos(a)])
            loc, *_ = tree.ray_cast(Vector(np.array([0, y, -0.003]) + dd * 0.3), Vector(-dd), 0.3)
            rad[i] = np.hypot(loc[0], loc[2] + 0.003)
        # Elastic: it bridges the hollow of the back, but only half way, and hugs the skin at the top.
        hull = np.max([np.roll(rad, k) * np.cos(2 * np.pi * k / N) for k in range(-13, 14)], 0)
        rad = np.max([np.roll(rad, k) for k in range(-2, 3)], 0)
        top = np.clip(dy / 0.06, 0, 1)
        rad = hull + (rad - hull) * (0.35 + 0.35 * top)
        for _ in range(8):
            rad = 0.5 * rad + 0.25 * (np.roll(rad, 1) + np.roll(rad, -1))
        band.append(np.stack([(rad + out) * np.sin(th), np.full(N, y), (rad + out) * np.cos(th) - 0.003], 1))
        u, vv, inner = np.r_[u, ang(np.arange(N))], np.r_[vv, np.full(N, v)], np.r_[inner, np.zeros(N)]
    o = len(V)
    V = np.concatenate([V] + band)
    G = []
    for r in range(len(prof) - 1):
        for i in range(N):
            a, b = o + r * N + i, o + r * N + (i + 1) % N
            G.append((a, b, b + N, a + N))
    F = np.concatenate([F, G])

    # Pull the hidden top edge of the cloth under the band.
    low = V[o + N:o + 2 * N]
    limit = np.hypot(low[:, 0], low[:, 2] + 0.003) - 0.0035
    for r in range(3):
        q = V[r * N:(r + 1) * N]
        k = np.clip((q[:, 1] - (y0 - 0.022)) / 0.012, 0, 1)
        rad = np.hypot(q[:, 0], q[:, 2] + 0.003)
        f = 1 - k * (1 - np.minimum(1, limit / rad))
        q[:, 0] *= f
        q[:, 2] = (q[:, 2] + 0.003) * f - 0.003
    tri = np.concatenate([F, bd.f + len(V)])
    ao = occlusion(np.concatenate([V, ref]), tri, np.arange(len(V)), rays=72, reach=0.07, lift=0.003)

    # Weights: wide average of the body below, knees count as thigh.
    w = bd.weights(raw)
    for s in "LR":
        w[:, BI["thigh" + s]] += w[:, BI["kne" + s]] + w[:, BI["shin" + s]]
        w[:, BI["kne" + s]] = w[:, BI["shin" + s]] = 0
    hip = used[(ref[used][:, 1] < 1.2) & (ref[used][:, 1] > 0.45) & (np.abs(ref[used][:, 0]) < 0.3)]
    dist, near = cKDTree(ref[hip]).query(V, k=60)
    kk = np.exp(-(dist / 0.045) ** 2) + 1e-6
    side = np.sign(V[:, 0])[:, None] * np.sign(ref[hip][near][:, :, 0])
    kk = kk * np.where((side < 0) & (np.abs(V[:, 0:1]) > 0.02) & (V[:, 1:2] < y0 - 0.1), 1e-4, 1)
    lw = (w[hip][near] * (kk / kk.sum(1, keepdims=True))[..., None]).sum(1)
    firm = np.clip((V[:, 1] - y0 + 0.05) / 0.05, 0, 1)[:, None]   # the band stays with the pelvis
    pel = np.zeros(len(BONES))
    pel[BI["pelvis"]] = 1
    firm *= 0.85 - 0.50 * np.clip((V[:, 1:2] - y0) / 0.06, 0, 1)   # its upper edge bends with the waist
    lw = lw * (1 - firm) + pel * firm
    lw = np.clip(lw - np.sort(lw, 1)[:, -5][:, None], 0, None)
    idx = np.argsort(-lw, 1)[:, :4]
    ww = np.take_along_axis(lw, idx, 1)
    ww /= ww.sum(1, keepdims=True)
    qw = np.floor(ww * 255 + 0.5).astype(int)
    qw[:, 0] += 255 - qw.sum(1)

    # Fitting cage: farthest-point samples of the hips, moved per boxer.
    pts = ref[hip]
    pick = [int(np.argmax(pts[:, 2]))]
    dd = np.linalg.norm(pts - pts[pick[0]], axis=1)
    while len(pick) < 150:
        i = int(np.argmax(dd))
        pick.append(i)
        dd = np.minimum(dd, np.linalg.norm(pts - pts[i], axis=1))
    cage = pts[pick]
    cd, ci = cKDTree(cage).query(V, k=6)
    cw = np.clip(1 - cd / (cd[:, -1:] * 1.02), 0, None) ** 2 / (cd ** 2 + 1e-4)
    cw /= cw.sum(1, keepdims=True)
    ball = cKDTree(pts).query_ball_point(cage, 0.032)
    fit = {}
    for nm, spec in ROSTER.items():
        b = bd.shape(spec)
        b = b - [0, b[used][:, 1].min(), 0]
        mv = b[hip] - pts
        dc = np.array([mv[q].mean(0) for q in ball])
        fit[nm] = b64(quant(dc, 100000))
        out = V + (dc[ci] * cw[..., None]).sum(1)
        # How far does the skin poke through the cloth, at worst?
        t2 = BVHTree.FromPolygons([tuple(p) for p in b], [tuple(int(i) for i in q) for q in bd.f])
        worst = 0
        for p in out[::3]:
            loc, nn, _, ds = t2.find_nearest(Vector(p))
            if (Vector(p) - loc).dot(nn) < 0:
                worst = max(worst, ds)
        print(f"  {nm:10s} deepest overlap {worst * 1000:.1f} mm")
    out = {"n": len(V), "p": b64(quant(V - [0, 0.8, 0], 60000)), "f": b64(F.astype(np.uint16)),
           "uv": b64(quant(np.stack([u, vv], 1), 30000)), "inner": b64((inner * 255).astype(np.uint8)),
           "ao": b64(np.round(ao.clip(0, 1) * 255).astype(np.uint8)), "si": b64(idx.astype(np.uint8)), "sw": b64(qw.astype(np.uint8)),
           "ci": b64(ci.astype(np.uint8)), "cw": b64(np.round(cw * 255).astype(np.uint8)), "nc": len(cage), "fit": fit}
    path = os.path.join(OUT, "shorts.js")
    with open(path, "w") as fh:
        fh.write("// Generated by tools/build_shorts.py. Do not edit by hand.\nexport const SHORTS = " + json.dumps(out) + ";\n")
    print("wrote shorts.js", os.path.getsize(path) // 1024, "KB,", len(V), "vertices")


if __name__ == "__main__":
    if "--drape" in sys.argv or not os.path.exists(CACHE):
        drape()   # about half a minute; the result is cached
    import bpy  # noqa: F401
    export()
