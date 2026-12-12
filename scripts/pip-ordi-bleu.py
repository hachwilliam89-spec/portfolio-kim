"""
L'ordinateur de Pip en bleu ciel (le MacBook Air bleu de Kim), sur tous les sprites à l'encre.

Le portable des planches est gris bleuté pâle : ses pixels sont les seuls où le bleu dépasse le rouge (le pelage est
crème, les traits sont neutres). On les pousse vers le bleu dans l'espace Lab, à luminosité égale, d'autant plus que le
pixel était déjà bleuté : les reflets blancs et la pousse de bambou du capot restent clairs, les traits d'encre ne bougent pas.

À lancer une seule fois sur des sprites d'origine (un second passage bleuirait encore).
Usage : python3 scripts/pip-ordi-bleu.py public/pip-ink [force=1]
"""
import sys, glob, os, numpy as np, cv2
from PIL import Image

root = sys.argv[1]
opts = dict(a.split('=', 1) for a in sys.argv[2:])
FORCE = float(opts.get('force', 1))

def blue(path):
    im = np.array(Image.open(path).convert('RGBA'))
    rgb = im[..., :3].astype(np.float32)
    d = rgb[..., 2] - rgb[..., 0]
    lum = rgb.mean(2)
    # bleuté et assez clair : le portable (pas les traits d'encre ni les pupilles)
    w = np.clip((d - 2) / 10, 0, 1) * np.clip((lum - 70) / 50, 0, 1)
    w = cv2.GaussianBlur(w, (0, 0), 0.8) * FORCE
    lab = cv2.cvtColor(im[..., :3], cv2.COLOR_RGB2LAB).astype(np.float32)
    lab[..., 2] -= 24 * w   # b* vers le bleu
    lab[..., 1] -= 5 * w    # a* un peu vers le cyan : bleu ciel plutôt que lavande
    lab[..., 0] -= 6 * w    # un rien plus soutenu pour que la couleur se voie sur le papier
    out = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB)
    im[..., :3] = out
    return Image.fromarray(im, 'RGBA'), float(w.sum())

if __name__ == '__main__':
    for path in sorted(glob.glob(os.path.join(root, 'kim*', '*.webp'))):
        im, amount = blue(path)
        if amount > 50:
            im.save(path, 'WEBP', quality=92, method=6)
            print(path, round(amount))
