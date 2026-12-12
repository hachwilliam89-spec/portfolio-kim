"""
Motif du capot de l'ordinateur de Pip : une tige de bambou coupée net, croquée sur le côté, une feuille à la pointe.
Blanc au pinceau sur le capot bleu ciel, contour et nœuds à l'encre. Utilisé par pip-kim.py et pip-capot-bambou.py.
"""
import math, numpy as np, cv2
from PIL import Image, ImageDraw


def bamboo(size=240):
    """Renvoie (remplissage, traits) en [0, 1], carré size × size, motif centré."""
    k = 8
    S = size * k
    fill = Image.new('L', (S, S), 0); d = ImageDraw.Draw(fill)
    lines = Image.new('L', (S, S), 0); dl = ImageDraw.Draw(lines)
    lw = max(2, S // 34)
    cx, top, bottom, half = .6 * S, .16 * S, .95 * S, .15 * S
    node_ys = [.43 * S, .7 * S]
    # tige : un peu plus large aux nœuds
    pts_r, pts_l = [], []
    for t in np.linspace(0, 1, 80):
        y = top + t * (bottom - top)
        bulge = sum(math.exp(-((y - ny) / (.025 * S)) ** 2) for ny in node_ys) * .018 * S
        pts_r.append((cx + half + bulge, y)); pts_l.append((cx - half - bulge, y))
    d.polygon(pts_r + pts_l[::-1], fill=255)
    d.ellipse((cx - half, bottom - .05 * S, cx + half, bottom + .03 * S), fill=255)
    # une feuille en lancette qui part du nœud du haut, côté gauche
    def leaf(base, tip, width):
        out = []
        for side in (1, -1):
            for t in (np.linspace(0, 1, 40) if side == 1 else np.linspace(1, 0, 40)):
                x = base[0] + (tip[0] - base[0]) * t
                y = base[1] + (tip[1] - base[1]) * t - math.sin(t * math.pi) * .02 * S
                w = math.sin(math.pi * t ** .75) ** .8 * (1 - .3 * t) * width
                nx, ny = -(tip[1] - base[1]), tip[0] - base[0]
                n = math.hypot(nx, ny)
                out.append((x + side * w * nx / n, y + side * w * ny / n))
        return out
    stem = (cx - half + .01 * S, node_ys[0] - .005 * S)
    leaves = [(stem, (cx - half - .36 * S, node_ys[0] - .25 * S), .055 * S)]
    for base, tip, width in leaves:
        d.polygon(leaf(base, tip, width), fill=255)
    # morsure ronde sur le flanc droit, en haut, avec deux petites dents
    br = .12 * S
    bx, by = cx + half + .055 * S, .34 * S
    d.ellipse((bx - br, by - br, bx + br, by + br), fill=0)
    for a in (-.75, .75):
        tx, ty = bx + math.cos(math.pi + a) * br, by + math.sin(math.pi + a) * br
        d.ellipse((tx - .028 * S, ty - .028 * S, tx + .028 * S, ty + .028 * S), fill=0)
    # coupe en biseau du haut de la tige
    d.polygon([(cx - half - S * .01, top - .01 * S), (cx + half + S * .02, top - .01 * S), (cx + half + S * .02, top + .05 * S)], fill=0)
    f = np.asarray(fill, np.float32) / 255
    hard = (f > .5).astype(np.uint8)
    edge = hard - cv2.erode(hard, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (lw, lw)))
    # nœuds, coupe en biseau du haut, nervure de la feuille
    for ny in node_ys:
        dl.arc((cx - half * 1.15, ny - .03 * S, cx + half * 1.15, ny + .03 * S), 10, 170, fill=255, width=lw)
    for base, tip, width in leaves:
        dl.line([base, ((base[0] * .25 + tip[0] * .75), (base[1] * .25 + tip[1] * .75))], fill=255, width=max(1, lw // 2))
    l = np.maximum(edge.astype(np.float32), np.asarray(lines, np.float32) / 255 * (cv2.dilate(hard, np.ones((3, 3), np.uint8)) > 0))
    f = cv2.resize(f, (size, size), interpolation=cv2.INTER_AREA)
    l = cv2.resize(l, (size, size), interpolation=cv2.INTER_AREA)
    rng = np.random.default_rng(7)
    grain = cv2.GaussianBlur(rng.random((size, size)).astype(np.float32), (0, 0), 1.4)
    l = np.clip(l * 1.6, 0, 1) * np.clip(.65 + grain * .7, 0, 1)
    return f, l


def paint(rgb, cx, cy, height):
    """Peint le motif (hauteur height) centré sur (cx, cy) dans une image RGB float32."""
    size = max(8, int(round(height / .82)))
    f, l = bamboo(240)
    f = cv2.resize(f, (size, size), interpolation=cv2.INTER_AREA)[..., None]
    l = cv2.resize(l, (size, size), interpolation=cv2.INTER_AREA)[..., None]
    x0, y0 = int(round(cx - size * .5)), int(round(cy - size * .56))
    H, W = rgb.shape[:2]
    sx0, sy0, sx1, sy1 = max(0, -x0), max(0, -y0), min(size, W - x0), min(size, H - y0)
    if sx1 <= sx0 or sy1 <= sy0:
        return
    reg = rgb[y0 + sy0:y0 + sy1, x0 + sx0:x0 + sx1]
    ff, ll = f[sy0:sy1, sx0:sx1], l[sy0:sy1, sx0:sx1]
    white = np.array([253, 252, 249], np.float32)
    ink = np.array([38, 42, 52], np.float32)
    reg[:] = reg * (1 - ff * .97) + white * ff * .97
    reg[:] = reg * (1 - ll * .92) + ink * ll * .92
