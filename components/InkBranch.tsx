'use client';

import { useSyncExternalStore } from 'react';
import { dryStroke, polygon, seeded, type Point } from './ink-brush';

/**
 * Branches peintes qui entrent par un bord de la page, comme dans les estampes : un pin au-dessus des projets
 * (sa branche descend vers la première carte et guide le regard), un rameau de prunier en fleurs dans un coin
 * du contact. Dessins fixes, calculés une fois dans le navigateur (pas dans le HTML, pour qu'il reste léger) ;
 * ils restent derrière le contenu et ne bougent pas.
 */
const subscribeNothing = () => () => {};
const usePainted = () => useSyncExternalStore(subscribeNothing, () => true, () => false);

type Random = ReturnType<typeof seeded>;
const rad = (degrees: number) => degrees * Math.PI / 180;

/** Une branche : une suite de gestes au pinceau sec qui s'affinent d'un point au suivant. */
function limb(random: Random, points: Point[], from: number, to: number, dryness = 1.2) {
    const dense: string[] = [];
    const light: string[] = [];
    points.slice(1).forEach((point, index) => {
        const t = index / Math.max(1, points.length - 2);
        const stroke = dryStroke(random, points[index], point, from + (to - from) * t, dryness);
        dense.push(stroke.dense);
        light.push(stroke.light);
    });
    return { dense: dense.join(''), light: light.join('') };
}

/** Bouquet d'aiguilles de pin : de fines touches qui rayonnent en éventail depuis un point. */
function needles(random: Random, center: Point, facing: number, spread: number, count: number, length: number) {
    return Array.from({ length: count }, (_, index) => {
        const angle = rad(facing - spread / 2 + spread * index / (count - 1) + (random() - 0.5) * 8);
        const reach = length * (0.7 + random() * 0.4);
        const base: Point = [center[0] + Math.cos(angle) * 3, center[1] + Math.sin(angle) * 3];
        const tip: Point = [center[0] + Math.cos(angle) * reach, center[1] + Math.sin(angle) * reach];
        const side = rad(90);
        const width = 0.7 + random() * 0.5;
        const offset = (a: Point, w: number, sign: number): Point => [a[0] + Math.cos(angle + side) * w * sign, a[1] + Math.sin(angle + side) * w * sign];
        return polygon([offset(base, width, 1), tip, offset(base, width, -1)]);
    }).join('');
}

const pineRandom = seeded(20261216);
const pineLimb = limb(pineRandom, [[450, 44], [404, 54], [372, 66], [340, 60], [318, 58], [290, 76], [262, 92], [238, 96], [214, 104], [190, 124], [168, 140], [146, 144], [126, 150], [108, 166]], 22, 6, .55);
const pineTwigs = limb(pineRandom, [[318, 58], [304, 40], [292, 28], [256, 18]], 9, 3, .55);
const pineTwig2 = limb(pineRandom, [[214, 104], [204, 88], [196, 76], [160, 70]], 8, 3, .55);
const pineTwig3 = limb(pineRandom, [[372, 66], [362, 86], [356, 104], [330, 126]], 9, 3, .55);
// Aiguilles : bouquets sombres devant, plus pâles et plus larges derrière.
const PINE_CLUSTERS: [x: number, y: number, facing: number, spread: number, count: number, length: number, back: boolean][] = [
    [256, 18, -95, 160, 42, 36, false], [160, 70, -100, 160, 40, 34, false], [108, 166, -125, 170, 42, 36, false],
    [330, 126, -70, 160, 36, 30, false], [146, 144, 95, 150, 30, 26, false], [404, 54, -90, 160, 38, 34, false],
    [238, 96, 80, 150, 28, 26, false], [292, 28, -60, 140, 28, 26, false],
    [290, 76, -90, 180, 48, 48, true], [200, 118, -100, 180, 44, 44, true], [372, 40, -80, 180, 44, 50, true],
    [130, 120, -110, 180, 40, 42, true],
];
const PINE = {
    dense: pineLimb.dense + pineTwigs.dense + pineTwig2.dense + pineTwig3.dense,
    light: pineLimb.light + pineTwigs.light + pineTwig2.light + pineTwig3.light,
    front: PINE_CLUSTERS.filter(cluster => !cluster[6]).map(([x, y, f, s, c, l]) => needles(pineRandom, [x, y], f, s, c, l)).join(''),
    back: PINE_CLUSTERS.filter(cluster => cluster[6]).map(([x, y, f, s, c, l]) => needles(pineRandom, [x, y], f, s, c, l)).join(''),
};

/** Fleur de prunier : cinq pétales ronds, un cœur plus foncé et quelques étamines. */
function blossom(random: Random, center: Point, size: number) {
    const turn = random() * 72;
    const petals = Array.from({ length: 5 }, (_, index) => {
        const angle = rad(turn + index * 72);
        const cx = center[0] + Math.cos(angle) * size * 0.62;
        const cy = center[1] + Math.sin(angle) * size * 0.62;
        return polygon(Array.from({ length: 10 }, (_, step) => {
            const a = step * Math.PI * 2 / 10;
            const r = size * 0.52 * (0.9 + random() * 0.2);
            return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as Point;
        }));
    }).join('');
    const stamens = Array.from({ length: 6 }, (_, index) => {
        const angle = rad(turn + index * 60 + 20);
        const [x, y] = [center[0] + Math.cos(angle) * size * 0.45, center[1] + Math.sin(angle) * size * 0.45];
        return polygon([[x - 0.7, y - 0.7], [x + 0.7, y - 0.7], [x + 0.7, y + 0.7], [x - 0.7, y + 0.7]]);
    }).join('');
    const heart = polygon(Array.from({ length: 8 }, (_, step) => {
        const a = step * Math.PI / 4;
        return [center[0] + Math.cos(a) * size * 0.2, center[1] + Math.sin(a) * size * 0.2] as Point;
    }));
    return { petals, heart: heart + stamens };
}

const plumRandom = seeded(20261217);
const plumLimbs = [
    limb(plumRandom, [[372, 268], [344, 244], [318, 222], [306, 200], [300, 182], [276, 164], [252, 150], [238, 126], [228, 104], [206, 92], [186, 84]], 12, 3, .7),
    limb(plumRandom, [[300, 182], [256, 196], [214, 186], [176, 200]], 5.5, 2, .7),
    limb(plumRandom, [[252, 150], [262, 112], [244, 76]], 5, 1.8, .7),
    limb(plumRandom, [[228, 104], [196, 120], [168, 116]], 4.5, 1.6, .7),
];
const PLUM_FLOWERS: [x: number, y: number, size: number][] = [
    [186, 84, 14], [244, 76, 12.5], [168, 116, 11.5], [176, 200, 13.5], [214, 186, 10], [276, 168, 11], [232, 128, 9.5], [300, 214, 10],
    [206, 150, 8], [262, 112, 8.5],
];
const plumFlowers = PLUM_FLOWERS.map(([x, y, size]) => blossom(plumRandom, [x, y], size));
const PLUM = {
    dense: plumLimbs.map(part => part.dense).join(''),
    light: plumLimbs.map(part => part.light).join(''),
    petals: plumFlowers.map(flower => flower.petals).join(''),
    hearts: plumFlowers.map(flower => flower.heart).join(''),
    buds: [[206, 92], [262, 96], [190, 206], [154, 118]].map(([x, y]) => polygon(Array.from({ length: 8 }, (_, step) => {
        const a = step * Math.PI / 4;
        return [x + Math.cos(a) * 3.6, y + Math.sin(a) * 4.4] as Point;
    }))).join(''),
};

export function PineBranch({ className }: { className?: string }) {
    if (!usePainted()) return null;
    return (
        <svg viewBox="0 0 440 240" className={className} aria-hidden="true" focusable="false" fill="currentColor">
            <g className="ink-pine-needles-back" opacity=".22"><path d={PINE.back} /></g>
            <path d={PINE.dense} opacity=".78" />
            <path d={PINE.light} opacity=".4" />
            <g className="ink-pine-needles" opacity=".62"><path d={PINE.front} /></g>
        </svg>
    );
}

export function PlumBranch({ className }: { className?: string }) {
    if (!usePainted()) return null;
    return (
        <svg viewBox="0 0 380 280" className={className} aria-hidden="true" focusable="false" fill="currentColor">
            <path d={PLUM.dense} opacity=".8" />
            <path d={PLUM.light} opacity=".42" />
            <path d={PLUM.petals} className="ink-plum-petals" />
            <path d={PLUM.buds} className="ink-plum-buds" />
            <path d={PLUM.hearts} className="ink-plum-hearts" />
        </svg>
    );
}
