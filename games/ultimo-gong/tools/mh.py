"""Loads the CC0 MakeHuman base mesh and morph targets.

Only data files are read (base.obj and *.target, released as CC0 1.0 in
September 2020). No MakeHuman program code is used here.

Set MAKEHUMAN_DATA to the folder that holds `3dobjs/` and `targets/`, e.g.
  git clone --depth 1 https://github.com/makehumancommunity/makehuman
  export MAKEHUMAN_DATA=$PWD/makehuman/makehuman/data
"""
import os
from functools import lru_cache

import numpy as np

DATA = os.environ.get("MAKEHUMAN_DATA", "")
if not os.path.isfile(os.path.join(DATA, "3dobjs", "base.obj")):
    raise SystemExit("Set MAKEHUMAN_DATA to MakeHuman's data folder (see the top of mh.py).")


class Base:
    """Base mesh in metres, Y up, facing +Z. The character's left is +X."""

    def __init__(self):
        v, vt, faces, fuv, groups = [], [], [], [], {}
        group = None
        with open(os.path.join(DATA, "3dobjs", "base.obj")) as fh:
            for line in fh:
                p = line.split()
                if not p:
                    continue
                if p[0] == "v":
                    v.append([float(x) for x in p[1:4]])
                elif p[0] == "vt":
                    vt.append([float(x) for x in p[1:3]])
                elif p[0] == "g":
                    group = p[1]
                elif p[0] == "f":
                    a, b = [], []
                    for c in p[1:]:
                        q = c.split("/")
                        a.append(int(q[0]) - 1)
                        b.append(int(q[1]) - 1 if len(q) > 1 and q[1] else -1)
                    groups.setdefault(group, []).append(len(faces))
                    faces.append(a)
                    fuv.append(b)
        self.v = np.array(v, float) * 0.1
        self.uv = np.array(vt, float)
        self.faces = np.array(faces, int)
        self.fuv = np.array(fuv, int)
        self.groups = {k: np.array(x, int) for k, x in groups.items()}

    def group_verts(self, name):
        return np.unique(self.faces[self.groups[name]])


@lru_cache(maxsize=None)
def base():
    return Base()


@lru_cache(maxsize=None)
def target(path):
    """Sparse morph: (indices, offsets in metres)."""
    idx, off = [], []
    with open(os.path.join(DATA, "targets", path + ".target")) as fh:
        for line in fh:
            if line.startswith("#") or not line.strip():
                continue
            p = line.split()
            idx.append(int(p[0]))
            off.append([float(x) for x in p[1:4]])
    return np.array(idx, int), np.array(off, float).reshape(-1, 3) * 0.1


def exists(path):
    return os.path.exists(os.path.join(DATA, "targets", path + ".target"))


def apply(v, path, w):
    if abs(w) < 1e-6:
        return
    i, o = target(path)
    v[i] += o * w


def _tri(x, names):
    """Splits a -1..1 slider over (min, average, max)."""
    lo, mid, hi = names
    if x < 0:
        return [(lo, -x), (mid, 1 + x)]
    return [(mid, 1 - x), (hi, x)]


def adult(sex="male", race=None, age=0.0, muscle=0.6, weight=0.0, ideal=0.5, height=0.0, slight=0.0):
    """Macro shape. age 0 = 25 years, 1 = old. muscle/weight/height in -1..1. slight: how small the bust is, 0..1."""
    race = race or {"caucasian": 1.0}
    tot = sum(race.values())
    v = base().v.copy()
    ages = [("young", 1 - age), ("old", age)]
    mus = _tri(muscle, ("minmuscle", "averagemuscle", "maxmuscle"))
    wei = _tri(weight, ("minweight", "averageweight", "maxweight"))
    for a, wa in ages:
        if wa <= 0:
            continue
        for r, wr in race.items():
            apply(v, f"macrodetails/{r}-{sex}-{a}", wa * wr / tot)
        for m, wm in mus:
            for w, ww in wei:
                k = wa * wm * ww
                if k <= 0:
                    continue
                apply(v, f"macrodetails/universal-{sex}-{a}-{m}-{w}", k)
                kind = "idealproportions" if ideal >= 0 else "uncommonproportions"
                apply(v, f"macrodetails/proportions/{sex}-{a}-{m}-{w}-{kind}", k * abs(ideal))
                hk = "maxheight" if height >= 0 else "minheight"
                apply(v, f"macrodetails/height/{sex}-{a}-{m}-{w}-{hk}", k * abs(height))
                if slight and sex == "female":
                    apply(v, f"breast/female-{a}-{m}-{w}-mincup-averagefirmness", k * slight)
    return v


def detail(v, spec):
    """spec: {'nose/nose-hump': 0.5} picks -incr/-decr (or -up/-down, ...) by sign.

    A leading '*' applies the left and right versions: '*cheek/cheek-bones'.
    """
    pairs = [("incr", "decr"), ("up", "down"), ("forward", "backward"), ("out", "in"),
             ("convex", "concave"), ("compress", "uncompress")]
    for key, w in spec.items():
        names = [key]
        if key.startswith("*"):
            folder, name = key[1:].split("/")
            names = [f"{folder}/l-{name}", f"{folder}/r-{name}"]
        for n in names:
            if exists(n):
                apply(v, n, w)
                continue
            for pos, neg in pairs:
                for sep in ("-",):
                    if exists(f"{n}{sep}{pos}") or exists(f"{n}{sep}{neg}"):
                        apply(v, f"{n}{sep}{pos if w >= 0 else neg}", abs(w))
                        break
                else:
                    continue
                break
            else:
                raise KeyError(f"no morph target called {n}")
