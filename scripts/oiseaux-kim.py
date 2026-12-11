"""
Oiseaux à l'encre de Kim (images générées par Kim) : détourage pour le ciel de l'accueil.

- L'encre devient un canal alpha (papier blanc = transparent), en noir pur : le site recolore l'oiseau avec
  `currentColor` (masque CSS / SVG), donc il passe du noir le jour au clair la nuit.

Usage : python3 scripts/oiseaux-kim.py oiseau1.jpg oiseau2.jpg oiseau3.jpg public/birds
"""
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

PAPER, INK = 238, 40


def ink_alpha(img):
    grey = img.convert('L')
    # Courbe : papier (et son grain) -> 0, encre la plus noire -> 255, le lavis garde ses gris.
    return grey.point(lambda v: 0 if v >= PAPER else 255 if v <= INK else int(255 * ((PAPER - v) / (PAPER - INK)) ** 0.85))


def clean_frame(alpha, margin):
    """Efface le bord (cadre et ombre d'impression autour de l'image)."""
    w, h = alpha.size
    mask = Image.new('L', alpha.size, 0)
    ImageDraw.Draw(mask).rectangle([margin, margin, w - margin, h - margin], fill=255)
    return ImageChops.multiply(alpha, mask)


def crop_box(alpha, pad=12):
    box = alpha.point(lambda v: 255 if v > 18 else 0).getbbox()
    w, h = alpha.size
    return (max(0, box[0] - pad), max(0, box[1] - pad), min(w, box[2] + pad), min(h, box[3] + pad))


def layer(alpha):
    out = Image.new('RGBA', alpha.size, (0, 0, 0, 0))
    out.putalpha(alpha)
    return out


def polygon_mask(size, points, feather=4):
    mask = Image.new('L', size, 0)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    return mask.filter(ImageFilter.GaussianBlur(feather))


def save(img, path, width):
    ratio = width / img.width
    img.resize((width, round(img.height * ratio)), Image.LANCZOS).save(path, 'WEBP', quality=88, method=6)
    print(path, img.size, '->', width)


def main(o1, o2, o3, out):
    # --- Oiseaux entiers pour le ciel.
    for name, src, margin in (('ciel-plane', o3, 60), ('ciel-ailes-hautes', o1, 70), ('ciel-pique', o2, 30)):
        a = clean_frame(ink_alpha(Image.open(src)), margin)
        save(layer(a).crop(crop_box(a)), f'{out}/{name}.webp', 300)


if __name__ == '__main__':
    main(*sys.argv[1:5])
