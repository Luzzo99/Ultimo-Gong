"""Boxing boots grown from the body model: web/assets/boots.js.

The distance to the reference foot is sampled on a grid, padded, smoothed over
the toes and joined with a sole. Laces and seams are pushed into the field.
Left boot only; the right one is mirrored at load time. Units: metres.
Each boxer stores a 3x4 matrix that fits the boot to their own leg.
"""
import json
import os
import sys

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(__file__))
from build_boxers import BONES, Builder, b64, occlusion
from build_gloves import quant
from roster import MORE, ROSTER

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "assets")
if os.environ.get("GONG_MORE"):  # the second wave of boxers: see build_more.py
    ROSTER, OUT = {"p_nino": ROSTER["p_nino"], **MORE}, os.environ["GONG_OUT"]
from sdf import grid, smax, smin, surface_nets

HERE = os.path.dirname(__file__)
SOLE = 0.012   # thickness under the bare foot
TOP = 0.150    # collar height above the ankle joint


def main():
    import bpy
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree

    bd = Builder()
    ref = bd.shape(ROSTER["p_nino"])
    ground = ref[np.unique(bd.f)][:, 1].min()
    ref = ref - [0, ground, 0]
    j = bd.joints(ref)
    ank, toe = j["footL"], j["toeL"]
    faces = bd.f[(ref[bd.f][:, :, 0] > 0.02).all(1) & (ref[bd.f][:, :, 1] < 0.5).all(1)]
    tree = BVHTree.FromPolygons([tuple(p) for p in ref], [tuple(int(i) for i in q) for q in faces])

    step = 0.0032
    leg = ref[np.unique(faces)]
    leg = leg[leg[:, 1] < ank[1] + TOP + 0.02]
    lo, hi = leg.min(0) - [0.03, SOLE + 0.012, 0.03], leg.max(0) + [0.03, 0.02, 0.03]
    ax, g = grid(lo, hi, step)
    pts = g.reshape(-1, 3)
    d = np.empty(len(pts))
    for i, p in enumerate(pts):
        q = Vector(p)
        loc, nrm, _, dist = tree.find_nearest(q)
        d[i] = dist if (q - loc).dot(nrm) > 0 else -dist
    d = d.reshape(g.shape[:3])
    y, z = g[..., 1], g[..., 2]
    # Round off toes and tendons: the leather bridges every gap.
    soft = gaussian_filter(d, 1.6)
    blob = gaussian_filter(np.minimum(d, 0.03), 3.6)
    t = np.clip((z - ank[2] - 0.05) / 0.05, 0, 1)
    body = soft * (1 - t) + (blob - 0.002) * t
    pad = 0.0062 + 0.0022 * np.exp(-((y - ank[1] - TOP + 0.010) / 0.009) ** 2)
    up = body - pad
    # Sole: the footprint, spread a little and extruded.
    k = (ax[1] < 0.028)
    foot2d = np.minimum.reduce(body[:, k, :], axis=1)[:, None, :] * np.ones_like(y)
    foot2d = gaussian_filter(foot2d, (2.0, 0, 2.0))
    sole = smax(foot2d - 0.0105, np.abs(y - 0.001) - 0.0125, 0.006)
    f = smin(up, sole, 0.004)
    welt = np.exp(-((y - 0.0165) / 0.0022) ** 2)
    f = f + 0.0016 * welt
    f = smax(f, y - (ank[1] + TOP), 0.004)

    # Lacing: arc length along the front ridge of the boot, and distance from it.
    xc = np.interp(ax[1], [0, ank[1], ank[1] + TOP], [toe[0] - 0.004, ank[0] - 0.002, ank[0] - 0.006])
    ridge = []
    for yy in np.arange(ank[1] + TOP - 0.004, 0.045, -0.002):
        iy = int(round((yy - ax[1][0]) / step))
        ix = int(round((np.interp(yy, ax[1], xc) - ax[0][0]) / step))
        line = f[ix, iy]
        inside = np.where(line < 0)[0]
        if len(inside):
            ridge.append((np.interp(yy, ax[1], xc), yy, ax[2][inside[-1]]))
    ridge = np.array(ridge)
    ridge = ridge[ridge[:, 2] < toe[2] - 0.012]
    arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ridge, axis=0), axis=1))])
    tr = cKDTree(ridge[:, 1:])
    dist, near = tr.query(g[..., 1:].reshape(-1, 2))
    s = arc[near].reshape(f.shape)
    lat = g[..., 0] - ridge[near][:, 0].reshape(f.shape)
    close = (dist.reshape(f.shape) < 0.02) & (s > 0.004) & (s < arc[-1] - 0.002)
    pitch = 0.0125
    row = np.abs(((s + lat * lat * 14) / pitch) % 1 - 0.5) * pitch
    half = 0.0165
    lace = np.exp(-(row / 0.0027) ** 2) * np.clip((half - np.abs(lat)) / 0.003, 0, 1)
    edge = np.exp(-((np.abs(lat) - half - 0.003) / 0.002) ** 2)
    f = f - close * (0.0024 * lace - 0.0012 * edge)
    # Heel counter seam.
    seam = np.exp(-(((z - ank[2] + 0.018) - (y - 0.05) * 0.55) / 0.0018) ** 2) * (y < 0.105) * (y > 0.02)
    f = f + 0.0010 * seam

    v, q = surface_nets(f, ax)
    print("surface nets:", len(v))
    me = bpy.data.meshes.new("boot")
    me.from_pydata(v.tolist(), [], q.tolist())
    ob = bpy.data.objects.new("boot", me)
    bpy.context.scene.collection.objects.link(ob)
    md = ob.modifiers.new("d", "DECIMATE")
    md.ratio = 5600 / (2 * len(q))
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    ev.calc_loop_triangles()
    lv = np.array([x.co for x in ev.vertices])
    lt = np.array([x.vertices[:] for x in ev.loop_triangles])

    def sample(field, p, order=1):
        return map_coordinates(field, ((p - lo) / step).T, order=order, mode="nearest")

    grad = [np.gradient(gaussian_filter(f, 0.7), step, axis=i) for i in range(3)]
    n = np.stack([sample(a, lv) for a in grad], 1)
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    fn = np.cross(lv[lt[:, 1]] - lv[lt[:, 0]], lv[lt[:, 2]] - lv[lt[:, 0]])
    bad = (fn * n[lt].sum(1)).sum(1) < 0
    lt[bad] = lt[bad][:, ::-1]
    # The flat top only covers the leg hole: drop it.
    top = (lv[lt][:, :, 1] > ank[1] + TOP - 0.004).all(1) & (n[lt].mean(1)[:, 1] > 0.9)
    lt = lt[~top]
    keep, lt = np.unique(lt, return_inverse=True)
    lt = lt.reshape(-1, 3)
    lv, n = lv[keep], n[keep]
    pick = cKDTree(v).query(lv)[1]
    uniq, back = np.unique(pick, return_inverse=True)
    ao = occlusion(v, q, uniq, rays=80, reach=0.05, lift=0.003)[back]
    print("low:", len(lv), "vertices", len(lt), "triangles")
    # Lace coordinates let the shader draw crisp laces.
    dist, near = tr.query(lv[:, 1:])
    la = np.stack([arc[near], lv[:, 0] - ridge[near][:, 0]], 1)
    la[(dist > 0.02) | (n[:, 2] + n[:, 1] < 0.2)] = [0, 0.06]

    # Skin weights from the leg underneath.
    w = bd.weights(ref + [0, ground, 0])
    used = np.unique(faces)
    dd, ii = cKDTree(ref[used]).query(lv, k=6)
    kk = 1 / (dd + 1e-3) ** 2
    lw = (w[used][ii] * (kk / kk.sum(1, keepdims=True))[..., None]).sum(1)
    lw = np.clip(lw - np.sort(lw, 1)[:, -5][:, None], 0, None)
    idx = np.argsort(-lw, 1)[:, :4]
    ww = np.take_along_axis(lw, idx, 1)
    ww /= ww.sum(1, keepdims=True)
    qw = np.floor(ww * 255 + 0.5).astype(int)
    qw[:, 0] += 255 - qw.sum(1)

    # One affine fit per boxer, from the reference leg to their own.
    fit = {}
    sel = used[ref[used][:, 1] < ank[1] + TOP + 0.03]
    A = np.c_[ref[sel], np.ones(len(sel))]
    for nm, spec in ROSTER.items():
        b = bd.shape(spec)
        b = b - [0, b[np.unique(bd.f)][:, 1].min(), 0]
        m, *_ = np.linalg.lstsq(A, b[sel], rcond=None)
        err = np.linalg.norm(A @ m - b[sel], axis=1).max()
        fit[nm] = [round(float(x), 5) for x in m.T.ravel()]
        print(f"  {nm:10s} worst fit {err * 1000:.1f} mm")
    out = {"n": len(lv), "p": b64(quant(lv, 60000)), "nrm": b64(np.round(n * 127).astype(np.int8)),
           "ao": b64(np.round(ao.clip(0, 1) * 255).astype(np.uint8)), "lace": b64(quant(la, 60000)),
           "i": b64(lt.astype(np.uint16)), "si": b64(idx.astype(np.uint8)), "sw": b64(qw.astype(np.uint8)),
           "sole": SOLE, "top": round(float(ank[1] + TOP), 4), "pitch": pitch, "half": half, "fit": fit}
    path = os.path.join(OUT, "boots.js")
    with open(path, "w") as fh:
        fh.write("// Generated by tools/build_boots.py. Do not edit by hand.\nexport const BOOT = " + json.dumps(out) + ";\n")
    print("wrote boots.js", os.path.getsize(path) // 1024, "KB")


if __name__ == "__main__":
    main()
