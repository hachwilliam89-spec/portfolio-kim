'use client';

import { HIDEOUTS } from '@/features/sumi/ink-hideouts';
import { useSumi } from '@/features/sumi/storage';
import './pip-treasures.css';

/**
 * Les trophées de la 404, que Pip garde avec lui au lieu de les laisser dans le décor (idée de Kim) :
 * - la perle flamboyante du Dragon céleste flotte à côté de sa tête sur son petit nuage ruyi, et la nuit elle
 *   lui sert de lanterne (sa lueur s'élargit et réchauffe le coin où il dort) ;
 * - la bouilloire de Sumi (bonneteau) est posée près de lui et fume pendant qu'il code.
 * Dessinés du côté où il y a de la place (side), immobiles sur téléphone et en mouvement réduit (pip-treasures.css).
 */
const KETTLE = HIDEOUTS.kettle[1];

/** Une volute de nuage : spirale qui part du bord du lobe, passe par-dessus et s'enroule vers son cœur. */
function curl(cx: number, cy: number, radius: number, turns: number, start: number, direction: 1 | -1) {
    const points: string[] = [];
    for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const angle = start + direction * turns * 2 * Math.PI * t;
        const r = radius * (1 - .86 * t ** .85);
        points.push(`${(cx + r * Math.cos(angle)).toFixed(1)} ${(cy + r * Math.sin(angle)).toFixed(1)}`);
    }
    return `M${points.join(' L')}`;
}

/** Le nuage ruyi (xiangyun) de la perle : trois lobes [x, y, rayon], leurs volutes, le trait du dessous et la traîne. */
const CLOUD = {
    lobes: [[-14, -6, 7.3], [0, -9, 9.8], [15, -6, 7.3]] as const,
    curls: [curl(-14, -6, 7.5, 1.35, Math.PI * .92, 1), curl(0, -9, 10, 1.3, Math.PI * .95, 1), curl(15, -6, 7.5, 1.35, Math.PI * .08, -1)],
    base: 'M-22 1.2C-14 2.4 -6 1.6 1 1.9C9 2.2 16 1.6 23 .4',
    trail: 'M-20 0C-30 1 -38 -3 -50 -1C-41 -6 -30 -4 -21 -3Z',
    trail2: 'M-18 1.5C-27 4 -35 3 -44 6C-36 1 -27 1 -18 0Z',
};

export default function PipTreasures({ side, height, settled, coding, reaching, watching }: {
    reaching: boolean;
    watching: boolean;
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
                <span aria-hidden="true" data-pip-pearl data-reach={reaching || undefined} data-shown={settled || undefined}
                    className={`pip-pearl pointer-events-none absolute top-[-8%] ${side === 'left' ? 'right-[86%]' : 'left-[86%]'}`}
                    style={{ width: height * .6, height: height * .6 * 60 / 84, transform: side === 'right' ? 'scaleX(-1)' : undefined }}>
                    <svg viewBox="-54 -56 84 60" className="h-full w-full overflow-visible">
                        <defs>
                            <radialGradient id="pip-pearl-halo">
                                <stop offset="0" stopColor="#ffd27a" stopOpacity="1" />
                                <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
                            </radialGradient>
                        </defs>
                        <g className="pip-pearl-drift">
                            <circle className="pip-pearl-glow" cx="0" cy="-24" r="30" fill="url(#pip-pearl-halo)" />
                            {/* Le nuage xiangyun : trois volutes qui s'enroulent, un lavis pâle, deux filets de traîne. */}
                            <g className="pip-cloud">
                                <g className="pip-cloud-trail" fill="currentColor">
                                    <path d={CLOUD.trail} fillOpacity=".45" />
                                    <path d={CLOUD.trail2} fillOpacity=".28" />
                                </g>
                                <g className="pip-cloud-paper">{CLOUD.lobes.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}<rect x="-21" y="-6" width="43" height="7.4" rx="3" /></g>
                                <g fill="currentColor" opacity=".09">{CLOUD.lobes.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}<rect x="-21" y="-6" width="43" height="7.4" rx="3" /></g>
                                <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
                                    {CLOUD.curls.map((d, index) => (
                                        <path key={index} d={d} strokeWidth={index === 1 ? 1.5 : 1.3} strokeOpacity=".85" vectorEffect="non-scaling-stroke" />
                                    ))}
                                    <path d={CLOUD.base} strokeWidth="1" strokeOpacity=".5" vectorEffect="non-scaling-stroke" />
                                </g>
                            </g>
                            <g className="pip-pearl-bob">
                                <g className="pip-pearl-flames">
                                    <path d="M-8 -22Q-15 -36 -6 -48Q-8 -38 -2 -34Q-1 -44 6 -52Q4 -40 9 -35Q15 -40 13 -48Q20 -34 9 -22Z" />
                                </g>
                                <circle className="pip-pearl-core" cx="0" cy="-24" r="9" />
                                <circle cx="-3" cy="-27.5" r="2.6" fill="#fffbe9" fillOpacity=".9" />
                                <path d="M-6 -17Q0 -14 6 -18" fill="none" stroke="#8a5212" strokeOpacity=".55" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                            </g>
                        </g>
                    </svg>
                </span>
            )}
            {kettle && (
                <span aria-hidden="true" data-pip-kettle data-watch={watching || undefined} data-shown={watching || coding || undefined}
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
