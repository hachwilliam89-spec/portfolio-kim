"""Traduit un sprite de Pip (dessin vectoriel lisse) en encre et lavis, de façon déterministe."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

def noise(shape, scale, seed):
    rng = np.random.default_rng(seed)
    small = rng.random((shape[0] // scale + 2, shape[1] // scale + 2))
    return nd.zoom(small, scale, order=3)[:shape[0], :shape[1]]

def streaks(shape, seed, angle=70):
    """Texture de pinceau sec : des stries fines dans une direction."""
    rng = np.random.default_rng(seed)
    base = rng.random(shape)
    s = nd.gaussian_filter(base, sigma=(6, 0.6))
    s = nd.rotate(s, angle, reshape=False, mode='reflect')
    return (s - s.min()) / (s.max() - s.min() + 1e-6)

def ink(path, out, scale=3, seed=7):
    im = Image.open(path).convert('RGBA')
    im = im.resize((im.width * scale, im.height * scale), Image.LANCZOS)
    a = np.asarray(im).astype(float) / 255
    rgb, alpha = a[..., :3], a[..., 3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = 0.3 * r + 0.59 * g + 0.11 * b
    mx, mn = rgb.max(-1), rgb.min(-1)
    sat = (mx - mn) / (mx + 1e-6)
    shape = alpha.shape
    solid = alpha > 0.5

    # Zones : encre (noir/bleu nuit), bleu vif (écran, iris), rose (joues, bouche), blanc (fourrure).
    dark = solid & (lum < 0.32)
    blue = solid & (b > r + 0.18) & (sat > 0.35) & ~dark
    pink = solid & (r > g + 0.12) & (r > b) & (b > g - 0.02) & (sat > 0.18) & ~dark
    white = solid & ~dark & ~blue & ~pink

    # Bords : on déplace les masques avec du bruit pour casser la netteté vectorielle.
    dx = (noise(shape, 14, seed) - 0.5) * 0.9 * scale
    dy = (noise(shape, 14, seed + 1) - 0.5) * 0.9 * scale
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    warp = lambda m: nd.map_coordinates(m.astype(float), [yy + dy, xx + dx], order=1) 
    alpha_w = warp(alpha)
    dark_w, blue_w, pink_w = warp(dark), warp(blue), warp(pink)

    paper = np.array([0.985, 0.972, 0.945])
    # Les autres couleurs (fourrure blanche, pelage tigré du chat, nourriture, étoiles…) deviennent un lavis :
    # la teinte d'origine, adoucie, un peu désaturée et tirée vers le papier.
    soft = np.dstack([nd.gaussian_filter(rgb[..., c], 0.8 * scale) for c in range(3)])
    grey = soft.mean(-1, keepdims=True)
    tint = soft * 0.82 + grey * 0.18
    tint = tint * 0.8 + paper * 0.2
    tint = np.dstack([warp(tint[..., c]) for c in range(3)])
    out_rgb = np.where(warp(white)[..., None] > 0.5, tint, np.ones(shape + (3,)) * paper)
    # Fourrure : papier, avec un lavis gris qui s'assombrit vers les bords (l'eau sèche sur le bord).
    inside = nd.distance_transform_edt(alpha_w > 0.5)
    rim = np.clip(1 - inside / (7 * scale), 0, 1) ** 1.6
    granul = nd.gaussian_filter(np.random.default_rng(seed + 2).random(shape), 1.2); granul = (granul - granul.min()) / (granul.max() - granul.min())
    wash = np.clip(0.10 * rim + 0.03 * (granul - 0.5) + 0.02, 0, 1)
    ink_col = np.array([0.11, 0.10, 0.10])
    out_rgb = out_rgb * (1 - wash[..., None]) + ink_col * wash[..., None]

    # Encre : noir profond, nuancé ; pinceau sec (stries claires) par endroits, plus dense au bord.
    st = streaks(shape, seed + 3)
    edge_dist = nd.distance_transform_edt(dark_w > 0.5)
    dry = np.clip((st - 0.62) * 3, 0, 1) * np.clip(edge_dist / (4 * scale), 0, 1)
    tone = 0.92 - 0.28 * dry + 0.06 * (granul - 0.5)
    k = np.clip(dark_w, 0, 1) * np.clip(tone, 0, 1)
    out_rgb = out_rgb * (1 - k[..., None]) + ink_col * k[..., None]

    # Bleu : l'ordinateur est le MacBook Air bleu ciel de Kim. On garde un vrai bleu clair un peu métallique,
    # posé en lavis, et on conserve le modelé d'origine (reflets, bord plus sombre). Les petites zones bleues
    # (les iris) passent en indigo profond.
    labels, count = nd.label(blue)
    sizes = nd.sum(blue, labels, range(1, count + 1))
    big = np.isin(labels, 1 + np.flatnonzero(sizes > 0.02 * solid.sum()))
    laptop = warp(big)
    iris = np.clip(blue_w - laptop, 0, 1)
    sky = np.array([0.60, 0.74, 0.86])
    shade = np.clip((lum - lum[big].mean()) * 1.1 if big.any() else 0, -0.25, 0.25)
    shade = warp(shade if np.ndim(shade) else np.zeros(shape))
    metal = np.clip(sky[None, None, :] * (1 + shade[..., None]) + 0.05 * (granul[..., None] - 0.5), 0, 1)
    lw = np.clip(laptop, 0, 1) * (0.88 + 0.1 * granul)
    out_rgb = out_rgb * (1 - lw[..., None]) + metal * lw[..., None]
    indigo = np.array([0.22, 0.27, 0.45])
    iw = iris * 0.9
    out_rgb = out_rgb * (1 - iw[..., None]) + indigo * iw[..., None]
    # Rose → lavis rose du prunier.
    rose = np.array([0.96, 0.59, 0.61])
    pw = np.clip(pink_w, 0, 1) * 0.8
    out_rgb = out_rgb * (1 - pw[..., None]) + rose * pw[..., None]
    # Reflets blancs d'origine (yeux, écran) : on garde les pixels très clairs à l'intérieur de l'encre.
    glint = solid & (lum > 0.9) & nd.binary_dilation(dark, iterations=2 * scale)
    out_rgb[glint] = paper

    # Contour : un trait de pinceau d'épaisseur variable, plus lourd en bas, interrompu par endroits.
    outer = (alpha_w > 0.5) & ~nd.binary_erosion(alpha_w > 0.5, iterations=int(1.0 * scale))
    weight = np.clip(0.55 + 0.6 * (yy / shape[0]) + 0.5 * (noise(shape, 14, seed + 4) - 0.5), 0, 1)
    breaks = noise(shape, 10, seed + 5) > 0.22
    line = outer & (weight > 0.45) & breaks
    out_rgb[line] = out_rgb[line] * 0.15 + ink_col * 0.85

    out_rgba = np.dstack([out_rgb, np.clip(alpha_w, 0, 1)])
    res = Image.fromarray((out_rgba * 255).astype(np.uint8), 'RGBA')
    res = res.resize((res.width // scale, res.height // scale), Image.LANCZOS)
    res.save(out)

if __name__ == '__main__':
    ink(sys.argv[1], sys.argv[2])
