"""A UV layout of our own for the body: more texels for back, shoulders and arms.

    python tools/build_uv.py            # writes tools/_uv.npz, read by the other builders

MakeHuman's layout gives the back a third of the detail of the belly and cuts it
along the spine. The camera of version 2 lives behind the boxer, so here the back is
the largest island. The layout is mirrored: the boxer's left half fills u > 0.5.
The head keeps its original island (it has a texture of its own).

Needs `bpy` (Blender as a Python module) for the unwrapping.
"""
import os
import sys

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(__file__))
from build_boxers import BI, Builder, visible
from build_masks import head_faces
from roster import ROSTER

HERE = os.path.dirname(__file__)
ISLANDS = ["back", "front", "arm", "leg", "mouth"]
DENSITY = {"back": 1.80, "front": 1.38, "arm": 1.52, "leg": 0.92, "mouth": 0.5}  # texels per millimetre on a 2048 map


def unwrap(p, quads):
    """Angle-based unwrap of one open patch, returned in metres."""
    import bpy

    bpy.ops.wm.read_factory_settings(use_empty=True)
    me = bpy.data.meshes.new("m")
    me.from_pydata([tuple(x) for x in p], [], [tuple(int(i) for i in q) for q in quads])
    ob = bpy.data.objects.new("m", me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    me.uv_layers.new(name="uv")
    return bpy, ob, me


def solve(p, quads, seams=()):
    bpy, ob, me = unwrap(p, quads)
    want = {tuple(sorted(e)) for e in seams}
    for e in me.edges:
        e.use_seam = tuple(sorted(e.vertices)) in want
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.unwrap(method="ANGLE_BASED", margin=0.0)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.minimize_stretch(iterations=120, blend=0.0)
    bpy.ops.object.mode_set(mode="OBJECT")
    n = len(me.loops)
    uv = np.zeros(n * 2)
    me.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 4, 2)
    # back to metres
    a3 = np.linalg.norm(np.cross(p[quads[:, 2]] - p[quads[:, 0]], p[quads[:, 3]] - p[quads[:, 1]]), axis=1).sum()
    d1, d2 = uv[:, 2] - uv[:, 0], uv[:, 3] - uv[:, 1]
    a2 = np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]).sum()
    return uv * np.sqrt(a3 / a2)


def shortest(p, quads, start, end, cost):
    """Cheapest edge path between two vertices."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra

    e = np.concatenate([quads[:, [i, (i + 1) % 4]] for i in range(4)])
    w = np.linalg.norm(p[e[:, 0]] - p[e[:, 1]], axis=1) * (cost[e[:, 0]] + cost[e[:, 1]]) / 2
    g = coo_matrix((w, (e[:, 0], e[:, 1])), shape=(len(p), len(p))).tocsr()
    _, prev = dijkstra(g, directed=False, indices=start, return_predecessors=True)
    out, i = [], end
    while i != start:
        out.append((prev[i], i))
        i = prev[i]
        if i < 0:
            raise RuntimeError("no path")
    return out


def main():
    bd = Builder()
    ref = bd.shape(ROSTER["p_nino"])
    j = bd.joints(ref)
    f, fuv = bd.f, bd.fuv
    keep = visible(bd, ref, j)
    head = head_faces(fuv, bd.b.uv)
    body = np.where(keep & ~head)[0]
    w = bd.weights(ref)
    fn = np.cross(ref[f[:, 2]] - ref[f[:, 0]], ref[f[:, 3]] - ref[f[:, 1]])
    fn /= np.linalg.norm(fn, axis=1, keepdims=True)
    c = ref[f].mean(1)
    half = body[c[body][:, 0] > 0]
    arm = w[:, [BI["armL"], BI["foreL"], BI["elbL"], BI["twiL"], BI["handL"]]].sum(1) + 0.5 * w[:, BI["shoL"]]
    lab = np.full(len(f), -1)
    fa = arm[f].mean(1)
    # Palate and eye sockets are hidden but need a place: high up, and not part of the old body island.
    a = np.repeat(fuv[:, 0], 3)
    n = len(bd.b.uv)
    piece = connected_components(coo_matrix((np.ones(len(a)), (a, fuv[:, 1:].ravel())), shape=(n, n)), directed=False)[1][fuv[:, 0]]
    inner = (c[:, 1] > j["neck"][1] + 0.03) & (piece != np.bincount(piece[half]).argmax())
    for q in half:
        if inner[q]:
            lab[q] = 4
        elif fa[q] > 0.55:
            lab[q] = 2
        elif c[q, 1] < j["pelvis"][1] - 0.02:
            lab[q] = 3
        else:
            lab[q] = 1 if fn[q, 2] > (0.28 if c[q, 1] > j["armL"][1] - 0.02 else -0.05) else 0
    # Majority vote among neighbours: clean borders.
    edge = {}
    for q in half:
        for k in range(4):
            edge.setdefault(tuple(sorted((f[q, k], f[q, (k + 1) % 4]))), []).append(q)
    near = {q: [] for q in half}
    for a in edge.values():
        if len(a) == 2:
            near[a[0]].append(a[1])
            near[a[1]].append(a[0])
    for _ in range(12):
        new = lab.copy()
        for q in half:
            cnt = np.bincount([lab[x] for x in near[q]] + [lab[q]], minlength=5)
            if lab[q] < 4 and cnt.max() >= 3 and cnt[lab[q]] <= 2:
                new[q] = cnt.argmax()
        if (new == lab).all():
            break
        lab = new

    # One piece per island: crumbs join the hidden patch, being under the trunks; those under the jaw are in sight and go to their neighbours.
    for i in range(4):
        left = {q for q in half if lab[q] == i}
        best = []
        while left:
            todo, piece = [left.pop()], []
            while todo:
                q = todo.pop()
                piece.append(q)
                for x in near[q]:
                    if x in left:
                        left.remove(x)
                        todo.append(x)
            if len(piece) > len(best):
                lab[best], best = 4, piece
            else:
                by = [lab[x] for q in piece for x in near[q] if lab[x] not in (i, 4)]
                lab[piece] = np.bincount(by).argmax() if by and c[piece, 1].min() > j["armL"][1] else 4
    out = {}
    for i, name in enumerate(ISLANDS):
        qs = half[lab[half] == i]
        used, inv = np.unique(f[qs], return_inverse=True)
        quads = inv.reshape(-1, 4)
        p = ref[used]
        seams = []
        if name in ("arm", "leg"):
            a, b = (("armL", "handL") if name == "arm" else ("thighL", "footL"))
            axis = (j[b] - j[a]) / np.linalg.norm(j[b] - j[a])
            t = (p - j[a]) @ axis
            r = p - j[a] - t[:, None] * axis
            r /= np.maximum(np.linalg.norm(r, axis=1, keepdims=True), 1e-6)
            # cut on the hidden side: the inner arm (towards the ribs), the inner leg
            inner = np.array([-0.75, -0.55, -0.35]) if name == "arm" else np.array([-1.0, 0, -0.15])
            inner = inner - (inner @ axis) * axis
            inner /= np.linalg.norm(inner)
            cost = 1 + 14 * np.clip(1 - r @ inner, 0, 2) ** 2
            cnt = {}
            for q in quads:
                for k in range(4):
                    e = tuple(sorted((q[k], q[(k + 1) % 4])))
                    cnt[e] = cnt.get(e, 0) + 1
            rim = np.unique([e for e, n in cnt.items() if n == 1])
            top = rim[np.argmin(cost[rim] + np.where(t[rim] < np.median(t), 0, 1e6))]
            low = rim[np.argmin(cost[rim] + np.where(t[rim] > np.median(t), 0, 1e6))]
            seams = shortest(p, quads, top, low, cost)
        if name == "mouth":  # one flat colour is all it gets
            uv = np.stack([p[quads][..., 2], p[quads][..., 1]], -1)
        else:
            uv = solve(p, quads, seams)
            if name in ("back", "front"):  # the middle of the body runs straight up
                q, k = np.where(p[quads][..., 0] < 1e-3)
                a = uv[q, k]
                h = p[quads[q, k]][:, 1]
                ref_dir = np.polyfit(h, a[:, 0], 1)[0], np.polyfit(h, a[:, 1], 1)[0]
            else:
                axis = (j["handL"] - j["armL"]) if name == "arm" else np.array([0, -1.0, 0])
                h = -(p[quads].mean(1) @ (axis / np.linalg.norm(axis)))
                ref_dir = np.linalg.lstsq(np.c_[uv.mean(1), np.ones(len(uv))], h, rcond=None)[0][:2]
            ang = np.arctan2(ref_dir[0], ref_dir[1])
            uv = uv @ np.array([[np.cos(ang), -np.sin(ang)], [np.sin(ang), np.cos(ang)]]).T
        # not mirrored: the outside of the skin must read the same way everywhere
        d1, d2 = uv[:, 2] - uv[:, 0], uv[:, 3] - uv[:, 1]
        if (d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]).sum() < 0:
            uv[..., 0] *= -1
        uv -= uv.reshape(-1, 2).min(0)
        size = uv.reshape(-1, 2).max(0)
        out[name] = (qs, uv)
        print(f"{name:6s} {len(qs):5d} quads  {size[0]:.3f} x {size[1]:.3f} m")

    layout(bd, ref, out)


def pack(out, k, W=1024, H=2048, cell=4, pad=6):
    """Largest common scale at which the islands fit side by side; tries every order, upright and upside down."""
    from itertools import permutations, product

    from PIL import Image, ImageDraw
    from scipy.ndimage import binary_dilation
    from scipy.signal import fftconvolve

    w, h = W // cell, H // cell

    def mask(n, s, flip):
        t = out[n][1] * k[n] * 1000 * s
        if flip:
            t = t.reshape(-1, 2).max(0) - t
        size = np.ceil(t.reshape(-1, 2).max(0) / cell).astype(int) + 2
        im = Image.new("L", tuple(int(x) for x in size))
        d = ImageDraw.Draw(im)
        for q in t:
            d.polygon([(a[0] / cell + 1, a[1] / cell + 1) for a in q], fill=255, outline=255)
        return np.asarray(im) > 0

    def place(order, flips, s, masks):
        used = np.ones((h + 2, w + 2), bool)
        used[1:-1, 1:-1] = False
        at = {}
        for n in order:
            m = masks[n, flips[n]]
            if m.shape[0] > used.shape[0] or m.shape[1] > used.shape[1]:
                return None
            hit = fftconvolve(used.astype(np.float32), m[::-1, ::-1].astype(np.float32), mode="valid") > 0.5
            free = np.argwhere(~hit)
            if not len(free):
                return None
            y, x = free[np.argmin(free[:, 0] + free[:, 1] * 0.35)]
            grown = binary_dilation(np.pad(m, 2), iterations=int(np.ceil(pad / cell)))[1:-1, 1:-1]
            ya, xa = y - 1, x - 1
            y0, x0 = max(ya, 0), max(xa, 0)
            y1, x1 = min(ya + grown.shape[0], used.shape[0]), min(xa + grown.shape[1], used.shape[1])
            used[y0:y1, x0:x1] |= grown[y0 - ya:y1 - ya, x0 - xa:x1 - xa]
            at[n] = (x, y)
        return at

    best = None
    big = ISLANDS[:4]
    s = 0.9
    while True:
        masks = {(n, fl): mask(n, s, fl) for n in ISLANDS for fl in (0, 1)}
        for order, fl in product(permutations(big), product((0, 1), repeat=4)):
            if fl[big.index(order[0])]:
                continue
            flips = dict(zip(big, fl), mouth=0)
            at = place([*order, "mouth"], flips, s, masks)
            if at:
                best = (s, flips, at)
                break
        else:
            break
        s *= 1.02
    s, flips, at = best
    print("packed at %.3f" % s, flips)
    res = {}
    for n in ISLANDS:
        t = out[n][1] * k[n] * 1000 * s
        if flips[n]:
            t = t.reshape(-1, 2).max(0) - t
        res[n] = t + np.array(at[n]) * cell
        print("  %-6s %.2f texels per mm" % (n, k[n] * s))
    return res


def layout(bd, ref, out):
    f, k = bd.f, DENSITY
    W, H = 1024, 2048
    placed = pack(out, k, W, H)
    # corner uvs for every face, NaN where the head keeps its own
    cuv = np.full((len(f), 4, 2), np.nan)
    isle = np.full(len(f), -1)
    for i, n in enumerate(ISLANDS):
        qs, t = out[n][0], placed[n]
        cuv[qs] = np.stack([0.5 + t[..., 0] / (2 * W), t[..., 1] / H], -1)
        isle[qs] = i
    # the right half is the mirror image
    tree = cKDTree(ref[:, :3])
    used = np.unique(f)
    d, m = tree.query(ref[used] * [-1, 1, 1])
    mir = np.arange(len(ref))
    mir[used] = m
    print("mirror error max %.2f mm" % (d.max() * 1000))
    key = {tuple(sorted(q)): i for i, q in enumerate(f)}
    miss = 0
    for n in ISLANDS:
        for q in out[n][0]:
            r = key.get(tuple(sorted(mir[f[q]])))
            if r is None:
                miss += 1
                continue
            for c in range(4):
                s = np.where(mir[f[q]] == f[r, c])[0][0]
                cuv[r, c] = [1 - cuv[q, s, 0], cuv[q, s, 1]]
            isle[r] = isle[q]
    print("faces without a mirror image:", miss)
    np.savez_compressed(os.path.join(HERE, "_uv.npz"), cuv=cuv, isle=isle)
    print("wrote _uv.npz")


if __name__ == "__main__":
    main()
