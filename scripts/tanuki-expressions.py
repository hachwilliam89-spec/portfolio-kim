"""
Tanuki farceur de la page 404, en couleur : planche de 6 expressions générée par Kim (clin d'œil, langue tirée,
éclat de rire, joues gonflées, patte devant la bouche, air narquois), sur fond blanc.

Le fond blanc est retiré par remplissage depuis les bords (seul le blanc relié au bord part : le ventre crème et
les reflets restent pleins), avec un bord adouci où l'on « dé-blanchit » les pixels de lisière. Chaque expression
est recadrée à la même hauteur, pieds sur une même ligne, dans des cadres identiques : une bande WebP RGBA.
Usage : python3 scripts/tanuki-expressions.py planche.jpg public/yokai/tanuki-expressions.webp
"""
import sys

import numpy
from PIL import Image, ImageDraw, ImageFilter

COLUMNS = (0, 832, 1664, 2496)
ROWS = (0, 832, 1664)
WHITE = 236
FRAME = (340, 360)
HEIGHT = 350


def cutout(cell):
    rgb = numpy.asarray(cell.convert('RGB')).astype(float)
    light = (rgb.min(axis=2) >= WHITE).astype('uint8') * 255
    flood = Image.fromarray(light)
    pad = Image.new('L', (flood.width + 2, flood.height + 2), 255)
    pad.paste(flood, (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    background = numpy.asarray(pad.crop((1, 1, pad.width - 1, pad.height - 1))) == 128
    alpha = numpy.where(background, 0.0, 1.0)
    # Lisière : sur deux pixels autour du fond, l'opacité suit l'écart au blanc.
    near = numpy.asarray(Image.fromarray((background * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) > 0
    edge = near & ~background
    unwhite = numpy.clip((255 - rgb.min(axis=2)) / (255 - 150), 0, 1)
    alpha = numpy.where(edge, numpy.maximum(unwhite, alpha * 0.0), alpha)
    alpha = numpy.where(edge & (unwhite > 0.95), 1.0, alpha)
    # Couleur des pixels de lisière débarrassée du blanc qui s'y mêlait.
    a = numpy.clip(alpha, 1e-3, 1)[..., None]
    colour = numpy.clip((rgb - (1 - a) * 255) / a, 0, 255)
    out = numpy.dstack([colour, alpha * 255]).astype('uint8')
    return Image.fromarray(out, 'RGBA')


def main(src, out):
    sheet = Image.open(src).convert('RGB')
    frames = []
    for row in range(2):
        for column in range(3):
            cell = sheet.crop((COLUMNS[column], ROWS[row], COLUMNS[column + 1], ROWS[row + 1]))
            image = cutout(cell)
            box = image.getchannel('A').point(lambda v: 255 if v > 128 else 0).getbbox()
            image = image.crop(box)
            scale = HEIGHT / image.height
            image = image.resize((round(image.width * scale), HEIGHT), Image.LANCZOS)
            assert image.width <= FRAME[0], (row, column, image.size)
            frames.append(image)
    strip = Image.new('RGBA', (FRAME[0] * len(frames), FRAME[1]), (0, 0, 0, 0))
    for index, image in enumerate(frames):
        strip.alpha_composite(image, (index * FRAME[0] + (FRAME[0] - image.width) // 2, FRAME[1] - 4 - image.height))
    strip.save(out, 'WEBP', quality=86, method=6)
    print(out, strip.size)


if __name__ == '__main__':
    main(*sys.argv[1:3])
