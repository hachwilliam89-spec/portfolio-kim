import { dryArc, polygon, seeded, type Point } from './ink-brush';

/**
 * Soleil et lune peints, dans le viewBox du calque du ciel (centre 1180, 230). Le soleil a la matière du lavis
 * des montagnes : un disque vermillon au bord irrégulier, où le pigment s'est accumulé en séchant et où le
 * papier transparaît en haut ; l'ancien anneau n'est plus qu'un arc de pinceau qui manque
 * d'encre. La lune est un seul geste au pinceau sec, appuyé au milieu, effiloché aux pointes.
 */

const random = seeded(20261209);
const CENTER: Point = [1180, 230];
const rad = (degrees: number) => degrees * Math.PI / 180;
const at = (angle: number, radius: number): Point => [CENTER[0] + Math.cos(rad(angle)) * radius, CENTER[1] + Math.sin(rad(angle)) * radius];

// Bord du disque : un cercle tiré à main levée, que l'eau a un peu poussé par endroits.
const phases = [random() * 6, random() * 6, random() * 6];
const discRadius = (angle: number) => 77 + 0.9 * Math.sin(rad(angle) * 3 + phases[0]) + 0.55 * Math.sin(rad(angle) * 5 + phases[1])
    + 0.3 * Math.sin(rad(angle) * 13 + phases[2]);
const rim = (from: number, to: number, steps: number, inset = 0) => Array.from({ length: steps + 1 }, (_, step) => {
    const angle = from + (to - from) * step / steps;
    return at(angle, discRadius(angle) - inset);
});
const disc = polygon(rim(0, 356.25, 95));

/**
 * Zone pâle : l'eau, descendue vers le bas du disque, a laissé le haut moins chargé ; le papier y transparaît.
 * Trois voiles de papier irréguliers, fondus ensemble (flou à l'affichage), sans contour ni reflet.
 */
const VEILS: [x: number, y: number, rx: number, ry: number, tilt: number][] = [
    [1186, 189, 44, 27, -8], [1206, 181, 24, 16, -30], [1168, 176, 22, 14, 12],
];
const veils = VEILS.map(([x, y, rx, ry, tiltDegrees]) => {
    const wobble = [random() * 6, random() * 6, random() * 6];
    const tilt = rad(tiltDegrees);
    return polygon(Array.from({ length: 32 }, (_, step) => {
        const angle = step * Math.PI * 2 / 32;
        const radius = 1 + 0.14 * Math.sin(angle * 3 + wobble[0]) + 0.08 * Math.sin(angle * 5 + wobble[1]) + 0.04 * Math.sin(angle * 9 + wobble[2]);
        const dx = Math.cos(angle) * rx * radius;
        const dy = Math.sin(angle) * ry * radius;
        return [x + dx * Math.cos(tilt) - dy * Math.sin(tilt), y + dx * Math.sin(tilt) + dy * Math.cos(tilt)] as Point;
    }));
});

/**
 * Pigment accumulé contre le bord en séchant : surtout en bas, où l'eau a coulé, et sur un court passage
 * à droite. Chaque dépôt naît et meurt en douceur le long du bord.
 */
const POOLS: [from: number, to: number, thickness: number][] = [[14, 166, 5.2], [-30, 6, 2.6], [198, 214, 1.8]];
const pools = POOLS.map(([from, to, thickness]) => {
    const wobble = random() * 6;
    const outside: Point[] = [];
    const inside: Point[] = [];
    for (let step = 0; step <= 30; step++) {
        const u = step / 30;
        const angle = from + (to - from) * u;
        const depth = thickness * Math.pow(Math.sin(Math.PI * u), 0.7) * (0.72 + 0.28 * Math.sin(rad(angle) * 7 + wobble));
        outside.push(at(angle, discRadius(angle) - 0.3));
        inside.unshift(at(angle, discRadius(angle) - 0.3 - depth));
    }
    return polygon([...outside, ...inside]);
}).join('');

// Quelques grains de pigment déposés dans le bas du disque.
const grains = Array.from({ length: 9 }, () => {
    const angle = 30 + random() * 120;
    const radius = 34 + random() * 34;
    const [x, y] = at(angle, radius);
    const size = 0.45 + random() * 0.6;
    return polygon(Array.from({ length: 6 }, (_, step) => [x + Math.cos(step * Math.PI / 3) * size, y + Math.sin(step * Math.PI / 3) * size * 0.8] as Point));
}).join('');

/** Arc du soleil : appuyé à gauche, il passe au-dessus du disque et s'éteint, sec, en haut à droite. */
const arc = dryArc(random, CENTER, 194, 336, s => 90 + 2.2 * (1 - 0.72 * s), s => 4.4 * (1 - 0.72 * s), {
    bristle: 1.5,
    dryness: s => 0.04 + 0.96 * Math.pow(s, 1.5),
    fade: 0.6,
    steps: 48,
});

export const SUN = { disc, veils, pools, grains, arc };

/**
 * Lune : un croissant d'un seul geste. Le pinceau part de la pointe haute, descend par la gauche où il appuie
 * le plus (en bas à gauche), puis remonte se lever à droite, déjà presque sec : quelques stries de papier
 * dans la seconde moitié, et des pointes qui s'effilochent. Toutes les soies forment un seul tracé plein.
 */
const moonRandom = seeded(20261210);
export const MOON = dryArc(moonRandom, CENTER, -100, -340, s => 72 + 0.5 * Math.sin(s * 9 + 1), s => 36 * Math.pow(Math.sin(Math.PI * s), 0.65), {
    bristle: 2.8,
    overlap: 0.35,
    dryness: s => 0.02 + 0.08 * s + 0.6 * Math.pow(Math.max(0, 1 - s / 0.12), 2) + 0.95 * Math.pow(Math.max(0, 1 - (1 - s) / 0.22), 1.6),
    splay: 0.4,
    streaks: 3,
    streakZone: [0.45, 0.72],
    steps: 56,
}).map(stroke => stroke.d).join('');
