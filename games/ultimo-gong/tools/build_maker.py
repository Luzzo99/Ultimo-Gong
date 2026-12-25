"""Builds web/assets/maker.js: what the sliders of «Crea il tuo pugile» add to a body.

    python tools/build_maker.py            # needs what build_boxers.py needs, without Blender

Every slider has two ends, and each end is one shape: how far the reference body (p_nino, at 1.80 m) moves when that
thing alone is pushed all the way. The game adds them to the body of the chosen face (web/src/maker.js), then scales
the whole to the height asked for. With every slider in the middle nothing is added: it is the boxer as he is.

For each end: the vertices that move (and by how much), the joints, the eyes, how the trunks and the boots sit on it,
and how much weight it adds.
"""
import base64
import json
import os
import sys

import numpy as np
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import mh
from build_boxers import Builder
from roster import ATHLETE, ROSTER

OUT = os.path.join(HERE, "..", "web", "assets", "maker.js")
DENSITY = 1010
KEEP = ["pelvis", "spineA", "spineB", "chest", "neck", "head", "headTop", "jaw", "clavL", "armL", "foreL",
        "handL", "knuL", "thumbL", "pinkyL", "thighL", "shinL", "footL", "toeL", "toeTipL"]


def both(key, w):
    """The same push to the left and to the right one."""
    return {"*armslegs/" + key: w}


ARMS = ("upperarm-muscle", "upperarm-shoulder-muscle", "lowerarm-muscle", "upperleg-muscle", "lowerleg-muscle")


def muscles(pec, dorsi, arm, shoulder, fore, thigh, calf, tone=0.0):
    d = {"torso/torso-muscle-pectoral": pec, "torso/torso-muscle-dorsi": dorsi, "stomach/stomach-tone": tone}
    for k, w in zip(ARMS, (arm, shoulder, fore, thigh, calf)):
        d.update(both(k, w))
    return d


def legs(w):  # standing, "vert" is along the leg
    return {**both("upperleg-scale-vert", w), **both("lowerleg-scale-vert", w)}


def arms(w):  # the arms of the base mesh are held out: their length is a measure of its own
    return {"measure/measure-upperarm-length": w, "measure/measure-lowerarm-length": w}


def lips(w):
    return {"mouth/mouth-lowerlip-volume": w, "mouth/mouth-upperlip-volume": w}


# slider: (what "all the way up" changes, what "all the way down" changes). "body" replaces the macro values of the
# reference, everything else is added to its detail targets.
SLIDERS = {
    "weight": ({"body": {"weight": 0.75}, "stomach/stomach-tone": -0.6}, {"body": {"weight": -0.95}}),
    "muscle": ({"body": {"muscle": 1.0}, **muscles(0.6, 0.4, 0.55, 0.45, 0.4, 0.4, 0.3)},
               {"body": {"muscle": 0.3}, **muscles(-0.35, -0.5, -0.35, -0.45, -0.4, -0.2, -0.2, -0.8)}),
    "frame": ({"torso/torso-scale-horiz": 0.55, "torso/torso-vshape": 0.3, "hip/hip-scale-horiz": 0.25, "torso/torso-scale-depth": 0.25},
              {"torso/torso-scale-horiz": -0.5, "hip/hip-scale-horiz": -0.35, "torso/torso-scale-depth": -0.35}),
    "waist": ({"measure/measure-waist-circ": 0.9}, {"measure/measure-waist-circ": -0.7}),
    "neck": ({"neck/neck-scale-horiz": 0.9, "neck/neck-scale-depth": 0.75},
             {"neck/neck-scale-horiz": -0.9, "neck/neck-scale-depth": -0.8}),
    "arms": (arms(0.4), arms(-0.4)),
    "legs": (legs(0.6), legs(-0.6)),
    "face": ({"head/head-scale-horiz": 0.6}, {"head/head-scale-horiz": -0.55}),
    "jaw": ({"chin/chin-width": 1.0}, {"chin/chin-width": -1.0}),
    "chin": ({"chin/chin-prominent": 0.9}, {"chin/chin-prominent": -1.0}),
    "cheeks": ({"*cheek/cheek-bones": 0.9}, {"*cheek/cheek-bones": -1.0}),
    "nose": ({"nose/nose-scale-horiz": 1.3}, {"nose/nose-scale-horiz": -1.0}),
    "noselen": ({"nose/nose-scale-vert": 1.1}, {"nose/nose-scale-vert": -0.9}),
    "hump": ({"nose/nose-hump": 1.2}, {"nose/nose-hump": -1.4}),
    "brow": ({"eyebrows/eyebrows-trans": 0.8}, {"eyebrows/eyebrows-trans": -0.8}),
    "mouth": ({"mouth/mouth-scale-horiz": 1.1}, {"mouth/mouth-scale-horiz": -1.0}),
    "lips": (lips(1.1), lips(-1.0)),
    "ears": ({"*ears/ear-wing": 0.9}, {"*ears/ear-wing": -0.6}),
}


def b64(a):
    return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()


class Maker:
    def __init__(self):
        self.bd = Builder()
        f = self.bd.f
        self.used = np.unique(f)
        self.tri = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
        cache = np.load(os.path.join(HERE, "_cache.npz"))
        self.pv = cache["pv"]
        self.eyes = self.bd.b.group_verts("helper-l-eye")
        spec = ROSTER["p_nino"]
        self.body = dict(spec["body"])
        self.det = {**ATHLETE, **spec["det"]}
        raw = self.natural(self.body, self.det)
        self.f = spec["H"] / (raw[self.used][:, 1].max() - raw[self.used][:, 1].min())  # to the reference height
        self.base = raw * self.f
        self.ref = self.base  # what trunks and boots were fitted from
        self.trunks()
        self.boots()

    def natural(self, body, det):
        """A body as its targets make it, standing on the floor, at no particular height."""
        v = self.bd.shape({"body": body, "det": det, "soft": True})  # soft: det is complete already
        return v - [0, v[self.used][:, 1].min(), 0]

    # -- the same choices as build_shorts.py and build_boots.py, so that the fits mean the same thing -----------------
    def trunks(self):
        ref, used = self.ref, self.used
        self.hip = used[(ref[used][:, 1] < 1.2) & (ref[used][:, 1] > 0.45) & (np.abs(ref[used][:, 0]) < 0.3)]
        pts = ref[self.hip]
        pick = [int(np.argmax(pts[:, 2]))]
        dd = np.linalg.norm(pts - pts[pick[0]], axis=1)
        while len(pick) < 150:
            i = int(np.argmax(dd))
            pick.append(i)
            dd = np.minimum(dd, np.linalg.norm(pts - pts[i], axis=1))
        self.ball = cKDTree(pts).query_ball_point(pts[pick], 0.032)
        self.centres = np.array([pts[q].mean(0) for q in self.ball])

    def fit_trunks(self, v):
        mv = v[self.hip] - self.ref[self.hip]
        return np.array([mv[q].mean(0) for q in self.ball])

    def boots(self):
        ref, used = self.ref, self.used
        ank = self.bd.joints(ref)["footL"]
        self.shin = used[(ref[used][:, 1] < ank[1] + 0.150 + 0.03) & (ref[used][:, 0] > 0)]
        self.A = np.c_[ref[self.shin], np.ones(len(self.shin))]

    def fit_boots(self, v):
        m, *_ = np.linalg.lstsq(self.A, v[self.shin], rcond=None)
        return m.T.ravel()

    # -- one end of one slider -----------------------------------------------------------------------------------------
    def volume(self, v):
        c = v - v[self.used].mean(0)
        t = self.tri
        return np.einsum("ij,ij->i", c[t[:, 0]], np.cross(c[t[:, 1]], c[t[:, 2]])).sum() / 6 * DENSITY

    def end(self, change):
        body, det = dict(self.body), dict(self.det)
        for k, w in change.items():
            if k == "body":
                body.update(w)
            else:
                det[k] = det.get(k, 0.0) + w
        v = self.natural(body, det) * self.f
        d = v - self.base
        dv = d[self.pv]
        on = np.where(np.abs(dv).max(1) > 0.00012)[0]  # what moves by less than a tenth of a millimetre stays
        out = {"i": b64(on.astype(np.uint16)), "d": b64(np.round(dv[on] * 24000).clip(-32767, 32767).astype(np.int16))}
        ja, jb = self.bd.joints(v), self.bd.joints(self.base)
        j = {k: [round(float(x), 5) for x in ja[k] - jb[k]] for k in KEEP}
        out["j"] = {k: x for k, x in j.items() if max(map(abs, x)) > 5e-5}
        ea, eb = v[self.eyes], self.base[self.eyes]
        ca, cb = (ea.max(0) + ea.min(0)) / 2, (eb.max(0) + eb.min(0)) / 2
        dr = (ea.max(0) - ea.min(0)).max() / 2 - (eb.max(0) - eb.min(0)).max() / 2
        eye = [round(float(x), 5) for x in (*(ca - cb), dr)]
        if max(map(abs, eye)) > 2e-5:
            out["e"] = eye
        trunks = self.fit_trunks(v) - self.fit_trunks(self.base)
        if np.abs(trunks).max() > 2e-4:
            out["t"] = b64(np.round(trunks * 100000).clip(-32767, 32767).astype(np.int16))
        boots = self.fit_boots(v) - self.fit_boots(self.base)
        if np.abs(boots).max() > 2e-4:
            out["b"] = [round(float(x), 5) for x in boots]
        kg = float(self.volume(v) - self.volume(self.base))
        if abs(kg) > 0.05:
            out["kg"] = round(kg, 2)
        return out, v


def main():
    m = Maker()
    ends = {}
    for name, (up, down) in SLIDERS.items():
        for sign, change in (("+", up), ("-", down)):
            ends[name + sign], v = m.end(change)
            e = ends[name + sign]
            n = len(base64.b64decode(e["i"])) // 2
            most = np.abs(v - m.base)[m.pv].max() * 1000
            print(f"  {name + sign:9s} {n:5d} vertices, at most {most:5.1f} mm, {e.get('kg', 0):+6.1f} kg")
    centres = np.round(m.centres * 60000 - np.array([0, 0.8 * 60000, 0])).clip(-32767, 32767).astype(np.int16)
    out = {"centres": b64(centres), "ends": ends}
    with open(OUT, "w") as fh:
        fh.write("// Generated by tools/build_maker.py from CC0 MakeHuman data. Do not edit by hand.\n")
        fh.write("export const MAKER = " + json.dumps(out, separators=(",", ":")) + ";\n")
    print("wrote maker.js", os.path.getsize(OUT) // 1024, "KB")


if __name__ == "__main__":
    main()
