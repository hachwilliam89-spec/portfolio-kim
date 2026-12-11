'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { seeded, stalk } from './ink-brush';

/**
 * Les tiges du bosquet de l'accueil continuent le long du bord gauche, jusqu'en bas de la page.
 * Mêmes tiges que dans le hero (positions, largeurs, valeurs d'encre), sans feuilles : de simples fûts
 * au pinceau sec qui descendent derrière les sections. Elles gardent leur encre au ras du bord et
 * s'effacent dans la zone de lecture. Le dessin se calcule à la hauteur de la page et à l'échelle du
 * bosquet du hero, pour que chaque tige reprenne là où celle du hero s'arrête.
 */
type Trunk = { x: number; width: number; dryness: number };
type Plane = { className: string; depth: number; dilute?: 'near' | 'far'; trunks: Trunk[] };

/** Pieds des tiges du hero (ink-bamboo.ts), en unités du viewBox 500 × 900. */
const PLANES: Plane[] = [
    { className: 'ink-grove-far', depth: 0.06, dilute: 'far', trunks: [
        { x: 10, width: 8, dryness: 0.5 }, { x: 122, width: 7, dryness: 0.5 }, { x: 232, width: 8, dryness: 0.5 }, { x: 318, width: 6, dryness: 0.5 }] },
    { className: 'ink-grove-back', depth: 0.14, dilute: 'near', trunks: [
        { x: 30, width: 11, dryness: 0.7 }, { x: 150, width: 10, dryness: 0.7 }, { x: 272, width: 9, dryness: 0.7 }] },
    { className: 'ink-grove-mid', depth: 0.3, trunks: [{ x: 178, width: 13, dryness: 1.2 }, { x: 46, width: 12, dryness: 1.1 }] },
    { className: 'ink-grove-front', depth: 0.55, trunks: [{ x: 84, width: 18, dryness: 1.25 }, { x: -12, width: 26, dryness: 1.3 }] },
];
/** Le hero laisse ses tiges dépasser de 220 unités sous son bord : la suite prend le relais en fondu. */
const HANDOVER = 200;

type Painted = { scale: number; left: number; height: number; planes: { dense: string; light: string; knots: string }[] };

function paint(height: number): Painted['planes'] {
    return PLANES.map((plane, planeIndex) => {
        const random = seeded(20261290 + planeIndex);
        const strokes = plane.trunks.map(trunk => {
            const lengths: number[] = [];
            for (let total = 0; total < height + 60;) {
                const length = Math.round(118 + random() * 26);
                lengths.push(length);
                total += length;
            }
            return stalk(random, [trunk.x, 0], lengths, trunk.width, 90, 0, 0, trunk.dryness);
        });
        return {
            dense: strokes.flatMap(stem => stem.strokes.map(stroke => stroke.dense)).join(''),
            light: strokes.flatMap(stem => stem.strokes.map(stroke => stroke.light)).join(''),
            knots: strokes.flatMap(stem => stem.knots).join(''),
        };
    });
}

export default function BambooTrail() {
    const ref = useRef<HTMLDivElement>(null);
    const [painted, setPainted] = useState<Painted | null>(null);

    useEffect(() => {
        const host = ref.current;
        if (!host) return;
        let frame = 0;
        const measure = () => {
            frame = 0;
            const grove = document.querySelector<SVGSVGElement>('.ink-bamboo');
            if (!grove) return;
            const box = grove.getBoundingClientRect();
            const scale = box.width / 500;
            if (!(scale > 0)) return;
            const height = Math.ceil(host.offsetHeight / scale);
            setPainted(previous => previous && Math.abs(previous.scale - scale) < 0.002 && previous.height === height && previous.left === Math.round(box.left)
                ? previous
                : { scale, left: Math.round(box.left), height, planes: paint(height) });
        };
        const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
        const observer = new ResizeObserver(schedule);
        observer.observe(host);
        const hero = document.querySelector('.ink-hero');
        if (hero) observer.observe(hero);
        schedule();
        return () => { observer.disconnect(); cancelAnimationFrame(frame); };
    }, []);

    return (
        <div ref={ref} className="ink-trail" aria-hidden="true">
            {painted && (
                <svg viewBox={`0 0 500 ${painted.height}`} preserveAspectRatio="xMinYMin meet" fill="currentColor" focusable="false"
                    style={{ left: painted.left, width: painted.scale * 500, '--trail-in': `${(HANDOVER * painted.scale).toFixed(0)}px` } as CSSProperties}>
                    {PLANES.map((plane, index) => (
                        <g key={plane.className} className={`ink-trail-plane ${plane.className}`} style={{ '--depth': plane.depth } as CSSProperties}
                            filter={plane.dilute ? `url(#ink-dilute-${plane.dilute})` : undefined}>
                            <path d={painted.planes[index].dense} />
                            <path d={painted.planes[index].light} fillOpacity=".5" />
                            <path d={painted.planes[index].knots} />
                        </g>
                    ))}
                </svg>
            )}
        </div>
    );
}
