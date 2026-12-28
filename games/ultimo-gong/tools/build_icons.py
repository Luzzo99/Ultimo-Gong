"""Every icon of the web page, of the iOS app, of the Android app and of the page of Google Play, from the drawings made by icons.mjs.
Usage: python build_icons.py <folder with full.png, mask.png, ground.png, mark.png and mono.png>
Without a folder: only the one of Google Play, from the large one that the iOS app already has, so that the page shows the same picture as the phone."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent.parent
if len(sys.argv) > 2: sys.exit(__doc__)
IOS, PLAY = HERE / "ios" / "UltimoGong" / "Assets.xcassets" / "AppIcon.appiconset" / "icon-1024.png", HERE / "store" / "play" / "img" / "icon-512.png"
def play(im): PLAY.parent.mkdir(parents=True, exist_ok=True); im.convert("RGBA").resize((512, 512), Image.LANCZOS).save(PLAY, optimize=True)  # 32 bits and square corners: Google rounds them by itself
if len(sys.argv) == 1: play(Image.open(IOS)); sys.exit()
SRC = Path(sys.argv[1])
full, mask = (Image.open(SRC / f"{n}.png").convert("RGB") for n in ("full", "mask"))  # the App Store refuses an alpha channel
for drawing, size, name in ((full, 180, "icon"), (full, 192, "icon-192"), (full, 512, "icon-512"), (mask, 512, "icon-mask")):
    drawing.resize((size, size), Image.LANCZOS).save(HERE / "web" / "assets" / f"{name}.png", optimize=True)
full.save(IOS, optimize=True); play(full)

# Android: the layers are 108 dp wide and only the 72 in the middle are seen, in the shape that the phone likes. Up to Android 7 there is one picture, 48 dp wide.
RES = HERE / "android" / "app" / "src" / "main" / "res"
def android(im, folder, name, size, **how):
    (RES / folder).mkdir(parents=True, exist_ok=True); im.resize((size, size), Image.LANCZOS).save(RES / folder / f"{name}.webp", method=6, **how)
def shaped(im, corner):
    m = Image.new("L", im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), im.width * corner, fill=255); im = im.convert("RGBA"); im.putalpha(m); return im
ground, mark, mono = Image.open(SRC / "ground.png").convert("RGB"), Image.open(SRC / "mark.png").convert("RGBA"), Image.open(SRC / "mono.png").convert("RGBA")
for density, k in (("mdpi", 1), ("hdpi", 1.5), ("xhdpi", 2), ("xxhdpi", 3), ("xxxhdpi", 4)):
    android(ground, f"mipmap-{density}", "ic_ground", round(108 * k), quality=88)
    android(mark, f"mipmap-{density}", "ic_mark", round(108 * k), quality=92)
    android(mono, f"mipmap-{density}", "ic_mono", round(108 * k), quality=90)
    android(shaped(full, 0.16), f"mipmap-{density}", "ic_launcher", round(48 * k), quality=92)
    android(shaped(mask, 0.5), f"mipmap-{density}", "ic_launcher_round", round(48 * k), quality=92)
android(mark, "drawable-xxhdpi", "splash_mark", 864, quality=90)  # 288 dp, the size of the first picture from Android 12 on
