"""
Nouveau Pip à l'encre (planche de 6 poses 3×2 peinte par Kim) → public/pip-ink/kim/00..05.webp.

Sur le capot, le petit logo est effacé (inpainting) et remplacé par une pousse de bambou blanche au pinceau, croquée
à droite. Détourage : le papier devient transparent, mais tout ce qui est entouré par le trait (blanc de la tête et du
ventre) reste opaque pour que Pip reste lisible la nuit ; les traits épars sont fermés avant de remplir l'intérieur.
Les 6 poses gardent la même échelle et la même ligne de sol (cadre 384 × 416, ratio des anciens sprites 192 × 208).

Ordre : 0 assis, 1 yeux fermés, 2 regard à gauche, 3 regard à droite, 4 patte à mi-hauteur, 5 salut.
Usage : python3 scripts/pip-kim.py planche.jpg public/pip-ink/kim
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

def replace_logo(cell, cx=350, cy=606):
    win = 80
    x0, y0 = cx-win, cy-win
    patch = cell[y0:y0+2*win, x0:x0+2*win].copy()
    lum = patch.mean(2)
    bh = cv2.morphologyEx(lum, cv2.MORPH_BLACKHAT, disk(6))
    yy, xx = np.mgrid[:2*win, :2*win]
    near = np.hypot(xx-win, yy-win) < 40
    m = ((bh > 14) & near).astype(np.uint8)
    ys, xs = np.where(m)
    x, y, w, h = xs.min(), ys.min(), xs.max()-xs.min(), ys.max()-ys.min()
    mask = cv2.dilate(m, disk(4))
    fixed = cv2.inpaint(np.clip(patch, 0, 255).astype(np.uint8), mask*255, 9, cv2.INPAINT_TELEA).astype(np.float32)
    lx, ly = x + w/2, y + h/2
    f, l = shoot(240)
    size = int(h * 1.35)
    f = cv2.resize(f, (size, size), interpolation=cv2.INTER_AREA)[..., None]
    l = cv2.resize(l, (size, size), interpolation=cv2.INTER_AREA)[..., None]
    px, py = int(lx - size*0.49), int(ly - size*0.55)
    white = np.array([253, 252, 249], np.float32)
    inkc = np.array([44, 46, 52], np.float32)
    reg = fixed[py:py+size, px:px+size]
    reg = reg*(1-f*0.97) + white*f*0.97
    reg = reg*(1-l*0.9) + inkc*l*0.9
    fixed[py:py+size, px:px+size] = reg
    cell[y0:y0+2*win, x0:x0+2*win] = fixed

frames = []
for i in range(6):
    r, c = divmod(i, 3)
    cell = A[r*C:(r+1)*C, c*C:(c+1)*C].copy()
    replace_logo(cell)
    lum = cell.mean(2)
    sat = cell.max(2) - cell.min(2)
    bg = cv2.GaussianBlur(cv2.dilate(lum, np.ones((61, 61))), (0, 0), 20)
    ink = bg - lum
    m = ((ink > 35) | (sat > 22)).astype(np.uint8)
    m[:6] = m[-6:] = 0; m[:, :6] = m[:, -6:] = 0
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    keep = np.isin(lab, [k for k in range(1, n) if st[k, 4] > 25]).astype(np.uint8)
    closed = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, disk(34))
    # remplir l'intérieur : tout ce que le bord n'atteint pas
    ff = closed.copy()*255
    pad = np.zeros((C+2, C+2), np.uint8)
    cv2.floodFill(ff, pad, (0, 0), 128)
    sil = (ff != 128).astype(np.float32)
    sil = cv2.GaussianBlur(cv2.erode(sil, disk(2)), (0, 0), 1.6)
    # au-delà de la silhouette : poils d'encre gardés selon leur noirceur
    stray = np.clip((ink - 12) / 90, 0, 1)
    alpha = np.maximum(sil, stray * keep.astype(np.float32))
    rgba = np.dstack([np.clip(cell, 0, 255), alpha*255]).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA')
    sx, sy = ANCHOR_SRC
    big = im.resize((round(C*SCALE), round(C*SCALE)), Image.LANCZOS)
    f = Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
    f.alpha_composite(big, (round(ANCHOR_DST[0]-sx*SCALE), round(ANCHOR_DST[1]-sy*SCALE)))
    print(i, f.getbbox())
    f.save(f'{out}/{i:02d}.webp', 'WEBP', quality=92, method=6)
