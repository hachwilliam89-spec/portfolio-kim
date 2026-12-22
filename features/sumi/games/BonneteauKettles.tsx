'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { HIDEOUTS } from '@/features/sumi/ink-hideouts';
import { KETTLE_SCALE, SLOTS, type Bonneteau, type Shuffle } from './useBonneteau';

/**
 * Les trois bouilloires du bonneteau, peintes comme les cachettes du cache-cache (sans filtre : on peut les
 * déplacer à chaque image sans rien recalculer). Pendant le mélange, une boucle d'animation les fait glisser
 * deux par deux en arc, l'une passant derrière (plus haut), l'autre devant ; React ne touche alors plus à leur
 * position. Au soulèvement, la bouilloire monte et penche, découvrant la marche (ou le tanuki).
 */

const KETTLE = HIDEOUTS.kettle[0];
const ARC = 42;

/** Position (x, y) de chaque bouilloire à l'instant t (ms) d'un mélange. */
function positions({ from, swaps, ms }: Shuffle, t: number) {
    const order = [...from];
    const index = Math.min(swaps.length, Math.floor(t / ms));
    for (let k = 0; k < index; k++) {
        const [a, b] = swaps[k];
        [order[a], order[b]] = [order[b], order[a]];
    }
    const at = order.map((_, kettle) => ({ ...SLOTS[order.indexOf(kettle)], size: 1 }));
    if (index < swaps.length) {
        const [a, b] = swaps[index];
        const u = (t - index * ms) / ms;
        const ease = u * u * (3 - 2 * u);
        const arc = Math.sin(u * Math.PI);
        // Le dernier groupe peint passe au premier plan, même si les places sont inversées.
        for (const [start, end] of [[a, b], [b, a]]) {
            const near = order[start] > order[end];
            at[order[start]] = {
                x: SLOTS[start].x + (SLOTS[end].x - SLOTS[start].x) * ease,
                y: SLOTS[start].y + ARC * arc * (near ? 0.53 : -1),
                size: 1 + arc * (near ? 0.06 : -0.1),
            };
        }
    }
    return at;
}

const place = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${KETTLE_SCALE * size})`;

export default function BonneteauKettles({ game, label }: { game: Bonneteau; label: string }) {
    const nodes = useRef<(SVGGElement | null)[]>([]);
    const { shuffle } = game;

    useEffect(() => {
        if (!shuffle) return;
        const begin = performance.now();
        let frame = 0;
        const tick = () => {
            const t = performance.now() - begin;
            const at = positions(shuffle, t);
            nodes.current.forEach((node, kettle) => node?.setAttribute('transform', place(at[kettle])));
            if (t < shuffle.swaps.length * shuffle.ms) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [shuffle]);

    if (game.phase === 'idle') return null;
    const guessing = game.stage === 'guess';
    // Pendant le mélange, la position de départ ; la boucle d'animation prend le relais.
    const start = shuffle ? shuffle.from : game.order;
    return (
        <g className="ink-kettles" data-stage={game.stage ?? undefined}>
            {(guessing ? game.order : [0, 1, 2]).map(kettle => (
                <g key={kettle} ref={node => { nodes.current[kettle] = node; }} transform={place(SLOTS[start.indexOf(kettle)])}
                    data-dev-inside={process.env.NODE_ENV !== 'production' && game.inside === kettle ? '' : undefined}
                    className="ink-hide" role={guessing ? 'button' : undefined} tabIndex={guessing ? 0 : -1} aria-label={guessing ? `${label} ${start.indexOf(kettle) + 1}` : undefined}
                    onClick={() => game.choose(kettle)}
                    onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); game.choose(kettle); } }}>
                    <ellipse cx="0" cy="-1" rx={KETTLE.half * 1.05} ry="4" className="ink-hide-ground" />
                    <g className="ink-kettle-lift" data-lifted={game.lifted.includes(kettle) || undefined} style={{ '--i': kettle } as CSSProperties}>
                        {KETTLE.parts.map((part, key) => (
                            <path key={key} d={part.d} className={`ink-hide-${part.tone}${part.outline ? ' ink-hide-outline' : ''}`} />
                        ))}
                    </g>
                    <rect x={-KETTLE.half - 10} y={-KETTLE.height - 14} width={2 * KETTLE.half + 20} height={KETTLE.height + 20} fill="transparent" />
                </g>
            ))}
        </g>
    );
}
