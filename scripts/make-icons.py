"""Draws Tailguard's icons locally: a white shield with a check on the app blue.

Run: python scripts/make-icons.py   (writes into assets/images/)
"""
from pathlib import Path

from PIL import Image, ImageDraw

BLUE = (32, 138, 239, 255)
WHITE = (255, 255, 255, 255)
OUT = Path(__file__).resolve().parent.parent / "assets" / "images"
SS = 4  # supersample for smooth edges


def shield(size, scale, color, check_color, offset_y=0.0):
    """A shield centered in a size x size canvas, `scale` of the canvas tall."""
    big = size * SS
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    h = big * scale
    w = h * 0.82
    cx, top = big / 2, (big - h) / 2 + offset_y * big
    # Shield outline: flat top with rounded shoulders, sides curving to a point.
    pts = []
    import math

    for i in range(0, 41):  # left side from top-left down to the point
        t = i / 40
        x = cx - w / 2 + (w / 2) * (t ** 2.2)
        y = top + h * 0.12 + (h * 0.88) * t
        pts.append((x, y))
    for i in range(40, -1, -1):  # right side back up
        t = i / 40
        x = cx + w / 2 - (w / 2) * (t ** 2.2)
        y = top + h * 0.12 + (h * 0.88) * t
        pts.append((x, y))
    # top edge, rising slightly in the middle
    for i in range(0, 41):
        t = i / 40
        x = cx + w / 2 - w * t
        y = top + h * 0.12 - h * 0.035 * math.sin(math.pi * t)
        pts.append((x, y))
    d.polygon(pts, fill=color)
    if check_color:
        lw = int(h * 0.09)
        a = (cx - w * 0.22, top + h * 0.50)
        b = (cx - w * 0.04, top + h * 0.66)
        c = (cx + w * 0.26, top + h * 0.34)
        d.line([a, b, c], fill=check_color, width=lw, joint="curve")
        for p in (a, c):
            d.ellipse([p[0] - lw / 2, p[1] - lw / 2, p[0] + lw / 2, p[1] + lw / 2], fill=check_color)
    return img.resize((size, size), Image.LANCZOS)


def on_background(size, scale, bg):
    base = Image.new("RGBA", (size, size), bg)
    base.alpha_composite(shield(size, scale, WHITE, BLUE))
    return base


OUT.mkdir(parents=True, exist_ok=True)
on_background(1024, 0.62, BLUE).save(OUT / "icon.png")
on_background(48, 0.66, BLUE).save(OUT / "favicon.png")
# Adaptive icon: Android crops to the middle ~66%, so keep the shield small.
shield(512, 0.46, WHITE, BLUE).save(OUT / "android-icon-foreground.png")
Image.new("RGBA", (512, 512), BLUE).save(OUT / "android-icon-background.png")
shield(432, 0.42, WHITE, None).save(OUT / "android-icon-monochrome.png")
shield(512, 0.9, WHITE, BLUE).save(OUT / "splash-icon.png")
# Notification small icon: white on transparent, Android tints it.
shield(96, 0.86, WHITE, None).save(OUT / "notification-icon.png")
print("icons written to", OUT)
