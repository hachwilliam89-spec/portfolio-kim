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
/** beak : direction du bec en degrés (180 = vers la gauche, 90 = vers le haut). */
export type WingPose = { wings: [left: Wing, right: Wing]; tilt: number; beak?: number };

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

    // L'aile est un seul coup de pinceau large, posé à l'épaule et tiré vers la pointe : les poils laissent des
    // traînées dans le sens du geste. Côté bord d'attaque le pinceau est chargé (encre dense, jusqu'à la pointe) ;
    // côté bord de fuite il se vide plus tôt et s'effiloche en poils secs, avec des manques.
    const width = (t: number) => chord * (1.05 - 0.5 * t);
    const at = (t: number, u: number) => add(lead(t), backAt(t), u * width(t));
    // Un lavis pâle d'abord : la nappe mouillée que les poils traversent.
    const wash: Point[] = [];
    for (let i = 0; i <= 16; i++) wash.push(at(i / 16 * 0.96, -0.04));
    for (let i = 16; i >= 0; i--) wash.push(at(i / 16 * 0.85, 0.55 + random() * 0.3));
    strokes.push({ d: polygon(wash), o: 0.16 });
    const bristles = 30;
    for (let k = 0; k < bristles; k++) {
        const u = (k + 0.5) / bristles;
        // Les poils du bord de fuite s'arrêtent plus tôt : l'aile s'effile vers la pointe, côté bord d'attaque.
        const end = Math.min(1, 1.04 - u * 0.48 + (random() - 0.5) * 0.34);
        const o = 0.72 - u * 0.42 + (random() - 0.5) * 0.3;
        const grain = 0.8 + random() * 0.9;
        const thick = (t: number) => width(t) / bristles * grain * (1 - 0.5 * t / end);
        // Le pinceau sec se rompt : un ou deux manques sur la fin des poils du bord de fuite.
        const pieces: [number, number][] = [];
        let from = 0;
        while (from < end) {
            // Plus on s'éloigne du bord d'attaque, plus le pinceau sec saute : des manques de longueur variable.
            const run = 0.18 + random() * (0.9 - u * 0.6);
            const to = Math.min(end, from + run);
            pieces.push([from, to]);
            from = to + (u > 0.25 ? 0.02 + random() * 0.07 * u : 0.01);
        }
        for (const [start, to] of pieces) {
            if (to - start < 0.04) continue;
            const left: Point[] = [];
            const right: Point[] = [];
            const steps = 12;
            for (let i = 0; i <= steps; i++) {
                const t = start + (to - start) * i / steps;
                const half = thick(t) / 2 * (i === steps ? 0.25 : 1);
                const centre = at(t, u);
                const n = backAt(t);
                left.push(add(centre, n, half));
                right.push(add(centre, n, -half));
            }
            strokes.push({ d: polygon([...left, ...right.reverse()]), o: Math.max(0.1, start > 0 ? o * 0.8 : o) });
        }
    }
    // Bord de fuite : de courtes plumes en touches douces qui débordent en biais vers l'arrière, pour que l'aile
    // finisse en frange (et non en coupe nette).
    for (let k = 0; k < 14; k++) {
        const t = 0.02 + 0.8 * (k + random()) / 14;
        const base = at(t, 0.5 + random() * 0.3);
        const slant = unit(add(backAt(t), dirAt(t), 0.35 + 0.5 * t));
        const reach = chord * (0.55 - 0.3 * t) * (0.6 + random() * 0.6);
        strokes.push({ d: dab(base, add(base, slant, reach), 3.6 - 1.8 * t, 0.3, (random() - 0.5) * 0.2), o: 0.16 + random() * 0.16 });
    }
    // L'aile rejoint le flanc : un lavis qui comble l'angle entre l'épaule et le corps.
    strokes.push({ d: polygon([at(0, -0.1), at(0.18, 0.2), at(0.14, 0.75), [side * 2.6, 3.5], [side * 1.2, 1]]), o: 0.5 });

    // Le bord d'attaque : l'appui du pinceau, épais à l'épaule, qui file jusqu'à la pointe.
    const left: Point[] = [];
    const right: Point[] = [];
    for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const p = lead(t);
        const w = (4.2 * (1 - t) + 0.4) * (0.92 + random() * 0.16);
        left.push(add(p, backAt(t), w));
        right.push(add(p, backAt(t), -w * 0.1));
    }
    strokes.push({ d: polygon([...left, ...right.reverse()]), o: 0.9 });
    return strokes;
}

/**
 * Corps fuselé (poitrine large, ventre qui s'affine), tête tournée de trois quarts avec un bec pointu,
 * queue en éventail échancré.
 */
function body(random: Random, beak: number): WetStroke[] {
    const jitter = () => 0.92 + random() * 0.16;
    // Demi-largeurs du corps de la gorge (y = -8) à la base de la queue (y = 7).
    const profile: [number, number][] = [[-8, 1.9], [-6, 3.6], [-3, 4.4], [0, 4.1], [3, 3.2], [5.5, 2.2], [7, 1.5]];
    const right = profile.map(([y, half]) => [half * jitter(), y] as Point);
    const left = profile.map(([y, half]) => [-half * jitter(), y] as Point).reverse();
    const torso = polygon([...right, ...left]);

    // Tête : petite, ronde, décalée du côté où elle regarde ; le bec file dans la même direction.
    const look: Point = [Math.cos(rad(beak)), -Math.sin(rad(beak))];
    const centre: Point = [look[0] * 1.2, -10.2];
    const head: Point[] = [];
    for (let i = 0; i < 14; i++) {
        const a = i / 14 * Math.PI * 2;
        head.push([centre[0] + Math.cos(a) * 2.5, centre[1] + Math.sin(a) * 2.3]);
    }
    const side: Point = [-look[1], look[0]];
    const base = add(centre, look, 1.9);
    const bill = polygon([add(base, side, 1), add(add(base, look, 3.2), side, -0.2), add(base, side, -0.85)]);

    // Queue : un éventail court, échancré au milieu.
    const tail = polygon([[-1.6, 5.5], [-3.2, 12.5], [0, 11.6], [3.2, 12.5], [1.6, 5.5]]);
    const halo = polygon(profile.map(([y, half]) => [half * 1.45, y * 1.08] as Point).concat(profile.map(([y, half]) => [-half * 1.45, y * 1.08] as Point).reverse()));
    return [{ d: halo, o: 0.2 }, { d: polygon(head), o: 0.95 }, { d: bill, o: 0.9 }, { d: torso, o: 0.92 }, { d: tail, o: 0.85 }];
}

/** Les touches d'une pose, corps droit ; la pente du corps (pose.tilt) s'applique à l'affichage. */
export function paintWetBird(seed: number, pose: WingPose): WetStroke[] {
    const random = seeded(seed);
    return [...wing(random, -1, pose.wings[0]), ...wing(random, 1, pose.wings[1]), ...body(random, pose.beak ?? 150)];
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
    + '<feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" result="m"/><feGaussianBlur in="m" stdDeviation=".3"/></filter>';
