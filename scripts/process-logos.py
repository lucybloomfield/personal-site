#!/usr/bin/env python3
"""Recolour logos to one ink colour so they sit quietly on the site's paper background.

Logos arrive in other people's brand colours, or in white for dark backgrounds.
This turns each one into a single-colour silhouette:
  * white or light logos       -> the whole shape becomes ink
  * coloured / dark logos      -> dark parts become ink, light fills and white boxes drop out
then trims the empty padding and saves a transparent .webp to wip/img/logos/.

Usage:  python3 scripts/process-logos.py SOURCE_DIR [--colour '#26232a'] [--height 120]
Needs Pillow (pip3 install pillow).
"""
import argparse, pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent


def silhouette(im, colour):
    im = im.convert("RGBA")
    px = list(im.getdata())
    lum = [0.299 * r + 0.587 * g + 0.114 * b for r, g, b, _ in px]
    solid = [l for l, p in zip(lum, px) if p[3] > 128] or [0]
    light_logo = sum(l > 200 for l in solid) / len(solid) > 0.9
    if light_logo:
        mask = [p[3] for p in px]
    else:
        darkest = sorted(255 - l for l in solid)[int(len(solid) * 0.95)] or 1
        mask = [int(p[3] * min(1.0, max(0.0, (255 - l) / darkest)) ** 1.3)
                for l, p in zip(lum, px)]
    a = Image.new("L", im.size)
    a.putdata(mask)
    a = a.point(lambda v: 0 if v < 12 else v)  # drop faint noise from light fills
    out = Image.new("RGBA", im.size, colour)
    out.putalpha(a)
    box = a.getbbox()
    return out.crop(box) if box else out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("source")
    ap.add_argument("--colour", default="#26232a")
    ap.add_argument("--height", type=int, default=120, help="output height in px (2x display size)")
    ap.add_argument("--out", default=str(ROOT / "wip" / "img" / "logos"))
    args = ap.parse_args()
    out_dir = pathlib.Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    for f in sorted(pathlib.Path(args.source).glob("*.png")):
        logo = silhouette(Image.open(f), args.colour)
        if logo.height > args.height:
            logo = logo.resize((round(logo.width * args.height / logo.height), args.height), Image.LANCZOS)
        dest = out_dir / f"{f.stem.lower()}.webp"
        logo.save(dest, "WEBP", lossless=True)
        print(f"{dest.relative_to(ROOT)}  {logo.width}x{logo.height}")


if __name__ == "__main__":
    main()
