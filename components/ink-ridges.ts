import { leaf, seeded, type Point } from './ink-brush';

/**
 * Montagnes en lavis, dans le viewBox du calque droit (x de 560 à 1440, y de 0 à 900), du fond vers l'avant.
 * Chaque crête : un lavis qui pâlit vers le bas ; un bord humide le long de la ligne de crête (le pigment
 * s'y accumule en séchant) ; des brumes qui la font disparaître par endroits ; quelques rides effilées
 * qui descendent le versant à l'ombre et, pour la plus proche, de petits points de végétation.
 * Le dernier point de chaque crête prolonge la pente au-delà du bord droit : en glissant, elle n'ouvre
 * jamais de vide.
 */

const random = seeded(1440900);
const n = (value: number) => (Math.round(value * 10) / 10).toString();

type RidgeLine = {
    points: Point[];
    /** Brumes qui mangent la crête : centre et rayons d'une ellipse. */
    lost: [x: number, y: number, rx: number, ry: number][];
    /** Rides effilées sur le versant à l'ombre : départ sous le sommet, direction de la pente (degrés), longueur, largeur. */
    folds: [x: number, y: number, angle: number, length: number, width: number][];
    /** Groupes de points de végétation : centre, nombre, étalement. */
    dots: [x: number, y: number, count: number, spread: number][];
};

const LINES: RidgeLine[] = [
    {
        points: [[570, 860], [716, 699], [757, 726], [854, 574], [894, 615], [928, 556], [999, 678], [1068, 617],
            [1115, 671], [1220, 464], [1265, 523], [1292, 503], [1440, 665], [1530, 763]],
        lost: [[968, 650, 110, 52], [1400, 648, 130, 60]],
        folds: [[1214, 474, 116, 56, 6], [849, 582, 121, 40, 5]],
        dots: [],
    },
    {
        points: [[790, 900], [930, 768], [990, 784], [1110, 619], [1140, 642], [1209, 559], [1260, 650], [1310, 617],
            [1440, 758], [1530, 856]],
        lost: [[1162, 652, 96, 40], [846, 846, 120, 46]],
        folds: [[1203, 567, 128, 48, 6], [1104, 627, 124, 40, 5.4], [1304, 623, 140, 30, 4.6]],
        dots: [],
    },
    {
        // Prolongement à plat : plus haut, il décalerait le dégradé de la crête (calé sur son point le plus haut).
        points: [[1000, 900], [1137, 809], [1200, 831], [1306, 710], [1345, 736], [1440, 655], [1530, 672]],
        lost: [[1228, 840, 100, 36]],
        folds: [[1300, 718, 131, 44, 7], [1290, 736, 120, 30, 5.4], [1132, 815, 140, 36, 6], [1432, 664, 136, 40, 6.4]],
        dots: [[1292, 716, 6, 30], [1150, 810, 4, 20], [1420, 666, 4, 24]],
    },
];

const outline = (points: Point[]) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join(' ')}V900H${points[0][0]}Z`;

/**
 * Bord humide du lavis : une bande sous la crête dont l'épaisseur varie d'un sommet à l'autre,
 * comme le pigment qui s'accumule inégalement là où l'eau a séché.
 */
function wetEdge(points: Point[], thinnest: number, thickest: number) {
    const depths = points.map(() => thinnest + random() * (thickest - thinnest));
    return `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join(' ')}L${[...points].reverse().map(([x, y], index) => `${n(x)} ${n(y + depths[points.length - 1 - index])}`).join(' ')}Z`;
}

/** Petit point de végétation : une touche couchée, un peu irrégulière. */
function dot(center: Point) {
    const rx = 2.4 + random() * 2.4;
    const ry = 1.1 + random() * 0.9;
    const tilt = (random() - 0.5) * 0.5;
    const points: string[] = [];
    for (let step = 0; step < 8; step++) {
        const angle = step / 8 * Math.PI * 2;
        const wobble = 0.85 + random() * 0.3;
        const x = Math.cos(angle) * rx * wobble;
        const y = Math.sin(angle) * ry * wobble;
        points.push(`${n(center[0] + x * Math.cos(tilt) - y * Math.sin(tilt))} ${n(center[1] + x * Math.sin(tilt) + y * Math.cos(tilt))}`);
    }
    return `M${points.join('L')}Z`;
}

export const RIDGE_ART = LINES.map(line => {
    // Une ride = un geste appuyé-levé, comme une feuille très fine : appui sous le sommet, pointe en bas de pente.
    const folds = line.folds.map(([x, y, angle, length, width]) => leaf(random, [x, y], angle, length, width, (random() - 0.5) * 0.2).shape);
    const dots = line.dots.flatMap(([x, y, count, spread]) =>
        Array.from({ length: count }, () => dot([x + (random() - 0.5) * spread, y + (random() - 0.5) * spread * 0.35])));
    return {
        outline: outline(line.points),
        wetEdge: wetEdge(line.points, 2, 12),
        lost: line.lost,
        touches: folds.join('') + dots.join(''),
    };
});
