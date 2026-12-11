"""
Tanuki (page 404) et dragon (ciel de l'accueil) à l'encre de Kim : planches de 6 poses générées par Kim,
détourées en bandes de sprites, comme le tigre (scripts/tigre-kim.py).

Les planches sont sur un papier gris (~138) et chaque trait est cerné d'un liseré blanc : l'encre devient un
canal alpha (tout ce qui est plus clair que le papier, liseré compris, est transparent), en noir pur, et le site
la recolore avec `currentColor`. Une seconde bande (-fond) donne la silhouette pleine, peinte couleur papier
sous le trait (le ventre du tanuki, le corps du dragon), pour que le décor ne se voie pas au travers.

Usage : python3 scripts/tanuki-dragon-kim.py tanuki planche.png public/yokai/tanuki.webp
        python3 scripts/tanuki-dragon-kim.py dragon planche.png public/yokai/dragon.webp
"""
import sys

import numpy
from PIL import Image, ImageDraw, ImageFilter

PAPER, INK = 128, 18
HALO, HALO_WIDTH = 150, 37
CELLS = {'columns': (0, 832, 1664, 2496), 'rows': (0, 832, 1664)}
SETTINGS = {
    # cadre, échelle, ancrage : le tanuki a les pieds sur une même ligne, le dragon est centré.
    'tanuki': {'frame': (340, 380), 'height': 370, 'anchor': 'ground'},
    'dragon': {'frame': (420, 420), 'scale': 0.55, 'anchor': 'center'},
}


def channels(src):
    grey = numpy.asarray(Image.open(src).convert('L')).astype(float)
    ink = numpy.clip((PAPER - grey) / (PAPER - INK), 0, 1) ** 1.15
    halo = grey > HALO
    return Image.fromarray((ink * 255).astype('uint8')), Image.fromarray((halo * 255).astype('uint8'))


def filled(ink, halo, fill_holes):
    """Silhouette couleur papier sous le trait.

    Dragon : l'encre refermée. Tanuki : le liseré blanc fait le tour complet du personnage, là où la fourrure
    au pinceau sec laisse des trous ; on remplit donc encre + liseré, puis on rentre de l'épaisseur du liseré
    pour que le fond ne déborde pas du trait.
    """
    ink_mask = Image.fromarray((numpy.asarray(ink) > 40).astype('uint8') * 255)
    closed = ink_mask.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
    if not fill_holes:
        return closed.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    mask = Image.fromarray(((numpy.asarray(ink_mask) > 0) | (numpy.asarray(halo) > 0)).astype('uint8') * 255)
    mask = mask.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9))
    pad = Image.new('L', (mask.width + 2, mask.height + 2), 0)
    pad.paste(mask, (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    inside = pad.crop((1, 1, pad.width - 1, pad.height - 1)).point(lambda v: 0 if v == 128 else 255)
    inside = inside.filter(ImageFilter.MinFilter(HALO_WIDTH))
    both = Image.fromarray(numpy.maximum(numpy.asarray(inside), numpy.asarray(closed.filter(ImageFilter.MinFilter(3)))))
    return both.filter(ImageFilter.GaussianBlur(1.2))


def poses(kind, src):
    setting = SETTINGS[kind]
    ink, halo = channels(src)
    frames = []
    for row in range(2):
        for column in range(3):
            cell = (CELLS['columns'][column], CELLS['rows'][row], CELLS['columns'][column + 1], CELLS['rows'][row + 1])
            cut_ink, cut_halo = ink.crop(cell), halo.crop(cell)
            box = cut_ink.point(lambda v: 255 if v > 120 else 0).getbbox()
            box = (max(box[0] - 6, 0), max(box[1] - 6, 0), min(box[2] + 6, cut_ink.width), min(box[3] + 6, cut_ink.height))
            fill = filled(cut_ink, cut_halo, kind == 'tanuki').crop(box)
            cut_ink = cut_ink.crop(box)
            # Même hauteur pour toutes les poses du tanuki : il ne doit pas grandir d'une pose à l'autre.
            scale = setting['height'] / cut_ink.height if 'height' in setting else setting['scale']
            size = (round(cut_ink.width * scale), round(cut_ink.height * scale))
            frames.append((cut_ink.resize(size, Image.LANCZOS), fill.resize(size, Image.LANCZOS)))
    return frames


def strip(kind, frames, which):
    width, height = SETTINGS[kind]['frame']
    out = Image.new('L', (width * len(frames), height), 0)
    for index, pair in enumerate(frames):
        image = pair[which]
        x = index * width + (width - image.width) // 2
        y = height - 4 - image.height if SETTINGS[kind]['anchor'] == 'ground' else (height - image.height) // 2
        out.paste(image, (x, y))
    return out


def save(alpha, path):
    image = Image.new('RGBA', alpha.size, (0, 0, 0, 0))
    image.putalpha(alpha)
    image.save(path, 'WEBP', quality=88, method=6)
    print(path, image.size)


def main(kind, src, out):
    frames = poses(kind, src)
    for index, (ink, _) in enumerate(frames):
        width, height = SETTINGS[kind]['frame']
        assert ink.width <= width and ink.height <= height, (index, ink.size)
    save(strip(kind, frames, 0), out)
    save(strip(kind, frames, 1), out.replace('.webp', '-fond.webp'))


if __name__ == '__main__':
    main(*sys.argv[1:4])
