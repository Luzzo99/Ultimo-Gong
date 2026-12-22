"""Every icon of the web page and of the iOS app, from the two drawings made by icons.mjs.
Usage: python build_icons.py <folder with full.png and mask.png>"""
import sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent.parent
if len(sys.argv) != 2: sys.exit(__doc__)
SRC = Path(sys.argv[1])
full, mask = (Image.open(SRC / f"{n}.png").convert("RGB") for n in ("full", "mask"))  # the App Store refuses an alpha channel
for drawing, size, name in ((full, 180, "icon"), (full, 192, "icon-192"), (full, 512, "icon-512"), (mask, 512, "icon-mask")):
    drawing.resize((size, size), Image.LANCZOS).save(HERE / "web" / "assets" / f"{name}.png", optimize=True)
full.save(HERE / "ios" / "UltimoGong" / "Assets.xcassets" / "AppIcon.appiconset" / "icon-1024.png", optimize=True)
