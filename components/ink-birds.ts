/**
 * Trois oiseaux peints d'un geste rapide, dans le viewBox du calque du ciel (soleil / lune en 1180, 230).
 * Chaque oiseau = deux coups de pinceau partis du corps : une aile appuyée (large, qui s'épuise en poils secs)
 * et une aile qui file et finit en pointe. Le plus proche est dense ; les deux autres, plus petits et plus pâles,
 * s'éloignent vers l'astre. Déterministe (même tracé au serveur et au client).
 */
import { polygon, seeded, type Point } from './ink-brush';

type Random = () => number;
export type Bird = { ink: string[]; dry: string[]; opacity: number };

const rad = (degrees: number) => degrees * Math.PI / 180;

/** Point d'une cubique de Bézier. */
const cubic = (p: Point[], t: number): Point => {
    const u = 1 - t;
    const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]];
};

/** Bande le long de la courbe, de largeur width(t), entre from et to ; décalée de shift (fraction de la largeur). */
function band(p: Point[], width: (t: number) => number, from = 0, to = 1, shift = 0, steps = 22) {
    const left: Point[] = [];
    const right: Point[] = [];
    for (let i = 0; i <= steps; i++) {
        const t = from + (to - from) * i / steps;
        const [x, y] = cubic(p, t);
        const [x2, y2] = cubic(p, Math.min(1, t + 0.01));
        const [x1, y1] = cubic(p, Math.max(0, t - 0.01));
        const length = Math.hypot(x2 - x1, y2 - y1) || 1;
        const nx = -(y2 - y1) / length, ny = (x2 - x1) / length;
        const w = width(t);
        const centre = shift * w;
        left.push([x + nx * (centre + w / 2), y + ny * (centre + w / 2)]);
        right.push([x + nx * (centre - w / 2), y + ny * (centre - w / 2)]);
    }
    return polygon([...left, ...right.reverse()]);
}

type Wing = { side: -1 | 1; span: number; lift: number; droop: number; pressed: boolean; weight: number };

/** Une aile : le pinceau part du corps, monte, puis l'extrémité retombe (silhouette en arc de mouette). */
function wing(random: Random, body: Point, tilt: number, { side, span, lift, droop, pressed, weight }: Wing) {
    const cos = Math.cos(rad(tilt)), sin = Math.sin(rad(tilt));
    const place = ([x, y]: Point): Point => [body[0] + x * cos - y * sin, body[1] + x * sin + y * cos];
    const jitter = () => (random() - 0.5) * span * 0.06;
    const path = ([
        [0, 0],
        [side * span * 0.22 + jitter(), -span * lift * 0.62 + jitter()],
        [side * span * 0.6 + jitter(), -span * lift * 0.68 + jitter()],
        [side * span, -span * lift * 0.2 + span * droop],
    ] as Point[]).map(place);

    const ink: string[] = [];
    const dry: string[] = [];
    if (pressed) {
        // Appui franc près du corps, ventre plein, puis le pinceau se vide : trois poils qui se séparent.
        const w = (t: number) => weight * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * t)), 0.55) * (1 - 0.45 * t) + weight * 0.08;
        const split = 0.66 + random() * 0.08;
        // Le corps du trait s'amincit sur la fin au lieu d'être coupé net.
        const body = (t: number) => w(t) * (t < split - 0.06 ? 1 : Math.max(0.18, 1 - 0.82 * (t - split + 0.06) / 0.14));
        ink.push(band(path, body, 0, split + 0.08, 0, 28));
        const bristles = [-0.34, 0, 0.34];
        bristles.forEach((offset, index) => {
            const end = split + (1 - split) * (0.6 + random() * 0.4);
            const gapAt = split + (end - split) * (0.3 + random() * 0.4);
            const thin = (t: number) => w(t) * 0.24 * (1 - 0.7 * Math.max(0, t - split) / (1 - split)) + 0.12;
            (index === 1 ? ink : dry).push(band(path, thin, split - 0.06, gapAt, offset, 10));
            dry.push(band(path, thin, gapAt + 0.03, end, offset * 1.15, 8));
        });
    } else {
        // Le geste file : départ un peu chargé, puis la pointe s'affine jusqu'à rien.
        const w = (t: number) => weight * 0.72 * Math.min(1, 0.35 + t * 5) * Math.pow(1 - t, 1.35) + 0.15;
        ink.push(band(path, w));
    }
    return { ink, dry };
}

type Spec = { body: Point; span: number; tilt: number; lift: [number, number]; droop: [number, number];
    pressed: -1 | 1; weight: number; opacity: number; seed: number };

/**
 * Le proche, à gauche, ailes grandes ouvertes et penché vers le haut ; le moyen, ailes à demi relevées ;
 * le lointain, tout près de l'astre, ailes hautes, presque un signe.
 */
const SPECS: Spec[] = [
    { body: [1070, 356], span: 40, tilt: -7, lift: [0.72, 0.58], droop: [0.16, 0.1], pressed: -1, weight: 7.2, opacity: 0.86, seed: 70211 },
    { body: [1090, 296], span: 24, tilt: 9, lift: [0.5, 0.78], droop: [0.06, 0.2], pressed: 1, weight: 4.6, opacity: 0.5, seed: 70212 },
    { body: [1098, 244], span: 15, tilt: -14, lift: [1, 0.9], droop: [0.22, 0.12], pressed: -1, weight: 3.2, opacity: 0.36, seed: 70213 },
];

export function paintBirds(): Bird[] {
    return SPECS.map(spec => {
        const random = seeded(spec.seed);
        const parts = ([-1, 1] as const).map((side, index) => wing(random, spec.body, spec.tilt, {
            side,
            span: spec.span * (side === spec.pressed ? 1 : 1.08),
            lift: spec.lift[index],
            droop: spec.droop[index],
            pressed: side === spec.pressed,
            weight: spec.weight * (side === spec.pressed ? 1 : 0.8),
        }));
        // Le corps : une petite touche où les deux ailes se rejoignent.
        const [x, y] = spec.body;
        const r = spec.weight * 0.42;
        const body = polygon(Array.from({ length: 10 }, (_, i) => {
            const a = i / 10 * Math.PI * 2;
            return [x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 0.8 + r * 0.25] as Point;
        }));
        return {
            // Un tracé par touche : des contours qui se chevauchent dans un seul chemin se trouent.
            ink: [body, ...parts.flatMap(part => part.ink)],
            dry: parts.flatMap(part => part.dry),
            opacity: spec.opacity,
        };
    });
}

export const BIRDS = paintBirds();
