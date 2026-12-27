"""Turns the rendered portraits into poster cut-outs and small faces, both in colour. Only for the PNG that are in the folder.
Usage: build_cards.py <folder with the PNG portraits> [halftone]   -> web/assets/cards/<id>.webp, <id>_f.webp
halftone: the posters printed in dots, as they were at first; its portraits want the light of portrait.html?studio."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

SRC, DOTS, OUT = sys.argv[1], 'halftone' in sys.argv[2:], os.environ.get('GONG_CARDS') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'assets', 'cards')
os.makedirs(OUT, exist_ok=True)
INK, PAPER = np.array([24, 19, 17.0]), np.array([244, 234, 208.0])


def halftone(im):
    """A portrait printed with ink on paper, in dots, and cut out with scissors."""
    a = np.asarray(im).astype(np.float32) / 255
    A = a[..., 3]
    L = (a[..., :3] * [0.34, 0.50, 0.16]).sum(-1)
    L = np.where(A > 0.01, L, 1)
    # Local contrast first (dark skin and white skin both need a full tonal range), then a curve.
    m = nd.gaussian_filter(L * A, 46) / np.maximum(nd.gaussian_filter(A, 46), 1e-3)
    s = np.sqrt(nd.gaussian_filter((L - m) ** 2 * A, 46) / np.maximum(nd.gaussian_filter(A, 46), 1e-3))
    L = 0.60 + (L - (0.55 * m + 0.45 * L[A > 0.5].mean())) / np.maximum(s, 0.10) * 0.27
    L = L + (L - nd.gaussian_filter(L, 2.2)) * 1.3
    L = np.clip(L, 0, 1)
    y, x = np.mgrid[0:720, 0:720]
    c = 5.6
    u, v = (x + y) / 2 ** 0.5 / c * np.pi, (x - y) / 2 ** 0.5 / c * np.pi
    dots = 0.5 + 0.25 * (np.cos(u * 2) + np.cos(v * 2)) * 0.98
    ink = np.clip((dots - L * 1.10 + 0.05) * 3.2 + 0.5, 0, 1)
    edge = np.clip((nd.binary_dilation(A > 0.5, iterations=2) & ~nd.binary_erosion(A > 0.5, iterations=2)).astype(np.float32), 0, 1)
    ink = np.maximum(ink, nd.gaussian_filter(edge, 0.8) * 0.9)
    A2 = nd.gaussian_filter(nd.binary_dilation(A > 0.5, iterations=5).astype(np.float32), 0.9)  # cut out with scissors
    rgb = PAPER * (1 - ink[..., None]) + INK * ink[..., None]
    return Image.fromarray(np.dstack([rgb, A2 * 255]).clip(0, 255).astype(np.uint8), 'RGBA')


for f in sorted(os.listdir(SRC)):
    if not f.endswith('.png'):
        continue
    im = Image.open(os.path.join(SRC, f)).convert('RGBA')
    a = np.asarray(im).astype(np.float32) / 255
    rows = np.where(a[..., 3].max(1) > 0.5)[0]
    top = max(0, rows[0] - 26)
    im = im.crop((0, top, 960, top + 960))
    if DOTS:
        im = halftone(im.resize((720, 720), Image.LANCZOS))
        im.save(os.path.join(OUT, f[:-4] + '.webp'), quality=58, method=6, alpha_quality=70)
    else:
        im.resize((600, 600), Image.LANCZOS).save(os.path.join(OUT, f[:-4] + '.webp'), quality=74, method=6)
    # Face for the HUD and the speech bubbles: it hangs from the head, not from a lock of hair that stands up.
    head = np.where((a[..., 3] > 0.5).sum(1) >= 24)[0][0]
    cols = np.where(np.asarray(Image.open(os.path.join(SRC, f)))[rows[0] + 60, :, 3] > 128)[0]
    cx = int(cols.mean())
    face = Image.open(os.path.join(SRC, f)).convert('RGBA').crop((cx - 175, head - 40, cx + 175, head + 310)).resize((192, 192), Image.LANCZOS)
    face.save(os.path.join(OUT, f[:-4] + '_f.webp'), quality=80, method=6)
print({f[:-4] + x: os.path.getsize(os.path.join(OUT, f[:-4] + x + '.webp')) // 1024 for f in sorted(os.listdir(SRC)) if f.endswith('.png') for x in ('', '_f')})
