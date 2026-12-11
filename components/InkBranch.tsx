'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { dryStroke, polygon, seeded, type Point } from './ink-brush';
import { paintPlum } from './ink-plum';

/**
 * Branches peintes qui entrent par un bord de la page, comme dans les estampes : un pin au-dessus des projets
 * (sa branche descend vers la première carte et guide le regard), une grosse branche de prunier en fleurs qui entre
 * par le coin du contact. Dessins fixes, calculés une fois dans le navigateur (pas dans le HTML, pour qu'il reste léger) ;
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
    return <PlumPainting className={className} />;
}

/** Calculé dans le navigateur seulement : le dessin pèse lourd, il reste hors du HTML. */
function PlumPainting({ className }: { className?: string }) {
    const plum = useMemo(() => paintPlum(), []);
    return (
        <svg viewBox="0 0 360 640" className={className} aria-hidden="true" focusable="false" fill="currentColor">
            <defs>
                {/* Lavis : bord qui a bu le papier, et taches plus soutenues là où l'eau s'est attardée. */}
                <filter id="plum-wash" x="-5%" y="-5%" width="110%" height="110%">
                    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" result="moved" />
                    <feGaussianBlur in="moved" stdDeviation=".8" />
                </filter>
                <filter id="plum-mottle" x="-5%" y="-5%" width="110%" height="110%">
                    <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="9" result="noise" />
                    <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.6 0 0 0 -1.1" result="spots" />
                    <feComposite in="SourceGraphic" in2="spots" operator="in" result="patchy" />
                    <feGaussianBlur in="patchy" stdDeviation="1.6" />
                </filter>
                {/* Encre : bords mangés par le grain du papier. */}
                <filter id="plum-rough" x="-5%" y="-5%" width="110%" height="110%">
                    <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="7" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.6" />
                </filter>
                {/* Fleurs : lavis rose dont le bord sèche plus foncé. */}
                <filter id="plum-bloom" x="-20%" y="-20%" width="140%" height="140%">
                    <feTurbulence type="fractalNoise" baseFrequency=".12" numOctaves="2" seed="3" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.5" result="moved" />
                    <feMorphology in="moved" operator="erode" radius=".7" result="inside" />
                    <feComposite in="moved" in2="inside" operator="out" result="rim" />
                    <feColorMatrix in="rim" type="matrix" values="0 0 0 0 .93  0 0 0 0 .5  0 0 0 0 .54  0 0 0 .6 0" result="rimColor" />
                    <feMerge><feMergeNode in="moved" /><feMergeNode in="rimColor" /></feMerge>
                </filter>
                <filter id="plum-blush" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation=".75" />
                </filter>
            </defs>
            <g filter="url(#plum-wash)"><path d={plum.wash} className="ink-plum-wash" /></g>
            <g filter="url(#plum-mottle)"><path d={plum.mottle} className="ink-plum-wash" /></g>
            <g filter="url(#plum-rough)">
                <path d={plum.dense} />
                <path d={plum.light} opacity=".5" />
                <path d={plum.twigs} opacity=".85" />
            </g>
            <path d={plum.fallen} className="ink-plum-fallen" />
            <g filter="url(#plum-bloom)">
                <path d={plum.petals} className="ink-plum-petals" />
            </g>
            <g filter="url(#plum-blush)"><path d={plum.blush} className="ink-plum-blush" /></g>
            <path d={plum.rims} className="ink-plum-rims" />
            <path d={plum.buds} className="ink-plum-buds" />
            <path d={plum.stamens} className="ink-plum-stamens" />
        </svg>
    );
}
