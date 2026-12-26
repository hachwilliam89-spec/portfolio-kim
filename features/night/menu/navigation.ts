/** Déplacement de la sélection dans un menu, d'après la place des choix à l'écran. Règle pure : la grille du téléphone et la liste de l'ordinateur la partagent. */
export type Way = 'up' | 'down' | 'left' | 'right';
export type Spot = { x: number; y: number; w: number; h: number };

const gap = (a: number, aSize: number, b: number, bSize: number) => Math.max(0, b - (a + aSize), a - (b + bSize));

/** Rang du choix voisin dans cette direction. `wrap` repart de l'autre bout, en haut ou en bas ; sinon, null. */
export function neighbour(spots: Spot[], from: number, way: Way, wrap = false): number | null {
    const here = spots[from];
    if (!here) return null;
    const vertical = way === 'up' || way === 'down';
    const sign = way === 'down' || way === 'right' ? 1 : -1;
    const ahead = (spot: Spot) => sign * (vertical ? spot.y + spot.h / 2 - here.y - here.h / 2 : spot.x + spot.w / 2 - here.x - here.w / 2);
    const aside = (spot: Spot) => vertical ? gap(here.x, here.w, spot.x, spot.w) : gap(here.y, here.h, spot.y, spot.h);
    // Deux choix de la même rangée n'ont pas toujours exactement la même hauteur.
    const apart = (spot: Spot) => ahead(spot) > (vertical ? Math.min(here.h, spot.h) / 2 : 1);
    const nearest = (ranks: number[], cost: (spot: Spot) => number) =>
        ranks.reduce<number | null>((best, i) => best === null || cost(spots[i]) < cost(spots[best]) ? i : best, null);
    const others = spots.map((_, i) => i).filter(i => i !== from);
    // Gauche et droite restent sur la rangée : sinon la sélection saute de ligne sans prévenir.
    const next = nearest(others.filter(i => apart(spots[i]) && (vertical || aside(spots[i]) === 0)), spot => ahead(spot) + aside(spot) * 3);
    if (next !== null || !wrap || !vertical) return next;
    return nearest(others, spot => ahead(spot) + aside(spot) * 0.5);
}
