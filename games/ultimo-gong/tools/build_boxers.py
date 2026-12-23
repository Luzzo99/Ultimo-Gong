"""Builds every boxer: shared topology, skin weights, facial morphs, positions.

    python tools/build_boxers.py            # writes web/assets/boxers.js

Needs numpy and scipy, plus the CC0 MakeHuman data (see mh.py).
Ambient occlusion uses Blender's BVH when `bpy` is importable; without it the
previous values are kept flat at 1.
"""
import base64
import json
import os
import sys

import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as spl

sys.path.insert(0, os.path.dirname(__file__))
import mh
from roster import ATHLETE, MORE, ROSTER

OUT = os.path.join(os.path.dirname(__file__), "..", "web", "assets")
SECOND = bool(os.environ.get("GONG_MORE"))  # the second wave of boxers: same reference body, written elsewhere (see build_more.py)
if SECOND:
    ROSTER, OUT = {"p_nino": ROSTER["p_nino"], **MORE}, os.environ["GONG_OUT"]

BONES = [
    "pelvis", "spineA", "spineB", "chest", "neck", "head",
    "clavL", "clavR", "armL", "armR", "foreL", "foreR", "handL", "handR",
    "thighL", "thighR", "shinL", "shinR", "footL", "footR", "toeL", "toeR",
    # helpers that rotate half way, so bent limbs keep their volume
    "shoL", "shoR", "elbL", "elbR", "twiL", "twiR", "hipL", "hipR", "kneL", "kneR",
]
BI = {n: i for i, n in enumerate(BONES)}

JOINTS = {  # my names -> helper cubes on the base mesh
    "pelvis": "joint-pelvis", "spineA": "joint-spine-4", "spineB": "joint-spine-2", "chest": "joint-spine-1",
    "neck": "joint-neck", "head": "joint-head", "headTop": "joint-head-2", "jaw": "joint-jaw",
    "clavL": "joint-l-clavicle", "armL": "joint-l-shoulder", "foreL": "joint-l-elbow", "handL": "joint-l-hand",
    "knuL": "joint-l-finger-3-1", "thumbL": "joint-l-finger-1-1", "pinkyL": "joint-l-finger-5-1",
    "thighL": "joint-l-upper-leg", "shinL": "joint-l-knee", "footL": "joint-l-ankle",
    "toeL": "joint-l-foot-1", "toeTipL": "joint-l-foot-2", "eyeL": "joint-l-eye",
}


def b64(a):
    return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()


def adjacency(faces, n):
    k = faces.shape[1]
    e = np.concatenate([faces[:, [i, (i + 1) % k]] for i in range(k)])
    e = np.concatenate([e, e[:, ::-1]])
    a = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n))
    a.data[:] = 1
    return a


class Builder:
    def __init__(self):
        self.b = mh.base()
        g = self.b.groups["body"]
        self.f = self.b.faces[g]
        self.fuv = self.b.fuv[g]
        self.n = len(self.b.v)
        a = adjacency(self.f, self.n)
        deg = np.asarray(a.sum(1)).ravel()
        deg[deg == 0] = 1
        self.avg = sp.diags(1 / deg) @ a
        self.adj = a
        self.skin = np.zeros(self.n, bool)
        self.skin[np.unique(self.f)] = True

    def smooth(self, v, it, lam=0.6):
        for _ in range(it):
            v = v + lam * (self.avg @ v - v)
        return v

    def shape(self, spec):
        """Final vertices for one roster entry."""
        body = dict(spec["body"])
        v = mh.adult(**body)
        det = {} if spec.get("soft") else dict(ATHLETE)
        det.update(spec.get("det", {}))
        mh.detail(v, det)
        y, ax = v[:, 1], np.abs(v[:, 0])
        j = self.joints(v)
        top, wrist, navel = j["neck"][1] - 0.02, j["handL"][0] - 0.02, j["pelvis"][1]
        m = np.clip((top - y) / 0.08, 0, 1) * np.clip((wrist - ax) / 0.06, 0, 1) * np.clip((y - navel + 0.05) / 0.1, 0, 1)
        m *= self.skin  # joint markers have no neighbours: smoothing would drag them to the origin
        for k, it in ((spec.get("k1", 0.28), 10), (spec.get("k2", 0.6), 3)):
            v = v + (v - self.smooth(v, it)) * (k * m)[:, None]
        v = self.fill_spine(v, j)
        if spec.get("drape"):
            v = self.drape(v, j)
        if "H" in spec:
            yy = v[np.unique(self.f)][:, 1]
            v = v * (spec["H"] / (yy.max() - yy.min()))
        return v

    def drape(self, v, j):
        """A tracksuit top: cloth hangs from the shoulders and the chest and spans the hollows. The front is
        levelled and the body rounded off first, then the cloth is pulled tight around it, without ever going
        through it. Areas are taken into account: the mesh is far finer in places, and plain averaging would
        leave a bump there."""
        used = np.unique(self.f)
        remap = -np.ones(self.n, int)
        remap[used] = np.arange(len(used))
        quads = remap[self.f]
        tri = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
        p, up = v[used].copy(), v[used, 1]
        x = np.abs(p[:, 0])
        # The disc on either side of the chest becomes the smoothest sheet that joins its rim.
        e = self.adj[used][:, used].tocoo()
        fine = np.bincount(e.row, np.linalg.norm(p[e.row] - p[e.col], axis=1), len(used)) / np.maximum(np.bincount(e.row, minlength=len(used)), 1)
        front = (up > j["spineB"][1]) & (up < j["armL"][1] - 0.03) & (x > 0.04) & (x < j["armL"][0] - 0.02) & (p[:, 2] > 0.02)
        inner = np.zeros(len(used), bool)
        for sg in (1, -1):
            s = np.where(front & (p[:, 0] * sg > 0))[0]
            inner |= np.linalg.norm(p - p[s[np.argmin(fine[s])]], axis=1) < 0.075
        lap = cot_laplacian(p, tri)
        plate = (lap @ sp.diags(1 / np.maximum(vertex_area(p, tri), 1e-9)) @ lap).tocsr()
        i, o = np.where(inner)[0], np.where(~inner)[0]
        solve, rhs = spl.factorized(plate[i][:, i].tocsc()), -plate[i][:, o] @ p[o]
        p[i] = np.stack([solve(rhs[:, k]) for k in range(3)], 1)

        ramp = lambda a, lo, hi: (lambda t: t * t * (3 - 2 * t))(np.clip((a - lo) / (hi - lo), 0, 1))
        w = ramp(up, j["pelvis"][1] - 0.02, j["pelvis"][1] + 0.05) * (1 - ramp(up, j["neck"][1] - 0.05, j["neck"][1])) * (1 - ramp(x, j["armL"][0] + 0.02, j["armL"][0] + 0.12))
        w, lap, area = w[:, None], cot_laplacian(p, tri), sp.diags(vertex_area(p, tri))
        flow = lambda t: (lambda f: lambda q: np.stack([f(area @ q[:, k]) for k in range(3)], 1))(spl.factorized((area + t * lap).tocsc()))
        body = p + (flow(0.02 ** 2)(p) - p) * w
        n, pull, q = normals(body, quads), flow(0.03 ** 2), body.copy()
        for _ in range(8):
            q = q + (pull(q) - q) * w
            q = q + n * np.maximum(-((q - body) * n).sum(1), 0)[:, None] * 0.8 * w
        v = v.copy()
        v[used] = q
        return v

    def fill_spine(self, v, j):
        """The furrow of the spine is a trench in the model: from behind, under hard light, it reads as a
        dark stain. It is filled to a third of its depth; the relief map draws the finer shape."""
        n, m = normals(v, self.f), self.smooth(v, 16)
        x, y, lo, hi = np.abs(v[:, 0]), v[:, 1], j["pelvis"][1], j["neck"][1]
        ramp = lambda a, p, q: (lambda t: t * t * (3 - 2 * t))(np.clip((a - p) / (q - p), 0, 1))
        w = 0.85 * (1 - ramp(x, 0.05, 0.10)) * ramp(y, lo - 0.03, lo + 0.04) * (1 - ramp(y, hi - 0.10, hi)) * ramp(-n[:, 2], 0.1, 0.4) * self.skin
        return v + n * (np.maximum(((m - v) * n).sum(1), 0) * w)[:, None]

    def joints(self, v):
        j = {}
        for name, g in JOINTS.items():
            j[name] = v[self.b.group_verts(g)].mean(0)
            if name.endswith("L"):
                j[name[:-1] + "R"] = j[name] * [-1, 1, 1]
        return j

    # ------------------------------------------------------------------ weights
    def weights(self, v):
        """Bone heat (Baran & Popovic 2007): solve (L + H) w = H p on the mesh."""
        j = self.joints(v)
        # A rib cage: vertical lines left and right, so the chest moves as one block.
        rib = []
        w = j["armL"][0]
        for sg in (1, -1):
            for x, z in ((0.32, 0.06), (0.55, 0.02), (0.5, -0.06)):
                rib.append((np.array([sg * w * x, j["chest"][1] - 0.05, z]), np.array([sg * w * x, j["armL"][1] - 0.06, z])))
        seg = {
            "pelvis": [(j["pelvis"], j["spineA"]), (j["pelvis"], j["thighL"]), (j["pelvis"], j["thighR"])],
            "spineA": [(j["spineA"], j["spineB"])],
            "spineB": [(j["spineB"], j["chest"])],
            "chest": [(j["chest"], j["neck"])] + rib,
            "neck": [(j["neck"], j["head"])],
            "head": [(j["head"], j["headTop"]), (j["head"], j["jaw"])],
        }
        for s in "LR":
            seg["clav" + s] = [(j["clav" + s], j["arm" + s])]
            seg["arm" + s] = [(j["arm" + s], j["fore" + s])]
            seg["fore" + s] = [(j["fore" + s], j["hand" + s])]
            seg["hand" + s] = [(j["hand" + s], j["knu" + s]), (j["hand" + s], j["thumb" + s]), (j["hand" + s], j["pinky" + s])]
            seg["thigh" + s] = [(j["thigh" + s], j["shin" + s])]
            seg["shin" + s] = [(j["shin" + s], j["foot" + s])]
            seg["foot" + s] = [(j["foot" + s], j["toe" + s])]
            seg["toe" + s] = [(j["toe" + s], j["toeTip" + s])]
        names = list(seg)
        used = np.unique(self.f)
        p = v[used]
        d = np.full((len(names), len(used)), 9.0)
        for i, nm in enumerate(names):
            for a, b in seg[nm]:
                ab = b - a
                t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
                d[i] = np.minimum(d[i], np.linalg.norm(p - (a + t[:, None] * ab), axis=1))
        # keep each side to itself and stop the arm from grabbing the ribs
        side = p[:, 0]
        for i, nm in enumerate(names):
            if nm.endswith("L"):
                d[i] += np.where(side < -0.004, 5, 0)
            if nm.endswith("R"):
                d[i] += np.where(side > 0.004, 5, 0)
        for s, sg in (("L", 1), ("R", -1)):
            sh, el = j["arm" + s], j["fore" + s]
            ax = (el - sh) / np.linalg.norm(el - sh)
            along = (p - sh) @ ax
            i = names.index("arm" + s)
            # armpit plane: the upper arm owns only what lies past the shoulder ball
            d[i] += np.clip(0.035 - along, 0, 1) * 6
            inner = np.array([-sg * 1.0, 0.25, 0])
            inner /= np.linalg.norm(inner)
            for nm in ("fore" + s, "hand" + s):
                d[names.index(nm)] += np.clip(0.05 - (p - el) @ ax, 0, 1) * 0
        near = np.argmin(d, 0)
        dist = np.maximum(d[near, np.arange(len(used))], 0.012)
        remap = -np.ones(self.n, int)
        remap[used] = np.arange(len(used))
        tri = np.concatenate([self.f[:, [0, 1, 2]], self.f[:, [0, 2, 3]]])
        tri = remap[tri]
        lap = cot_laplacian(p, tri)
        # Large values keep the influence short: tight on the trunk, softer on the limbs.
        trunk = np.isin(near, [i for i, nm in enumerate(names) if nm[:4] in ("pelv", "spin", "ches", "clav", "neck", "head")])
        h = sp.diags(np.where(trunk, 5.0, 2.2) / dist ** 2)
        # lumped area keeps the smoothing width independent of mesh density
        area = vertex_area(p, tri)
        m = sp.diags(area)
        solve = spl.factorized((lap + m @ h).tocsc())
        w = np.zeros((len(used), len(BONES)))
        for i, nm in enumerate(names):
            w[:, BI[nm]] = solve(m @ h @ (near == i).astype(float))
        w = np.clip(w, 0, None)
        w /= w.sum(1, keepdims=True)

        def halve(a, b, hname, k=1.0):
            q = k * np.minimum(w[:, BI[a]], w[:, BI[b]])
            w[:, BI[a]] -= q
            w[:, BI[b]] -= q
            w[:, BI[hname]] += 2 * q

        for s in "LR":
            halve("clav" + s, "arm" + s, "sho" + s)
            halve("chest", "arm" + s, "sho" + s)
            halve("arm" + s, "fore" + s, "elb" + s)
            halve("pelvis", "thigh" + s, "hip" + s)
            halve("thigh" + s, "shin" + s, "kne" + s)
            # forearm twist grows from the elbow to the wrist
            el, wr = j["fore" + s], j["hand" + s]
            t = np.clip(((p - el) @ (wr - el)) / ((wr - el) @ (wr - el)), 0, 1)
            q = w[:, BI["fore" + s]] * np.clip((t - 0.15) / 0.8, 0, 1)
            w[:, BI["fore" + s]] -= q
            w[:, BI["twi" + s]] += q
        full = np.zeros((self.n, len(BONES)))
        full[used] = w
        return full


def cot_laplacian(p, tri):
    n = len(p)
    i, jj, k = tri.T
    rows, cols, vals = [], [], []
    for a, b, c in ((i, jj, k), (jj, k, i), (k, i, jj)):
        u, v = p[a] - p[c], p[b] - p[c]
        cr = np.linalg.norm(np.cross(u, v), axis=1)
        cot = np.clip((u * v).sum(1) / np.maximum(cr, 1e-12), 0.0, 20) * 0.5
        rows += [a, b, a, b]
        cols += [b, a, a, b]
        vals += [-cot, -cot, cot, cot]
    return sp.csr_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), (n, n))


def vertex_area(p, tri):
    a = 0.5 * np.linalg.norm(np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]]), axis=1)
    out = np.zeros(len(p))
    for c in range(3):
        np.add.at(out, tri[:, c], a / 3)
    return out


def occlusion(v, faces, verts, rays=96, reach=0.22, lift=0.0015):
    """Per-vertex ambient occlusion in the bind pose."""
    try:
        from mathutils import Vector
        from mathutils.bvhtree import BVHTree
    except ImportError:
        try:
            import bpy  # noqa: F401  (makes mathutils importable)
            from mathutils import Vector
            from mathutils.bvhtree import BVHTree
        except ImportError:
            print("  bpy not available: ambient occlusion left at 1")
            return np.ones(len(verts))
    tree = BVHTree.FromPolygons([tuple(x) for x in v], [tuple(int(i) for i in f) for f in faces])
    nrm = normals(v, faces)
    rng = np.random.default_rng(7)
    u = rng.random((rays, 2))
    r, ph = np.sqrt(u[:, 0]), 2 * np.pi * u[:, 1]
    hemi = np.stack([r * np.cos(ph), r * np.sin(ph), np.sqrt(1 - u[:, 0])], 1)
    out = np.ones(len(verts))
    for q, i in enumerate(verts):
        nn = nrm[i]
        t = np.cross(nn, [0, 1, 0] if abs(nn[1]) < 0.9 else [1, 0, 0])
        t /= np.linalg.norm(t)
        bt = np.cross(nn, t)
        o = Vector(v[i] + nn * lift)
        hit = 0.0
        for h in hemi:
            dd = Vector(h[0] * t + h[1] * bt + h[2] * nn)
            loc, _, _, dist = tree.ray_cast(o, dd, reach)
            if loc is not None:
                hit += 1 - (dist / reach) ** 1.5
        out[q] = 1 - hit / rays
    return out


def normals(v, faces):
    fn = np.cross(v[faces[:, 2]] - v[faces[:, 0]], v[faces[:, 3]] - v[faces[:, 1]])
    out = np.zeros_like(v)
    for c in range(4):
        np.add.at(out, faces[:, c], fn)
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)


def visible(bd, ref, j):
    """Faces the game keeps: no hands inside gloves, feet inside boots, hips under the shorts."""
    f = bd.f

    def frac(s):
        el, wr = j["fore" + s], j["hand" + s]
        return ((ref - el) @ (wr - el)) / ((wr - el) @ (wr - el))

    hand = (frac("L") > 1.02) & (ref[:, 0] > 0.3) | (frac("R") > 1.02) & (ref[:, 0] < -0.3)
    feet = ref[:, 1] < j["footL"][1] + 0.085
    hips = (ref[:, 1] < j["pelvis"][1] + 0.03) & (ref[:, 1] > j["thighL"][1] - 0.13) & (np.abs(ref[:, 0]) < 0.3)
    return ~(hand[f].all(1) | feet[f].all(1) | hips[f].all(1))


def main():
    bd = Builder()
    ref = bd.shape(ROSTER["p_nino"])
    j = bd.joints(ref)
    f, fuv = bd.f, bd.fuv

    keep = visible(bd, ref, j)
    f2, fuv2 = f[keep], fuv[keep]
    pv, fi = np.unique(f2, return_inverse=True)
    fi = fi.reshape(f2.shape)
    # Texture coordinates: the head keeps MakeHuman's island, the body has a layout of its
    # own (build_uv.py). Head coordinates come first, so the game can tell the two apart.
    own = np.load(os.path.join(os.path.dirname(__file__), "_uv.npz"))["cuv"][keep]
    head = np.isnan(own[:, 0, 0])
    cuv = np.where(head[:, None, None], bd.b.uv[fuv2], own)
    key = np.concatenate([np.repeat(~head, 4)[:, None], f2.reshape(-1, 1), np.round(cuv.reshape(-1, 2).clip(0, 1) * 65535)], 1).astype(np.int64)
    tab, ti = np.unique(key, axis=0, return_inverse=True)
    ti = ti.reshape(f2.shape)
    nh = int((tab[:, 0] == 0).sum())
    tv = tab[:, 2:] / 65535
    print(f"topology: {len(pv)} vertices, {len(tv)} uvs, {len(f2)} quads")

    print("skin weights...")
    w = bd.weights(ref)[pv]
    # Four bones per vertex. Subtracting the fifth weight first makes the cut continuous.
    w = np.clip(w - np.sort(w, 1)[:, -5][:, None], 0, None)
    idx = np.argsort(-w, 1)[:, :4]
    ww = np.take_along_axis(w, idx, 1)
    ww /= ww.sum(1, keepdims=True)
    q = np.floor(ww * 255 + 0.5).astype(int)
    q[:, 0] += 255 - q.sum(1)

    print("ambient occlusion...")
    ao = occlusion(ref, f, pv)

    # Facial morphs, as sparse offsets on the head.
    ex = "expression/units/caucasian/"
    morphs = {
        "blink": {"eye-left-closure": 1, "eye-right-closure": 1},
        "open": {"mouth-open": 0.8},
        "pain": {"eye-left-slit": 0.7, "eye-right-slit": 0.7, "eyebrows-left-down": 0.8, "eyebrows-right-down": 0.8,
                 "mouth-retraction": 0.7, "nose-compression": 0.7, "mouth-parling": 0.35},
        "effort": {"eyebrows-left-down": 0.9, "eyebrows-right-down": 0.9, "mouth-compression": 0.6, "nose-compression": 0.35,
                   "eye-left-slit": 0.3, "eye-right-slit": 0.3},
    }
    back = -np.ones(bd.n, int)
    back[pv] = np.arange(len(pv))
    mo = {}
    for nm, parts in morphs.items():
        d = np.zeros((bd.n, 3))
        for t, k in parts.items():
            mh.apply(d, ex + t, k)
        d = d[pv]
        on = np.where(np.abs(d).max(1) > 2e-5)[0]
        mo[nm] = {"i": b64(on.astype(np.uint16)), "d": b64(np.round(d[on] * 200000).clip(-32767, 32767).astype(np.int16))}
        print(f"  morph {nm}: {len(on)} vertices, max {np.abs(d).max() * 1000:.1f} mm")

    shared = {
        "bones": BONES,
        "quads": b64(fi.astype(np.uint16)), "uvq": b64(ti.astype(np.uint16)),
        "uv": b64(np.round(tv * 65535).astype(np.uint16)), "nh": nh,
        "si": b64(idx.astype(np.uint8)), "sw": b64(q.astype(np.uint8)),
        "ao": b64(np.round(ao.clip(0, 1) * 255).astype(np.uint8)),
        "morphs": mo, "np": len(pv), "nt": len(tv), "nq": len(f2),
    }
    eyes = bd.b.group_verts("helper-l-eye")
    people = {}
    keepj = ["pelvis", "spineA", "spineB", "chest", "neck", "head", "headTop", "jaw", "clavL", "armL", "foreL",
             "handL", "knuL", "thumbL", "pinkyL", "thighL", "shinL", "footL", "toeL", "toeTipL"]
    shapes = {}
    for nm, spec in ROSTER.items():
        v = bd.shape(spec)
        jj = bd.joints(v)
        ground = v[np.unique(f)][:, 1].min()
        v = v - [0, ground, 0]
        jj = {k: x - [0, ground, 0] for k, x in jj.items()}
        shapes[nm] = v
        e = v[eyes]
        c = (e.max(0) + e.min(0)) / 2
        r = (e.max(0) - e.min(0)).max() / 2
        people[nm] = {
            "v": b64(np.round((v[pv] - [0, 1, 0]) * 24000).clip(-32767, 32767).astype(np.int16)),
            "j": {k: [round(float(x), 4) for x in jj[k]] for k in keepj},
            "eye": [round(float(x), 5) for x in (*c, r)],
            "h": round(float(v[np.unique(f)][:, 1].max()), 3),
        }
        print(f"  {nm:10s} {people[nm]['h']:.2f} m  eye r {r * 1000:.1f} mm")
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "boxers.js"), "w") as fh:
        fh.write("// Generated by tools/build_boxers.py from CC0 MakeHuman data. Do not edit by hand.\n")
        fh.write("export const SHARED = " + json.dumps(shared) + ";\n")
        fh.write("export const PEOPLE = {\n")
        for nm, p in people.items():
            fh.write(f"  {nm}: {json.dumps(p)},\n")
        fh.write("};\n")
    if not SECOND:
        np.savez_compressed(os.path.join(os.path.dirname(__file__), "_cache.npz"),
                            pv=pv, ref=shapes["p_nino"], **{"s_" + k: x for k, x in shapes.items()})
    print("wrote boxers.js", os.path.getsize(os.path.join(OUT, "boxers.js")) // 1024, "KB")


if __name__ == "__main__":
    main()
