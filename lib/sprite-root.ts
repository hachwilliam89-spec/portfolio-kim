/**
 * Sprites de Pip et de Batman : sur téléphone (moins de 768 px de large), ils s'affichent en ~50 px,
 * donc on sert la copie demi-taille de public/pip-ink/m (scripts/pip-mobile.py), 3 fois plus légère.
 * Le choix est fait une fois, côté client : à appeler seulement après l'hydratation (effets, rendus
 * qui n'existent pas côté serveur), sinon l'adresse du serveur et celle du client diffèrent.
 */
let phone: boolean | undefined;

export function phoneSprites() {
    if (typeof window === 'undefined') return false;
    if (phone === undefined) phone = window.matchMedia('(max-width: 767px)').matches;
    return phone;
}

export function spriteRoot() {
    return phoneSprites() ? '/pip-ink/m' : '/pip-ink';
}

/** Mode « économie de données » du navigateur : pas de préchargement des images d'avance. */
export function saveData() {
    if (typeof navigator === 'undefined') return false;
    return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
}
