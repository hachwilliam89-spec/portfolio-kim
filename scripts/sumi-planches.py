"""
Planches de la partie 2 de Sumi (générées par Kim, fond blanc, 3 × 2 poses) : détourage comme
tanuki-expressions.py, mais chaque pose est trouvée par les bandes vides de la planche (les cases ne sont pas régulières)
et toute la planche garde une même échelle, pour que les poses s'enchaînent sans saut de taille.
Usage : python3 scripts/sumi-planches.py planche.png sortie.webp [hauteur]
Sortie : bande WebP RGBA de cadres 340 × 360, pieds sur une même ligne, ordre de lecture de la planche.
"""
import importlib.util
import os
import sys

import numpy
from PIL import Image

spec = importlib.util.spec_from_file_location('tx', os.path.join(os.path.dirname(__file__), 'tanuki-expressions.py'))
tx = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tx)

FRAME = (340, 360)


def runs(filled, gap=12):
    """Segments pleins d'un profil, en ignorant les trous de moins de gap pixels."""
    spans, start, empty = [], None, 0
    for i, on in enumerate(list(filled) + [False] * (gap + 1)):
        if on:
            if start is None:
                start = i
            empty = 0
        elif start is not None:
            empty += 1
            if empty > gap:
                spans.append((start, i - empty + 1))
                start = None
    return spans


def biggest(spans, n):
    keep = sorted(sorted(spans, key=lambda s: s[1] - s[0])[-n:])
    return keep


def poses(sheet):
    image = tx.cutout(sheet)
    alpha = numpy.asarray(image.getchannel('A')) > 128
    out = []
    for y0, y1 in biggest(runs(alpha.sum(axis=1) > 2), 2):
        band = alpha[y0:y1]
        for x0, x1 in biggest(runs(band.sum(axis=0) > 2, 20), 3):
            cut = image.crop((x0, y0, x1, y1))
            cut = cut.crop(cut.getchannel('A').point(lambda v: 255 if v > 128 else 0).getbbox())
            out.append(cut)
    assert len(out) == 6, len(out)
    return out


def main(src, dest, height='350'):
    frames = poses(Image.open(src).convert('RGB'))
    scale = min(int(height) / max(f.height for f in frames), (FRAME[0] - 4) / max(f.width for f in frames))
    strip = Image.new('RGBA', (FRAME[0] * len(frames), FRAME[1]), (0, 0, 0, 0))
    for index, frame in enumerate(frames):
        frame = frame.resize((round(frame.width * scale), round(frame.height * scale)), Image.LANCZOS)
        strip.alpha_composite(frame, (index * FRAME[0] + (FRAME[0] - frame.width) // 2, FRAME[1] - 4 - frame.height))
    strip.save(dest, 'WEBP', quality=86, method=6)
    print(dest, strip.size, round(scale, 3))


if __name__ == '__main__':
    main(*sys.argv[1:])
