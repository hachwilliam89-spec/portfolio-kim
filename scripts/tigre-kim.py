"""
Tigre à l'encre de Kim (planche de 6 poses générée par Kim) : détourage en bande de sprites pour la tanière.

L'encre devient un canal alpha (papier = transparent), en noir pur : le site recolore le tigre avec `currentColor`.
La planche a un léger halo gris autour des traits : on coupe net entre le papier et l'encre pour l'écarter.
Chaque pose est recadrée dans un cadre identique, pattes posées sur la même ligne de sol et corps centré,
pour que le tigre ne saute pas d'une pose à l'autre. Une seconde bande (-fond) donne la silhouette pleine,
peinte de la couleur du papier sous le trait, pour que les tiges de bambou ne se voient pas au travers.

Ordre : 0 endormi, 1 couché tête levée, 2 dressé, 3 · 4 · 5 marche, 6 bond (pattes avant levées,
pris dans la première planche de Kim, case du haut à droite).
Usage : python3 scripts/tigre-kim.py planche2.png public/tiger/tigre.webp planche1.png
"""
import sys

import numpy
from PIL import Image, ImageChops, ImageDraw, ImageFilter

PAPER, INK = 40, 8
SCALE = 0.36
FRAME = (380, 230)
# Sol (bas du cadre) à 214 ; milieu du corps au centre.
GROUND = 214
COLUMNS = (0, 840, 1680, 2496)
ROWS = (60, 820, 1640)


def ink_of(src):
    grey = Image.open(src).convert('L')
    return grey.point(lambda v: 0 if v >= PAPER else 255 if v <= INK else int(255 * ((PAPER - v) / (PAPER - INK)) ** 1.3))


def pose(alpha, row, column):
    cell = (COLUMNS[column], ROWS[row], COLUMNS[column + 1], ROWS[row + 1])
    cut = alpha.crop(cell)
    box = cut.point(lambda v: 255 if v > 160 else 0).getbbox()
    cut = cut.crop(box)
    cut = cut.resize((round(cut.width * SCALE), round(cut.height * SCALE)), Image.LANCZOS)
    frame = Image.new('L', FRAME, 0)
    frame.paste(cut, ((FRAME[0] - cut.width) // 2, GROUND - cut.height))
    return frame


def main(src, out, leap=None):
    alpha = ink_of(src)
    frames = [pose(alpha, row, column) for row in range(2) for column in range(3)]
    if leap:
        frames.append(pose(ink_of(leap), 0, 2))
    strip_alpha = Image.new('L', (FRAME[0] * len(frames), FRAME[1]), 0)
    for index, frame in enumerate(frames):
        strip_alpha.paste(frame, (index * FRAME[0], 0))
    save(strip_alpha, out)
    save(silhouette(strip_alpha, len(frames)), out.replace('.webp', '-fond.webp'))


def save(alpha, path):
    image = Image.new('RGBA', alpha.size, (0, 0, 0, 0))
    image.putalpha(alpha)
    image.save(path, 'WEBP', quality=88, method=6)
    print(path, image.size)


def silhouette(alpha, count):
    """L'intérieur du tigre, sans le vide entre les pattes ni sous le ventre."""
    ink = alpha.point(lambda v: 255 if v > 60 else 0)
    out = Image.new('L', alpha.size, 0)
    for index in range(count):
        box = (index * FRAME[0], 0, (index + 1) * FRAME[0], FRAME[1])
        cell = ink.crop(box)
        wide = inside(cell.filter(ImageFilter.MaxFilter(7))).filter(ImageFilter.MinFilter(3))
        body = opening(wide, 9)
        core = opening(wide, 20)
        shape = attached(body, core).filter(ImageFilter.GaussianBlur(1))
        out.paste(shape, box[:2])
    return out


def inside(cell):
    flood = cell.copy()
    ImageDraw.floodfill(flood, (0, 0), 128)
    ImageDraw.floodfill(flood, (cell.width - 1, cell.height - 1), 128)
    return flood.point(lambda v: 0 if v == 128 else 255)


def opening(mask, radius):
    shrink = mask.filter(ImageFilter.GaussianBlur(radius / 2)).point(lambda v: 255 if v > 250 else 0)
    shrink = shrink.filter(ImageFilter.BoxBlur(radius)).point(lambda v: 255 if v > 0 else 0)
    grow = shrink.filter(ImageFilter.GaussianBlur(radius / 2)).point(lambda v: 255 if v > 4 else 0)
    return ImageChops.darker(grow, mask)


def attached(mask, core):
    marked = mask.copy()
    seeds = numpy.argwhere((numpy.asarray(core) > 0) & (numpy.asarray(mask) > 0))
    for y, x in seeds[::25]:
        if marked.getpixel((int(x), int(y))) == 255:
            ImageDraw.floodfill(marked, (int(x), int(y)), 128)
    return marked.point(lambda v: 255 if v == 128 else 0)


if __name__ == '__main__':
    main(*sys.argv[1:4])
