"""Generate Hiwar's Tunisian artwork: Sidi Bou Said doors, medina arches, mosaics,
olive groves, dunes and jasmine, in the brand palette.

How it works: each image is drawn once at 1200 px with cairo (anti-aliased shapes),
then Pillow scales it to 800 and 480 px and saves AVIF, WebP and JPEG. Random draws use
fixed seeds, so re-running gives the same images. Also makes the PWA icons.

Run: python3 tools/generate_images.py   (needs: pip install cairocffi pillow)
"""
import io
import math
import random
from pathlib import Path

import cairocffi as cairo
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "assets" / "img"
ICONS = ROOT / "assets" / "icons"
WIDTHS = (480, 800, 1200)
PAL = {
    "blue": (0x1E, 0x5A, 0xA8), "blue_light": (0x7F, 0xB2, 0xF0), "blue_pale": (0xD6, 0xE6, 0xF8),
    "red": (0xB3, 0x12, 0x2E), "pink": (0xD9, 0x4F, 0x8A), "olive": (0x6B, 0x7F, 0x3A), "olive_light": (0xA3, 0xB5, 0x6B),
    "sand": (0xE3, 0xC3, 0x5A), "ochre": (0xC9, 0xA2, 0x27), "terracotta": (0xC0, 0x6A, 0x45),
    "white": (0xFF, 0xFF, 0xFF), "wash": (0xF8, 0xF6, 0xF1), "ink": (0x14, 0x20, 0x2E),
}


def rgb(name, a=1.0):
    r, g, b = PAL[name]
    return (r / 255, g / 255, b / 255, a)


def fill(ctx, color, a=1.0):
    ctx.set_source_rgba(*rgb(color, a))
    ctx.fill()


def plaster(ctx, w, h, rnd, base="wash"):
    ctx.set_source_rgba(*rgb(base))
    ctx.paint()
    for _ in range(60):
        x, y = rnd.uniform(0, w), rnd.uniform(0, h)
        ctx.move_to(x, y)
        ctx.curve_to(x + rnd.uniform(-90, 90), y + rnd.uniform(-20, 20), x + rnd.uniform(-90, 90), y + rnd.uniform(-20, 20), x + rnd.uniform(-160, 160), y + rnd.uniform(-30, 30))
        ctx.set_line_width(rnd.uniform(0.5, 2))
        ctx.set_source_rgba(0.6, 0.62, 0.66, rnd.uniform(0.05, 0.16))
        ctx.stroke()


def arch_path(ctx, x, y, w, h):
    ctx.move_to(x, y + h)
    ctx.line_to(x, y + w / 2)
    ctx.arc(x + w / 2, y + w / 2, w / 2, math.pi, 0)
    ctx.line_to(x + w, y + h)
    ctx.close_path()


def star(ctx, cx, cy, r, color, points=8):
    for k in range(points * 2):
        ang = -math.pi / 2 + k * math.pi / points
        rr = r if k % 2 == 0 else r * 0.5
        (ctx.move_to if k == 0 else ctx.line_to)(cx + rr * math.cos(ang), cy + rr * math.sin(ang))
    ctx.close_path()
    fill(ctx, color)


def door(ctx, x, y, w, h, color="blue"):
    """Sidi Bou Said studded door."""
    arch_path(ctx, x - 18, y - 18, w + 36, h + 18)
    fill(ctx, "ochre")
    arch_path(ctx, x, y, w, h)
    fill(ctx, color)
    for i in range(7):
        for j in range(11):
            px, py = x + w * (i + 1) / 8, y + w / 2 + (h - w / 2) * (j + 1) / 12
            if (i + j) % 2 == 0:
                ctx.arc(px, py, 4.5, 0, 2 * math.pi)
                ctx.set_source_rgba(0.08, 0.1, 0.14, 0.9)
                ctx.fill()
    ctx.arc(x + w * 0.8, y + h * 0.62, 9, 0, 2 * math.pi)
    fill(ctx, "ochre")


def bougainvillea(ctx, rnd, cx, cy, spread, n=140):
    for _ in range(n):
        ang, r = rnd.uniform(0, 2 * math.pi), abs(rnd.gauss(0, spread))
        ctx.arc(cx + math.cos(ang) * r * 1.6, cy + math.sin(ang) * r * 0.7, rnd.uniform(7, 15), 0, 2 * math.pi)
        fill(ctx, rnd.choice(("pink", "red", "pink", "olive")), rnd.uniform(0.7, 0.95))


def jasmine(ctx, cx, cy, r, color="white"):
    for k in range(5):
        ang = -math.pi / 2 + k * 2 * math.pi / 5
        ctx.save()
        ctx.translate(cx + math.cos(ang) * r * 0.55, cy + math.sin(ang) * r * 0.55)
        ctx.rotate(ang)
        ctx.scale(1, 0.55)
        ctx.arc(0, 0, r * 0.5, 0, 2 * math.pi)
        ctx.restore()
        fill(ctx, color)
    ctx.arc(cx, cy, r * 0.18, 0, 2 * math.pi)
    fill(ctx, "sand")


def mosaic(ctx, w, h):
    s = 100
    pal = ("blue", "ochre", "red", "olive", "white")
    for gx in range(0, w + s, s):
        for gy in range(0, h + s, s):
            i, j = gx // s, gy // s
            ctx.rectangle(gx, gy, s, s)
            fill(ctx, "wash" if (i + j) % 3 == 0 else pal[3 + (i + j) % 2])
            cx, cy = gx + s / 2, gy + s / 2
            ctx.move_to(cx, gy + 8); ctx.line_to(gx + s - 8, cy); ctx.line_to(cx, gy + s - 8); ctx.line_to(gx + 8, cy); ctx.close_path()
            fill(ctx, pal[(i * 3 + j) % 3])
            star(ctx, cx, cy, s * 0.22, "white" if (i + j) % 2 else "sand")


def olive_tree(ctx, x, base, size, rnd):
    ctx.move_to(x - size * 0.06, base)
    ctx.curve_to(x - size * 0.1, base - size * 0.4, x + size * 0.1, base - size * 0.5, x, base - size * 0.7)
    ctx.line_to(x + size * 0.08, base - size * 0.7)
    ctx.curve_to(x + size * 0.15, base - size * 0.4, x + size * 0.05, base - size * 0.2, x + size * 0.08, base)
    ctx.close_path()
    fill(ctx, "terracotta")
    for _ in range(14):
        ctx.arc(x + rnd.uniform(-size * 0.45, size * 0.45), base - size * 0.75 + rnd.uniform(-size * 0.25, size * 0.2), size * rnd.uniform(0.14, 0.24), 0, 2 * math.pi)
        fill(ctx, rnd.choice(("olive", "olive_light", "olive")), 0.9)


def dunes(ctx, w, h, rnd):
    ctx.set_source_rgba(*rgb("blue_pale"))
    ctx.paint()
    ctx.arc(w * 0.78, h * 0.28, 90, 0, 2 * math.pi)
    fill(ctx, "sand")
    for i, col in enumerate(("ochre", "sand", "terracotta")):
        y0 = h * (0.5 + i * 0.13)
        ctx.move_to(0, h); ctx.line_to(0, y0)
        ctx.curve_to(w * 0.3, y0 - rnd.uniform(60, 140), w * 0.6, y0 + rnd.uniform(-40, 80), w, y0 - rnd.uniform(20, 100))
        ctx.line_to(w, h); ctx.close_path()
        fill(ctx, col, 0.95)


def arcade(ctx, w, h, n=5):
    aw = w / (n + 1)
    for i in range(n):
        x = aw * 0.6 + i * aw
        arch_path(ctx, x, h * 0.28, aw * 0.8, h * 0.72)
        fill(ctx, "blue")
        arch_path(ctx, x + aw * 0.12, h * 0.36, aw * 0.56, h * 0.64)
        fill(ctx, "blue_pale")


def scene(kind, seed, w=1200, h=750):
    rnd = random.Random(seed)
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h)
    ctx = cairo.Context(surf)
    if kind == "door":
        plaster(ctx, w, h, rnd)
        door(ctx, w * 0.36, h * 0.18, 300, 600)
        bougainvillea(ctx, rnd, w * 0.24, h * 0.18, 60)
        bougainvillea(ctx, rnd, w * 0.82, h * 0.1, 40, 80)
        ctx.rectangle(w * 0.72, h * 0.45, 130, 150)
        fill(ctx, "blue")
        for i in range(4):
            ctx.rectangle(w * 0.72 + 10 + i * 30, h * 0.45, 8, 150)
            fill(ctx, "white")
    elif kind == "doors":
        plaster(ctx, w, h, rnd)
        for i, c in enumerate(("blue", "olive", "blue", "red")):
            door(ctx, 90 + i * 280, h * 0.28, 170, h * 0.62, c)
        bougainvillea(ctx, rnd, w * 0.5, h * 0.12, 70, 120)
    elif kind == "arcade":
        plaster(ctx, w, h, rnd)
        arcade(ctx, w, h)
        for x in (w * 0.15, w * 0.85):
            jasmine(ctx, x, h * 0.14, 34, "blue")
    elif kind == "mosaic":
        mosaic(ctx, w, h)
    elif kind == "olives":
        ctx.set_source_rgba(*rgb("blue_pale"))
        ctx.paint()
        ctx.rectangle(0, h * 0.62, w, h)
        fill(ctx, "sand")
        for row in range(2):
            for i in range(6):
                olive_tree(ctx, 110 + i * 200 + row * 100, h * (0.78 + row * 0.16), 260 - row * 40, rnd)
    elif kind == "dunes":
        dunes(ctx, w, h, rnd)
    elif kind == "jasmine":
        ctx.set_source_rgba(*rgb("blue"))
        ctx.paint()
        for _ in range(26):
            jasmine(ctx, rnd.uniform(40, w - 40), rnd.uniform(40, h - 40), rnd.uniform(24, 56))
    elif kind == "water":
        dunes(ctx, w, h, rnd)
        ctx.move_to(w * 0.32, h * 0.2)
        ctx.curve_to(w * 0.44, h * 0.45, w * 0.44, h * 0.6, w * 0.32, h * 0.62)
        ctx.curve_to(w * 0.2, h * 0.6, w * 0.2, h * 0.45, w * 0.32, h * 0.2)
        fill(ctx, "blue")
    elif kind == "books":
        plaster(ctx, w, h, rnd)
        arcade(ctx, w, h, 3)
        for i, c in enumerate(("red", "white", "ochre", "olive", "blue_light")):
            ctx.rectangle(w * 0.36 + (i % 2) * 24, h * 0.86 - i * 62, 340, 52)
            fill(ctx, c)
    elif kind == "crowd":
        plaster(ctx, w, h, rnd)
        for i in range(24):
            x, y = 90 + (i % 12) * 92, h * 0.42 + (i // 12) * 170
            col = ("blue", "red", "olive", "ochre")[i % 4]
            ctx.arc(x, y, 30, 0, 2 * math.pi)
            fill(ctx, col)
            ctx.arc(x, y + 88, 48, math.pi, 0)
            fill(ctx, col)
    elif kind == "lantern":
        ctx.set_source_rgba(*rgb("ink"))
        ctx.paint()
        for i in range(5):
            cx = 160 + i * 220
            ctx.move_to(cx, 0)
            ctx.line_to(cx, 140 + (i % 2) * 60)
            ctx.set_source_rgba(*rgb("ochre"))
            ctx.set_line_width(3)
            ctx.stroke()
            star(ctx, cx, 230 + (i % 2) * 60, 70, ("sand", "blue_light", "red", "olive_light", "sand")[i])
    elif kind == "circuit":
        plaster(ctx, w, h, rnd)
        pts = [(rnd.uniform(150, 1050), rnd.uniform(120, 630)) for _ in range(14)]
        ctx.set_line_width(6)
        ctx.set_source_rgba(*rgb("blue", 0.8))
        for a, b in zip(pts, pts[1:]):
            ctx.move_to(*a)
            ctx.line_to(b[0], a[1])
            ctx.line_to(*b)
        ctx.stroke()
        for i, (x, y) in enumerate(pts):
            ctx.arc(x, y, 20, 0, 2 * math.pi)
            fill(ctx, ("red", "ochre")[i % 2])
    elif kind == "stadium":
        ctx.set_source_rgba(*rgb("olive"))
        ctx.paint()
        for i in range(5):
            ctx.set_line_width(12)
            ctx.set_source_rgba(*rgb(("white", "red", "white")[i % 3], 0.9))
            ctx.arc(w / 2, h * 1.2, 300 + i * 70, math.pi, 2 * math.pi)
            ctx.stroke()
        ctx.arc(w / 2, h * 0.38, 80, 0, 2 * math.pi)
        fill(ctx, "white")
    else:  # health
        plaster(ctx, w, h, rnd)
        ctx.rectangle(520, 180, 160, 400)
        ctx.rectangle(400, 300, 400, 160)
        fill(ctx, "red")
        for x in (220, 980):
            jasmine(ctx, x, 380, 70, "blue")
    buf = io.BytesIO()
    surf.write_to_png(buf)
    return Image.open(io.BytesIO(buf.getvalue())).convert("RGB")


def save_variants(img, name):
    for width in WIDTHS:
        out = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
        out.save(IMG / f"{name}-{width}.jpg", quality=80, progressive=True)
        out.save(IMG / f"{name}-{width}.webp", quality=78, method=6)
        out.save(IMG / f"{name}-{width}.avif", quality=55)


def pwa_icon(size, maskable):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size)
    ctx = cairo.Context(surf)
    ctx.set_source_rgba(*rgb("blue"))
    if maskable:
        ctx.paint()
    else:
        r = size * 0.22
        ctx.new_sub_path()
        for cx, cy, a0 in ((size - r, r, -math.pi / 2), (size - r, size - r, 0), (r, size - r, math.pi / 2), (r, r, math.pi)):
            ctx.arc(cx, cy, r, a0, a0 + math.pi / 2)
        ctx.close_path()
        ctx.fill()
    k = size / 32 * (0.6 if maskable else 0.78)
    off = (size - 32 * k) / 2
    ctx.translate(off, off)
    ctx.scale(k, k)
    arch_path(ctx, 9, 5, 14, 23)
    ctx.set_source_rgba(*rgb("white"))
    ctx.set_line_width(2.4)
    ctx.stroke()
    for x, y in ((13, 18), (19, 18), (16, 14)):
        ctx.arc(x, y, 1.3, 0, 2 * math.pi)
        ctx.fill()
    surf.write_to_png(str(ICONS / f"icon-{'maskable-' if maskable else ''}{size}.png"))


MOTIONS = {"bac-25-percent": "books", "private-tutoring": "arcade", "brain-drain": "dunes", "derja-at-school": "mosaic",
           "wedding-costs": "jasmine", "water-pricing": "water", "interior-investment": "olives", "military-service": "crowd"}
THEMES = {"education": "books", "society": "crowd", "economy": "olives", "environment": "dunes", "culture": "mosaic",
          "technology": "circuit", "sport": "stadium", "health": "health"}
BANNERS = {"debates": "arcade", "start": "jasmine", "profile": "doors", "observatory": "mosaic", "moderation": "lantern"}


def main():
    IMG.mkdir(parents=True, exist_ok=True)
    for old in IMG.glob("*"):
        old.unlink()
    save_variants(scene("door", 1), "hero")
    save_variants(scene("mosaic", 2), "arena")
    save_variants(scene("arcade", 3), "about")
    for i, (slug, kind) in enumerate(MOTIONS.items()):
        save_variants(scene(kind, 100 + i), f"motion-{slug}")
    for i, (theme, kind) in enumerate(THEMES.items()):
        save_variants(scene(kind, 200 + i), f"theme-{theme}")
    for i, (name, kind) in enumerate(BANNERS.items()):
        save_variants(scene(kind, 300 + i, 1200, 480), f"banner-{name}")
    for size in (192, 512):
        pwa_icon(size, False)
        pwa_icon(size, True)
    print("images written to", IMG)


if __name__ == "__main__":
    main()
