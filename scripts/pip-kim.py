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
import os, sys, math, numpy as np, cv2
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

# Le capot porte désormais la tige de bambou croquée (scripts/pip_capot.py) : l'ancienne pousse ronde était illisible.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pip_capot import bamboo as shoot  # noqa: E402


def paint_shoot(cell, lx=352, ly=612, h=50):
    """Pousse de bambou blanche au pinceau, au centre du capot (sans logo sur la planche)."""
    lx, ly = int(lx), int(ly)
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

def erase_logo(cell, paint_only=False):
    """Logo au trait fin sur le capot bleu : on le trouve (chapeau noir dans la zone bleutée), on l'efface et on
    peint la pousse de bambou à sa place, à sa taille. paint_only : capot sans logo, pousse au centre du capot."""
    blue = ((cell[..., 2] - cell[..., 0] > 8) & (cell.mean(2) > 150)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(blue, cv2.MORPH_CLOSE, disk(6)))
    k = 1 + int(np.argmax(st[1:, 4]))
    x, y, w, h = st[k, :4]
    x0, y0, x1, y1 = x + w//8, y + h//8, x + w - w//8, y + h - h//8
    if paint_only:
        paint_shoot(cell, x + w/2, y + h/2, min(w, h) * 0.36)
        return
    lum = cell[y0:y1, x0:x1].mean(2)
    bh = cv2.morphologyEx(lum, cv2.MORPH_BLACKHAT, disk(6))
    m = (bh > 22).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(cv2.dilate(m, disk(3)))
    cands = [j for j in range(1, n) if 15 < st[j, 2] < 90 and 15 < st[j, 3] < 90]
    if not cands:
        return
    j = min(cands, key=lambda j: abs(cen[j][0] - (x1-x0)/2) + abs(cen[j][1] - (y1-y0)/2))
    lx, ly, lw, lh = st[j, :4]
    mask = np.zeros(cell.shape[:2], np.uint8)
    mask[y0:y1, x0:x1] = cv2.dilate((lab == j).astype(np.uint8), disk(3)) * 255
    cell[:] = cv2.inpaint(np.clip(cell, 0, 255).astype(np.uint8), mask, 9, cv2.INPAINT_TELEA).astype(np.float32)
    paint_shoot(cell, x0 + lx + lw/2, y0 + ly + lh/2, lh)


# Options : nombre de poses lues dans la grille, poses dont on voit le capot (pousse de bambou), poses couchées
# (plus larges : réduites pour tenir dans le cadre, fermeture large partout).
opts = dict(a.split('=', 1) for a in sys.argv[3:])
COUNT = int(opts.get('poses', 6))
SHOOT = {int(v) for v in opts.get('capot', '0,1,2,3,4,5').split(',') if v}
LYING = {int(v) for v in opts.get('couche', '').split(',') if v}
RECALE = opts.get('recale') == '1'
LOGO = opts.get('logo') == '1'      # la planche a un logo sur le capot : effacé, remplacé par la pousse
AUTO = opts.get('pousse') == 'auto'  # capot ailleurs qu'au centre (ordinateur posé à côté) : on le cherche
MIRROR = opts.get('miroir') == '1'  # écrit aussi les poses retournées (course vers la droite)
ROUND = {int(v) for v in opts.get('boule', '').split(',') if v}  # poses en boule (culbute) : intérieur bouché par l'enveloppe convexe
WALL = opts.get('mur') == '1'  # planche d'escalade : le trait vertical du mur (à gauche) est effacé


def erase_wall(cell):
    lum = cell.mean(2)
    paper = np.median(cell[:30].reshape(-1, 3), 0)
    wx = int(np.argmin(lum[20:70].mean(0)[:500]))  # colonne du trait au-dessus de la tête
    for y in range(C):
        # là où une patte couvre le mur, on garde ; ailleurs le trait et son lavis gris disparaissent
        if lum[y, wx-16:wx-7].min() < 150:  # une patte déborde à gauche du mur : on n'efface que le lavis plus loin
            cell[y, max(0, wx-45):wx-24] = paper
            continue
        cell[y, max(0, wx-45):wx+7] = paper
    return wx


FULLHEAD = {int(v) for v in opts.get('tete_pleine', '').split(',') if v}
FLOORLINE = opts.get('trait_sol') == '1'  # un trait de sol dessiné sous la pose : effacé
HEAD = opts.get('tete') == '1'  # recale sur le milieu de la tête (ordinateur posé à côté, pieds décalés)


def head_mid(a):  # milieu horizontal de la tête (lignes 60-160 du cadre 384×416)
    ys, xs = np.where(a[60:160] > 128)
    return xs.mean()


def erase_floor_line(cell):
    lum = cell.mean(2)
    sat = cell.max(2) - cell.min(2)
    ink = (lum < 205) | (sat > 22)
    dark = lum < 150
    for y in range(600, 740):
        lonely = dark[y] & ~ink[y-30:y-5].any(0) & ~ink[y+5:y+30].any(0)
        cell[y-4:y+5, lonely] = np.median(cell[:30].reshape(-1, 3), 0)


FEET_REF = 417.0  # milieu du bas du corps sur la planche du repos (scripts/pip-kim.py, recale=1)

for i in range(COUNT):
    r, c = divmod(i, 3)
    cell = A[r*C:(r+1)*C, c*C:(c+1)*C].copy()
    if WALL: wall_x = erase_wall(cell)
    if FLOORLINE: erase_floor_line(cell)
    if LOGO and i in SHOOT: erase_logo(cell)
    elif AUTO and i in SHOOT: erase_logo(cell, paint_only=True)
    elif i in SHOOT: paint_shoot(cell)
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
    if i in ROUND:
        hull = np.zeros_like(sil)
        cv2.fillPoly(hull, [cv2.convexHull(cv2.findNonZero(solid.astype(np.uint8)))], 1.0)
        sil = np.maximum(sil, cv2.erode(hull, disk(45)))  # bouche les trous, le bord reste celui du trait
    if i in FULLHEAD:  # contour de tête très ouvert : on bouche la tête avec son enveloppe convexe, ressserrée
        hm = solid.astype(np.uint8).copy(); hm[470:] = 0
        n2, lab2, st2, _ = cv2.connectedComponentsWithStats(hm)
        big2 = np.isin(lab2, [k for k in range(1, n2) if st2[k, 4] > 400]).astype(np.uint8)
        hull = np.zeros_like(sil)
        cv2.fillPoly(hull, [cv2.convexHull(cv2.findNonZero(big2))], 1.0)
        sil = np.maximum(sil, cv2.erode(hull, disk(14)))
    if WALL:  # le papier coincé entre les pattes qui agrippent le mur ne fait pas partie du corps
        gap = (lum > 222) & (sat < 16)
        gap[:, wall_x+40:] = False
        sil[cv2.morphologyEx(gap.astype(np.uint8), cv2.MORPH_OPEN, disk(2)) > 0] = 0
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
        scale = min(SCALE, (FW - 12) / (xs.max() - xs.min()), (FH - 12) / (ys.max() - ys.min()))
    big = im.resize((round(C*scale), round(C*scale)), Image.LANCZOS)
    f = Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
    f.alpha_composite(big, (round(ANCHOR_DST[0]-sx*scale), round(ANCHOR_DST[1]-sy*scale)))
    if HEAD:
        ref = head_mid(np.array(Image.open(os.path.join(os.path.dirname(out), 'kim', '00.webp')))[:, :, 3])
        dx = round(ref - head_mid(np.array(f)[:, :, 3]))
        g = Image.new('RGBA', (FW, FH), (0, 0, 0, 0)); g.alpha_composite(f, (dx, 0)); f = g
    print(i, f.getbbox())
    f.save(f'{out}/{i:02d}.webp', 'WEBP', quality=92, method=6)
    if MIRROR:
        f.transpose(Image.FLIP_LEFT_RIGHT).save(f'{out}-miroir/{i:02d}.webp', 'WEBP', quality=92, method=6)
