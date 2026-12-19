'use client';

import { HIDEOUTS } from './ink-hideouts';
import { useSumi } from '@/lib/sumi';
import './pip-treasures.css';

/**
 * Les trophées de la 404, que Pip garde avec lui au lieu de les laisser dans le décor (idée de Kim) :
 * - la perle flamboyante du Dragon céleste flotte à côté de sa tête sur son petit nuage ruyi, et la nuit elle
 *   lui sert de lanterne (sa lueur s'élargit et réchauffe le coin où il dort) ;
 * - la bouilloire de Sumi (bonneteau) est posée près de lui et fume pendant qu'il code.
 * Dessinés du côté où il y a de la place (side), immobiles sur téléphone et en mouvement réduit (pip-treasures.css).
 */
const KETTLE = HIDEOUTS.kettle[1];

export default function PipTreasures({ side, height, settled, coding }: {
    side: 'left' | 'right';
    /** Hauteur du dessin de Pip, en pixels. */
    height: number;
    /** Pip est posé (ni course, ni escalade) : la perle le suit seulement quand il s'arrête. */
    settled: boolean;
    /** Pip code ou réfléchit devant son ordi : la bouilloire fume à côté de lui. */
    coding: boolean;
}) {
    const { seals } = useSumi();
    const pearl = seals.dragon !== undefined;
    const kettle = seals.bonneteau !== undefined;
    if (!pearl && !kettle) return null;
    const outside = side === 'left' ? 'right-[86%]' : 'left-[86%]';
    return (
        <>
            {pearl && (
                <span aria-hidden="true" data-pip-pearl data-shown={settled || undefined}
                    className={`pip-pearl pointer-events-none absolute top-[-6%] ${side === 'left' ? 'right-[80%]' : 'left-[80%]'}`}
                    style={{ width: height * .4, height: height * .4 * 56 / 64 }}>
                    <svg viewBox="-32 -54 64 56" className="h-full w-full overflow-visible">
                        <defs>
                            <radialGradient id="pip-pearl-halo">
                                <stop offset="0" stopColor="#ffd27a" stopOpacity="1" />
                                <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
                            </radialGradient>
                        </defs>
                        <circle className="pip-pearl-glow" cx="0" cy="-22" r="30" fill="url(#pip-pearl-halo)" />
                        {/* Le nuage ruyi : deux volutes au pinceau, un lavis pâle dessous. */}
                        <path d="M-24 0Q-30 -8 -21 -11Q-17 -18 -9 -13Q-2 -19 5 -13Q14 -18 18 -10Q28 -9 24 0Z" fill="currentColor" fillOpacity=".12" />
                        <path d="M-24 0Q-31 -8 -21 -11Q-18 -17 -11 -14M-9 -13Q-2 -19 5 -13M5 -13Q14 -19 18 -10Q27 -9 24 0M-14 -5Q-9 -9 -5 -5Q-1 -1 3 -5"
                            fill="none" stroke="currentColor" strokeOpacity=".8" strokeWidth="1.4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                        <g className="pip-pearl-flames">
                            <path d="M-8 -20Q-15 -34 -6 -46Q-8 -36 -2 -32Q-1 -42 6 -50Q4 -38 9 -33Q15 -38 13 -46Q20 -32 9 -20Z" />
                        </g>
                        <circle className="pip-pearl-core" cx="0" cy="-22" r="9" />
                        <circle cx="-3" cy="-25.5" r="2.6" fill="#fffbe9" fillOpacity=".9" />
                        <path d="M-6 -15Q0 -12 6 -16" fill="none" stroke="#8a5212" strokeOpacity=".55" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                    </svg>
                </span>
            )}
            {kettle && (
                <span aria-hidden="true" data-pip-kettle data-shown={coding || undefined}
                    className={`pip-kettle pointer-events-none absolute bottom-[2%] ${outside}`}
                    style={{ width: height * .3, height: height * .3 * 94 / 64 }}>
                    <svg viewBox="-32 -92 64 94" className="h-full w-full overflow-visible">
                        {KETTLE.parts.map((part, key) => (
                            <path key={key} d={part.d} className={`pip-kettle-${part.tone}`}
                                stroke={part.outline ? 'currentColor' : undefined} strokeOpacity={part.outline ? .75 : undefined}
                                strokeWidth={part.outline ? 1.3 : undefined} vectorEffect={part.outline ? 'non-scaling-stroke' : undefined} />
                        ))}
                        <g className="pip-kettle-steam" fill="none" stroke="currentColor" strokeLinecap="round">
                            {[-5, 1, 7].map((x, index) => (
                                <path key={x} d={`M${x} -56q-5 -8 0 -16t0 -16t0 -14`} strokeWidth={1.6 - index * .3} style={{ animationDelay: `${index * -1.1}s` }} />
                            ))}
                        </g>
                    </svg>
                </span>
            )}
        </>
    );
}
