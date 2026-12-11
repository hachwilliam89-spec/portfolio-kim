"""
Grue à l'encre de Kim (planche de 6 poses générée par Kim) : détourage en bande de sprites pour le pin.

L'encre devient un canal alpha (papier = transparent), en noir pur : le site recolore la grue avec
`currentColor` (masque CSS / SVG). Chaque pose est recadrée dans un cadre identique de 360 × 320, avec le
corps de la grue au même point (180, 165), pour qu'elle ne saute pas d'une pose à l'autre.

Une seconde bande (même nom, suffixe -fond) donne la silhouette pleine de chaque pose : le site la peint de la
couleur du papier sous le trait, pour que la grue, blanche comme sur la planche, ne laisse pas voir les aiguilles
au travers. Les traits ne sont pas toujours fermés : on les épaissit avant de remplir l'extérieur.

Ordre : 0 posée, 1 ailes qui s'ouvrent, 2 envol, 3 ailes basses, 4 ailes hautes, 5 ailes à mi-course.
Usage : python3 scripts/grue-kim.py planche.png public/birds/grue.webp
"""
import sys

import numpy
from PIL import Image, ImageChops, ImageDraw, ImageFilter

PAPER, INK = 236, 30
FRAME = (360, 320)
ANCHOR = (180, 165)
# Plus étroit que ça, le fond est retiré (largeur en pixels de la planche).
LEGS = 23
# Le corps : ce qui reste après une ouverture bien plus large.
CORE = 18
# Corps de la grue dans chaque case de la planche, et case (pour ne rien prendre à la voisine).
POSES = [
    ((190, 190), (60, 40, 330, 360)),
    ((515, 195), (380, 40, 680, 360)),
    ((858, 198), (700, 40, 1060, 360)),
    ((195, 505), (20, 420, 360, 700)),
    ((520, 530), (380, 360, 680, 700)),
    ((862, 520), (690, 400, 1060, 700)),
]


def main(src, out):
    grey = Image.open(src).convert('L')
    alpha = grey.point(lambda v: 0 if v >= PAPER else 255 if v <= INK else int(255 * ((PAPER - v) / (PAPER - INK)) ** 0.8))
    strip = Image.new('RGBA', (FRAME[0] * len(POSES), FRAME[1]), (0, 0, 0, 0))
    for index, ((bx, by), cell) in enumerate(POSES):
        cut = Image.new('L', grey.size, 0)
        cut.paste(alpha.crop(cell), cell[:2])
        left, top = bx - ANCHOR[0], by - ANCHOR[1]
        frame_alpha = cut.crop((left, top, left + FRAME[0], top + FRAME[1]))
        frame = Image.new('RGBA', FRAME, (0, 0, 0, 0))
        frame.putalpha(frame_alpha)
        strip.paste(frame, (index * FRAME[0], 0))
    strip.save(out, 'WEBP', quality=90, method=6)
    print(out, strip.size)
    fill = Image.new('RGBA', strip.size, (0, 0, 0, 0))
    fill.putalpha(silhouette(strip.getchannel('A')))
    fill_path = out.replace('.webp', '-fond.webp')
    fill.save(fill_path, 'WEBP', quality=80, method=6)
    print(fill_path)


def silhouette(alpha):
    """Tout ce qui n'est pas atteint depuis le bord du cadre, une fois les traits épaissis.

    L'épaississement referme aussi le vide entre les pattes : on retire les parties minces de la silhouette
    (ouverture par un disque), puis on ne garde que les morceaux rattachés au corps, pour que le triangle des
    pattes croisées reste sans fond.
    """
    ink = alpha.point(lambda v: 255 if v > 50 else 0)
    out = Image.new('L', alpha.size, 0)
    for index in range(len(POSES)):
        box = (index * FRAME[0], 0, (index + 1) * FRAME[0], FRAME[1])
        cell = ink.crop(box)
        wide = inside(cell.filter(ImageFilter.MaxFilter(9))).filter(ImageFilter.MinFilter(5))
        body = opening(wide, LEGS // 2)
        core = opening(wide, CORE)
        shape = below_core(attached(body, core), core).filter(ImageFilter.GaussianBlur(1.2))
        out.paste(shape, box[:2])
    return out


def opening(mask, radius):
    """Érosion puis dilatation par un disque (flou + seuil, sans bloc carré)."""
    shrink = mask.filter(ImageFilter.GaussianBlur(radius / 2)).point(lambda v: 255 if v > 250 else 0)
    shrink = shrink.filter(ImageFilter.BoxBlur(radius)).point(lambda v: 255 if v > 0 else 0)
    grow = shrink.filter(ImageFilter.GaussianBlur(radius / 2)).point(lambda v: 255 if v > 4 else 0)
    return ImageChops.darker(grow, mask)


def below_core(mask, core):
    """Rien sous le bas du corps : ce sont les pattes (posée, elles se croisent et ferment un triangle)."""
    rows = numpy.nonzero(numpy.asarray(core).any(axis=1))[0]
    pixels = numpy.asarray(mask).copy()
    if rows.size:
        pixels[rows[-1] + 6:, :] = 0
    return Image.fromarray(pixels)


def attached(mask, core):
    """Les morceaux de mask qui touchent core."""
    marked = mask.copy()
    seeds = numpy.argwhere((numpy.asarray(core) > 0) & (numpy.asarray(mask) > 0))
    for y, x in seeds[::25]:
        if marked.getpixel((int(x), int(y))) == 255:
            ImageDraw.floodfill(marked, (int(x), int(y)), 128)
    return marked.point(lambda v: 255 if v == 128 else 0)


def inside(cell):
    flood = cell.copy()
    ImageDraw.floodfill(flood, (0, 0), 128)
    return flood.point(lambda v: 0 if v == 128 else 255)


if __name__ == '__main__':
    main(*sys.argv[1:3])
