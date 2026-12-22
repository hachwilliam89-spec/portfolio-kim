import { dryStroke, polygon, seeded, type Point } from '@/lib/ink/ink-brush';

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
export type Part = { d: string; tone: 'stone' | 'stone-shade' | 'iron' | 'iron-light' | 'ink' | 'dry' | 'vermillion' | 'paper' | 'bronze' | 'patina' | 'moss' | 'glow'; outline?: boolean };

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
    // La lumière traverse le treillis et accroche les arêtes du toit.
    parts.push({ tone: 'patina', d: 'M-25 -73Q-4 -65 25 -73L20 -68Q0 -62 -22 -68ZM-16 -40H16L12 -36H-12ZM-5 -37H0V-10H-6Z' });
    parts.push({ tone: 'paper', d: 'M-22 -76L0 -84L14 -80Q-4 -81 -22 -76M-16 -45H12L-16 -43M-17 -9H15L-17 -7Z' });
    parts.push({ tone: 'iron', d: 'M-7 -65H7V-63H-7ZM-7 -58H7V-57H-7ZM-.7 -64H.7V-49H-.7ZM-7 -51H7V-49H-7Z' });
    parts.push({ tone: 'bronze', d: 'M-5 -85L0 -87L5 -85L0 -83ZM-4 -25L0 -31L4 -25L0 -20Z' });
    parts.push({ tone: 'moss', d: blob(-11,-9,6,2)+blob(-17,-10,3,2)+blob(13,-78,5,1.7) });
    // Tuiles et clochettes suspendues sous les deux pointes.
    parts.push({ tone: 'iron', d: 'M-28 -79Q-15 -68 0 -73Q16 -69 28 -79L24 -71Q1 -64 -24 -71ZM-22 -72H-21V-64H-22ZM21 -72H22V-64H21Z' });
    parts.push({ tone: 'bronze', d: 'M-25 -62Q-22 -71 -18 -62L-22 -60ZM18 -62Q22 -71 25 -62L22 -60ZM-17 -41Q0 -38 17 -41L14 -38H-14Z' });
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
    // Bavoir brodé, petites joues et plis de la robe.
    parts.push({ tone: 'patina', d: 'M-12 -57Q-7 -44 9 -49Q-9 -39 -12 -57M-15 -35Q-12 -15 12 -5L-18 -4ZM-10 -31Q-3 -18 15 -14L8 -14Z' });
    parts.push({ tone: 'bronze', d: blob(0,-63,1.6,1.6) + blob(0,-31,2.4,2.4) });
    parts.push({ tone: 'paper', d: 'M-13 -40Q0 -36 13 -40Q0 -33 -13 -40M-9 -31L0 -27L9 -31L0 -25ZM-9 -62Q-7 -70 4 -70Q-5 -68 -9 -62M0 -25L1 -15L-1 -16Z' });
    parts.push({ tone: 'vermillion', d: blob(-8,-54,2.4,1)+blob(8,-54,2.4,1) });
    // Revers au pinceau et chapelet autour des mains jointes.
    parts.push({ tone: 'patina', d: 'M-19 -5Q-16 -23 -6 -27Q-13 -21 -13 -10L-5 -4ZM19 -5Q16 -23 6 -27Q13 -21 13 -10L5 -4Z' });
    parts.push({ tone: 'bronze', d: [-7,-5,-2,1,4,7].map(x => blob(x, -10 - x*x*.12, 1.65, 1.8)).join('') });
    parts.push({ tone: 'vermillion', d: 'M-1 -11L-3 -3L0 -5L2 -3L1 -10ZM12 -39Q23 -47 23 -41L18 -37L23 -30L14 -34Z' });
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
    // Anse en laiton et frise de vagues gravées dans la fonte.
    parts.push({ tone: 'bronze', d: 'M-23 -34C-25 -61 25 -61 23 -34L20 -34C21 -58 -21 -58 -20 -34ZM-29 -26Q0 -24 29 -26Q0 -21 -29 -26M-20 -11Q-14 -20 -7 -12Q-14 -17 -20 -11M-8 -11Q0 -21 8 -11Q0 -17 -8 -11M7 -11Q14 -20 20 -11Q14 -17 7 -11Z' });
    parts.push({ tone: 'paper', d: 'M-20 -30Q-15 -38 -6 -37L-17 -31ZM-13 -45Q-5 -48 8 -46ZM-21 -20Q-19 -12 -14 -9Q-22 -12 -21 -20Z' });
    // Le bec se détache du couvercle, un filet de métal en suit la lèvre.
    parts.push({ tone: 'iron', outline: true, d: 'M-21 -15Q-30 -17 -31 -32L-38 -39Q-26 -41 -23 -34L-16 -26Z' });
    parts.push({ tone: 'bronze', d: 'M-38 -39L-28 -40L-26 -37L-35 -36ZM-31 -34Q-28 -23 -21 -20Q-27 -20 -31 -34M-14 -43Q0 -41 14 -43L12 -41H-12Z' });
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
    // Plans cassés, veinures et touffes de mousse au sommet.
    parts.push({ tone: 'patina', d: 'M-26 -12L-12 -24L-7 -14L5 -11L17 -19L26 -9L21 -4L-22 -3ZM-10 -26L8 -29L2 -22L-7 -18Z' });
    parts.push({ tone: 'paper', d: 'M-23 -21L-10 -29L6 -30L-11 -26ZM-4 -14L12 -22L6 -17ZM12 -23L21 -18L14 -19Z' });
    parts.push({ tone: 'moss', d: blob(-11,-29,9,3)+blob(-19,-26,5,2)+blob(1,-32,7,2)+ 'M-13 -29L-18 -38L-12 -32L-9 -40L-10 -29Z' });
    // Une corde de sanctuaire et deux petits papiers pliés épousent la roche.
    parts.push({ tone: 'patina', d: 'M-28 -21Q-4 -9 27 -21L28 -17Q0 -5 -28 -18Z' });
    parts.push({ tone: 'bronze', d: 'M-28 -23Q-4 -11 27 -23L28 -20Q0 -8 -28 -21Z' });
    parts.push({ tone: 'paper', d: 'M-15 -17L-10 -16L-13 -12L-9 -12L-14 -6L-14 -10H-17ZM11 -17L16 -18L14 -13H17L13 -7V-11H10Z' });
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

/** Le geste part de la croupe, s'épaissit et finit en mèches sèches. */
export function tailShape(seed: number, base: Point, length: number) {
    const rand = seeded(seed);
    const turn = (rand() * 12 - 6).toFixed(1);
    const brush = dryStroke(rand, [16, -10], [26, -20], 4, 2);
    return {
        transform: `translate(${base.join(' ')}) rotate(${turn}) scale(${length} ${length === 1 ? 1 : .58})`,
        body: 'M-6 2Q8 1 14 -10L13 -7C18 -20 28 -30 39 -30L36 -28L44 -29Q40 -25 41 -18L39 -20Q39 -11 29 -6L31 -6Q17 5 4 4L6 5Z',
        rings: 'M9 -4L14 -10Q15 -4 23 -2L16 1L12 -1L13 2ZM20 -19L26 -25Q25 -15 34 -11L28 -6L26 -9L27 -6Q21 -9 20 -19M31 -27L39 -30L36 -28L44 -29Q40 -25 41 -18L39 -20L37 -14L32 -18L33 -15Q29 -21 31 -27',
        light: brush.light + 'M12 -5Q16 -15 29 -24L18 -13L22 -14ZM30 -24L38 -28L33 -24Z',
    };
}

/** La même feuille nervurée sur le chapeau et sur la cachette. */
export function transformLeaf(seed: number, top: Point) {
    return {
        transform: `translate(${top.join(' ')}) rotate(${seed % 25 - 12})`,
        shape: 'M-5 0Q-10 -8 -2 -12L-3 -10Q1 -13 11 -14Q8 -11 8 -6L7 -7Q7 1 -5 0Z',
        vein: 'M-8 3Q-4 -5 8 -12Q-2 -4 -6 4ZM-4 -2Q-4 -8 -2 -10L-3 -4L4 -4ZM1 -7L2 -11L2 -8L7 -9Z',
        light: 'M-6 -4Q-5 -11 4 -12Q-3 -10 -6 -4M1 -2L6 -6L5 -3Z',
    };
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
