'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { seeded, stalk } from './ink-brush';
import { fan, plane, type BambooPlane } from './ink-bamboo';

/**
 * Le bosquet de l'accueil continue le long du bord gauche, jusqu'en bas de la page : une forêt de bambous
 * qu'on longe en descendant. Mêmes tiges que dans le hero (positions, largeurs, valeurs d'encre), avec
 * leurs nœuds, leurs rameaux et leurs éventails de feuilles. Elle passe derrière les cartes et les sections ;
 * l'encre reste forte au ras du bord et pâlit vers la zone de lecture.
 * Au défilement, les plans glissent à des vitesses différentes (le fond traîne, le devant file), comme dans le hero,
 * et chaque tige reprend là où celle du hero s'arrête.
 */
type Trunk = { x: number; width: number; dryness: number };
type Layer = { className: string; depth: number; dilute?: 'near' | 'far'; trunks: Trunk[];
    /** Éventails : un tous les `every` unités environ, feuilles de taille `size`, `count` feuilles. */
    leaves?: { every: number; size: number; count: number };
    /** Tiges en plus, plus courtes, qui naissent et se perdent dans la brume : une tous les `every` unités. */
    extra?: { every: number; width: [number, number]; dryness: number } };

/** Pieds des tiges du hero (ink-bamboo.ts), en unités du viewBox 500 × 900. */
const LAYERS: Layer[] = [
    { className: 'ink-grove-far', depth: 0.06, dilute: 'far', trunks: [
        { x: 10, width: 8, dryness: 0.5 }, { x: 122, width: 7, dryness: 0.5 }, { x: 232, width: 8, dryness: 0.5 }, { x: 318, width: 6, dryness: 0.5 }],
    extra: { every: 260, width: [5, 9], dryness: 0.5 } },
    { className: 'ink-grove-back', depth: 0.14, dilute: 'near', trunks: [
        { x: 30, width: 11, dryness: 0.7 }, { x: 150, width: 10, dryness: 0.7 }, { x: 272, width: 9, dryness: 0.7 }],
    leaves: { every: 420, size: 115, count: 5 }, extra: { every: 380, width: [7, 11], dryness: 0.7 } },
    { className: 'ink-grove-mid', depth: 0.3, trunks: [{ x: 178, width: 13, dryness: 1.2 }, { x: 46, width: 12, dryness: 1.1 }],
        leaves: { every: 360, size: 90, count: 5 }, extra: { every: 640, width: [9, 13], dryness: 1.1 } },
    { className: 'ink-grove-front', depth: 0.55, trunks: [{ x: 84, width: 18, dryness: 1.25 }, { x: -12, width: 26, dryness: 1.3 }],
        leaves: { every: 520, size: 108, count: 6 } },
];
/** Le hero laisse ses tiges dépasser de 220 unités sous son bord : la suite prend le relais en fondu. */
const HANDOVER = 200;
/** Vitesse du défilement des plans (la même que dans le hero : ink-scroll × 0,3 × profondeur). */
const DRIFT = 0.3;

/** Une tige courte : son dessin et l'étendue (haut, bas) sur laquelle elle apparaît puis s'efface. */
type Wisp = { art: BambooPlane; from: number; to: number };
type Painted = { scale: number; left: number; height: number; planes: { art: BambooPlane; wisps: Wisp[] }[] };

function paint(height: number, travel: number): Painted['planes'] {
    return LAYERS.map((layer, layerIndex) => {
        const random = seeded(20261290 + layerIndex);
        // Les plans remontent au défilement : chaque tige est assez longue pour ne jamais montrer son bout.
        const length = height + travel * layer.depth + 80;
        const stems = layer.trunks.map(trunk => {
            const lengths: number[] = [];
            for (let total = 0; total < length;) {
                const next = Math.round(118 + random() * 26);
                lengths.push(next);
                total += next;
            }
            return stalk(random, [trunk.x, 0], lengths, trunk.width, 90, 0, 0, trunk.dryness);
        });
        const sprays: Parameters<typeof plane>[2] = [];
        if (layer.leaves) {
            const { every, size, count } = layer.leaves;
            // Pas d'éventail dans le raccord avec le hero : on commence un peu plus bas.
            for (let y = HANDOVER + random() * every; y < length - 60; y += every * (0.7 + random() * 0.6)) {
                const stem = stems[Math.floor(random() * stems.length)];
                const joint = stem.joints.reduce((best, item) => Math.abs(item.at[1] - y) < Math.abs(best.at[1] - y) ? item : best);
                // Surtout vers la page (à droite), parfois vers le bord, rameau qui monte un peu puis retombe.
                const side = random() < 0.72 ? 1 : -1;
                sprays.push(fan(random, joint.at, side, 14 + random() * 30, 36 + random() * 34, count - 1 + Math.floor(random() * 3), size * (0.85 + random() * 0.3)));
            }
        }
        // Tiges courtes, à des hauteurs variées, un peu penchées : elles épaississent la forêt sans la barrer de haut en bas.
        const wisps: Wisp[] = [];
        if (layer.extra) {
            const { every, width, dryness } = layer.extra;
            for (let y = HANDOVER * 0.5 + random() * every; y < length - 300; y += every * (0.6 + random() * 0.8)) {
                const reach = 520 + random() * 900;
                const x = -10 + random() * 350;
                const lengths: number[] = [];
                for (let total = 0; total < reach;) {
                    const next = Math.round(110 + random() * 30);
                    lengths.push(next);
                    total += next;
                }
                const lean = 90 + (random() - 0.5) * 5;
                const stem = stalk(random, [x, y], lengths, width[0] + random() * (width[1] - width[0]), lean, (random() - 0.5) * 0.3, 0.12, dryness);
                const twigs: Parameters<typeof plane>[2] = [];
                if (layer.leaves && random() < 0.6) {
                    const { size, count } = layer.leaves;
                    const joint = stem.joints[Math.min(stem.joints.length - 1, 1 + Math.floor(random() * 3))];
                    twigs.push(fan(random, joint.at, random() < 0.7 ? 1 : -1, 16 + random() * 26, 34 + random() * 30, count - 1, size * 0.9));
                }
                wisps.push({ art: plane(random, [stem], twigs, 0.26), from: y, to: y + reach });
            }
        }
        return { art: plane(random, stems, sprays, 0.26), wisps };
    });
}

export default function BambooTrail() {
    const ref = useRef<HTMLDivElement>(null);
    const [painted, setPainted] = useState<Painted | null>(null);

    useEffect(() => {
        const host = ref.current;
        if (!host) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        let frame = 0;
        let scrollFrame = 0;
        const measure = () => {
            frame = 0;
            const grove = document.querySelector<SVGSVGElement>('.ink-bamboo');
            if (!grove) return;
            const box = grove.getBoundingClientRect();
            const scale = box.width / 500;
            if (!(scale > 0)) return;
            const height = Math.ceil(host.offsetHeight / scale);
            const travel = Math.ceil(document.documentElement.scrollHeight * DRIFT / scale);
            setPainted(previous => previous && Math.abs(previous.scale - scale) < 0.002 && previous.height === height && previous.left === Math.round(box.left)
                ? previous
                : { scale, left: Math.round(box.left), height, planes: paint(height, travel) });
        };
        const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
        const scroll = () => {
            scrollFrame = 0;
            host.style.setProperty('--trail-scroll', reduced.matches ? '0' : window.scrollY.toFixed(1));
        };
        const onScroll = () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(scroll); };
        const observer = new ResizeObserver(schedule);
        observer.observe(host);
        const hero = document.querySelector('.ink-hero');
        if (hero) observer.observe(hero);
        schedule();
        scroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
            cancelAnimationFrame(scrollFrame);
            window.removeEventListener('scroll', onScroll);
        };
    }, []);

    return (
        <div ref={ref} className="ink-trail" aria-hidden="true">
            {painted && (
                <svg viewBox={`0 0 500 ${painted.height}`} preserveAspectRatio="xMinYMin meet" fill="currentColor" focusable="false"
                    style={{ left: painted.left, width: painted.scale * 500, '--trail-in': `${(HANDOVER * painted.scale).toFixed(0)}px` } as CSSProperties}>
                    {LAYERS.map((layer, index) => {
                        const { art, wisps } = painted.planes[index];
                        return (
                            <g key={layer.className} className={`ink-trail-plane ${layer.className}`} style={{ '--depth': layer.depth } as CSSProperties}
                                filter={layer.dilute ? `url(#ink-dilute-${layer.dilute})` : undefined}>
                                <Grove art={art} />
                                {wisps.map((wisp, item) => {
                                    const id = `ink-wisp-${index}-${item}`;
                                    return (
                                        <g key={id}>
                                            <defs>
                                                <linearGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" x1="0" y1={wisp.from} x2="0" y2={wisp.to}>
                                                    <stop offset="0" stopColor="#fff" stopOpacity="0" />
                                                    <stop offset=".25" stopColor="#fff" />
                                                    <stop offset=".7" stopColor="#fff" />
                                                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                                                </linearGradient>
                                                <mask id={id} maskUnits="userSpaceOnUse" x="-200" y={wisp.from - 200} width="900" height={wisp.to - wisp.from + 400}>
                                                    <rect x="-200" y={wisp.from} width="900" height={wisp.to - wisp.from} fill={`url(#${id}-g)`} />
                                                </mask>
                                            </defs>
                                            <g mask={`url(#${id})`}><Grove art={wisp.art} /></g>
                                        </g>
                                    );
                                })}
                            </g>
                        );
                    })}
                </svg>
            )}
        </div>
    );
}

function Grove({ art }: { art: BambooPlane }) {
    return (
        <>
            <path d={art.dense} />
            <path d={art.light} fillOpacity=".5" />
            <path d={art.knots} />
            {art.sprays.map(spray => (
                <g key={`${spray.origin[0]}-${spray.origin[1]}`}>
                    <path d={spray.twig} />
                    {spray.leaves.map((item, leaf) => <path key={leaf} d={item.shape} fillOpacity={item.tone.toFixed(2)} />)}
                    <path fill="var(--color-washi)" fillOpacity=".9" d={spray.leaves.map(item => item.vein + item.streaks).join('')} />
                </g>
            ))}
        </>
    );
}
