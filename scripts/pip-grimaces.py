"""
Pip fait les grimaces de Sumi (planche 3 × 2 générée par Kim, ordinateur sur les genoux, pousse de bambou déjà
peinte sur le capot) → public/pip-ink/kim-grimace/00..05.webp.

La planche n'a pas la grille de 832 px des autres : chaque pose est trouvée par les bandes vides, remise à la taille
de Pip au travail (kim-travail/00 : 384 px des oreilles aux pieds dans le cadre) sur une planche 2496 × 1664, puis
détourée par pip-kim.py (même intérieur blanc opaque, même ligne de sol).
Ordre : 0 clin d'œil langue, 1 joues gonflées, 2 clin d'œil narquois, 3 rire derrière la patte,
4 paupières tirées langue, 5 bouche en « o ».
Usage : python3 scripts/pip-grimaces.py planche.png public/pip-ink/kim-grimace
"""
import importlib.util
import os
import subprocess
import sys
import tempfile

import numpy
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('sp', os.path.join(HERE, 'sumi-planches.py'))
sp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sp)

C = 832
HEIGHT = 384 / 0.544   # hauteur de Pip dans une case de 832 (échelle 0.544 de pip-kim.py)
BOTTOM, MIDDLE = 795, 416


def main(src, out):
    sheet = Image.open(src).convert('RGB')
    ink = numpy.asarray(sheet).min(axis=2) < 225
    big = Image.new('RGB', (C * 3, C * 2), (255, 255, 255))
    index = 0
    for y0, y1 in sp.biggest(sp.runs(ink.sum(axis=1) > 2), 2):
        for x0, x1 in sp.biggest(sp.runs(ink[y0:y1].sum(axis=0) > 2, 20), 3):
            pose = sheet.crop((x0, y0, x1, y1))
            scale = HEIGHT / pose.height
            pose = pose.resize((round(pose.width * scale), round(pose.height * scale)), Image.LANCZOS)
            r, c = divmod(index, 3)
            big.paste(pose, (c * C + round(MIDDLE - pose.width / 2), r * C + round(BOTTOM - pose.height)))
            index += 1
    assert index == 6, index
    os.makedirs(out, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.png') as tmp:
        big.save(tmp.name)
        subprocess.run([sys.executable, os.path.join(HERE, 'pip-kim.py'), tmp.name, out, 'capot='], check=True)


if __name__ == '__main__':
    main(*sys.argv[1:3])
