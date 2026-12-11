"""Fou rire de Batman : deux images tirées de sa pose assise (idle/00), visage retouché au pinceau.
Yeux fermés en arcs plissés, bouche grande ouverte. Usage : python scripts/batman-rire.py"""
import math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parent.parent / 'public/pip-ink/batman-v2'
S = 4  # suréchantillonnage
INK = (34, 26, 24, 255)

def stroke(draw, points, width, seed):
    """Trait de pinceau : épaisseur qui gonfle au milieu et s'affine aux bouts."""
    rnd = random.Random(seed)
    n = len(points)
    for i in range(n - 1):
        t = i / (n - 2 or 1)
        w = width * (0.45 + 0.55 * math.sin(math.pi * t)) * (0.92 + 0.16 * rnd.random())
        (x0, y0), (x1, y1) = points[i], points[i + 1]
        draw.line([(x0 * S, y0 * S), (x1 * S, y1 * S)], fill=INK, width=max(1, round(w * S)))
        r = w * S / 2
        draw.ellipse([x1 * S - r, y1 * S - r, x1 * S + r, y1 * S + r], fill=INK)

def arc(cx, cy, rx, ry, a0, a1, steps=24):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * k / steps)),
             cy + ry * math.sin(math.radians(a0 + (a1 - a0) * k / steps))) for k in range(steps + 1)]

def frame(index):
    base = Image.open(ROOT / 'idle/00.webp').convert('RGBA')
    rgb = np.asarray(base)[..., :3].copy()
    # Effacer les yeux ouverts (avec leur liseré blanc) et la petite bouche : retouche par diffusion
    # du pelage voisin (inpainting), puis un léger grain pour qu'elle ne fasse pas plat.
    # Effacer les yeux ouverts (avec leur liseré blanc) et la petite bouche sous un aplat de pelage :
    # couleur médiane prise tout autour (sans les rayures), bord à peine fondu, puis un léger grain.
    rng = np.random.default_rng(index + 7)
    mixed = rgb.astype(float)
    for box, inner in [((88, 127, 177, 194), False), ((215, 115, 309, 188), False), ((165, 184, 234, 210), True)]:
        mask = Image.new('L', base.size, 0)
        ImageDraw.Draw(mask).ellipse(box, fill=255)
        ring = Image.new('L', base.size, 0)
        x0, y0, x1, y1 = box
        ImageDraw.Draw(ring).ellipse((x0 - 10, y0 - 10, x1 + 10, y1 + 10), fill=255)
        r = (np.asarray(ring) > 0) & (np.asarray(mask) == 0)
        pixels = rgb[r].astype(float)
        light = pixels[pixels.sum(axis=1) > (360 if not inner else 600)]
        colour = np.median(light, axis=0)
        soft = np.asarray(mask.filter(ImageFilter.GaussianBlur(1.1))).astype(float)[..., None] / 255
        fill = colour + rng.normal(0, 3.5, rgb.shape[:2])[..., None]
        mixed = mixed * (1 - soft) + fill * soft
    rgba = np.dstack([np.clip(mixed, 0, 255).astype('uint8'), np.asarray(base)[..., 3]])
    out = Image.fromarray(rgba, 'RGBA').resize((384 * S, 384 * S), Image.LANCZOS)
    dy = 2 if index else 0
    d = ImageDraw.Draw(out)
    # Yeux plissés de rire : deux arcs en accent circonflexe.
    stroke(d, arc(133, 167 + dy, 28, 17, 195, 345), 11, 1 + index)
    stroke(d, arc(262, 157 + dy, 28, 17, 195, 345), 11, 3 + index)
    # Petites rides de rire au coin des yeux.
    stroke(d, [(98, 168 + dy), (90, 174 + dy), (86, 178 + dy)], 3.4, 5)
    stroke(d, [(297, 158 + dy), (305, 163 + dy), (309, 168 + dy)], 3.4, 6)
    # Bouche grande ouverte : un D renversé, langue rose au fond.
    open_ = 21 if index else 17
    mouth = [(170, 190)] + arc(198.5, 190, 28.5, open_, 0, 180)[::-1][1:-1][::-1] + [(227, 190)]
    mouth = [(x * S, y * S) for x, y in arc(198.5, 190, 28.5, open_, 0, 180)]
    d.polygon(mouth + [(170 * S, 190 * S)], fill=(58, 30, 30, 255))
    tongue = [(x * S, y * S) for x, y in arc(198.5, 190 + open_ * .62, 15, open_ * .36, 180, 360)]
    d.polygon(tongue, fill=(232, 124, 134, 255))
    d.ellipse([186 * S, (190 + open_ * .5) * S, 211 * S, (190 + open_ * .98) * S], fill=(232, 124, 134, 255))
    # Recouper le bas de la langue dans la bouche.
    m = Image.new('L', out.size, 0)
    ImageDraw.Draw(m).polygon(mouth + [(170 * S, 190 * S)], fill=255)
    inner = Image.new('RGBA', out.size, (0, 0, 0, 0))
    inner.paste(out, (0, 0), m)
    # Contour de la bouche au pinceau, puis le nez par-dessus.
    stroke(d, [(166, 189)] + arc(198.5, 190, 32, open_ + 3, 180, 0)[::-1] + [(231, 189)], 4.2, 9)
    stroke(d, [(168, 189), (182, 191), (198.5, 188), (215, 191), (229, 189)], 4, 10)
    out = out.resize((384, 384), Image.LANCZOS)
    out.putalpha(base.split()[3])
    out.save(ROOT / f'laugh/{index:02d}.webp', quality=92)

for i in range(2):
    frame(i)
