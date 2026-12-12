"""
Planches de transition de Pip peintes par Kim → sprites WebP 384 × 416 calés sur les anciens.

  course-rapide.png (3 × 2) → public/pip-ink/kim-course-rapide/00..05 (+ -miroir) : cycle de course rapide vers la gauche,
      0/3 foulée, 1/4 passage, 2/5 suspension.
  depart.png (2 × 2)        → public/pip-ink/kim-depart/00..03 (+ -miroir) : 0 pré-départ, 1 passage, 2 suspension, 3 freinage.
  escalade.png (2 × 2)      → public/pip-ink/kim-escalade-miroir/13..16 : 13 prise basse depuis la course, 14 passage de prise,
      15 descente (il cherche une prise plus bas), 16 arrivée en bas.

Course et départ : même ligne de sol invisible par rangée de la planche, posée sur y = 411 ; tête recentrée comme
kim-course. Escalade : tête à la hauteur des anciennes poses, patte qui agrippe contre le bord (x ≈ 312).
Les planches ont déjà un vrai fond transparent : on ne garde que la plus grande tache de chaque case.

Usage : python3 scripts/pip-transitions.py dossier-des-planches public/pip-ink
"""
import os, sys, numpy as np, cv2
from PIL import Image

FW, FH = 384, 416
GROUND, HEAD_X = 411, 178            # sol et milieu de la tête des sprites kim-course
CLIMB_HEAD_Y, CLIMB_WALL = 127, 312  # tête et bord agrippé des sprites kim-escalade-miroir


def head(cell):
    """Boîte du blanc de la tête (moitié haute de la pose)."""
    a, rgb = cell[..., 3], cell[..., :3].astype(int)
    ys = np.where((a > 128).any(1))[0]
    white = ((a > 200) & (rgb.min(2) > 215)).astype(np.uint8)
    white[int(ys.min() + (ys.max() - ys.min()) * .55):] = 0
    white = cv2.morphologyEx(white, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(white)
    x, y, w, h = st[1 + int(np.argmax(st[1:, 4])), :4]
    return x + w / 2, y + h / 2


def grid(path, cols, rows):
    im = np.array(Image.open(path).convert('RGBA'))
    H, W = im.shape[:2]
    for r in range(rows):
        for c in range(cols):
            cell = im[round(r * H / rows):round((r + 1) * H / rows), round(c * W / cols):round((c + 1) * W / cols)].copy()
            n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate((cell[..., 3] > 40).astype(np.uint8), np.ones((25, 25), np.uint8)))
            cell[..., 3] = cell[..., 3] * (lab == 1 + int(np.argmax(st[1:, 4])))
            yield r, cell


def frame(cell, s, ax, ay, dx, dy):
    """Le point (ax, ay) de la case, réduit de s, tombe sur (dx, dy) du cadre."""
    h, w = cell.shape[:2]
    im = Image.fromarray(cell, 'RGBA').resize((round(w * s), round(h * s)), Image.LANCZOS)
    big = Image.new('RGBA', (FW + 2000, FH + 2000), (0, 0, 0, 0))
    big.alpha_composite(im, (round(dx - ax * s) + 1000, round(dy - ay * s) + 1000))
    return big.crop((1000, 1000, 1000 + FW, 1000 + FH))


def bottom(cell):
    return np.where((cell[..., 3] > 128).any(1))[0].max()


def run_sheet(path, cols, rows, s):
    cells = list(grid(path, cols, rows))
    ground = {r: max(bottom(c) for rr, c in cells if rr == r) for r in range(rows)}
    return [frame(c, s, head(c)[0], ground[r], HEAD_X, GROUND) for r, c in cells]


def climb_sheet(path, s):
    out = []
    for _, c in grid(path, 2, 2):
        hx, hy = head(c)
        right = np.where((c[..., 3] > 128).any(0))[0].max()
        out.append(frame(c, s, right, hy, CLIMB_WALL, CLIMB_HEAD_Y))
    return out


def save(frames, directory, start=0, mirror=None):
    for d in filter(None, (directory, mirror)):
        os.makedirs(d, exist_ok=True)
    for i, f in enumerate(frames):
        print(directory, start + i, f.getbbox())
        f.save(f'{directory}/{start + i:02d}.webp', 'WEBP', quality=92, method=6)
        if mirror:
            f.transpose(Image.FLIP_LEFT_RIGHT).save(f'{mirror}/{start + i:02d}.webp', 'WEBP', quality=92, method=6)


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    # Échelles : largeur de la tête des planches ramenée à celle des anciens sprites (~248 px dans le cadre) ;
    # le Pip du départ est plus trapu, un peu agrandi pour garder la même hauteur que la course.
    save(run_sheet(f'{src}/course-rapide.png', 3, 2, .855), f'{out}/kim-course-rapide', mirror=f'{out}/kim-course-rapide-miroir')
    save(run_sheet(f'{src}/depart.png', 2, 2, .72), f'{out}/kim-depart', mirror=f'{out}/kim-depart-miroir')
    save(climb_sheet(f'{src}/escalade.png', .67), f'{out}/kim-escalade-miroir', start=13)
