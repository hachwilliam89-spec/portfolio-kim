"""
Panda roux de Kim : les 4 planches de 6 poses générées par Kim (repos, gestes, sommeil, marche) deviennent des
bandes de sprites pour le prunier du contact (features/landscape/red-panda/RedPanda.tsx).

Pour chaque pose : l'encre devient un canal alpha (trait noir, recoloré en `currentColor` par le site) ; la
silhouette pleine (fond) est ce que le bord de la case n'atteint pas une fois le trait épaissi, puis rétrécie,
pour peindre le papier sous le trait (la branche ne se voit pas au travers du corps).

Recalage : toutes les poses posent les pattes sur la même ligne. Le sol d'une pose est le bas de l'encre, sans
la queue quand elle pend sous la branche (planche repos : on ne regarde que la partie avant du corps). Le
repère horizontal est le bout de la patte avant (encre épaisse la plus à droite près du sol), placé au même
point du cadre pour toutes les poses : le panda ne glisse pas d'une pose à l'autre.

Sortie : public/panda-roux/<planche>.webp et <planche>-fond.webp (6 cases côte à côte), cadre FRAME.
Usage : python3 scripts/panda-roux-planches.py dossier-des-planches public/panda-roux
"""
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

PAPER, INK = 236, 40
CELL = 832
# Cadre commun (pixels des planches) et point où tombe le bout de la patte avant, posé sur le sol.
FRAME = (1100, 940)
ANCHOR = (820, 600)
SCALE = 0.45
# Par planche : où chercher le sol (fraction de la largeur à partir de laquelle on regarde : la queue qui pend
# ou qui drape la branche est à gauche) et comment recaler en x :
#  - 'patte' : bout de la patte avant de chaque pose ;
#  - 'case' : même décalage pour toutes les cases (celui de la pose 1) ; poses dessinées au même endroit (repos,
#    où le nez qui renifle tromperait la patte ; marche, où les pattes bougent) ;
#  - 'croupe' : le bord gauche (croupe, queue) reste en place, comme un panda qui se couche sur place.
PLANCHES = {'repos': (0.6, 'case'), 'gestes': (0, 'patte'), 'sommeil': (0.5, 'croupe'), 'marche': (0, 'case')}
# Le panda n'a pas la même taille d'une planche à l'autre (repos le dessine plus petit) : mise à l'échelle de
# chaque planche pour que la tête et le corps gardent la même taille.
LIE_BACK = 110
SIZE = {'repos': 1.0, 'gestes': 0.76, 'sommeil': 0.76, 'marche': 0.76}


def ink_alpha(grey):
    return grey.point(lambda v: 0 if v >= PAPER else 255 if v <= INK else int(255 * ((PAPER - v) / (PAPER - INK)) ** 0.8))


def bbox_rows_cols(mask):
    """Lignes et colonnes contenant de l'encre (mask binaire 0/255)."""
    w, h = mask.size
    data = mask.load()
    return w, h, data


def anchor_of(alpha, ground_from):
    """(x de la patte avant, y du sol) d'une pose, dans le repère de sa case."""
    solid = alpha.point(lambda v: 255 if v > 140 else 0)
    box = solid.getbbox()
    left, top, right, bottom = box
    w, h, data = bbox_rows_cols(solid)
    x_from = left + int((right - left) * ground_from)
    ground = 0
    for y in range(bottom - 1, top, -1):
        if any(data[x, y] for x in range(x_from, right)):
            ground = y
            break
    toe = x_from
    for y in range(max(top, ground - 45), ground + 1):
        for x in range(right - 1, x_from, -1):
            if data[x, y]:
                toe = max(toe, x)
                break
    return toe, ground, left


def closing(mask, passes, factor):
    """Fermeture : dilatation puis érosion d'autant (passes de 9 px), calculée à 1/factor de la taille, avec
    une large marge vide (sinon le bord de l'image retient la dilatation et laisse des barres)."""
    pad = 240
    w0, h0 = mask.size
    framed = Image.new('L', (w0 + 2 * pad, h0 + 2 * pad), 0)
    framed.paste(mask, (pad, pad))
    mask = framed
    w, h = mask.size
    small = mask.resize((w // factor, h // factor), Image.BILINEAR).point(lambda v: 255 if v > 40 else 0)
    for _ in range(passes):
        small = small.filter(ImageFilter.MaxFilter(9))
    for _ in range(passes):
        small = small.filter(ImageFilter.MinFilter(9))
    return small.resize((w, h), Image.BILINEAR).point(lambda v: 255 if v > 128 else 0).crop((pad, pad, pad + w0, pad + h0))


def fill_holes(mask):
    w, h = mask.size
    padded = Image.new('L', (w + 2, h + 2), 0)
    padded.paste(mask, (1, 1))
    ImageDraw.floodfill(padded, (0, 0), 128)
    return ImageChops.invert(padded.crop((1, 1, w + 1, h + 1)).point(lambda v: 255 if v == 128 else 0))


def silhouette(alpha, ground):
    """Silhouette pleine : au-dessus du sol, une large fermeture referme les contours ouverts (dos, ventre,
    poitrail) ; sous le sol (la queue qui pend, l'espace entre la queue et les pattes), une fermeture étroite,
    pour que la branche reste visible sous le panda. On remplit ensuite ce que le bord n'atteint pas."""
    # Les traits fins (moustaches, poils) sont retirés d'abord : ils fermeraient de fausses poches.
    ink = alpha.point(lambda v: 255 if v > 60 else 0).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    wide = fill_holes(closing(ink, 6, 4))
    narrow = fill_holes(closing(ink, 4, 2))
    w, h = ink.size
    above = Image.new('L', (w, h), 0)
    ImageDraw.Draw(above).rectangle((0, 0, w, ground - 6), fill=255)
    shape = ImageChops.lighter(ImageChops.multiply(wide, above), narrow)
    return shape.filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(3))


def main(src_dir, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    out_frame = (round(FRAME[0] * SCALE), round(FRAME[1] * SCALE))
    for name, (ground_from, mode) in PLANCHES.items():
        grey = Image.open(os.path.join(src_dir, f'{name}.jpg')).convert('L')
        alpha = ink_alpha(grey)
        cell_size = round(CELL * SIZE[name])
        alpha = alpha.resize((cell_size * 3, cell_size * 2), Image.LANCZOS)
        strip = Image.new('L', (out_frame[0] * 6, out_frame[1]), 0)
        fill_strip = Image.new('L', strip.size, 0)
        for index in range(6):
            col, row = index % 3, index // 3
            cell = alpha.crop((col * cell_size, row * cell_size, (col + 1) * cell_size, (row + 1) * cell_size))
            # Une marge pour que le trait épaissi ne touche jamais le bord de la case.
            cell = cell.crop((-60, -60, cell_size + 60, cell_size + 60))
            toe, ground, left = anchor_of(cell, ground_from)
            if index == 0:
                first = (toe, left)
            # Couché ou enroulé, la tête file vers la droite : on recule un peu le panda pour qu'elle reste dans la page.
            x = toe if mode == 'patte' else first[0] if mode == 'case' else first[0] + left - first[1] + (LIE_BACK if index else 0)
            dx, dy = ANCHOR[0] - x, ANCHOR[1] - ground
            framed = Image.new('L', FRAME, 0)
            framed.paste(cell, (dx, dy))
            fill = Image.new('L', FRAME, 0)
            fill.paste(silhouette(cell, ground), (dx, dy))
            strip.paste(framed.resize(out_frame, Image.LANCZOS), (index * out_frame[0], 0))
            fill_strip.paste(fill.resize(out_frame, Image.LANCZOS), (index * out_frame[0], 0))
            print(name, index + 1, 'repère x', x, 'sol', ground)
        for suffix, layer, quality in (('', strip, 88), ('-fond', fill_strip, 70)):
            image = Image.new('RGBA', layer.size, (0, 0, 0, 0))
            image.putalpha(layer)
            path = os.path.join(out_dir, f'{name}{suffix}.webp')
            image.save(path, 'WEBP', quality=quality, method=6)
    print('cadre', out_frame, 'repère', ANCHOR[0] * SCALE, ANCHOR[1] * SCALE)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
