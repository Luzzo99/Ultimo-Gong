"""Turns photographed skin into tint maps that fit every boxer: web/assets/skin_*.webp, face_*.webp, body.png.

    SKIN_PHOTOS=<folder> python tools/build_skin.py

The folder holds MakeHuman's CC0 skins (skin_young_caucasian_male2.jpg and friends; see
CREDITS.md for where they come from). A tint map is the photo divided by its own average
colour: the game multiplies it with the skin colour of each boxer, so one light and one
dark photo serve everybody. The body maps follow the layout of build_uv.py (left half).
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates, zoom

sys.path.insert(0, os.path.dirname(__file__))
from build_boxers import Builder, normals
from build_masks import HEAD, fill, head_faces, ramp
from build_muscles import raster_half, split
from roster import ROSTER

HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, "..", "web", "assets")
SRC = os.environ.get("SKIN_PHOTOS", ".")
PHOTO = {"l": "skin_young_caucasian_male2", "d": "skin_young_african_male"}
W, H = 1024, 2048


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, name + ".jpg")).convert("RGB")).astype(np.float32)[::-1] / 255


def sample(img, uv):
    n = img.shape[0]
    y, x = uv[..., 1] * n - 0.5, uv[..., 0] * n - 0.5
    return np.stack([map_coordinates(img[..., c], [y, x], order=1, mode="nearest") for c in range(3)], -1)


def wide(a, s=60, q=4):
    """A wide blur, done on a quarter-size copy."""
    small = a.reshape(a.shape[0] // q, q, a.shape[1] // q, q).mean((1, 3))
    return zoom(gaussian_filter(small, s / q), q, order=1, mode="nearest", grid_mode=True)


def blur_in(img, m, s):
    m = m.astype(np.float32)
    return gaussian_filter(img * m, s) / np.maximum(gaussian_filter(m, s), 1e-3)


def tame(r, k):
    """Dark skin: the same grain divided by a small number shouts, so its contrast is turned down."""
    if k == "l":
        return r
    lum = np.maximum((r * [0.3, 0.5, 0.2]).sum(-1, keepdims=True), 0.05)
    return lum ** 0.72 * (r / lum) ** 0.45


def store(name, ratio, q):
    """0.7 stands for no change, so highlights up to +43 % survive."""
    im = np.round(np.clip(ratio * 0.7, 0, 1)[::-1] * 255).astype(np.uint8)
    path = os.path.join(OUT, name)
    Image.fromarray(im).save(path, quality=q, method=6)
    print("wrote", name, im.shape[1], "x", im.shape[0], os.path.getsize(path) // 1024, "KB")


def main():
    bd = Builder()
    v = bd.shape(ROSTER["p_nino"])
    n = normals(v, bd.f)
    v = v - [0, v[np.unique(bd.f)][:, 1].min(), 0]
    j = bd.joints(v)
    z = np.load(os.path.join(HERE, "_uv.npz"))
    cuv, isle = z["cuv"], z["isle"]
    left = np.where((isle >= 0) & (cuv[:, 0, 0] >= 0.5))[0]
    f, old = bd.f[left], bd.b.uv[bd.fuv[left]]
    at = np.concatenate([v[f], n[f], old, np.repeat(isle[left].astype(float), 4).reshape(-1, 4, 1)], -1)
    c4 = np.arange(len(f) * 4).reshape(-1, 4)
    uv1, at1 = split(c4, cuv[left].reshape(-1, 2), at.reshape(-1, at.shape[-1]))
    img, hit = raster_half(uv1, at1, W, H)
    isl = np.where(hit, np.round(img[..., 8]), -1)
    img = fill(img, hit)
    p, nn, ouv = img[..., :3], img[..., 3:6], img[..., 6:8]

    # The head island, and where hair grows on it (both halves share one mask).
    hq = head_faces(bd.fuv, bd.b.uv)
    im = Image.new("L", (768, 1536))
    dr = ImageDraw.Draw(im)
    for q in (bd.b.uv[bd.fuv[hq]] - [HEAD[0], HEAD[1] - HEAD[2]]) / [HEAD[2], HEAD[2] * 2] * [768, 1536]:
        dr.polygon([tuple(a) for a in q], fill=255)
    inhead = np.asarray(im) > 0
    half = np.asarray(Image.open(os.path.join(OUT, "head_a.png")).resize((768, 768)))[::-1, :, 0].astype(np.float32) / 255
    scalp = gaussian_filter(np.concatenate([half[::-1], half]), 9)

    for k, name in PHOTO.items():
        if len(sys.argv) > 1 and k not in sys.argv[1]:
            continue
        photo = load(name)
        body = sample(photo, ouv)
        body = fill(body, hit)
        mean = body[hit & (isl < 3)].mean(0)
        r = body / mean
        # The photo carries a little of its studio light: keep half of the slow changes.
        slow = np.zeros_like(r)
        for i in range(5):
            m = (isl == i).astype(np.float32)
            w = wide(m)
            for c in range(3):
                slow[..., c] += m * wide(r[..., c] * m) / np.maximum(w, 1e-4)
        slow = fill(slow, hit)
        r = r / slow * (1 + (slow - 1) * 0.6)
        r = fill(r, hit)
        print(k, "body mean", (mean * 255).round(), "spread", r[hit].std(0).round(3))
        store(f"skin_{k}.webp", tame(r, k), 92)
        head = load(name + "_bare")
        Y, X = np.meshgrid((np.arange(1536) + 0.5) / 1536, (np.arange(768) + 0.5) / 768, indexing="ij")
        hu = np.stack([HEAD[0] + X * HEAD[2], HEAD[1] + (Y * 2 - 1) * HEAD[2]], -1)
        r = fill(sample(head, hu) / mean, inhead)
        # Even out the slow changes, most of all the painted hairline under our own hair.
        soft = np.stack([blur_in(r[..., c], inhead, 46) for c in range(3)], -1)
        bald = scalp[..., None]
        r = r / soft * ((1 + (soft - 1) * 0.62) * (1 - bald) + bald * (0.4 + 0.6 * r[(scalp > 0.05) & (scalp < 0.5)].mean(0)))
        print(k, "face", r[inhead].mean(0).round(3))
        store(f"face_{k}.webp", tame(r, k), 90)

    # Soft masks: red = areola (and the hidden flesh of the mouth), blue = body hair.
    x, y, zz = np.moveaxis(p * 100, -1, 0)
    ax, nz, ny, nx = np.abs(x), nn[..., 2], nn[..., 1], nn[..., 0]
    jc = {k: a * 100 for k, a in j.items()}
    nip = np.linalg.norm(ouv - np.array([0.436, 0.699]), axis=-1) * 1024
    nip = np.minimum(nip, np.linalg.norm(ouv - np.array([0.325, 0.699]), axis=-1) * 1024)
    areola = (1 - ramp(nip, 5.5, 9.0)) * (isl == 1)
    front = ramp(nz, 0.1, 0.6)
    hair = front * np.exp(-(((ax - 4.5) / 6) ** 2 + ((y - 136) / 7) ** 2)) + front * np.exp(-((x / 1.3) ** 2)) * ramp(y, 98, 104) * (1 - ramp(y, 122, 132)) * 0.8
    el, wr = jc["foreL"], jc["handL"]
    t = ((p * 100 - el) @ (wr - el)) / ((wr - el) @ (wr - el))
    hair = hair * (isl != 2) + 0.6 * (isl == 2) * ramp(t, 0.1, 0.4) * ramp(ny + nx, -0.2, 0.6)
    hair += 0.5 * (y < 48) * ramp(y, 14, 22)
    hidden = (isl == 4).astype(np.float32)  # palate and sockets: dark flesh
    ch = np.stack([np.maximum(areola, hidden), np.zeros_like(hair), gaussian_filter(hair, 4)], -1)
    ch = np.stack([fill(ch, hit)[a::2, b::2] for a in (0, 1) for b in (0, 1)]).mean(0)
    im = Image.fromarray(np.round(np.clip(ch, 0, 1)[::-1] * 255).astype(np.uint8))
    im.save(os.path.join(OUT, "body.png"), optimize=True)
    print("wrote body.png", os.path.getsize(os.path.join(OUT, "body.png")) // 1024, "KB")


if __name__ == "__main__":
    main()
