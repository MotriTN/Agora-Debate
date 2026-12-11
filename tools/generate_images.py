"""Generate Agora's abstract artwork (marble + geometry) in the brand palette.

Comment ça marche : chaque image est dessinée une fois en 1200 px avec cairo (formes
lissées), puis Pillow la réduit en 800 et 480 px et l'enregistre en AVIF, WebP et JPEG.
Le tirage aléatoire est « graine fixe » : relancer le script redonne exactement les mêmes
images. Le script produit aussi les icônes PWA (192/512, normale et maskable).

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
    "terracotta": (0xB5, 0x54, 0x3A),
    "terracotta_light": (0xE0, 0x8A, 0x6E),
    "olive": (0x6B, 0x7F, 0x3A),
    "olive_light": (0xA3, 0xB5, 0x6B),
    "gold": (0xC9, 0xA2, 0x27),
    "gold_light": (0xE3, 0xC3, 0x5A),
    "marble": (0xF7, 0xF3, 0xEE),
    "stone": (0xCB, 0xC2, 0xB6),
    "ink": (0x1F, 0x23, 0x28),
    "night": (0x16, 0x13, 0x0F),
}


def rgb(name, alpha=1.0):
    r, g, b = PAL[name]
    return (r / 255, g / 255, b / 255, alpha)


def marble(ctx, w, h, rnd, base="marble", vein="stone"):
    ctx.set_source_rgba(*rgb(base))
    ctx.paint()
    for _ in range(46):
        x, y = rnd.uniform(-0.2, 1.2) * w, rnd.uniform(-0.2, 1.2) * h
        ctx.move_to(x, y)
        for _ in range(4):
            ctx.curve_to(
                x + rnd.uniform(-0.4, 0.4) * w, y + rnd.uniform(-0.3, 0.3) * h,
                x + rnd.uniform(-0.4, 0.4) * w, y + rnd.uniform(-0.3, 0.3) * h,
                x + rnd.uniform(-0.5, 0.5) * w, y + rnd.uniform(-0.4, 0.4) * h,
            )
        ctx.set_line_width(rnd.uniform(0.6, 3.2))
        ctx.set_source_rgba(*rgb(vein, rnd.uniform(0.08, 0.3)))
        ctx.stroke()


def arch(ctx, x, y, w, h, color, alpha=1.0):
    """Column-and-arch silhouette: the Agora motif."""
    ctx.move_to(x, y + h)
    ctx.line_to(x, y + w / 2)
    ctx.arc(x + w / 2, y + w / 2, w / 2, math.pi, 0)
    ctx.line_to(x + w, y + h)
    ctx.close_path()
    ctx.set_source_rgba(*rgb(color, alpha))
    ctx.fill()


def half_discs(ctx, cx, cy, r, left, right):
    """Two half circles facing each other: Pour / Contre."""
    ctx.arc(cx - r * 0.08, cy, r, math.pi / 2, 3 * math.pi / 2)
    ctx.set_source_rgba(*rgb(left))
    ctx.fill()
    ctx.arc(cx + r * 0.08, cy, r, -math.pi / 2, math.pi / 2)
    ctx.set_source_rgba(*rgb(right))
    ctx.fill()


def dots(ctx, w, h, rnd, color, n=40):
    for _ in range(n):
        ctx.arc(rnd.uniform(0, w), rnd.uniform(0, h), rnd.uniform(2, 6), 0, 2 * math.pi)
        ctx.set_source_rgba(*rgb(color, 0.55))
        ctx.fill()


def sparkle(ctx, cx, cy, r, color):
    ctx.move_to(cx, cy - r)
    for i in range(1, 8):
        ang = -math.pi / 2 + i * math.pi / 4
        rr = r if i % 2 == 0 else r * 0.32
        ctx.line_to(cx + rr * math.cos(ang), cy + rr * math.sin(ang))
    ctx.close_path()
    ctx.set_source_rgba(*rgb(color))
    ctx.fill()


def compose(kind, seed, w=1200, h=750):
    rnd = random.Random(seed)
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h)
    ctx = cairo.Context(surf)
    marble(ctx, w, h, rnd)
    if kind == "hero":
        for i, col in enumerate(("olive", "gold", "terracotta", "olive_light", "terracotta_light")):
            arch(ctx, 120 + i * 200, 180 + (i % 2) * 60, 150, 520, col, 0.92)
        half_discs(ctx, 900, 170, 110, "olive", "terracotta")
        sparkle(ctx, 300, 120, 60, "gold")
    elif kind == "arena":
        half_discs(ctx, w / 2, h / 2, 260, "olive", "terracotta")
        ctx.set_line_width(10)
        ctx.set_source_rgba(*rgb("gold"))
        ctx.arc(w / 2, h / 2, 300, 0, 2 * math.pi)
        ctx.stroke()
        sparkle(ctx, w / 2, h / 2, 90, "gold_light")
        dots(ctx, w, h, rnd, "gold", 30)
    elif kind == "about":
        for i in range(7):
            arch(ctx, 80 + i * 150, 260, 110, 420, ("stone", "olive_light", "gold_light", "terracotta_light")[i % 4], 0.9)
        sparkle(ctx, 1000, 150, 80, "gold")
    else:
        motif = rnd.choice(("discs", "arches", "grid"))
        a, b = rnd.sample(("olive", "terracotta", "gold", "olive_light", "terracotta_light"), 2)
        if motif == "discs":
            half_discs(ctx, w * rnd.uniform(0.35, 0.65), h / 2, rnd.uniform(180, 260), a, b)
        elif motif == "arches":
            for i in range(4):
                arch(ctx, 140 + i * 250, 200 + rnd.uniform(0, 120), 170, 600, (a, b)[i % 2], 0.9)
        else:
            for gx in range(6):
                for gy in range(4):
                    if rnd.random() < 0.6:
                        ctx.rectangle(80 + gx * 180, 70 + gy * 160, 140, 120)
                        ctx.set_source_rgba(*rgb((a, b, "gold")[(gx + gy) % 3], 0.85))
                        ctx.fill()
        sparkle(ctx, w * rnd.uniform(0.15, 0.85), h * rnd.uniform(0.15, 0.35), 50, "gold")
    buf = io.BytesIO()
    surf.write_to_png(buf)
    return Image.open(io.BytesIO(buf.getvalue())).convert("RGB")


def save_variants(img, name):
    for width in WIDTHS:
        height = round(img.height * width / img.width)
        out = img.resize((width, height), Image.LANCZOS)
        out.save(IMG / f"{name}-{width}.jpg", quality=80, progressive=True)
        out.save(IMG / f"{name}-{width}.webp", quality=78, method=6)
        out.save(IMG / f"{name}-{width}.avif", quality=55)


def pwa_icon(size, maskable):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size)
    ctx = cairo.Context(surf)
    ctx.set_source_rgba(*rgb("terracotta"))
    if maskable:
        ctx.paint()
    else:
        r = size * 0.22
        ctx.new_sub_path()
        for cx, cy, a0 in ((size - r, r, -math.pi / 2), (size - r, size - r, 0), (r, size - r, math.pi / 2), (r, r, math.pi)):
            ctx.arc(cx, cy, r, a0, a0 + math.pi / 2)
        ctx.close_path()
        ctx.fill()
    scale = size / 32 * (0.62 if maskable else 0.8)
    off = (size - 32 * scale) / 2
    ctx.translate(off, off)
    ctx.scale(scale, scale)
    ctx.move_to(4, 12); ctx.line_to(16, 5); ctx.line_to(28, 12)
    ctx.move_to(6, 12); ctx.line_to(26, 12)
    for x in (8, 13, 19, 24):
        ctx.move_to(x, 14); ctx.line_to(x, 24)
    ctx.move_to(5, 27); ctx.line_to(27, 27)
    ctx.set_source_rgba(*rgb("marble"))
    ctx.set_line_width(2.2)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.stroke()
    name = f"icon-{'maskable-' if maskable else ''}{size}.png"
    surf.write_to_png(str(ICONS / name))


MOTIONS = ("smartphones-lycee", "ia-examens", "teletravail-droit", "transports-gratuits",
           "reseaux-age", "nucleaire-avenir", "notes-ecole", "vote-obligatoire")


def main():
    IMG.mkdir(parents=True, exist_ok=True)
    save_variants(compose("hero", 1), "hero")
    save_variants(compose("arena", 2), "arena")
    save_variants(compose("about", 3), "about")
    for i, slug in enumerate(MOTIONS):
        save_variants(compose("motion", 100 + i), f"motion-{slug}")
    for size in (192, 512):
        pwa_icon(size, False)
        pwa_icon(size, True)
    print("images written to", IMG)


if __name__ == "__main__":
    main()
