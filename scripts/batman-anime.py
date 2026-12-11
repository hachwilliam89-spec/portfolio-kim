"""Images intermédiaires de Batman, tirées de ses propres poses (essai : le fromage).

Retouches seulement, aucun nouveau dessin :
- clignement (mi-clos puis fermé) : paupières peintes dans le pelage, trait de pinceau ;
- mastication : la mâchoire et la joue descendent par une déformation locale douce ;
- queue qui bat : la queue est découpée et tournée autour de sa base, derrière la patte.

Usage : python scripts/batman-anime.py  → public/pip-ink/batman-v2/cheese-v2/NN.webp
"""
import math, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import map_coordinates, label

ROOT = Path(__file__).resolve().parent.parent / 'public/pip-ink/batman-v2'
INK = (34, 26, 24, 255)
S = 4

# Repères mesurés sur les deux images du fromage (384 × 384).
EYES = [((97, 138, 167, 182), 'left'), ((226, 126, 292, 178), 'right')]
TAIL = [(312, 212), (384, 212), (384, 342), (352, 336), (324, 310), (312, 290), (302, 262)]
TAIL_PIVOT = (322, 304)
JAW = (197, 196)   # centre de la bouche
CHEEK = (238, 200)  # joue côté droit, gonflée pendant la mastication


def load(name):
    return Image.open(ROOT / name).convert('RGBA')


def brush(draw, points, width, seed):
    rnd = random.Random(seed)
    n = len(points)
    for i in range(n - 1):
        t = i / (n - 2 or 1)
        w = width * (0.5 + 0.5 * math.sin(math.pi * t)) * (0.92 + 0.16 * rnd.random())
        (x0, y0), (x1, y1) = points[i], points[i + 1]
        draw.line([(x0 * S, y0 * S), (x1 * S, y1 * S)], fill=INK, width=max(1, round(w * S)))
        r = w * S / 2
        draw.ellipse([x1 * S - r, y1 * S - r, x1 * S + r, y1 * S + r], fill=INK)


def arc(cx, cy, rx, ry, a0, a1, steps=24):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * k / steps)),
             cy + ry * math.sin(math.radians(a0 + (a1 - a0) * k / steps))) for k in range(steps + 1)]


def fur_fill(rgb, box, keep_bottom=0.0, seed=0):
    """Peint le pelage sur l'œil (couleur médiane autour, sans rayures). keep_bottom : part basse laissée visible."""
    x0, y0, x1, y1 = box
    mask = Image.new('L', (384, 384), 0)
    ImageDraw.Draw(mask).ellipse((x0 - 3, y0 - 4, x1 + 3, y1 + 3), fill=255)
    if keep_bottom:
        cut = y0 + (y1 - y0) * (1 - keep_bottom)
        ImageDraw.Draw(mask).rectangle((0, cut, 384, 384), fill=0)
    ring = Image.new('L', (384, 384), 0)
    ImageDraw.Draw(ring).ellipse((x0 - 14, y0 - 14, x1 + 14, y1 + 12), fill=255)
    r = (np.asarray(ring) > 0) & (np.asarray(mask) == 0)
    pixels = rgb[r]
    pixels = pixels[pixels.sum(axis=1) > 360]
    lum = pixels.sum(axis=1)
    colour = pixels[np.argsort(lum)[int(len(lum) * .38)]].astype(float)
    soft = np.asarray(mask.filter(ImageFilter.GaussianBlur(1.0))).astype(float)[..., None] / 255
    noise = np.random.default_rng(seed).normal(0, 3.5, rgb.shape[:2])[..., None]
    return rgb * (1 - soft) + (colour + noise) * soft


def blink(image, amount, seed):
    """amount 0.5 : paupière à mi-hauteur ; 1 : œil fermé, trait courbe vers le bas (air repu)."""
    arr = np.asarray(image).astype(float)
    rgb = arr[..., :3]
    for box, side in EYES:
        rgb = fur_fill(rgb, box, keep_bottom=0.45 if amount < 1 else 0.0, seed=seed)
    out = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), arr[..., 3]]).astype('uint8'), 'RGBA')
    big = out.resize((384 * S, 384 * S), Image.LANCZOS)
    d = ImageDraw.Draw(big)
    for i, (box, side) in enumerate(EYES):
        x0, y0, x1, y1 = box
        cx, w = (x0 + x1) / 2, (x1 - x0) / 2
        if amount < 1:
            lid = y0 + (y1 - y0) * 0.55
            brush(d, [(x0 + 2, lid + 2), (cx - w * .4, lid - 1), (cx + w * .4, lid - 1), (x1 - 2, lid + 2)], 6.5, seed + i)
        else:
            brush(d, arc(cx, y0 + (y1 - y0) * .5, w * .92, (y1 - y0) * .32, 10, 170), 6.5, seed + i)
    return big.resize((384, 384), Image.LANCZOS)


def warp(image, centre, radius, dx, dy, scale=0.0):
    """Déformation locale douce : déplace (dx, dy) et gonfle (scale) autour du centre."""
    arr = np.asarray(image).astype(float)
    h, w = arr.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    cx, cy = centre
    d2 = ((xx - cx) ** 2 + (yy - cy) ** 2) / radius ** 2
    fall = np.exp(-d2 * 2.2)
    src_x = xx - dx * fall - (xx - cx) * scale * fall
    src_y = yy - dy * fall - (yy - cy) * scale * fall
    out = np.stack([map_coordinates(arr[..., c], [src_y, src_x], order=1, mode='nearest') for c in range(4)], axis=-1)
    return Image.fromarray(np.clip(out, 0, 255).astype('uint8'), 'RGBA')


def tail(image, angle):
    """Tourne la queue autour de sa base ; elle reste derrière la patte."""
    if not angle:
        return image
    # La queue est séparée du corps par le papier, sauf à sa base derrière la patte :
    # on garde la partie opaque reliée au bout de la queue, au-dessus de la base.
    alpha = np.asarray(image)[..., 3] > 24
    zone = Image.new('L', image.size, 0)
    ImageDraw.Draw(zone).polygon(TAIL, fill=255)
    region = alpha & (np.asarray(zone) > 0)
    region[TAIL_PIVOT[1] - 4:, :] &= False
    labels, _ = label(region)
    tip = labels[262, 372]
    core = Image.fromarray(((labels == tip) * 255).astype('uint8'))
    mask = core.filter(ImageFilter.MaxFilter(3))
    part = Image.new('RGBA', image.size, (0, 0, 0, 0))
    part.paste(image, (0, 0), mask)
    body = image.copy()
    hole = Image.new('RGBA', image.size, (0, 0, 0, 0))
    # Près de la base, on laisse la queue d'origine sous la queue tournée : pas de jour à la jointure.
    punch = np.asarray(mask).copy()
    punch[TAIL_PIVOT[1] - 18:, :] = 0
    body.paste(hole, (0, 0), Image.fromarray(punch))
    turned = part.rotate(angle, resample=Image.BICUBIC, center=TAIL_PIVOT)
    out = Image.new('RGBA', image.size, (0, 0, 0, 0))
    out.alpha_composite(turned)
    out.alpha_composite(body)
    return out


def chew(image, depth):
    out = warp(image, JAW, 22, 0, depth)
    return warp(out, CHEEK, 20, depth * .35, depth * .2, scale=depth * .018)


def main():
    hold, bite = load('cheese/00.webp'), load('cheese/01.webp')
    frames = [
        tail(hold, -5),                         # 00
        tail(hold, 0),                          # 01
        tail(hold, 5),                          # 02
        tail(blink(hold, .5, 11), 5),           # 03 mi-clos
        tail(blink(hold, 1, 13), 3),            # 04 fermé, repu
        tail(bite, 0),                          # 05 croque
        tail(chew(bite, 2.6), -3),              # 06 mâchoire basse
        tail(chew(bite, 4.2), -5),              # 07 mâchoire plus basse, joue gonflée
        tail(blink(chew(bite, 2.6), 1, 17), -2),  # 08 mâche les yeux fermés
    ]
    folder = ROOT / 'cheese-v2'
    folder.mkdir(exist_ok=True)
    for index, frame in enumerate(frames):
        frame.save(folder / f'{index:02d}.webp', quality=92)


if __name__ == '__main__':
    main()
