"""Closes the beard: web/assets/head_b.png as build_masks.py leaves it has holes torn by its noise, and two bald spots under the corners of the mouth.

build_masks.py calls close() before it saves. Run alone it takes the picture that is there (MakeHuman's data are not needed) and writes it again;
a second run does next to nothing.
"""
import os

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, grey_closing

OUT = os.path.join(os.path.dirname(__file__), "..", "web", "assets")
R = 17  # texels: wider than the widest hole, narrower than the way from the moustache to the cheek


def disc(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r


def close(must, chin, jaw, lips):
    """0..1 each. A closing fills the holes, a soft edge takes the place of the torn one; nothing grows on the lips."""
    keep = np.clip(distance_transform_edt(lips < 0.25) / 7.0, 0, 1)
    # The mirror of the fold goes on past the middle of the face, or the closing would eat along it.
    pad = lambda c: np.concatenate([c, c[::-1][:40]], 0)
    cut = lambda c: c[:-40]
    out = []
    union = cut(grey_closing(pad(np.maximum(np.maximum(must, chin), jaw)), footprint=disc(R)))
    for c in (must, chin, jaw):
        whole = cut(grey_closing(pad(c), footprint=disc(R)))
        whole = np.minimum(whole, union)
        soft = cut(gaussian_filter(pad(whole), 6.0))
        out.append(soft * keep)
    # Where two parts meet there was a seam with less of both: the nearer one takes what is missing.
    want = cut(gaussian_filter(pad(union), 6.0)) * keep
    most = np.maximum(np.maximum(out[0], out[1]), out[2])
    add = np.clip(want - most, 0, 1)
    for i in range(3):
        out[i] = np.where(out[i] >= most - 1e-6, out[i] + add, out[i])
    return out


def main():
    b = np.asarray(Image.open(os.path.join(OUT, "head_b.png")).convert("RGB"), np.float32) / 255
    a = np.asarray(Image.open(os.path.join(OUT, "head_a.png")).convert("RGB"), np.float32) / 255
    done = close(b[..., 0], b[..., 1], b[..., 2], a[..., 2])
    path = os.path.join(OUT, "head_b.png")
    # Steps of 4 are enough for hair and weigh half.
    im = np.round(np.clip(np.stack(done, -1), 0, 1) * 63.75) * 4
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(path, optimize=True)
    print("wrote head_b.png", os.path.getsize(path) // 1024, "KB")


if __name__ == "__main__":
    main()
