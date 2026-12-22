"""
Vol du dragon du ciel (SkyDragon) à partir des planches de Kim :
  - déploiement : 4 poses, du S compact au vol allongé (grille 2 × 2), dont la dernière est le dessin du site ;
  - déploiement détaillé : 8 poses (grille 2 × 4), les poses clés du déploiement ;
  - vol en boucle : 12 poses (grille 2 × 6), une onde qui parcourt le corps de la tête vers la queue.

Les planches sont déjà détourées (fond transparent). L'encre devient un canal alpha en noir pur (le site la
recolore avec la couleur du thème) : l'alpha d'origine, modulé par le gris du lavis pour garder la matière du
pinceau.

Pour chaque pose, le script mesure aussi la colonne vertébrale, du museau au bout de la queue (squelette du corps
sans les pattes ni la crinière), sous forme d'angles le long du corps. Le site ne dessine qu'une seule pose, la
plus allongée, et la plie en continu d'une colonne à l'autre : aucun fondu, toutes les poses intermédiaires.

        python3 scripts/dragon-vol.py deploiement.png deploiement-8-poses.png vol-12-poses.png public/yokai/dragon-vol.webp features/dragon/dragon-spine.ts
"""
import collections
import json
import sys

import numpy
from PIL import Image
from scipy import ndimage
from skimage.morphology import disk, opening, skeletonize

# Longueur du dragon allongé dans la bande, en pixels (il s'affiche jusqu'à ~420 px de large, écrans retina compris).
LENGTH = 840
PAD = 8
# Segments de la colonne vertébrale, de longueurs égales du museau au bout de la queue.
SEGMENTS = 80
# Pose dessinée par le site : la plus allongée de la planche de déploiement en 4 poses.
SOURCE = 3


def ink(path):
    rgba = numpy.asarray(Image.open(path).convert('RGBA')).astype(float)
    alpha = rgba[..., 3] / 255
    grey = rgba[..., :3].mean(-1)
    # Le lavis : plus le gris est sombre, plus l'encre est dense ; jamais en dessous de 55 % pour que le corps reste plein.
    density = 0.55 + 0.45 * numpy.clip((130 - grey) / (130 - 45), 0, 1)
    return alpha * density


def cells(layer, columns, rows):
    height, width = layer.shape
    out = []
    for row in range(rows):
        for column in range(columns):
            cell = layer[row * height // rows:(row + 1) * height // rows, column * width // columns:(column + 1) * width // columns]
            # Garde le dragon (la plus grande tache) et ce qui le touche presque : griffes, crinière, touffe de la queue.
            solid = cell > 0.08
            grown = ndimage.binary_dilation(solid, iterations=6)
            labels, count = ndimage.label(grown)
            sizes = ndimage.sum(solid, labels, range(1, count + 1))
            keep = labels == (numpy.argmax(sizes) + 1)
            cell = numpy.where(keep, cell, 0)
            ys, xs = numpy.nonzero(cell > 0.08)
            out.append(cell[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    return out


def snout(cell):
    """Le bout du museau : la colonne d'encre la plus à gauche, à la hauteur moyenne de ses premiers pixels."""
    ys, xs = numpy.nonzero(cell > 0.3)
    near = xs < xs.min() + 6
    return float(xs.min()), float(ys[near].mean())


def resize(cell, scale):
    image = Image.fromarray((cell * 255).astype('uint8'))
    size = (max(1, round(image.width * scale)), max(1, round(image.height * scale)))
    return numpy.asarray(image.resize(size, Image.LANCZOS)).astype(float) / 255


def spine(frame, anchor):
    """Colonne vertébrale, du museau au bout de la queue, en angles (radians) sur des segments égaux, et sa longueur.

    Le corps sans pattes ni crinière (ouverture morphologique), réduit à son squelette ; le plus long chemin du
    squelette qui part du museau va jusqu'au bout de la queue.
    """
    body = ndimage.binary_fill_holes(opening(frame > 0.3, disk(6)))
    labels, count = ndimage.label(body)
    body = labels == numpy.argmax(ndimage.sum(body, labels, range(1, count + 1))) + 1
    points = set(zip(*numpy.nonzero(skeletonize(body))))
    start = min(points, key=lambda p: (p[0] - anchor[1]) ** 2 + (p[1] - anchor[0]) ** 2)
    previous, queue, last = {start: None}, collections.deque([start]), start
    while queue:
        last = queue.popleft()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                near = (last[0] + dy, last[1] + dx)
                if near in points and near not in previous:
                    previous[near] = last
                    queue.append(near)
    path, point = [], last
    while point is not None:
        path.append((point[1], point[0]))
        point = previous[point]
    line = numpy.array([anchor] + path[::-1], float)
    line = numpy.c_[ndimage.gaussian_filter1d(line[:, 0], 4, mode='nearest'), ndimage.gaussian_filter1d(line[:, 1], 4, mode='nearest')]
    along = numpy.r_[0, numpy.cumsum(numpy.hypot(*numpy.diff(line, axis=0).T))]
    at = numpy.linspace(0, along[-1], SEGMENTS + 1)
    xs, ys = numpy.interp(at, along, line[:, 0]), numpy.interp(at, along, line[:, 1])
    angles = ndimage.gaussian_filter1d(numpy.unwrap(numpy.arctan2(numpy.diff(ys), numpy.diff(xs))), 1.5, mode='nearest')
    return angles, float(along[-1])


def keys(path, columns, rows):
    """Colonnes vertébrales d'une planche de poses clés (angles seulement : l'échelle de la planche n'importe pas)."""
    out = []
    for cell in cells(ink(path), columns, rows):
        cell = resize(cell, LENGTH / cell.shape[1])
        x, y = snout(cell)
        padded = numpy.pad(cell, PAD)
        out.append(spine(padded, (round(x) + PAD, round(y) + PAD))[0])
    return out


def main(source_path, deploy_path, loop_path, out, spine_out):
    # Le dessin : la pose allongée de la première planche de déploiement (4 poses, la plus nette).
    drawn = resize(cells(ink(source_path), 2, 2)[SOURCE], 1)
    drawn = resize(drawn, LENGTH / drawn.shape[1])
    nx, ny = snout(drawn)
    width, height = drawn.shape[1] + 2 * PAD, drawn.shape[0] + 2 * PAD
    anchor = (round(nx) + PAD, round(ny) + PAD)
    frame = numpy.pad(drawn, PAD)
    source_angles, source_length = spine(frame, anchor)

    image = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    image.putalpha(Image.fromarray((numpy.clip(frame, 0, 1) * 255).astype('uint8')))
    image.save(out, 'WEBP', quality=88, method=6)
    print(out, image.size, 'museau', anchor)

    # Les poses clés : 8 de déploiement (2 × 4), puis 12 de vol en boucle (2 × 6).
    deploy = keys(deploy_path, 2, 4)
    loop = keys(loop_path, 2, 6)
    data = {
        'frame': [width, height],
        'anchor': list(anchor),
        'length': LENGTH,
        'spine': round(source_length, 1),
        'source': [round(float(v), 4) for v in source_angles],
        'deploy': [[round(float(v), 4) for v in angles] for angles in deploy],
        'loop': [[round(float(v), 4) for v in angles] for angles in loop],
    }
    with open(spine_out, 'w') as file:
        file.write('/** Généré par scripts/dragon-vol.py : case de dragon-vol.webp (la pose dessinée) et colonnes vertébrales des poses clés. */\n')
        file.write(f'const DRAGON = {json.dumps(data)} as const;\n\nexport default DRAGON;\n')
    print(spine_out, len(deploy), len(loop))


if __name__ == '__main__':
    main(*sys.argv[1:6])
