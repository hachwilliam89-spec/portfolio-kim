"""Clignements de Pip au repos, sans redessiner la tête.

Les images d'origine (public/pip-ink/idle) changent toutes un peu de trait d'une image
à l'autre, et le clignement s'y étale sur un tiers de seconde par image. Ici on garde
un seul dessin (00, et les deux regards 01 et 04) et on éteint les reflets des yeux :
mi-clos = le point blanc disparaît, fermé = le reflet bleu aussi. Sortie : public/pip-ink/idle-v2.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

root = Path(__file__).resolve().parent.parent / 'public' / 'pip-ink'
out = root / 'idle-v2'
out.mkdir(exist_ok=True)


def eye_patches(rgba):
    lum = rgba[..., :3].mean(2)
    dark = (lum < 80) & (rgba[..., 3] > 200)
    band = np.zeros_like(dark)
    band[55:100, 30:165] = True
    labels, n = ndimage.label(dark & band)
    sizes = ndimage.sum(np.ones_like(lum), labels, range(1, n + 1))
    best = np.argsort(sizes)[::-1][:2] + 1
    return [ndimage.binary_fill_holes(labels == b) for b in best]


def close(rgba, amount):
    img = rgba.copy()
    for patch in eye_patches(rgba):
        inside = ndimage.binary_erosion(patch, iterations=1)
        rgb = img[..., :3].astype(int)
        lum = rgb.mean(2)
        blue = (rgb[..., 2] - rgb[..., 0] > 10) & inside
        white = (lum > 70) & inside & ~blue
        hole = white if amount == 'half' else white | blue
        hole = ndimage.binary_dilation(hole, iterations=2) & inside
        ink = np.median(rgb[inside & ~hole & (lum < 80)], axis=0)
        # Garde le grain du lavis : on reprend la texture d'à côté, ramenée à la teinte de l'encre.
        shifted = np.roll(rgb, 3, axis=1)
        fill = np.clip(ink + (shifted - shifted[inside & ~hole].mean(0)) * 0.25, 0, 255)
        img[..., :3][hole] = fill[hole].astype(np.uint8)
    return img


frames = []
for source in ['00', '01', '04']:
    base = np.asarray(Image.open(root / 'idle' / f'{source}.png').convert('RGBA'))
    frames += [base, close(base, 'half'), close(base, 'shut')]
for index, frame in enumerate(frames):
    Image.fromarray(frame).save(out / f'{index:02d}.webp', lossless=True)
print(len(frames), 'images dans', out)
