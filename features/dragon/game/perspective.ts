/**
 * La caméra du vol : elle regarde le pays de haut et un peu de biais. Le lointain, en haut de l'écran, rapetisse et
 * se serre ; le proche grandit. Les règles du jeu restent dans le plan du monde : seule l'image passe par ici.
 */
export type Point = { x: number; y: number };
export type Seen = Point & { depth: number };
/** Recul de la caméra, en hauteurs d'écran, et inclinaison (cosinus et sinus). */
const RECOIL = 1.4;
const COS = .8;
const SIN = .6;

export type Lens = ReturnType<typeof createLens>;

/**
 * `look` : le point du monde au centre de l'écran. `w` et `h` : la vue, en unités du monde à hauteur de `look`.
 * `tilt` va de 1 (de biais) à 0 (à la verticale), pour la spirale de la victoire.
 */
export function createLens(look: Point, w: number, h: number, tilt = 1) {
    const recoil = RECOIL * h;
    const cos = 1 - (1 - COS) * tilt, sin = SIN * tilt;
    /** Au ras de la caméra, un point passerait derrière l'œil : on le retient au bord. */
    const depthAt = (y: number) => recoil / Math.max(recoil * .25, recoil - (y - look.y) * sin);
    const see = (x: number, y: number): Seen => {
        const depth = depthAt(y);
        return { x: w / 2 + (x - look.x) * depth, y: h / 2 + (y - look.y) * cos * depth, depth };
    };
    /** Le point du monde sous un point de la vue. */
    const find = (x: number, y: number): Point => {
        const down = y - h / 2;
        const worldY = look.y + down * recoil / (cos * recoil + down * sin);
        return { x: look.x + (x - w / 2) / depthAt(worldY), y: worldY };
    };
    return {
        w, h, see, find,
        /** Écrasement local d'une forme couchée sur le sol : hauteur d'un cercle vu de biais, pour une largeur de 1. */
        flat: (depth: number) => cos * depth,
        /** Un cap choisi à l'écran, rendu au plan du monde là où se trouve le dragon. */
        heading(angle: number, at: Point) {
            const depth = depthAt(at.y);
            return Math.atan2(Math.sin(angle) / (cos * depth), Math.cos(angle));
        },
    };
}

/** Place le regard sans quitter le pays : `edge` unités restent visibles au-delà de ses bords. */
export function lookWithin(look: Point, w: number, h: number, world: { w: number; h: number }, edge: number): Point {
    const lens = createLens({ x: 0, y: 0 }, w, h);
    const top = -lens.find(0, 0).y, bottom = lens.find(0, h).y;
    const clamp = (value: number, low: number, high: number) => low > high ? (low + high) / 2 : Math.max(low, Math.min(high, value));
    return { x: clamp(look.x, w / 2 - edge, world.w - w / 2 + edge), y: clamp(look.y, top - edge, world.h - bottom + edge) };
}
