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
 * Granulation : le haut du disque, moins chargé, laisse voir le grain du papier. Pas de reflet flou :
 * des centaines de petites réserves nettes et irrégulières, serrées en haut à gauche et de plus en plus
 * rares vers le bas, comme un pigment qui s'est déposé dans les creux du papier et pas sur ses bosses.
 */
const speck = (x: number, y: number, size: number) => {
    const stretch = 1 + random() * 0.8;
    const tilt = random() * Math.PI;
    const corners = 5 + Math.floor(random() * 3);
    return polygon(Array.from({ length: corners }, (_, step) => {
        const angle = step * Math.PI * 2 / corners;
        const radius = size * (0.65 + random() * 0.5);
        const dx = Math.cos(angle) * radius * stretch;
        const dy = Math.sin(angle) * radius;
        return [x + dx * Math.cos(tilt) - dy * Math.sin(tilt), y + dx * Math.sin(tilt) + dy * Math.cos(tilt)] as Point;
    }));
};
const paperGrain: string[][] = [[], [], []];
for (let index = 0; index < 2400 && paperGrain.flat().length < 760; index++) {
    const angle = random() * 360;
    const radius = Math.sqrt(random()) * 72;
    const [x, y] = at(angle, radius);
    // Densité : forte en haut à gauche du disque, nulle dans le bas où le pigment a coulé.
    const height = (CENTER[1] + 74 - y) / 148;
    const side = 1 - Math.max(0, (x - CENTER[0]) / 74) * 0.5;
    if (random() > Math.pow(height, 1.6) * side) continue;
    const size = 0.35 + random() * (0.35 + height * 0.9);
    paperGrain[Math.floor(random() * 3)].push(speck(x, y, size));
}
const grain = paperGrain.map(group => group.join(''));

/**
 * Zone pâle du haut : trois voiles irréguliers emboîtés, à bord net, qui font un dégradé par paliers
 * (comme des passages d'eau successifs) sans le flou qui donnait l'air d'un reflet sur une boule.
 */
const paleWobble = [random() * 6, random() * 6, random() * 6];
const pale = [1, 0.78, 0.55].map(scale => polygon(Array.from({ length: 40 }, (_, step) => {
    const angle = step * Math.PI * 2 / 40;
    const radius = 1 + 0.12 * Math.sin(angle * 3 + paleWobble[0]) + 0.07 * Math.sin(angle * 5 + paleWobble[1]) + 0.05 * Math.sin(angle * 11 + paleWobble[2]);
    return [1176 + Math.cos(angle) * 58 * scale * radius, 188 - 6 * (1 - scale) + Math.sin(angle) * 34 * scale * radius] as Point;
})));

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

export const SUN = { disc, pale, grain, pools, grains, arc };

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
