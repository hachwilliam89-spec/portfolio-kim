'use client';

import type { Point } from './ink-brush';
import { useSumi } from '@/lib/sumi';

/**
 * Souvenir du Dragon céleste gagné à la 404 : un trésor du dragon, confié à Pip. C'est la perle flamboyante des
 * dragons, posée sur un petit nuage ruyi à l'encre, près de sa place dans les bambous. Ses flammes ondulent et
 * elle luit plus fort la nuit (immobile sur téléphone et en mouvement réduit, bloc final de ink-landscape.css).
 */
export default function DragonTreasure({ at, scale }: { at: Point; scale: number }) {
    const { seals } = useSumi();
    if (seals.dragon === undefined) return null;
    return (
        <g className="dragon-treasure" transform={`translate(${at[0]} ${at[1]}) scale(${scale})`} aria-hidden="true">
            <defs>
                <radialGradient id="dragon-treasure-halo">
                    <stop offset="0" stopColor="#ffd27a" stopOpacity="1" />
                    <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
                </radialGradient>
            </defs>
            <circle className="dragon-treasure-glow" cx="0" cy="-22" r="30" fill="url(#dragon-treasure-halo)" />
            {/* Le nuage ruyi : deux volutes au pinceau, un lavis pâle dessous. */}
            <path d="M-24 0Q-30 -8 -21 -11Q-17 -18 -9 -13Q-2 -19 5 -13Q14 -18 18 -10Q28 -9 24 0Z" fill="currentColor" fillOpacity=".12" />
            <path d="M-24 0Q-31 -8 -21 -11Q-18 -17 -11 -14M-9 -13Q-2 -19 5 -13M5 -13Q14 -19 18 -10Q27 -9 24 0M-14 -5Q-9 -9 -5 -5Q-1 -1 3 -5"
                fill="none" stroke="currentColor" strokeOpacity=".8" strokeWidth="1.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            {/* Les flammes de la perle. */}
            <g className="dragon-treasure-flames">
                <path d="M-8 -20Q-15 -34 -6 -46Q-8 -36 -2 -32Q-1 -42 6 -50Q4 -38 9 -33Q15 -38 13 -46Q20 -32 9 -20Z" />
            </g>
            <circle className="dragon-treasure-pearl" cx="0" cy="-22" r="9" />
            <circle cx="-3" cy="-25.5" r="2.6" fill="#fffbe9" fillOpacity=".9" />
            <path d="M-6 -15Q0 -12 6 -16" fill="none" stroke="#8a5212" strokeOpacity=".55" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </g>
    );
}
