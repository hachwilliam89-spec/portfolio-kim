"""Sprites demi-taille pour téléphone.

Pip s'affiche en ~52 px de large sur téléphone (Batman en ~48 px) : les planches en 384 px pèsent
4 fois plus que nécessaire même sur un écran 3x. Ce script écrit une copie en 192 px de chaque
sprite WebP de public/pip-ink dans public/pip-ink/m/<dossier>/, même nom de fichier.
Le site choisit ce dossier sous 768 px de large (lib/sprite-root.ts).

    python3 scripts/pip-mobile.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / 'public' / 'pip-ink'
OUT = ROOT / 'm'
# Seules les planches que le site charge : Pip à l'encre (kim-*) et Batman à l'encre.
# Les anciens dossiers (idle, run-left, batman-v2…) ne sont plus utilisés. Nouveau dossier de Pip : le nommer kim-*.
def used(name: str) -> bool:
    return name == 'kim' or name.startswith('kim-') or name == 'batman-encre'

before = after = count = 0
for directory in sorted(p for p in ROOT.iterdir() if p.is_dir() and used(p.name)):
    for source in sorted(directory.rglob('*.webp')):  # Batman : un sous-dossier par pose
        image = Image.open(source)
        image.load()
        target = OUT / source.relative_to(ROOT)
        target.parent.mkdir(parents=True, exist_ok=True)
        small = image.convert('RGBA').resize((image.width // 2, image.height // 2), Image.LANCZOS)
        small.save(target, 'WEBP', quality=86, method=6)
        before += source.stat().st_size
        after += target.stat().st_size
        count += 1

print(f'{count} sprites : {before / 1e6:.1f} Mo -> {after / 1e6:.1f} Mo')
