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
/**
 * Une aile : angle du bras au-dessus de l'horizontale, longueur, largeur, et coude du poignet (la main se rejette
 * vers la queue de `sweep` degrés, comme sur la référence). L'aile lointaine est plus courte et plus étroite :
 * on voit l'oiseau un peu de biais.
 */
export type Wing = { angle: number; length: number; chord: number; sweep: number };
export type WingPose = { wings: [left: Wing, right: Wing]; tilt: number };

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

function wing(random: Random, side: -1 | 1, { angle, length, chord, sweep }: Wing): WetStroke[] {
    const strokes: WetStroke[] = [];
    const shoulder: Point = [side * 2.6, -3.2];
    const dir: Point = [side * Math.cos(rad(angle)), -Math.sin(rad(angle))];
    // Le poignet : le bras file droit, puis la main se rejette vers la queue (rotation horaire à droite, inverse à gauche).
    const wrist = add(shoulder, dir, length * 0.46);
    const turn = rad(sweep) * side;
    const hand: Point = [dir[0] * Math.cos(turn) - dir[1] * Math.sin(turn), dir[0] * Math.sin(turn) + dir[1] * Math.cos(turn)];
    const tip = add(wrist, hand, length * 0.58);
    const control: Point = [2 * wrist[0] - (shoulder[0] + tip[0]) / 2, 2 * wrist[1] - (shoulder[1] + tip[1]) / 2];
    const lead = (t: number) => quad(shoulder, control, tip, t);
    /** Côté du bord de fuite, là où pendent les plumes, suivant la courbe de l'aile. */
    const backAt = (t: number): Point => {
        const a = lead(Math.max(0, t - 0.02)), b = lead(Math.min(1, t + 0.02));
        const [tx, ty] = unit([b[0] - a[0], b[1] - a[1]]);
        return [side * -ty, side * tx];
    };
    const dirAt = (t: number): Point => {
        const a = lead(Math.max(0, t - 0.02)), b = lead(Math.min(1, t + 0.02));
        return unit([b[0] - a[0], b[1] - a[1]]);
    };

    // Lavis de l'aile : une nappe grise sous les plumes, plus profonde près du corps, qui s'efface vers la pointe.
    const wash: Point[] = [];
    for (let i = 0; i <= 14; i++) wash.push(lead(i / 14 * 0.97));
    for (let i = 14; i >= 0; i--) {
        const t = i / 14 * 0.97;
        const p = add(lead(t), backAt(t), chord * (0.72 - 0.5 * t) * (0.85 + random() * 0.25));
        wash.push(add(p, dirAt(t), chord * 0.18 * t));
    }
    strokes.push({ d: polygon(wash), o: 0.34 });
    // Près de l'épaule, l'encre a coulé : une tache plus dense, aux bords arrondis.
    const root: Point[] = [];
    for (let i = 0; i <= 10; i++) root.push(lead(i / 10 * 0.36));
    for (let i = 10; i >= 0; i--) {
        const t = i / 10;
        root.push(add(lead(t * 0.36), backAt(t * 0.36), chord * 0.62 * Math.sin(Math.PI * (0.25 + 0.75 * (1 - t)) / 1.0) * (0.9 + random() * 0.15)));
    }
    strokes.push({ d: polygon(root), o: 0.55 });

    // Plumes : des touches qui partent du bord d'attaque et filent en biais vers l'arrière et la pointe.
    const count = 15;
    for (let k = 0; k < count; k++) {
        const t = 0.04 + 0.92 * (k + random() * 0.7) / count;
        const base = add(lead(t), backAt(t), 1.2);
        const slant = unit(add(backAt(t), dirAt(t), 0.25 + 0.75 * t));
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
        const fan = rad(8 + f * 13 + random() * 6) * side;
        const end = dirAt(0.95);
        const d: Point = [end[0] * Math.cos(fan) - end[1] * Math.sin(fan), end[0] * Math.sin(fan) + end[1] * Math.cos(fan)];
        strokes.push({ d: dab(from, add(from, d, length * (0.2 + random() * 0.08)), 2.2 - f * 0.25, 0.15, 0.03 * side), o: 0.42 - f * 0.05 });
    }

    // Le bord d'attaque : un trait franc, épais à l'épaule, qui file jusqu'à la pointe.
    const left: Point[] = [];
    const right: Point[] = [];
    for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const p = lead(t);
        const w = (5.4 * (1 - t) + 0.5) * (0.92 + random() * 0.16);
        left.push(add(p, backAt(t), w * 0.85));
        right.push(add(p, backAt(t), -w * 0.15));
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

/** Les touches d'une pose, corps droit ; la pente du corps (pose.tilt) s'applique à l'affichage. */
export function paintWetBird(seed: number, pose: WingPose): WetStroke[] {
    const random = seeded(seed);
    return [...wing(random, -1, pose.wings[0]), ...wing(random, 1, pose.wings[1]), ...body(random)];
}

const w = (angle: number, length: number, chord: number, sweep: number): Wing => ({ angle, length, chord, sweep });

/**
 * Temps du battement, d'après les attitudes de la référence : ailes relevées en V, mains rejetées en arrière ;
 * remontée à mi-course ; plané, poignets cassés, pointes qui traînent ; battement bas, ailes rabattues
 * et repliées sous le corps. L'aile droite est l'aile lointaine (plus courte, plus étroite).
 */
export const WET_FLAP: WingPose[] = [
    { wings: [w(70, 42, 14, 26), w(58, 33, 11, 34)], tilt: -6 },
    { wings: [w(36, 45, 19, 20), w(26, 37, 15, 28)], tilt: -4 },
    { wings: [w(8, 47, 21, 30), w(-4, 38, 16, 36)], tilt: -8 },
    { wings: [w(-50, 40, 17, 4), w(-64, 33, 13, 0)], tilt: -14 },
];

/** Piqué : ailes à demi fermées, plaquées vers l'arrière (pour un oiseau du ciel). */
export const WET_DIVE: WingPose = { wings: [w(64, 36, 11, 40), w(52, 30, 9, 46)], tilt: 14 };

/** Repère d'affichage d'un oiseau (corps en 0, 0), assez large pour toutes les poses. */
export const WET_VIEW = [-62, -52, 124, 104] as const;

/** Balisage SVG d'une pose, à insérer dans un <svg> qui porte le filtre « wet-bird ». */
export const wetMarkup = (strokes: WetStroke[], tilt = 0) =>
    `<g transform="rotate(${tilt})">${strokes.map(({ d, o }) => `<path d="${d}" fill-opacity="${o.toFixed(2)}"/>`).join('')}</g>`;

/** Filtre : bord qui a bu le papier, un rien flou, comme l'encre sur papier mouillé. */
export const WET_FILTER = (id: string) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%">`
    + '<feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="2" seed="3" result="n"/>'
    + '<feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" result="m"/><feGaussianBlur in="m" stdDeviation=".45"/></filter>';
