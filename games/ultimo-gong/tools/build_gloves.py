"""Models the boxing glove from a distance field and writes web/assets/gloves.js.

Left hand. Origin at the wrist, +Z towards the knuckles, +Y back of the hand,
thumb on -X. The right glove is the mirror image. Units: metres.
Vertex data: ambient occlusion, thumb mask, stitch line. The other panels are cut
in the shader from the position, so their edges stay crisp.
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from build_boxers import b64, occlusion
from sdf import capsule, chain, curve, gradient, grid, smax, smin, surface_nets

CM = 0.01


def quant(v, k):
    q = np.round(v * k)
    assert np.abs(q).max() < 32767, "int16 overflow"
    return q.astype(np.int16)



# Side profile of the padding: from the wrist over the knuckles and back into the palm.
ROLL = curve([(1.9, 0.5), (3.0, 5.0), (3.1, 9.5), (1.0, 12.6), (-2.2, 11.9), (-3.4, 8.6)], 6)
ROLL_R = np.interp(np.linspace(0, 1, len(ROLL)), [0, 0.3, 0.55, 0.75, 1], [2.6, 3.5, 4.3, 3.9, 2.5])
THUMB = curve([(-3.6, -1.6, -0.2), (-6.0, -2.0, 3.6), (-6.7, -2.6, 7.4), (-5.3, -3.3, 10.8)], 5)
THUMB_R = np.interp(np.linspace(0, 1, len(THUMB)), [0, 0.4, 0.8, 1], [2.1, 2.75, 2.6, 2.1])


def parts(q):
    """Distances (cm) of every part at points q (cm)."""
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    # Main padding: 2D tube in the YZ plane, extruded across the hand with round sides.
    yz = np.stack([y, z], -1)
    d2 = None
    for i in range(len(ROLL) - 1):
        a, b = ROLL[i], ROLL[i + 1]
        ab = b - a
        t = np.clip(((yz - a) @ ab) / (ab @ ab), 0, 1)
        c = np.linalg.norm(yz - (a + t[..., None] * ab), axis=-1) - (ROLL_R[i] + (ROLL_R[i + 1] - ROLL_R[i]) * t)
        d2 = c if d2 is None else smin(d2, c, 0.8)
    wide = np.interp(z, [-1, 3, 8, 12, 17], [4.4, 5.9, 6.9, 6.6, 5.0]) + 0.35 * np.exp(-((y - 1) / 4) ** 2)
    r = 4.6
    u = np.maximum(d2 + r, 0)
    w = np.maximum(np.abs(x - 0.35) - (wide - r), 0)
    roll = np.sqrt(u ** 2 + w ** 2) - r
    roll = np.where((d2 + r < 0) & (np.abs(x - 0.35) < wide - r), np.maximum(d2, np.abs(x - 0.35) - wide), roll)
    # Heel of the hand, which the curled fingers press against.
    s = np.stack([x * 0.72, y, z], -1)
    heel = capsule(s, (0.1, -1.2, -0.5), (0.1, -2.5, 6.2), 3.0, 2.5)
    thumb = chain(q, THUMB, THUMB_R, 0.5)
    # Cuff: slightly oval, wider at the opening.
    rad = np.interp(z, [-11.5, -9, -4, 0, 4], [5.5, 5.35, 4.95, 4.75, 4.4])
    rr = np.sqrt((x * 0.94) ** 2 + (y * 1.03) ** 2)
    cuff = smax(rr - rad, np.maximum(z - 3.5, -11.2 - z), 0.5)
    hole = smax(rr - np.interp(z, [-12, -6, 0], [4.35, 3.9, 3.3]), z - 0.5, 0.4)
    strap = smax(smax(rr - rad - 0.38, np.abs(z + 5.6) - 2.6, 0.25), -(rr - rad + 1), 0.1)
    # Pull tab of the strap, on the back of the wrist.
    tab = smax(smax(np.abs(rr - rad - 0.42) - 0.3, np.abs(z + 5.6) - 1.9, 0.2), smax(-y + 0.5, np.abs(x + 0.4) - 3.4, 0.2), 0.2)
    trim = np.sqrt((rr - 5.12) ** 2 + (z + 11.0) ** 2) - 0.55
    return roll, heel, thumb, cuff, hole, strap, tab, trim


def seams(q, roll, thumb):
    """Distance to stitched seams (cm)."""
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    # Two side seams follow the padding, one arc closes the front, one ring sits at the wrist.
    side = np.abs(np.abs(x - 0.35) - np.interp(z, [0, 4, 9, 14], [3.6, 4.7, 5.1, 4.2]))
    side = np.where((y > -1.5) & (z > 0.5), side, 9)
    ring = np.abs(z - 1.2 - 0.03 * x ** 2) + np.where(y > -1, 0, 9)
    return np.minimum(side, ring)


def field(p):
    q = p / CM
    roll, heel, thumb, cuff, hole, strap, tab, trim = parts(q)
    d = smin(roll, heel, 0.55)
    d = smin(d, cuff, 1.3)
    d = smin(d, thumb, 0.42)
    s = seams(q, roll, thumb)
    d = d + 0.17 * np.exp(-(s / 0.17) ** 2)
    # Leather gathers slightly where the padding bends.
    z, x = q[..., 2], q[..., 0]
    d = d + 0.05 * np.sin(x * 2.1 + np.sin(z * 1.3)) * np.exp(-((z - 1.8) / 1.6) ** 2)
    d = smin(d, strap, 0.12)
    d = smin(d, tab, 0.08)
    d = smax(d, -hole, 0.25)
    d = smin(d, trim, 0.12)
    return d * CM


def main():
    import bpy

    ax, g = grid((-0.108, -0.082, -0.128), (0.092, 0.088, 0.182), 0.0024)
    v, f = surface_nets(field(g), ax)
    print("surface nets:", len(v), "vertices")
    me = bpy.data.meshes.new("glove")
    me.from_pydata(v.tolist(), [], f.tolist())
    ob = bpy.data.objects.new("glove", me)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    md = ob.modifiers.new("d", "DECIMATE")
    md.ratio = 9000 / (2 * len(f))
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    ev.calc_loop_triangles()
    lv = np.array([x.co for x in ev.vertices])
    lt = np.array([t.vertices[:] for t in ev.loop_triangles])
    n = gradient(field, lv)
    # Keep the winding consistent with the outward normals.
    fn = np.cross(lv[lt[:, 1]] - lv[lt[:, 0]], lv[lt[:, 2]] - lv[lt[:, 0]])
    bad = (fn * n[lt].sum(1)).sum(1) < 0
    print("low:", len(lv), "vertices", len(lt), "triangles; flipped", bad.sum())
    lt[bad] = lt[bad][:, ::-1]
    quads = np.concatenate([lt, lt[:, 2:]], 1)
    # Occlusion is measured on the dense surface: the decimated one shadows itself.
    from scipy.spatial import cKDTree
    pick = cKDTree(v).query(lv)[1]
    uniq, back = np.unique(pick, return_inverse=True)
    ao = occlusion(v, f, uniq, rays=96, reach=0.06, lift=0.003)[back]
    q = lv / CM
    roll, heel, thumb, *_ = parts(q)
    val = (thumb < np.minimum(roll, heel)).astype(float)
    st = np.exp(-(seams(q, roll, thumb) / 0.3) ** 2)
    col = np.stack([ao, val, st], 1).clip(0, 1)
    out = {
        "n": len(lv), "p": b64(quant(lv, 150000)), "nrm": b64(np.round(n * 127).astype(np.int8)),
        "c": b64(np.round(col * 255).astype(np.uint8)), "i": b64(lt.astype(np.uint16)),
    }
    path = os.path.join(os.path.dirname(__file__), "..", "web", "assets", "gloves.js")
    with open(path, "w") as fh:
        fh.write("// Generated by tools/build_gloves.py. Do not edit by hand.\nexport const GLOVE = " + json.dumps(out) + ";\n")
    print("wrote gloves.js", os.path.getsize(path) // 1024, "KB; size (cm)", ((lv.max(0) - lv.min(0)) * 100).round(1))


if __name__ == "__main__":
    main()
