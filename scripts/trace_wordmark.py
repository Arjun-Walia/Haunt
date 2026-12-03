"""Trace the HAUNT wordmark from the source poster into SVG path data.

Usage: python scripts/trace_wordmark.py
Writes public/assets/brand/haunt-wordmark*.svg. Requires: pillow, numpy, potracer.
"""
from pathlib import Path

import numpy as np
import potrace
from PIL import Image, ImageFilter

SRC = "brand/source/haunt-poster.webp"
CROP = (70, 65, 960, 275)  # wordmark band in the 1024px poster
SCALE = 4


def main() -> None:
    im = Image.open(SRC).convert("RGB").crop(CROP)
    im = im.resize((im.width * SCALE, im.height * SCALE), Image.LANCZOS)
    im = im.filter(ImageFilter.GaussianBlur(1.2))
    a = np.asarray(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    cream = (r > 150) & (g > 150) & (b > 140)  # letters, excludes blue bg + orange dot
    orange = (r > 190) & (g < 140) & (b < 110)

    # potracer fills the False pixels, so pass the inverse of the letter mask.
    bmp = potrace.Bitmap(~cream)
    path = bmp.trace(turdsize=40, alphamax=1.0, opticurve=True, opttolerance=0.4)
    parts = []
    s = 1 / SCALE
    for curve in path:
        sp = curve.start_point
        cmd = [f"M{sp.x * s:.2f} {sp.y * s:.2f}"]
        for seg in curve.segments:
            if seg.is_corner:
                cmd.append(f"L{seg.c.x * s:.2f} {seg.c.y * s:.2f}L{seg.end_point.x * s:.2f} {seg.end_point.y * s:.2f}")
            else:
                cmd.append(
                    f"C{seg.c1.x * s:.2f} {seg.c1.y * s:.2f} {seg.c2.x * s:.2f} {seg.c2.y * s:.2f} "
                    f"{seg.end_point.x * s:.2f} {seg.end_point.y * s:.2f}"
                )
        parts.append("".join(cmd) + "Z")

    oy, ox = np.where(orange)
    dot = (ox.mean() * s, oy.mean() * s, (ox.max() - ox.min()) * s / 2)
    write_variants("".join(parts), dot)


VARIANTS = {
    # name: (letters fill, dot fill)
    "haunt-wordmark.svg": ("#083FBD", "#F75713"),        # on light backgrounds
    "haunt-wordmark-light.svg": ("#ECEBE6", "#F75713"),  # on blue / dark backgrounds
    "haunt-wordmark-mono.svg": ("currentColor", "currentColor"),
}


def write_variants(d: str, dot: tuple) -> None:
    cx, cy, r = dot
    out_dir = Path("public/assets/brand")
    out_dir.mkdir(parents=True, exist_ok=True)
    for name, (ink, accent) in VARIANTS.items():
        svg = (
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 8 882 196" '
            'role="img" aria-label="Haunt">'
            f'<path fill="{ink}" d="{d}"/>'
            f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="{accent}"/></svg>\n'
        )
        (out_dir / name).write_text(svg, encoding="utf-8")
        print("wrote", out_dir / name, len(svg), "bytes")


if __name__ == "__main__":
    main()
