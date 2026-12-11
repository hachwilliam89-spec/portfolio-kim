"""
Nouveau Pip à l'encre (planche de 6 poses 3×2 peinte par Kim) → public/pip-ink/kim/00..05.webp.

Sur le capot (sans logo sur la planche), une pousse de bambou blanche au pinceau, croquée à droite. Détourage : le papier devient transparent, mais tout ce qui est entouré par le trait (blanc de la tête et du
ventre) reste opaque pour que Pip reste lisible la nuit ; les traits épars sont fermés avant de remplir l'intérieur.
Les 6 poses gardent la même échelle et la même ligne de sol (cadre 384 × 416, ratio des anciens sprites 192 × 208).

Ordre : 0 sourire bouche ouverte, 1 yeux fermés qui rit, 2 regard malicieux à gauche, 3 surprise vers la droite,
4 patte à mi-hauteur, 5 salut (avec lignes de mouvement).
Usage : python3 scripts/pip-kim.py planche.jpg public/pip-ink/kim
        python3 scripts/pip-kim.py planche-sommeil.jpg public/pip-ink/kim-nuit poses=5 capot=0,1 couche=2,3,4
Sommeil : 0 paupières lourdes, 1 bâillement, 2 couché endormi, 3 bulle au nez, 4 mâchonne en rêvant.
"""
import sys, math, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1], sys.argv[2]
A = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
C = 832
SCALE, FW, FH = 0.544, 384, 416
ANCHOR_SRC, ANCHOR_DST = (424, 795), (192, 408)

def disk(r): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*r+1, 2*r+1))

def shoot(size=220):
    """Pousse de bambou (takenoko) blanche, gaines en chevrons, une feuille à la pointe, croquée à droite.
    Renvoie (remplissage, traits) en [0, 1]."""
    s = size
    fill = Image.new('L', (s, s), 0); d = ImageDraw.Draw(fill)
    line = Image.new('L', (s, s), 0); dl = ImageDraw.Draw(line)
    lw = max(2, s // 45)
    cx, base, top = s*0.47, s*0.93, s*0.16
    def half(t):  # demi-largeur à la hauteur t (0 base, 1 pointe)
        return s*0.25*(1-t)**0.8*(1+0.35*math.sin(t*math.pi*0.9))
    def X(t): return cx + s*0.06*t*t
    def Y(t): return base - t*(base-top)
    right = [(X(t)+half(t), Y(t)) for t in np.linspace(0, 1, 50)]
    left = [(X(t)-half(t), Y(t)) for t in np.linspace(1, 0, 50)]
    outline = right + left
    d.polygon(outline, fill=255)
    d.ellipse((cx-s*0.25, base-s*0.08, cx+s*0.25, base+s*0.05), fill=255)
    # feuille fine qui sort de la pointe, penchée à droite
    tipx, tipy = X(1), Y(1)
    leaf = [(tipx-s*0.01, tipy+s*0.04), (tipx+s*0.10, tipy-s*0.10), (tipx+s*0.22, tipy-s*0.12),
            (tipx+s*0.11, tipy-s*0.03), (tipx+s*0.03, tipy+s*0.06)]
    d.polygon(leaf, fill=255)
    # croquée : trois morsures rondes sur le flanc droit
    for (bx, by, br) in [(0.71, 0.50, 0.09), (0.72, 0.63, 0.095), (0.67, 0.75, 0.07)]:
        d.ellipse((s*(bx-br), s*(by-br), s*(bx+br), s*(by+br)), fill=0)
    f = np.asarray(fill, np.float32)/255
    # contour = bord du remplissage
    hard = (f > 0.5).astype(np.uint8)
    edge = hard - cv2.erode(hard, disk(lw//2+1))
    # gaines en chevrons
    for t, sp in [(0.22, 0.9), (0.42, 0.85), (0.62, 0.8)]:
        y = Y(t)
        w = half(t)*sp
        dl.line([(X(t)-w, y-s*0.02), (X(t)+s*0.01, y+s*0.07), (X(t)+w, y-s*0.04)], fill=255, width=lw)
    dl.line([(tipx+s*0.02, tipy+s*0.02), (tipx+s*0.15, tipy-s*0.09)], fill=255, width=max(1, lw//2))
    l = np.maximum(edge.astype(np.float32), np.asarray(line, np.float32)/255*hard)
    # pinceau sec : grain sur les traits
    rng = np.random.default_rng(7)
    grain = cv2.GaussianBlur(rng.random((s, s)).astype(np.float32), (0, 0), 1.6)
    l = cv2.GaussianBlur(l, (0, 0), 1.0) * np.clip(0.55 + grain*0.9, 0, 1)
    f = cv2.GaussianBlur(f, (0, 0), 1.2)
    return f, np.clip(l*1.3, 0, 1)

def paint_shoot(cell, lx=352, ly=612, h=50):
    """Pousse de bambou blanche au pinceau, au centre du capot (sans logo sur la planche)."""
    f, l = shoot(240)
    size = int(h * 1.35)
    f = cv2.resize(f, (size, size), interpolation=cv2.INTER_AREA)[..., None]
    l = cv2.resize(l, (size, size), interpolation=cv2.INTER_AREA)[..., None]
    px, py = int(lx - size*0.49), int(ly - size*0.55)
    white = np.array([253, 252, 249], np.float32)
    inkc = np.array([44, 46, 52], np.float32)
    reg = cell[py:py+size, px:px+size]
    reg = reg*(1-f*0.97) + white*f*0.97
    reg = reg*(1-l*0.9) + inkc*l*0.9
    cell[py:py+size, px:px+size] = reg

# Options : nombre de poses lues dans la grille, poses dont on voit le capot (pousse de bambou), poses couchées
# (plus larges : réduites pour tenir dans le cadre, fermeture large partout).
opts = dict(a.split('=', 1) for a in sys.argv[3:])
COUNT = int(opts.get('poses', 6))
SHOOT = {int(v) for v in opts.get('capot', '0,1,2,3,4,5').split(',') if v}
LYING = {int(v) for v in opts.get('couche', '').split(',') if v}
RECALE = opts.get('recale') == '1'
FEET_REF = 417.0  # milieu du bas du corps sur la planche du repos (scripts/pip-kim.py, recale=1)

for i in range(COUNT):
    r, c = divmod(i, 3)
    cell = A[r*C:(r+1)*C, c*C:(c+1)*C].copy()
    if i in SHOOT: paint_shoot(cell)
    lum = cell.mean(2)
    sat = cell.max(2) - cell.min(2)
    bg = cv2.GaussianBlur(cv2.dilate(lum, np.ones((61, 61))), (0, 0), 20)
    ink = bg - lum
    # l'ombre portée au sol (gris léger) ne compte pas dans la silhouette
    floor = np.zeros_like(ink)
    if i in LYING:  # le sol est sous le trait le plus bas de la pose
        floor[np.where((ink > 100).any(1))[0].max() - 50:] = 1
    else:
        floor[700:] = 1
    m = ((ink > 35 + 50*floor) | (sat > 22)).astype(np.uint8)
    m[:6] = m[-6:] = 0; m[:, :6] = m[:, -6:] = 0
    n, lab, st, cen = cv2.connectedComponentsWithStats(m)
    keep = np.isin(lab, [k for k in range(1, n) if st[k, 4] > 25]).astype(np.uint8)
    # petits traits détachés (lignes de mouvement du salut) : gardés comme encre, mais hors de la silhouette
    body = np.isin(lab, [k for k in range(1, n) if st[k, 4] > 1500]).astype(np.uint8)
    near = cv2.dilate(body, disk(8))
    loose = [k for k in range(1, n) if 25 < st[k, 4] <= 1500 and not near[lab == k].any()
             and not 260 < cen[k][0] < 600]  # les tirets du sommet de la tête restent dans le contour
    solid = keep & ~np.isin(lab, loose)
    closed = cv2.morphologyEx(solid.astype(np.uint8), cv2.MORPH_CLOSE, disk(34))
    # le contour de la tête est parfois très ouvert : fermeture plus large sur le haut
    head = cv2.morphologyEx(solid.astype(np.uint8), cv2.MORPH_CLOSE, disk(60))
    top = 480
    if i in LYING:  # la tête occupe le haut de la pose couchée
        rows = np.where(solid.any(1))[0]
        top = int(rows.min() + 0.55 * (rows.max() - rows.min()))
    closed[:top] |= head[:top]
    # remplir l'intérieur : tout ce que le bord n'atteint pas
    ff = closed.copy()*255
    pad = np.zeros((C+2, C+2), np.uint8)
    cv2.floodFill(ff, pad, (0, 0), 128)
    sil = (ff != 128).astype(np.float32)
    sil = cv2.GaussianBlur(cv2.erode(sil, disk(2)), (0, 0), 1.6)
    # au-delà de la silhouette : poils d'encre gardés selon leur noirceur
    stray = np.clip((ink - 20 - 60*floor) / 90, 0, 1)
    alpha = np.maximum(sil, stray * keep.astype(np.float32))
    rgba = np.dstack([np.clip(cell, 0, 255), alpha*255]).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA')
    # assis : le corps de la planche est au même endroit d'une case à l'autre ; couché : on cale la boîte englobante
    # (milieu, bas) sur le même point du cadre, réduite si besoin pour tenir en largeur.
    scale, (sx, sy) = SCALE, ANCHOR_SRC
    if RECALE and i not in LYING:  # planche décalée : on cale le milieu du bas du corps (pieds, ordinateur)
        ys, xs = np.where(sil[700:780] > .5)
        sx = ANCHOR_SRC[0] + xs.mean() - FEET_REF
    if i in LYING:
        ys, xs = np.where(sil > .5)
        sx, sy = (xs.min() + xs.max()) / 2, ys.max()
        scale = min(SCALE, (FW - 12) / (xs.max() - xs.min()))
    big = im.resize((round(C*scale), round(C*scale)), Image.LANCZOS)
    f = Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
    f.alpha_composite(big, (round(ANCHOR_DST[0]-sx*scale), round(ANCHOR_DST[1]-sy*scale)))
    print(i, f.getbbox())
    f.save(f'{out}/{i:02d}.webp', 'WEBP', quality=92, method=6)
