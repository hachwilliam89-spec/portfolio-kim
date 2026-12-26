"""Paysages du Dragon céleste, découpés dans les panoramas peints de « La nuit du pinceau ».

Les deux jeux partagent ainsi la même main : dix montagnes détourées, deux nuages et une matière de brume.
Le détourage part d'un contour grossier, que GrabCut resserre sur l'encre des crêtes. Le pied de chaque montagne
se perd ensuite dans la brume. L'atlas retient le centre et le rayon de la masse peinte : le jeu pose chaque dessin
exactement sur le disque que le dragon heurte.

    pip install opencv-python-headless pillow numpy
    python3 scripts/dragon-paysages.py
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
NIGHT = ROOT / 'public' / 'night'
OUT = ROOT / 'public' / 'dragon'
ATLAS = ROOT / 'features' / 'dragon' / 'game' / 'peaks-atlas.ts'
SHEET_WIDTH = 1200

# Nom : panorama, réduction, contour grossier (pixels du panorama).
PEAKS = {
    'pine': ('peaks', 1, [(780,650),(792,575),(782,560),(800,545),(845,545),(835,505),(870,490),(900,500),(900,465),(935,448),(1012,470),(1006,515),(990,528),(1015,650)]),
    'cliff': ('peaks', 1, [(1008,600),(1040,480),(1072,450),(1052,428),(1070,403),(1104,412),(1112,385),(1070,372),(1095,325),(1160,320),(1215,355),(1212,382),(1290,415),(1275,600)]),
    'ridge': ('peaks', 1, [(530,560),(600,455),(612,430),(660,440),(692,425),(698,385),(740,368),(812,388),(832,422),(850,408),(925,442),(860,520),(760,575)]),
    'snow': ('peaks', 1, [(1262,165),(1325,85),(1365,45),(1410,28),(1455,50),(1515,72),(1598,135),(1540,180),(1400,195)]),
    'glacier': ('peaks', 1, [(1005,275),(1055,205),(1110,165),(1200,110),(1300,165),(1250,190),(1200,255),(1100,300)]),
    'tower': ('lake', 1, [(1285,360),(1300,290),(1340,180),(1400,152),(1480,188),(1505,250),(1480,290),(1410,360)]),
    'rock': ('lake', 1, [(530,370),(540,285),(590,246),(625,278),(662,350),(655,372)]),
    'needle': ('abyss', 1, [(700,450),(700,325),(745,300),(765,250),(800,240),(838,280),(860,330),(868,400),(845,450)]),
    'dome': ('lake', 1, [(140,190),(75,150),(80,75),(135,40),(200,28),(252,60),(258,108),(308,125),(308,200),(332,275),(232,285),(232,212)]),
    'pagoda': ('shrine', .5, [(640,760),(700,700),(760,680),(770,620),(900,600),(920,570),(960,520),(935,470),(1000,440),(1040,400),(1060,300),(1130,285),(1230,300),(1255,230),(1270,170),(1370,60),(1385,40),(1400,60),(1420,150),(1560,200),(1540,270),(1560,390),(1672,400),(1672,700),(1500,790),(1200,790)]),
}
# Entre les aiguilles des pins, le ciel du panorama redevient transparent.
FOLIAGE = {
    'cliff': [(1060,320,1225,372),(1050,400,1112,425)],
    'pine': [(900,450,1015,499),(835,495,898,520),(782,552,842,572)],
    'ridge': [(700,370,740,392)],
    'pagoda': [(1028,285,1240,350),(925,430,1050,500),(760,600,890,640)],
}
# Le ciel rose autour de la pagode a la couleur des cerisiers : on le désigne point par point.
PAGODA_SKY = [(1316,100),(1278,238),(1240,250),(1203,338),(1160,345),(1078,388),(1090,420),(978,488),(1000,470),(1053,351),(1522,201),(1541,288),(1545,240),(1400,95),(1425,120)]

# Les fenêtres de la pagode, que le jeu éclaire la nuit.
PAGODA_WINDOWS = [(1360,220),(1394,218),(1366,304),(1318,394),(1394,394)]

smooth = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))


def disk(n):
    return np.ones((n, n), np.uint8)


def pagoda_sky(image, origin, inside, mask):
    """Marque le ciel de la pagode comme fond sûr, et sa roche comme sujet sûr."""
    soft = cv2.bilateralFilter(image, 9, 40, 9)
    fill = np.zeros((image.shape[0] + 2, image.shape[1] + 2), np.uint8)
    for x, y in PAGODA_SKY:
        cv2.floodFill(soft.copy(), fill, (x - int(origin[0]), y - int(origin[1])), 0, (9,) * 3, (9,) * 3, 4 | (255 << 8) | cv2.FLOODFILL_MASK_ONLY)
    sky = fill[1:-1, 1:-1] > 0
    rows = np.broadcast_to(np.arange(image.shape[0])[:, None] + origin[1], mask.shape)
    mask[cv2.erode(inside, disk(41)) > 0] = cv2.GC_PR_FGD
    mask[(rows > 620) & (inside > 0)] = cv2.GC_FGD
    mask[sky & (rows < 560)] = cv2.GC_BGD
    return cv2.dilate(sky.astype(np.uint8), disk(3))


def pagoda_garden(image, keep):
    """Rend au rocher ses pins (sombres sur le ciel) et ses cerisiers."""
    grey = cv2.GaussianBlur(cv2.cvtColor(image, cv2.COLOR_BGR2GRAY), (0, 0), 1)
    for y0, y1, x0, x1, dark in [(225, 360, 410, 645, 128), (380, 470, 345, 480, 120)]:
        keep[y0:y1, x0:x1] |= (grey[y0:y1, x0:x1] < dark).astype(np.uint8)
    keep[478:640, 545:800] = 1


def fade_foot(alpha, keep):
    """La brume mange le bas de chaque colonne et les flancs : le fondu suit la roche, pas le cadre."""
    h, w = alpha.shape
    rows, filled = np.arange(h)[:, None], keep.any(0)
    foot = np.where(filled, h - 1 - np.argmax(keep[::-1], 0), 0).astype(np.float32)
    foot = np.concatenate([np.full(60, foot[filled][0]), foot, np.full(60, foot[filled][-1])]).astype(np.float32)
    foot = np.where(foot > 0, foot, np.median(foot[foot > 0]))
    low = cv2.blur(cv2.erode(foot[None], np.ones((1, 31))), (41, 1))[0][60:60 + w]
    alpha *= smooth((low[None] - rows) / (h * .36))
    xs = np.where(filled)[0]
    side = np.minimum(np.arange(w) - xs[0], xs[-1] - np.arange(w))[None]
    alpha *= 1 - np.clip((rows / h - .33) / .14, 0, 1) * (1 - smooth(side / (w * .16)))


def cut(name):
    sheet, scale, outline = PEAKS[name]
    panorama = cv2.imread(str(NIGHT / f'{sheet}.webp'))
    outline = np.array(outline)
    x0, y0 = np.maximum(outline.min(0) - 24, 0)
    x1, y1 = np.minimum(outline.max(0) + 24, panorama.shape[1::-1])
    image = panorama[y0:y1, x0:x1]
    inside = np.zeros(image.shape[:2], np.uint8)
    cv2.fillPoly(inside, [outline - [x0, y0]], 1)
    mask = np.where(inside > 0, cv2.GC_PR_FGD, cv2.GC_BGD).astype(np.uint8)
    mask[cv2.erode(inside, disk(41)) > 0] = cv2.GC_FGD
    sky = pagoda_sky(image, (x0, y0), inside, mask) if name == 'pagoda' else None
    cv2.setRNGSeed(7)
    cv2.grabCut(image, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    keep = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)
    if sky is not None:
        keep[(sky > 0) | (inside == 0)] = 0
        pagoda_garden(image, keep)
    # Les miettes isolées gêneraient la lecture du relief.
    count, labels, stats, _ = cv2.connectedComponentsWithStats(keep)
    keep = np.isin(labels, [i for i in range(1, count) if stats[i, cv2.CC_STAT_AREA] > (250 if name == 'pagoda' else 60)]).astype(np.uint8)
    alpha = cv2.GaussianBlur(keep * 255, (0, 0), .8).astype(float) / 255
    light = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).astype(float)
    for bx0, by0, bx1, by1 in FOLIAGE.get(name, []):
        box = slice(by0 - y0, by1 - y0), slice(bx0 - x0, bx1 - x0)
        alpha[box] *= np.clip((150 - light[box]) / 35, 0, 1)
    fade_foot(alpha, keep)
    if name == 'pagoda':
        # Son rocher sort du panorama à gauche : il doit naître de la brume, pas d'un bord droit.
        across, down = np.arange(alpha.shape[1])[None], np.arange(alpha.shape[0])[:, None]
        alpha *= 1 - (1 - smooth((across - 110) / 260)) * smooth((down / alpha.shape[0] - .5) / .16)
    out = Image.fromarray(np.dstack([cv2.cvtColor(image, cv2.COLOR_BGR2RGB), (alpha * 255).astype(np.uint8)]))
    frame = out.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()
    out = out.crop(frame)
    if name == 'pagoda':
        windows[:] = [[round((x - int(x0) - frame[0]) * scale), round((y - int(y0) - frame[1]) * scale)] for x, y in PAGODA_WINDOWS]
    return out if scale == 1 else out.resize((round(out.width * scale), round(out.height * scale)), Image.LANCZOS)


def cloud(sheet, box, dark):
    """Un nuage : la lumière du lavis devient son opacité, les volutes d'encre restent dedans."""
    x0, y0, x1, y1 = box
    grey = cv2.cvtColor(cv2.imread(str(NIGHT / f'{sheet}.webp'))[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY).astype(float)
    h, w = grey.shape
    alpha = smooth((cv2.GaussianBlur(grey, (0, 0), 1) - dark) / 62)
    x, y = np.linspace(-1, 1, w)[None], np.linspace(-1, 1, h)[:, None]
    alpha *= smooth((1 - np.abs(x)) / .34) * smooth((1 - np.abs(y)) / .5)
    tone = np.clip(150 + (grey - 110) * 1.05, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([tone] * 3 + [(alpha * 255).astype(np.uint8)]))


def moon():
    x, y, r = 862, 105, 79
    disc = Image.open(NIGHT / 'peaks.webp').convert('RGB').crop((x - r, y - r, x + r, y + r))
    away = np.hypot(*np.mgrid[-r + .5:r, -r + .5:r])
    disc.putalpha(Image.fromarray((smooth((r - away) / 3) * 255).astype(np.uint8)))
    return disc.resize((128, 128), Image.LANCZOS)


def sea():
    """La matière de la brume, ramenée à un gris moyen : chaque ciel lui donne sa couleur."""
    grey = cv2.cvtColor(cv2.imread(str(NIGHT / 'peaks.webp'))[690:936, 40:1632], cv2.COLOR_BGR2GRAY).astype(float)
    grey = np.clip(128 + (grey - cv2.GaussianBlur(grey, (0, 0), 160)) * 2, 0, 255).astype(np.uint8)
    # Le miroir raccorde la matière à elle-même dans les deux sens.
    return Image.fromarray(np.vstack([grey, grey[::-1]])).resize((1194, 369), Image.LANCZOS)


def mass(sprite):
    """Centre et rayon du disque de même surface que la roche bien visible."""
    ys, xs = np.where(np.array(sprite.getchannel('A')) > 115)
    return float(xs.mean()), float(ys.mean()), (len(xs) / np.pi) ** .5


windows = []
sprites = {name: cut(name) for name in PEAKS}
sprites['cloud'] = cloud('peaks', (14, 0, 764, 290), 112)
sprites['wisp'] = cloud('lake', (1070, 0, 1672, 158), 140)
sprites['moon'] = moon()
sheet, atlas, x, y, row = Image.new('RGBA', (SHEET_WIDTH, 4000)), {}, 0, 0, 0
for name, sprite in sorted(sprites.items(), key=lambda item: -item[1].height):
    if x + sprite.width > SHEET_WIDTH:
        x, y, row = 0, y + row + 2, 0
    sheet.paste(sprite, (x, y))
    atlas[name] = [x, y, *sprite.size] + ([round(v, 1) for v in mass(sprite)] if name in PEAKS else [])
    x, row = x + sprite.width + 2, max(row, sprite.height)
OUT.mkdir(exist_ok=True)
sheet.crop((0, 0, SHEET_WIDTH, y + row)).save(OUT / 'paysages.webp', 'WEBP', quality=80, method=6)
sea().save(OUT / 'brume.webp', 'WEBP', quality=60, method=6)
lines = '\n'.join(f'    {name}: {values},' for name, values in atlas.items() if name in PEAKS)
ATLAS.write_text(f"""// Généré par scripts/dragon-paysages.py : cadre dans la planche (x, y, largeur, hauteur), puis centre et rayon de la roche.
export const PEAKS = {{
{lines}
}} as const;
export const PAGODA_WINDOWS = {windows} as const;
export const SHEET = [{SHEET_WIDTH}, {y + row}] as const;
export const MOON = {atlas['moon']} as const;
export const CLOUDS = [{atlas['cloud']}, {atlas['wisp']}] as const;
""")
