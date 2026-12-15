import { dryStroke, leaf, polygon, seeded, type Point } from './ink-brush';

/**
 * Cachettes du tanuki (mini-jeu de la page 404) : les objets en lesquels il se métamorphose, peints au pinceau
 * comme le reste du passage. Lanterne de pierre (tōrō), statue jizō au bavoir vermillon, bouilloire de fonte
 * (clin d'œil au conte de la bouilloire Bunbuku chagama), rocher moussu.
 * Et ce qui le trahit : la queue rayée qui dépasse, la feuille posée sur la tête, des yeux qui clignent.
 * Repère local : origine au pied de l'objet, au centre ; y vers le haut négatif ; environ 100 unités de haut.
 * Pas de filtre SVG : le grain vient des contours bousculés et des traits secs (on peut animer les objets).
 */

const random = seeded(40404);
const jitter = (amount: number) => (random() - 0.5) * 2 * amount;

/** Contour bousculé : chaque point bouge un peu, comme un bord de pinceau. */
const rough = (points: Point[], amount = 0.8) => polygon(points.map(([x, y]) => [x + jitter(amount), y + jitter(amount)] as Point));

/** Ellipse au pinceau : le bord ondule doucement (deux harmoniques) et tremble un peu. */
const blob = (cx: number, cy: number, rx: number, ry: number, wobble = 0.06, steps = 40, flatBottom?: number) => {
    const phase = random() * Math.PI * 2;
    const points: Point[] = [];
    for (let index = 0; index < steps; index++) {
        const angle = index / steps * Math.PI * 2;
        const swell = 1 + wobble * Math.sin(angle * 2 + phase) + wobble * 0.5 * Math.sin(angle * 5 + phase * 2);
        const y = cy + Math.sin(angle) * ry * swell;
        points.push([cx + Math.cos(angle) * rx * swell, flatBottom === undefined ? y : Math.min(y, flatBottom)]);
    }
    return rough(points, 0.5);
};

/** Un tracé : la teinte (classe CSS) et s'il a un contour à l'encre. */
export type Part = { d: string; tone: 'stone' | 'stone-shade' | 'iron' | 'iron-light' | 'ink' | 'dry' | 'vermillion' | 'paper' | 'moss' | 'glow'; outline?: boolean };

export type HideoutKind = 'toro' | 'jizo' | 'kettle' | 'rock';

export type Hideout = {
    kind: HideoutKind;
    parts: Part[];
    /** Demi-largeur et hauteur (zone de clic, écartement des cachettes). */
    half: number;
    height: number;
    /** Sommet (où se pose la feuille), yeux, et départ de la queue (côté droit, au pied). */
    top: Point;
    eyes: Point;
    eyeGap: number;
    tail: Point;
};

const lantern = (): Hideout => {
    const parts: Part[] = [];
    // Socle, fût, plateau, chambre du feu, toit aux coins relevés, joyau au sommet.
    parts.push({ d: rough([[-21, 0], [-18, -9], [18, -9], [21, 0]]), tone: 'stone', outline: true });
    parts.push({ d: rough([[-6.5, -9], [-5.5, -38], [5.5, -38], [6.5, -9]]), tone: 'stone', outline: true });
    parts.push({ d: rough([[-17, -38], [-15, -46], [15, -46], [17, -38]]), tone: 'stone', outline: true });
    parts.push({ d: rough([[-12.5, -46], [-12, -68], [12, -68], [12.5, -46]]), tone: 'stone', outline: true });
    parts.push({ d: rough([[-6, -50], [-6, -64], [6, -64], [6, -50]], 0.4), tone: 'glow' });
    const roof: Point[] = [];
    for (let step = 0; step <= 16; step++) {
        const s = step / 16 * 2 - 1;
        roof.push([s * 26, -68 - 6 * Math.pow(Math.abs(s), 3)]);
    }
    roof.push([22, -77], [10, -82], [0, -84], [-10, -82], [-22, -77]);
    parts.push({ d: rough(roof), tone: 'stone', outline: true });
    parts.push({ d: blob(0, -89, 4.2, 4.8, 0.05, 18), tone: 'stone', outline: true });
    // Ombre de lavis sur le côté gauche de chaque pierre, et quelques traits secs (le grain de la pierre).
    parts.push({ d: rough([[-21, 0], [-18, -9], [-11, -9], [-12, 0]], 0.5), tone: 'stone-shade' });
    parts.push({ d: rough([[-12.5, -46], [-12, -68], [-6, -68], [-6, -46]], 0.5), tone: 'stone-shade' });
    parts.push({ d: dryStroke(random, [-4, -12], [-3.5, -36], 3, 1.6).light + dryStroke(random, [-24, -73], [20, -75], 3, 1.6).light, tone: 'dry' });
    return { kind: 'toro', parts, half: 26, height: 94, top: [0, -94], eyes: [0, -57], eyeGap: 4.2, tail: [14, -4] };
};

const jizo = (): Hideout => {
    const parts: Part[] = [];
    // Corps arrondi, tête ronde au crâne lisse, bavoir vermillon noué au cou.
    parts.push({ d: blob(0, -10, 24, 6, 0.08, 24), tone: 'stone-shade' });
    const body: Point[] = [];
    for (let step = 0; step <= 20; step++) {
        const s = step / 20;
        const angle = Math.PI * s;
        body.push([-Math.cos(angle) * (17 + 3 * Math.sin(angle)), -6 - Math.sin(angle) * 44]);
    }
    parts.push({ d: rough([[-19, -2], ...body, [19, -2]]), tone: 'stone', outline: true });
    parts.push({ d: blob(0, -58, 12.5, 13.5, 0.04, 32), tone: 'stone', outline: true });
    parts.push({ d: rough([[-15, -42], [15, -42], [10, -30], [0, -24], [-10, -30]], 0.6), tone: 'vermillion', outline: true });
    // Yeux mi-clos en arcs, petite bouche, mains jointes.
    parts.push({ d: rough([[-7, -58], [-3.5, -56.6], [-0.8, -58], [-3.5, -57.4]], 0.15) + rough([[0.8, -58], [3.5, -56.6], [7, -58], [3.5, -57.4]], 0.15)
        + rough([[-2, -51], [0, -50.2], [2, -51], [0, -50.7]], 0.1), tone: 'ink' });
    parts.push({ d: blob(0, -20, 4, 6, 0.05, 16), tone: 'stone-shade', outline: true });
    parts.push({ d: dryStroke(random, [-12, -8], [-10, -40], 3, 1.6).light + dryStroke(random, [-7, -64], [-3, -70], 2, 1.6).light, tone: 'dry' });
    return { kind: 'jizo', parts, half: 22, height: 72, top: [0, -72], eyes: [0, -59], eyeGap: 4.4, tail: [13, -6] };
};

const kettle = (): Hideout => {
    const parts: Part[] = [];
    // Chaudron de fonte (chagama) : panse ronde, collerette, couvercle et son bouton, deux anneaux aux oreilles.
    parts.push({ d: blob(0, -21, 27, 20, 0.03, 40, -1), tone: 'iron', outline: true });
    parts.push({ d: blob(-9, -27, 11, 9, 0.12, 20), tone: 'iron-light' });
    parts.push({ d: blob(0, -25, 31, 3.6, 0.04, 28), tone: 'iron', outline: true });
    parts.push({ d: rough([[-13, -39], [-12, -44], [12, -44], [13, -39]], 0.4), tone: 'iron', outline: true });
    parts.push({ d: blob(0, -44.5, 14, 3.4, 0.04, 24), tone: 'iron-light', outline: true });
    parts.push({ d: blob(0, -49.5, 3.4, 3.2, 0.05, 14), tone: 'iron', outline: true });
    for (const side of [-1, 1]) {
        const ring: Point[] = [];
        for (let step = 0; step <= 14; step++) {
            const angle = Math.PI * 2 * step / 14;
            ring.push([side * 24 + Math.cos(angle) * 4.2, -34 + Math.sin(angle) * 4.2]);
        }
        const inner = ring.map(([x, y]) => [side * 24 + (x - side * 24) * 0.55, -34 + (y + 34) * 0.55] as Point).reverse();
        parts.push({ d: `${rough(ring, 0.25)}${rough(inner, 0.2)}`, tone: 'ink' });
    }
    // Grain de la fonte : ponctuations sèches sur la panse.
    let dots = '';
    for (let index = 0; index < 26; index++) {
        const angle = random() * Math.PI * 2;
        const radius = Math.sqrt(random());
        dots += blob(Math.cos(angle) * 22 * radius, -21 + Math.sin(angle) * 15 * radius, 0.7 + random(), 0.6 + random() * 0.6, 0.1, 8);
    }
    parts.push({ d: dots, tone: 'dry' });
    return { kind: 'kettle', parts, half: 32, height: 54, top: [0, -53], eyes: [0, -19], eyeGap: 6, tail: [22, -5] };
};

const rock = (): Hideout => {
    const parts: Part[] = [];
    parts.push({ d: blob(0, -15, 30, 19, 0.12, 40, -1), tone: 'stone', outline: true });
    parts.push({ d: blob(-11, -10, 16, 10, 0.18, 22, -1), tone: 'stone-shade' });
    parts.push({ d: dryStroke(random, [-18, -24], [6, -30], 4, 1.8).light + dryStroke(random, [8, -14], [22, -20], 3, 1.8).light, tone: 'dry' });
    let moss = '';
    for (let index = 0; index < 7; index++) moss += blob(-14 + random() * 26, -31 + random() * 5, 1.3 + random() * 1.2, 0.9 + random() * 0.8, 0.1, 9);
    parts.push({ d: moss, tone: 'moss' });
    return { kind: 'rock', parts, half: 31, height: 36, top: [2, -35], eyes: [4, -18], eyeGap: 5.5, tail: [22, -4] };
};

/** Deux variantes de chaque objet : la même lanterne côte à côte paraîtrait recopiée. */
export const HIDEOUTS: Record<HideoutKind, Hideout[]> = {
    toro: [lantern(), lantern()],
    jizo: [jizo(), jizo()],
    kettle: [kettle(), kettle()],
    rock: [rock(), rock()],
};
export const KINDS = Object.keys(HIDEOUTS) as HideoutKind[];

/**
 * La queue rayée du tanuki qui dépasse de derrière l'objet (dessinée avant lui, donc son départ est caché) :
 * une touffe de lavis brun faite de boules qui se chevauchent, des anneaux sombres, le bout noir.
 * length : 1 = toute la queue, 0.4 = juste le bout.
 */
export function tailShape(seed: number, base: Point, length: number) {
    const rand = seeded(seed);
    const reach = 40;
    const centre = (t: number): Point => [base[0] + t * reach, base[1] - Math.pow(t, 1.6) * reach * 0.62];
    let fur = '';
    let rings = '';
    const count = 9;
    for (let index = 0; index < count; index++) {
        const t = 0.08 + index / (count - 1) * 0.92;
        const [x, y] = centre(t);
        const radius = 4.6 + 3.4 * Math.sin(Math.min(t * 1.15, 1) * Math.PI * 0.85);
        const ball = blobAt(rand, x, y, radius * 1.05, radius * 0.95);
        // Du bout vers la base : noir, clair, sombre, clair, sombre…
        if (index === count - 1 || index === count - 3 || index === count - 5) rings += ball;
        else fur += ball;
    }
    const shift = (1 - length) * reach * 0.85;
    return { body: fur, rings, shift };
}

/** Petite boule de poils au bord bousculé (pour la queue). */
function blobAt(rand: () => number, cx: number, cy: number, rx: number, ry: number) {
    const points: Point[] = [];
    const steps = 16;
    for (let index = 0; index < steps; index++) {
        const angle = index / steps * Math.PI * 2;
        const tuft = 1 + (index % 2 ? 0.1 : -0.04) + (rand() - 0.5) * 0.12;
        points.push([cx + Math.cos(angle) * rx * tuft, cy + Math.sin(angle) * ry * tuft]);
    }
    return polygon(points);
}

/** La feuille de la métamorphose, posée de travers sur le sommet. */
export function transformLeaf(seed: number, top: Point) {
    const rand = seeded(seed);
    const shape = leaf(rand, [top[0] - 6, top[1] + 1], -60, 17, 7.5, 0.12);
    return { shape: shape.shape, vein: shape.vein };
}

/** Feuille d'érable momiji tombée sur un leurre : cinq pointes vermillon (fausse piste quand l'indice est la feuille). */
export function momijiLeaf(seed: number, at: Point, size = 7) {
    const rand = seeded(seed);
    const turn = rand() * Math.PI * 2;
    const points: Point[] = [];
    for (let index = 0; index < 10; index++) {
        const angle = turn + index / 10 * Math.PI * 2;
        const radius = (index % 2 ? 0.42 : 1) * size * (0.9 + rand() * 0.2);
        points.push([at[0] + Math.cos(angle) * radius, at[1] + Math.sin(angle) * radius * 0.7]);
    }
    return polygon(points);
}
