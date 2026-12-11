/**
 * Oiseau au pinceau mouillé, dans l'esprit de la référence envoyée par Kim (style seulement, rien n'est repris
 * de l'image) : un corps d'encre dense en goutte (petite tête, queue en éventail), et des ailes larges posées
 * d'un seul geste. Le bord d'attaque est chargé d'encre ; derrière lui, des plumes en touches effilées qui
 * s'éclaircissent vers le bord de fuite et vers la pointe, certaines fendues en poils secs, les rémiges
 * de la pointe écartées comme des doigts. Vu de dessous, tête en haut. Corps en (0, 0), envergure ≈ 2 × 44.
 * Déterministe (même graine, même main).
 */
import { polygon, seeded, type Point } from './ink-brush';

type Random = () => number;
export type WetStroke = { d: string; o: number };
/** Pose d'un temps du battement : angle des ailes au-dessus de l'horizontale (gauche, droite) et longueur. */
export type WingPose = { angle: [number, number]; length: number; chord: number };

const rad = (degrees: number) => degrees * Math.PI / 180;
const add = (a: Point, b: Point, k = 1): Point => [a[0] + b[0] * k, a[1] + b[1] * k];
const quad = (a: Point, c: Point, b: Point, t: number): Point => {
    const u = 1 - t;
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
};
const unit = ([x, y]: Point): Point => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

/** Touche effilée de a vers b, un peu courbée, de largeur start qui s'épuise en pointe. */
function dab(a: Point, b: Point, start: number, end: number, bend: number, steps = 7) {
    const dir = unit([b[0] - a[0], b[1] - a[1]]);
    const n: Point = [-dir[1], dir[0]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const c = add([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n, bend * length);
    const left: Point[] = [];
    const right: Point[] = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const p = quad(a, c, b, t);
        // Le pinceau appuie juste après le départ, puis se vide.
        const w = (start + (end - start) * t) * Math.min(1, 0.55 + t * 3) / 2;
        left.push(add(p, n, w));
        right.push(add(p, n, -w));
    }
    return polygon([...left, ...right.reverse()]);
}

function wing(random: Random, side: -1 | 1, angle: number, length: number, chord: number): WetStroke[] {
    const strokes: WetStroke[] = [];
    const shoulder: Point = [side * 2.6, -3.2];
    const dir: Point = [side * Math.cos(rad(angle)), -Math.sin(rad(angle))];
    // Côté du bord de fuite : là où pendent les plumes.
    const back: Point = [side * -dir[1], side * dir[0]];
    const tip = add(shoulder, dir, length);
    // Le bord d'attaque se bombe un peu vers l'avant.
    const arch = add(add(shoulder, dir, length * 0.45), back, -length * 0.12);
    const lead = (t: number) => quad(shoulder, arch, tip, t);

    // Lavis de l'aile : une nappe grise sous les plumes, plus profonde près du corps, qui s'efface vers la pointe.
    const wash: Point[] = [];
    for (let i = 0; i <= 14; i++) wash.push(lead(i / 14 * 0.97));
    for (let i = 14; i >= 0; i--) {
        const t = i / 14 * 0.97;
        const p = add(lead(t), back, chord * (0.72 - 0.5 * t) * (0.85 + random() * 0.25));
        wash.push(add(p, dir, chord * 0.18 * t));
    }
    strokes.push({ d: polygon(wash), o: 0.34 });
    // Près de l'épaule, l'encre a coulé : une tache plus dense, aux bords arrondis.
    const root: Point[] = [];
    for (let i = 0; i <= 10; i++) root.push(lead(i / 10 * 0.36));
    for (let i = 10; i >= 0; i--) {
        const t = i / 10;
        root.push(add(lead(t * 0.36), back, chord * 0.62 * Math.sin(Math.PI * (0.25 + 0.75 * (1 - t)) / 1.0) * (0.9 + random() * 0.15)));
    }
    strokes.push({ d: polygon(root), o: 0.55 });

    // Plumes : des touches qui partent du bord d'attaque et filent en biais vers l'arrière et la pointe.
    const count = 15;
    for (let k = 0; k < count; k++) {
        const t = 0.04 + 0.92 * (k + random() * 0.7) / count;
        const base = add(lead(t), back, 1.2);
        const slant = unit(add(back, dir, 0.25 + 0.75 * t));
        const reach = chord * (1.02 - 0.42 * t) * (0.7 + random() * 0.45);
        const end = add(base, slant, reach);
        const width = (6.4 - 3.4 * t) * (0.75 + random() * 0.5);
        const o = Math.max(0.14, 0.5 - 0.3 * t - random() * 0.16);
        if (random() < 0.32) {
            // Le pinceau sec se fend : deux poils qui s'écartent.
            const split = add(base, slant, reach * 0.55);
            strokes.push({ d: dab(base, split, width, width * 0.6, (random() - 0.5) * 0.12), o });
            const spread: Point = [-slant[1] * width * 0.5, slant[0] * width * 0.5];
            strokes.push({ d: dab(split, add(end, spread, 1.2), width * 0.32, 0.15, 0.04), o: o * 0.8 });
            strokes.push({ d: dab(split, add(end, spread, -1.4), width * 0.28, 0.15, -0.04), o: o * 0.7 });
        } else {
            strokes.push({ d: dab(base, end, width, 0.25, (random() - 0.5) * 0.16), o });
        }
    }

    // Rémiges de la pointe, écartées comme des doigts.
    for (let f = 0; f < 4; f++) {
        const from = lead(0.86 + f * 0.035);
        const turn = rad(8 + f * 13 + random() * 6) * side;
        const d: Point = [dir[0] * Math.cos(turn) - dir[1] * Math.sin(turn), dir[0] * Math.sin(turn) + dir[1] * Math.cos(turn)];
        strokes.push({ d: dab(from, add(from, d, length * (0.2 + random() * 0.08)), 2.2 - f * 0.25, 0.15, 0.03 * side), o: 0.42 - f * 0.05 });
    }

    // Le bord d'attaque : un trait franc, épais à l'épaule, qui file jusqu'à la pointe.
    const left: Point[] = [];
    const right: Point[] = [];
    for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const p = lead(t);
        const w = (5.4 * (1 - t) + 0.5) * (0.92 + random() * 0.16);
        left.push(add(p, back, w * 0.85));
        right.push(add(p, back, -w * 0.15));
    }
    strokes.push({ d: polygon([...left, ...right.reverse()]), o: 0.95 });
    return strokes;
}

/** Corps en goutte, petite tête, queue en éventail de trois touches. */
function body(random: Random): WetStroke[] {
    const outline: Point[] = [];
    for (let i = 0; i < 18; i++) {
        const a = i / 18 * Math.PI * 2;
        const top = Math.sin(a) < 0;
        const rx = 4.6 * (top ? 0.9 : 1);
        const ry = top ? 8.5 : 7.5;
        outline.push([Math.cos(a) * rx * (0.94 + random() * 0.12), Math.sin(a) * ry]);
    }
    const head: Point[] = [];
    for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        head.push([Math.cos(a) * 3 + 0.3, -9.6 + Math.sin(a) * 3.2]);
    }
    const tail = [-14, 0, 14].map(spread => {
        const a = rad(90 + spread + (random() - 0.5) * 6);
        return { d: dab([0, 4], [Math.cos(a) * 10, 4 + Math.sin(a) * 10], 5, 1.2, (random() - 0.5) * 0.1), o: spread === 0 ? 0.85 : 0.6 };
    });
    return [{ d: polygon(outline), o: 1 }, { d: polygon(head), o: 1 }, ...tail];
}

export function paintWetBird(seed: number, pose: WingPose): WetStroke[] {
    const random = seeded(seed);
    return [
        ...wing(random, -1, pose.angle[0], pose.length, pose.chord),
        ...wing(random, 1, pose.angle[1], pose.length * 1.04, pose.chord),
        ...body(random),
    ];
}

/** Temps du battement : ailes hautes en V, mi-course, à plat (un peu tombantes), rabattues. */
export const WET_FLAP: WingPose[] = [
    { angle: [64, 58], length: 40, chord: 14 },
    { angle: [32, 28], length: 43, chord: 19 },
    { angle: [-4, -8], length: 45, chord: 21 },
    { angle: [-42, -38], length: 38, chord: 17 },
];

/** Repère d'affichage d'un oiseau (corps en 0, 0), assez large pour toutes les poses. */
export const WET_VIEW = [-62, -52, 124, 104] as const;

/** Balisage SVG d'une pose, à insérer dans un <svg> qui porte le filtre « wet-bird ». */
export const wetMarkup = (strokes: WetStroke[]) =>
    strokes.map(({ d, o }) => `<path d="${d}" fill-opacity="${o.toFixed(2)}"/>`).join('');

/** Filtre : bord qui a bu le papier, un rien flou, comme l'encre sur papier mouillé. */
export const WET_FILTER = (id: string) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%">`
    + '<feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="2" seed="3" result="n"/>'
    + '<feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" result="m"/><feGaussianBlur in="m" stdDeviation=".45"/></filter>';
