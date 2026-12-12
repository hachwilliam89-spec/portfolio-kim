"""
Vol du dragon du ciel (SkyDragon) à partir des deux planches de Kim :
  - déploiement : 4 poses, du S compact au vol allongé (grille 2 × 2) ;
  - vol en boucle : 6 poses, une onde qui parcourt le corps de la tête vers la queue (grille 2 × 3).

Les planches sont déjà détourées (fond transparent). L'encre devient un canal alpha en noir pur (le site la
recolore avec la couleur du thème) : l'alpha d'origine, modulé par le gris du lavis pour garder la matière du
pinceau. Les 10 poses sont mises à la même échelle (même longueur de corps une fois allongé) et le bout du
museau est posé au même point de chaque case : la tête reste en place, seul le corps change.

Pour les poses allongées (la dernière du déploiement et les 6 du vol), le script mesure aussi la ligne du dos
colonne par colonne (le milieu du corps) : le site s'en sert pour faire glisser une pose vers la suivante sans
fondu flou (les deux poses sont pliées sur une ligne intermédiaire avant d'être mêlées).

        python3 scripts/dragon-vol.py deploiement.png vol-boucle.png public/yokai/dragon-vol.webp components/dragon-spine.ts
"""
import json
import sys

import numpy
from PIL import Image
from scipy import ndimage

# Longueur du dragon allongé dans la bande, en pixels (il s'affiche jusqu'à ~420 px de large, écrans retina compris).
LENGTH = 840
PAD = 8
# Points de la ligne du dos, répartis sur la longueur du dragon allongé.
SAMPLES = 96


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
    """Milieu du corps colonne par colonne : la plus longue tranche d'encre de la colonne (pas les pattes ni la crinière)."""
    height, width = frame.shape
    xs, ys = [], []
    for x in range(width):
        column = frame[:, x] > 0.35
        if not column.any():
            continue
        labels, count = ndimage.label(column)
        sizes = ndimage.sum(column, labels, range(1, count + 1))
        run = numpy.nonzero(labels == numpy.argmax(sizes) + 1)[0]
        xs.append(x)
        ys.append((run[0] + run[-1]) / 2)
    xs, ys = numpy.array(xs, float), ndimage.gaussian_filter1d(numpy.array(ys, float), 6)
    points = anchor[0] + numpy.linspace(0, 1, SAMPLES) * LENGTH
    return numpy.interp(points, xs, ys) - anchor[1]


def main(deploy_path, loop_path, out, spine_out):
    deploy = cells(ink(deploy_path), 2, 2)
    loop = cells(ink(loop_path), 2, 3)
    # Même longueur une fois allongé : la dernière pose du déploiement et les poses du vol font LENGTH de long.
    deploy_scale = LENGTH / deploy[-1].shape[1]
    loop_scale = LENGTH / numpy.mean([cell.shape[1] for cell in loop])
    frames = [resize(cell, deploy_scale) for cell in deploy] + [resize(cell, loop_scale) for cell in loop]
    noses = [snout(frame) for frame in frames]

    # Une case commune : le museau au même point dans chacune.
    left = max(x for x, _ in noses) + PAD
    above = max(y for _, y in noses) + PAD
    below = max(frame.shape[0] - y for frame, (_, y) in zip(frames, noses)) + PAD
    right = max(frame.shape[1] - x for frame, (x, _) in zip(frames, noses)) + PAD
    width, height = int(numpy.ceil(left + right)), int(numpy.ceil(above + below))
    anchor = (round(left), round(above))
    strip = numpy.zeros((height, width * len(frames)))
    spines = []
    for index, (frame, (nx, ny)) in enumerate(zip(frames, noses)):
        x0, y0 = index * width + anchor[0] - round(nx), anchor[1] - round(ny)
        strip[y0:y0 + frame.shape[0], x0:x0 + frame.shape[1]] = numpy.maximum(
            strip[y0:y0 + frame.shape[0], x0:x0 + frame.shape[1]], frame)
        placed = strip[:, index * width:(index + 1) * width]
        spines.append(spine(placed, anchor) if index >= len(deploy) - 1 else None)

    image = Image.new('RGBA', (strip.shape[1], strip.shape[0]), (0, 0, 0, 0))
    image.putalpha(Image.fromarray((numpy.clip(strip, 0, 1) * 255).astype('uint8')))
    image.save(out, 'WEBP', quality=88, method=6)
    print(out, image.size, 'case', (width, height), 'museau', anchor)

    data = {
        'frame': [width, height],
        'anchor': list(anchor),
        'length': LENGTH,
        'deploy': len(deploy),
        'loop': len(loop),
        'spines': [None if s is None else [round(float(v), 1) for v in s] for s in spines],
    }
    with open(spine_out, 'w') as file:
        file.write('/** Généré par scripts/dragon-vol.py : cases de la bande dragon-vol.webp et ligne du dos des poses allongées. */\n')
        file.write(f'const DRAGON = {json.dumps(data)} as const;\n\nexport default DRAGON;\n')
    print(spine_out)


if __name__ == '__main__':
    main(*sys.argv[1:5])
