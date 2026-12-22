"""Découpe une planche 3×2 de Batman à l'encre (peinte par Kim) en 6 images 384×384 détourées (WebP).

Le papier blanc devient transparent ; tout ce qui est entouré par le trait (museau, ventre) reste opaque pour
rester lisible la nuit, les moustaches hors du contour gardent leur encre. Même cadrage pour toutes les planches
(cellule de 832 px, échelle 1/2), donc même taille et même ligne de sol d'une pose à l'autre.
Usage : python3 scripts/batman-encre.py planche.png dossier-sortie   → 00.webp … 05.webp
Les poses sont ensuite rangées par dossier dans public/pip-ink/batman-encre/<pose>/ (voir features/batman/batman-sprites.ts).
"""
import sys, os, numpy as np, cv2
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
A = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
H, W = A.shape[:2]; C = W // 3
X0, Y0, S = 28, 27, 768
def disk(r): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*r+1, 2*r+1))
for i in range(6):
    r, c = divmod(i, 3)
    cell = A[r*C:(r+1)*C, c*C:(c+1)*C].copy()
    lum = cell.mean(2); sat = cell.max(2) - cell.min(2)
    ink = ((255 - lum) > 28) | (sat > 18)
    m = ink.astype(np.uint8); m[:3] = m[-3:] = 0; m[:, :3] = m[:, -3:] = 0
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    m = np.isin(lab, [k for k in range(1, n) if st[k, 4] > 30]).astype(np.uint8)
    closed = cv2.morphologyEx(m, cv2.MORPH_CLOSE, disk(5))
    ff = closed * 255; pad = np.zeros((C+2, C+2), np.uint8)
    cv2.floodFill(ff, pad, (0, 0), 128)
    sil = (ff != 128).astype(np.uint8)
    sil = cv2.morphologyEx(sil, cv2.MORPH_OPEN, disk(1))
    soft = cv2.GaussianBlur(sil.astype(np.float32), (0, 0), 0.8)
    # traits hors silhouette (moustaches) : alpha selon la densité d'encre
    inka = np.clip((255 - lum - 8) / 120, 0, 1)
    alpha = np.maximum(soft, inka)
    # couleur : là où seul le trait compte, on le fonce (le papier blanc ne bave pas)
    col = cell.copy()
    out_only = (soft < 0.5)[..., None]
    col = np.where(out_only, np.full_like(col, 40), col)
    rgba = np.dstack([col, alpha * 255]).clip(0, 255).astype(np.uint8)
    rgba = rgba[Y0:Y0+S, X0:X0+S]
    im = Image.fromarray(rgba, 'RGBA').resize((384, 384), Image.LANCZOS)
    im.save(f'{out}/{i:02d}.webp', quality=90, method=6)
