"""
Remplace l'ancienne pousse de bambou du capot (trop ronde, illisible) par la tige de bambou croquée de pip_capot.py,
sur tous les sprites à l'encre déjà générés.

L'ancien motif est retrouvé par corrélation avec son dessin (contour et chevrons à l'encre, intérieur blanc), à toutes
les tailles ; là où il est (score > 0,5), il est effacé par inpainting (le capot autour reprend sa place) puis le nouveau
motif est peint au même endroit, à la même hauteur.

Usage : python3 scripts/pip-capot-bambou.py public/pip-ink ['kim*']  (à lancer une seule fois)
"""
import sys, os, glob, math, numpy as np, cv2
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pip_capot import paint


def old_shoot(s=240):
    """L'ancienne pousse (takenoko) de pip-kim.py, pour la retrouver : (remplissage, traits)."""
    fill = Image.new('L', (s, s), 0); d = ImageDraw.Draw(fill)
    line = Image.new('L', (s, s), 0); dl = ImageDraw.Draw(line)
    lw = max(2, s // 45)
    cx, base, top = s * .47, s * .93, s * .16
    half = lambda t: s * .25 * (1 - t) ** .8 * (1 + .35 * math.sin(t * math.pi * .9))
    X = lambda t: cx + s * .06 * t * t
    Y = lambda t: base - t * (base - top)
    d.polygon([(X(t) + half(t), Y(t)) for t in np.linspace(0, 1, 50)] + [(X(t) - half(t), Y(t)) for t in np.linspace(1, 0, 50)], fill=255)
    d.ellipse((cx - s * .25, base - s * .08, cx + s * .25, base + s * .05), fill=255)
    tipx, tipy = X(1), Y(1)
    d.polygon([(tipx - s * .01, tipy + s * .04), (tipx + s * .10, tipy - s * .10), (tipx + s * .22, tipy - s * .12),
               (tipx + s * .11, tipy - s * .03), (tipx + s * .03, tipy + s * .06)], fill=255)
    for bx, by, br in [(.71, .50, .09), (.72, .63, .095), (.67, .75, .07)]:
        d.ellipse((s * (bx - br), s * (by - br), s * (bx + br), s * (by + br)), fill=0)
    f = np.asarray(fill, np.float32) / 255
    hard = (f > .5).astype(np.uint8)
    edge = hard - cv2.erode(hard, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * (lw // 2 + 1) + 1,) * 2))
    for t, sp in [(.22, .9), (.42, .85), (.62, .8)]:
        y, w = Y(t), half(t) * sp
        dl.line([(X(t) - w, y - s * .02), (X(t) + s * .01, y + s * .07), (X(t) + w, y - s * .04)], fill=255, width=lw)
    return f, np.maximum(edge.astype(np.float32), np.asarray(line, np.float32) / 255 * hard)


F, L = old_shoot()


def find(im):
    lum = im[..., :3].astype(np.float32).mean(2)
    D = np.clip((215 - lum) / 90, 0, 1)
    D[im[..., 3] < 128] = .5
    D = (D + np.random.default_rng(0).random(D.shape) * .02).astype(np.float32)
    best = (0, None)
    for s in range(14, 90, 2):
        f = cv2.resize(F, (s, s), interpolation=cv2.INTER_AREA)
        l = np.clip(cv2.resize(L, (s, s), interpolation=cv2.INTER_AREA) * 2.5, 0, 1)
        t = (l - (f > .5) * (1 - l) * .8).astype(np.float32)
        _, mx, _, loc = cv2.minMaxLoc(cv2.matchTemplate(D, t, cv2.TM_CCOEFF_NORMED))
        if mx > best[0]:
            best = (mx, (loc[0], loc[1], s))
    return best


def replace(path):
    # les dossiers « -miroir » sont retournés : on les retourne le temps de la retouche
    flip = '-miroir' in path
    im = np.array(Image.open(path).convert('RGBA'))
    if flip:
        im = np.ascontiguousarray(im[:, ::-1])
    score, (x, y, s) = find(im)
    if score < .5:
        return None
    f = cv2.resize(F, (s, s), interpolation=cv2.INTER_AREA)
    l = cv2.resize(L, (s, s), interpolation=cv2.INTER_AREA)
    m = np.zeros(im.shape[:2], np.uint8)
    H, W = m.shape
    patch = ((f > .2) | (l > .2)).astype(np.uint8) * 255
    m[y:y + s, x:x + s] = patch[:min(s, H - y), :min(s, W - x)]
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    rgb = cv2.inpaint(np.ascontiguousarray(im[..., :3]), m, 6, cv2.INPAINT_TELEA).astype(np.float32)
    ys, xs = np.where(f > .5)
    cx, cy = x + (xs.min() + xs.max()) / 2, y + (ys.min() + ys.max()) / 2
    paint(rgb, cx, cy, (ys.max() - ys.min()) * 1.05)
    im[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    if flip:
        im = np.ascontiguousarray(im[:, ::-1])
    Image.fromarray(im, 'RGBA').save(path, 'WEBP', quality=92, method=6)
    return round(score, 2), (x, y, s)


if __name__ == '__main__':
    pattern = sys.argv[2] if len(sys.argv) > 2 else 'kim*'
    for path in sorted(glob.glob(os.path.join(sys.argv[1], pattern, '*.webp'))):
        r = replace(path)
        if r:
            print(path, *r, flush=True)
