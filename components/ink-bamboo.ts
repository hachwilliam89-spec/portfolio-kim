import { leaf, seeded, stalk, twig, type Point } from './ink-brush';

/**
 * Forêt de bambou de l'accueil, peinte « à l'encre » (voir ink-brush.ts), dans le viewBox 0 0 500 900
 * du calque gauche. Quatre plans, comme dans une forêt vue de près : deux tiges noires et nettes devant,
 * des tiges moyennes, puis des tiges de plus en plus pâles et fondues au fond. La profondeur vient du nombre
 * de tiges et de leur valeur d'encre, pas de la taille des feuilles.
 * Chaque tige s'affine en montant, se courbe un peu et a des entre-nœuds inégaux. Les feuilles pendent
 * en éventail, par 3 à 7, au bout de rameaux fins. Les pieds descendent sous le bord du dessin : les tiges
 * peuvent remonter au défilement sans montrer leur base. Rien ne passe sous le nom ni sous les boutons.
 */

type Leaf = { shape: string; vein: string; streaks: string; tone: number };
/** Un éventail : son rameau, ses feuilles et le point d'attache autour duquel il frémit au vent. */
export type BambooSpray = { origin: Point; twig: string; leaves: Leaf[] };
export type BambooPlane = { dense: string; light: string; knots: string; sprays: BambooSpray[] };

type Random = ReturnType<typeof seeded>;
type Twig = ReturnType<typeof twig>;
type Stem = ReturnType<typeof stalk>;
/** Feuilles portées par un rameau : position le long du rameau (0 → 1), direction absolue (degrés), longueur, largeur. */
type Spray = { on: Twig; leaves: [at: number, angle: number, length: number, width: number][] };

const between = (random: Random, low: number, high: number) => low + random() * (high - low);

/** Entre-nœuds inégaux, plus courts au pied, plus longs au milieu de la tige. */
function internodes(random: Random, count: number, base: number) {
    return Array.from({ length: count }, (_, index) => {
        const middle = 1 - Math.abs(index / (count - 1) - 0.45) * 0.5;
        return Math.round(base * middle * between(random, 0.82, 1.18));
    });
}

/**
 * Éventail de feuilles au bout d'un rameau fin qui part d'un nœud et retombe.
 * side : 1 vers la droite, -1 vers la gauche ; rise : montée du rameau (degrés au-dessus de l'horizontale) ;
 * size : longueur moyenne des feuilles. Les feuilles pendent vers l'extérieur, en éventail, de tailles variées.
 */
export function fan(random: Random, from: Point, side: 1 | -1, rise: number, reach: number, count: number, size: number): Spray {
    const angle = side > 0 ? -rise : 180 + rise;
    const on = twig(from, angle, reach, between(random, 1.6, 2.4), side * between(random, 0.12, 0.2));
    const leaves: Spray['leaves'] = [];
    // L'éventail s'ouvre vers le bas et l'extérieur, du presque horizontal au pendant : les feuilles retombent.
    // Les premières s'attachent le long du rameau, les autres se serrent au bout, comme une main ouverte.
    const low = 12;
    const high = 102;
    for (let index = 0; index < count; index++) {
        const spread = low + (high - low) * (count === 1 ? 0.5 : index / (count - 1)) + between(random, -8, 8);
        const direction = side > 0 ? spread : 180 - spread;
        const length = size * between(random, 0.7, 1.15);
        const at = index % 3 === 0 && index < count - 1 ? between(random, 0.45, 0.75) : between(random, 0.88, 1);
        leaves.push([at, direction, length, length * between(random, 0.2, 0.25)]);
    }
    return { on, leaves };
}

/** Un plan de la forêt : ses tiges et ses éventails. `middles[éventail][feuille]` : milieu de chaque feuille. */
export function plane(random: Random, stems: Stem[], sprays: Spray[], crumple = 0.22): BambooPlane & { middles: Point[][] } {
    const drawn: BambooSpray[] = [];
    const middles: Point[][] = [];
    for (const spray of sprays) {
        const leaves: Leaf[] = [];
        const group: Point[] = [];
        for (const [at, angle, length, width] of spray.leaves) {
            // Le vent froisse un peu chaque feuille : courbure plus ou moins forte, dans les deux sens.
            const painted = leaf(random, spray.on.along(at), angle, length, width, (random() - 0.5) * crumple);
            leaves.push({ shape: painted.shape, vein: painted.vein, streaks: painted.streaks, tone: 0.8 + random() * 0.2 });
            group.push(painted.middle);
        }
        drawn.push({ origin: spray.on.along(0), twig: spray.on.shape, leaves });
        middles.push(group);
    }
    return {
        dense: stems.flatMap(stem => stem.strokes.map(stroke => stroke.dense)).join(''),
        light: stems.flatMap(stem => stem.strokes.map(stroke => stroke.light)).join(''),
        knots: stems.flatMap(stem => stem.knots).join(''),
        sprays: drawn,
        middles,
    };
}

const joint = (stem: Stem, index: number) => stem.joints[index].at;

// Fond : quatre tiges fines et pâles, droites, qui sortent du cadre en haut. Pas de feuilles : juste la forêt.
const farRandom = seeded(20261220);
const far = plane(farRandom, [
    stalk(farRandom, [10, 1120], internodes(farRandom, 11, 116), 8, -90.5, 0.05, 0.3, 0.5),
    stalk(farRandom, [122, 1120], internodes(farRandom, 11, 120), 7, -89, -0.12, 0.3, 0.5),
    stalk(farRandom, [232, 1120], internodes(farRandom, 11, 112), 8, -91, 0.1, 0.3, 0.5),
    stalk(farRandom, [318, 1120], internodes(farRandom, 10, 124), 6, -89.5, -0.18, 0.35, 0.5),
], []);

// Derrière : trois tiges grises et le feuillage dilué, large et doux, qui remplit les fonds sans passer sous le texte.
const backRandom = seeded(20261213);
const backStems = [
    stalk(backRandom, [30, 1120], internodes(backRandom, 10, 128), 11, -92.5, -0.15, 0.32, 0.7),
    stalk(backRandom, [150, 1120], internodes(backRandom, 10, 124), 10, -88, -0.3, 0.32, 0.7),
    stalk(backRandom, [272, 1120], internodes(backRandom, 9, 130), 9, -91.5, 0.22, 0.35, 0.7),
];
const back = plane(backRandom, backStems, [
    fan(backRandom, joint(backStems[0], 7), 1, 30, 70, 6, 127),
    fan(backRandom, joint(backStems[1], 8), 1, 24, 64, 5, 117),
    fan(backRandom, joint(backStems[1], 5), -1, 20, 50, 4, 112),
    fan(backRandom, joint(backStems[2], 5), 1, 16, 34, 3, 100),
    fan(backRandom, joint(backStems[0], 3), 1, 12, 50, 5, 117),
    fan(backRandom, joint(backStems[2], 2), 1, 22, 28, 3, 98),
], 0.3);

// Milieu : deux tiges moyennes. Celle de droite porte la feuille qui tombe vers Pip.
const midRandom = seeded(20261214);
const midStems = [
    stalk(midRandom, [178, 1120], internodes(midRandom, 9, 128), 13, -86.5, 0.45, 0.34, 1.2),
    stalk(midRandom, [46, 1120], internodes(midRandom, 10, 126), 12, -91, -0.35, 0.34, 1.1),
];
const mid = plane(midRandom, midStems, [
    fan(midRandom, joint(midStems[0], 7), 1, 34, 52, 6, 93),
    fan(midRandom, joint(midStems[0], 3), 1, 18, 46, 5, 98),
    fan(midRandom, joint(midStems[0], 5), -1, 26, 44, 5, 88),
    fan(midRandom, joint(midStems[1], 6), 1, 28, 44, 6, 90),
    fan(midRandom, joint(midStems[1], 8), -1, 30, 40, 4, 78),
    fan(midRandom, joint(midStems[0], 8), 1, 52, 40, 5, 81),
    fan(midRandom, joint(midStems[1], 3), 1, 18, 40, 5, 86),
    fan(midRandom, joint(midStems[0], 6), -1, 34, 40, 4, 80),
]);

// Devant : deux tiges noires et nettes. L'une est à moitié hors du cadre à gauche et l'encadre ;
// l'autre sort du cadre en haut, avec des éventails espacés vers la page. Celui du bas s'incline
// au-dessus de la place de Pip.
const frontRandom = seeded(20261211);
const frontStems = [
    stalk(frontRandom, [84, 1120], internodes(frontRandom, 10, 122), 18, -92, -0.35, 0.3, 1.25),
    stalk(frontRandom, [-12, 1120], internodes(frontRandom, 9, 134), 26, -89, 0.2, 0.26, 1.3),
];
const front = plane(frontRandom, frontStems, [
    fan(frontRandom, joint(frontStems[0], 7), 1, 36, 66, 7, 112),
    fan(frontRandom, joint(frontStems[0], 4), 1, 26, 70, 6, 117),
    fan(frontRandom, joint(frontStems[0], 2), 1, 14, 60, 5, 115),
    fan(frontRandom, joint(frontStems[1], 5), 1, 40, 40, 5, 102),
    fan(frontRandom, joint(frontStems[0], 9), 1, 48, 50, 6, 104),
    fan(frontRandom, joint(frontStems[1], 7), 1, 30, 46, 6, 100),
    fan(frontRandom, joint(frontStems[1], 2), 1, 20, 34, 4, 96),
]);

/**
 * Sous le hero, jusqu'à l'arrivée sur les projets : trois tiges du premier plan continuent vers le bas, dans le même
 * calque (même inclinaison, même épaisseur, même rythme de nœuds), pour que l'œil les suive d'un écran à l'autre.
 * Celle qui penche vers la gauche sort par le bord ; les deux plus droites se perdent derrière un éventail de feuilles
 * et dans une tache de lavis (LAVIS_FOOT).
 */
export const BAMBOO_FOOT = 680;
const footRandom = seeded(20261295);
const down = (stem: Stem): number => (stem.joints[0].angle + 180);
const footFront = [
    // La tige de devant, presque droite : elle descend et s'arrête dans le lavis.
    stalk(footRandom, [84, 1120], internodes(footRandom, 3, 122), 18, down(frontStems[0]) - 1.5, 0.4, -0.08, 1.25),
    // La grosse tige à moitié hors cadre : elle penche vers la gauche et sort par le bord.
    stalk(footRandom, [-12, 1120], internodes(footRandom, 3, 134), 26, down(frontStems[1]) + 2, 2.2, -0.06, 1.3),
];
const footMid = [stalk(footRandom, [46, 1120], internodes(footRandom, 3, 126), 12, down(midStems[1]) - 1, 0.3, -0.08, 1.1)];
const lastJoint = (stem: Stem) => stem.joints[stem.joints.length - 1].at;
export const BAMBOO_TAIL = {
    front: plane(footRandom, footFront, [
        fan(footRandom, footFront[0].joints[1].at, 1, 18, 58, 7, 108),
        fan(footRandom, footFront[0].joints[0].at, -1, 22, 40, 4, 96),
    ]),
    mid: plane(footRandom, footMid, [fan(footRandom, footMid[0].joints[1].at, 1, 26, 50, 6, 88)]),
};
/** La tache de lavis où les tiges droites se perdent, au pied du bosquet. */
export const LAVIS_FOOT: Point = [lastJoint(footFront[0])[0] - 10, lastJoint(footFront[0])[1] - 30];

export const BAMBOO = { far, back, mid, front };

/** Repères de Pip : la feuille qui tombe vers lui (milieu d'une vraie feuille) et sa place au pied du bosquet. */
export const PIP_LEAF_START = mid.middles[1][0];
export const PIP_BAMBOO_REST: Point = [205, 842];

/**
 * Feuilles qui peuvent se détacher pendant une rafale : milieux de feuilles réelles, avec leur plan
 * (0 : derrière, 1 : milieu, 2 : devant), qui donne la taille et la valeur d'encre de la feuille qui tombe.
 */
export const LEAF_SPOTS: { at: Point; plane: 0 | 1 | 2 }[] = [
    ...back.middles.flatMap(group => group.filter((_, index) => index % 3 === 1).map(at => ({ at, plane: 0 as const }))),
    ...mid.middles.flatMap(group => group.filter((_, index) => index % 2 === 0).map(at => ({ at, plane: 1 as const }))),
    ...front.middles.flatMap(group => group.filter((_, index) => index % 2 === 1).map(at => ({ at, plane: 2 as const }))),
];
