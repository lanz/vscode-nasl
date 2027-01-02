"""Draw the extension icon.

The icon is a shell prompt: a chevron, the name NASL, and a block cursor, in a
bold monospace face on a dark rounded square. It reads as "a language you type"
at a glance, and it stays legible at the 42 pixels the extensions list gives an
icon.

Three things in it are deliberate.

The colors are Monokai's: its background, white for the name, keyword pink for
the chevron, and function green for the cursor. They are full-strength colors,
which is what survives being scaled down.

The cursor is a wide block, not a bar. A thin bar after NASL reads as a fifth
letter at small sizes ("NASLI").

The font is monospace, so the letters sit on an even grid, the way they would in
a terminal.

The result is checked in, so building the extension does not need Pillow or the
font; only regenerating does.

Run:  python dev/make_icon.py
Writes images/icon.png at 256x256.

Copyright (C) 2027 Lance Duvall
SPDX-License-Identifier: MIT
Project: <https://github.com/lanz/vscode-nasl>
Licensed under the MIT License.
See LICENSE, or <https://opensource.org/license/mit>.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "images", "icon.png")

# Drawn large and reduced, so the corner radius and the glyph edges come out
# smooth instead of stair-stepped.
SIZE = 256
SCALE = 4

NAME = "NASL"
CORNER = 0.16      # of the canvas
WIDTH = 0.52       # how much of the canvas the name spans
CENTER = 0.50      # horizontal center of the name, leaving room for the chevron

BACKGROUND = "#272822"
TEXT = "#F8F8F2"
CHEVRON = "#F92672"
CURSOR = "#A6E22E"

# A bold monospace face, by the names the usual platforms give one.
FONTS = (
    r"C:\Windows\Fonts\consolab.ttf",
    "/Library/Fonts/Menlo.ttc",
    "/System/Library/Fonts/Menlo.ttc",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf",
)


def font_path():
    for path in FONTS:
        if os.path.exists(path):
            return path
    raise SystemExit(
        "No bold monospace font found. Looked for:\n  "
        + "\n  ".join(FONTS)
        + "\nPass another by editing FONTS in this file."
    )


def stroke(draw, points, width, color):
    """A polyline with round caps and joins, in canvas pixels."""
    draw.line(points, fill=color, width=int(width), joint="curve")
    r = width / 2
    for x, y in (points[0], points[-1]):
        draw.ellipse([x - r, y - r, x + r, y + r], fill=color)


def build():
    big = SIZE * SCALE
    image = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle(
        [0, 0, big - 1, big - 1], radius=int(CORNER * big), fill=BACKGROUND
    )

    # Size the face so the name spans WIDTH of the canvas. Measured rather than
    # assumed, since a face's advance per character is its own business.
    path = font_path()
    probe = ImageFont.truetype(path, 100)
    face = ImageFont.truetype(
        path, int(100 * WIDTH * big / draw.textlength(NAME, font=probe))
    )
    advance = draw.textlength("N", font=face)
    cap = draw.textbbox((0, 0), "N", font=face)
    height = cap[3] - cap[1]

    left = CENTER * big - advance * len(NAME) / 2
    top = (big - height) / 2
    bottom = top + height
    x = left
    for letter in NAME:
        box = draw.textbbox((0, 0), letter, font=face)
        draw.text(
            (x + (advance - (box[2] - box[0])) / 2 - box[0], top - cap[1]),
            letter,
            font=face,
            fill=TEXT,
        )
        x += advance
    right = x

    # the chevron, a little shorter than the capitals and clear of the N
    middle = big / 2
    tip = left - 0.045 * big
    reach = 0.07 * big
    inset = 0.02 * big
    stroke(
        draw,
        [(tip - reach, top + inset), (tip, middle), (tip - reach, bottom - inset)],
        0.045 * big,
        CHEVRON,
    )

    # the cursor, as tall as the capitals
    draw.rectangle(
        [right + 0.03 * big, top, right + 0.115 * big, bottom], fill=CURSOR
    )

    return image.resize((SIZE, SIZE), Image.LANCZOS), path


def main():
    image, path = build()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    image.save(OUT, "PNG")
    print("  font       %s" % path)
    print("  background %s" % BACKGROUND)
    print("  name       %s  chevron %s  cursor %s" % (TEXT, CHEVRON, CURSOR))
    print("  wrote      %s  %dx%d  %d bytes"
          % (os.path.relpath(OUT, os.path.dirname(HERE)), image.width,
             image.height, os.path.getsize(OUT)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
