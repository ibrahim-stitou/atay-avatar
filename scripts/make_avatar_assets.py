"""Build the avatar's photo assets from a local portrait (nothing leaves your machine).

Usage:
    python scripts/make_avatar_assets.py [PORTRAIT] [--box L,T,R,B]

Writes:
    src/renderer/public/avatar/face.png  - head cut-out (soft oval mask), used by "Photo head" mode
    resources/icon.png                   - round tray / app icon

--box is the head bounding box (hair to chin) in portrait pixels. Defaults fit
Portrait_compressed.jpg (995x1581); adjust it if you use a different photo.
"""
import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_PORTRAIT = Path.home() / "Downloads" / "Portrait_compressed.jpg"


def oval_mask(size, inset, feather):
    w, h = size
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).ellipse((inset, inset, w - inset, h - inset), fill=255)
    return m.filter(ImageFilter.GaussianBlur(feather))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("portrait", nargs="?", default=str(DEFAULT_PORTRAIT))
    ap.add_argument("--box", default="338,392,698,922")
    a = ap.parse_args()

    im = ImageOps.exif_transpose(Image.open(a.portrait)).convert("RGB")
    l, t, r, b = (int(v) for v in a.box.split(","))
    head = im.crop((l, t, r, b))

    # light "clean illustration" pass: smooth skin noise, lift colour a touch
    head = head.filter(ImageFilter.SMOOTH_MORE)
    head = ImageEnhance.Color(head).enhance(1.12)
    head = ImageEnhance.Contrast(head).enhance(1.06)

    target_w = 360
    head = head.resize((target_w, round(target_w * head.height / head.width)), Image.LANCZOS)
    face = head.convert("RGBA")
    face.putalpha(oval_mask(face.size, inset=10, feather=7))
    out_face = ROOT / "src" / "renderer" / "public" / "avatar" / "face.png"
    out_face.parent.mkdir(parents=True, exist_ok=True)
    face.save(out_face)

    # round icon: square crop around the face
    side = min(head.size)
    top = (head.height - side) // 2 + 20
    icon = head.crop((0, top, side, top + side)).resize((256, 256), Image.LANCZOS).convert("RGBA")
    mask = Image.new("L", (256, 256), 0)
    ImageDraw.Draw(mask).ellipse((2, 2, 254, 254), fill=255)
    icon.putalpha(mask)
    out_icon = ROOT / "resources" / "icon.png"
    out_icon.parent.mkdir(parents=True, exist_ok=True)
    icon.save(out_icon)
    print(f"wrote {out_face}\nwrote {out_icon}")


if __name__ == "__main__":
    main()
