'use client';

import { useMemo, useRef, useSyncExternalStore, type CSSProperties } from 'react';
import { useBranchWind } from './branch-wind';
import type { Point } from './ink-brush';
import { paintPine } from './ink-pine';
import { paintPlum } from './ink-plum';
import { ORCHID_ROCK_VIEW, ORCHID_VIEW, paintOrchid, paintRock } from './ink-orchid';

/**
 * Branches peintes qui entrent par un bord de la page, comme dans les estampes : un pin au-dessus des projets
 * (sa branche descend vers la première carte et guide le regard), une grosse branche de prunier en fleurs qui
 * entre par le coin du contact. Dessins calculés dans le navigateur (pas dans le HTML, pour qu'il reste léger),
 * derrière le contenu. Ils se balancent au vent, frémissent sous le curseur et perdent parfois un pétale ou
 * une aiguille ; tout s'arrête avec « réduire les animations ».
 */
const subscribeNothing = () => () => {};
const usePainted = () => useSyncExternalStore(subscribeNothing, () => true, () => false);

const PINE_VIEW: [number, number, number, number] = [0, -40, 440, 280];
const PLUM_VIEW: [number, number, number, number] = [0, 0, 360, 640];
/** Point d'attache, rang dans la vague (0 à gauche, 1 à droite) et amplitude propre de chaque rameau. */
const sprigStyle = (at: Point, index: number) => ({
    transformOrigin: `${at[0]}px ${at[1]}px`, '--wave': (index * 5) % 11, '--x': (at[0] / PLUM_VIEW[2]).toFixed(2),
    '--amp': (0.75 + ((index * 7) % 5) * 0.12).toFixed(2),
} as CSSProperties);

export function PineBranch({ className }: { className?: string }) {
    if (!usePainted()) return null;
    return <PinePainting className={className} />;
}

function PinePainting({ className }: { className?: string }) {
    const pine = useMemo(() => paintPine(), []);
    const spots = useMemo<Point[]>(() => pine.pads.map(pad => pad.at), [pine]);
    const ref = useRef<SVGSVGElement>(null);
    useBranchWind(ref, 'pine', spots, PINE_VIEW);
    const pad = (at: Point, index: number) => ({ transformOrigin: `${at[0]}px ${at[1]}px`, '--wave': index % 7 } as CSSProperties);
    return (
        <svg ref={ref} viewBox={PINE_VIEW.join(' ')} className={className} aria-hidden="true" focusable="false" fill="currentColor">
            <defs>
                <filter id="pine-wash" x="-5%" y="-5%" width="110%" height="110%">
                    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="6" result="moved" />
                    <feGaussianBlur in="moved" stdDeviation=".8" />
                </filter>
                <filter id="pine-rough" x="-5%" y="-5%" width="110%" height="110%">
                    <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="7" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" />
                </filter>
                {/* Masse du feuillage : un lavis olive qui a coulé dans le papier. */}
                <filter id="pine-cushion" x="-20%" y="-20%" width="140%" height="140%">
                    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="5" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="6" result="moved" />
                    <feGaussianBlur in="moved" stdDeviation="1.6" />
                </filter>
            </defs>
            <g className="ink-sway" style={{ transformOrigin: '440px 30px' }}>
                <g className="ink-gust" style={{ transformOrigin: '440px 30px' }}>
                    <g filter="url(#pine-wash)"><path d={pine.wash} className="ink-pine-wash" /></g>
                    <g filter="url(#pine-cushion)" className="ink-pine-cushion">{pine.pads.map((p, i) => <path key={i} d={p.wash} />)}</g>
                    {pine.pads.map((p, i) => (
                        <g key={i} className="ink-pad" style={pad(p.at, i)}><g className="ink-pad-shake" style={pad(p.at, i)}>
                            <path d={p.light} className="ink-pine-light" />
                        </g></g>
                    ))}
                    <g filter="url(#pine-rough)">
                        <path d={pine.dense} />
                        <path d={pine.light} opacity=".5" />
                        <path d={pine.twigs} opacity=".9" />
                    </g>
                    {pine.pads.map((p, i) => (
                        <g key={i} className="ink-pad" style={pad(p.at, i)}><g className="ink-pad-shake" style={pad(p.at, i)}>
                            <path d={p.mid} className="ink-pine-mid" />
                            <path d={p.dark} className="ink-pine-dark" />
                        </g></g>
                    ))}
                </g>
            </g>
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
    const ref = useRef<SVGSVGElement>(null);
    useBranchWind(ref, 'plum', plum.spots, PLUM_VIEW);
    return (
        <svg ref={ref} viewBox={PLUM_VIEW.join(' ')} className={className} aria-hidden="true" focusable="false" fill="currentColor">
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
                <filter id="plum-blush" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation=".75" />
                </filter>
            </defs>
            <g className="ink-sway" style={{ transformOrigin: '40px 640px' }}><g className="ink-gust" style={{ transformOrigin: '40px 640px' }}>
            <g filter="url(#plum-wash)"><path d={plum.wash} className="ink-plum-wash" /></g>
            <g filter="url(#plum-mottle)"><path d={plum.mottle} className="ink-plum-wash" /></g>
            <g filter="url(#plum-rough)">
                <path d={plum.dense} />
                <path d={plum.light} opacity=".5" />
                <path d={plum.specks} opacity=".85" />
            </g>
            <path d={plum.fallen} className="ink-plum-fallen" />
            </g></g>
            {/* Les gerbes : chaque rameau et ses fleurs bougent seuls, autour de leur point d'attache. */}
            {plum.sprigs.map((sprig, i) => (
                <g key={i} className="ink-sprig" style={sprigStyle(sprig.origin, i)}><g className="ink-sprig-shake" style={sprigStyle(sprig.origin, i)}>
                    <path d={sprig.twigs} opacity=".85" />
                    <path d={sprig.petals} className="ink-plum-petals" />
                    <g filter="url(#plum-blush)"><path d={sprig.blush} className="ink-plum-blush" /></g>
                    <path d={sprig.rims} className="ink-plum-rims" />
                    <path d={sprig.buds} className="ink-plum-buds" />
                    <path d={sprig.stamens} className="ink-plum-stamens" />
                </g></g>
            ))}
        </svg>
    );
}

export function OrchidSprig({ className, rock = false }: { className?: string; rock?: boolean }) {
    if (!usePainted()) return null;
    return <OrchidPainting className={className} rock={rock} />;
}

/** Orchidée près d'« À propos » : feuilles et tige se balancent à peine, autour de la touffe. */
function OrchidPainting({ className, rock }: { className?: string; rock: boolean }) {
    const orchid = useMemo(() => paintOrchid(), []);
    const stone = useMemo(() => (rock ? paintRock() : null), [rock]);
    return (
        <svg viewBox={(rock ? ORCHID_ROCK_VIEW : ORCHID_VIEW).join(' ')} className={className} aria-hidden="true" focusable="false" fill="currentColor">
            <defs>
                <filter id="orchid-rough" x="-5%" y="-5%" width="110%" height="110%">
                    <feTurbulence type="fractalNoise" baseFrequency=".11" numOctaves="2" seed="3" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.6" />
                </filter>
                {/* Le pied de la pierre se fond dans le lavis du sol. */}
                <linearGradient id="orchid-stone-fade-ramp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="white" />
                    <stop offset=".55" stopColor="white" />
                    <stop offset="1" stopColor="white" stopOpacity="0" />
                </linearGradient>
                <mask id="orchid-stone-fade" maskUnits="userSpaceOnUse" x="0" y="296" width="240" height="56">
                    <rect x="0" y="296" width="240" height="56" fill="url(#orchid-stone-fade-ramp)" />
                </mask>
                <filter id="orchid-stone" x="-10%" y="-20%" width="120%" height="140%">
                    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="8" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" result="moved" />
                    <feGaussianBlur in="moved" stdDeviation="1.2" />
                </filter>
                <filter id="orchid-wash" x="-20%" y="-20%" width="140%" height="140%">
                    <feTurbulence type="fractalNoise" baseFrequency=".08" numOctaves="2" seed="6" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" result="moved" />
                    <feGaussianBlur in="moved" stdDeviation=".45" />
                </filter>
            </defs>
            <g className="ink-sway" style={{ transformOrigin: '70px 316px' }}>
                <g filter="url(#orchid-rough)">
                    <path d={orchid.leavesDense} />
                    <path d={orchid.leavesLight} opacity=".82" />
                    <path d={orchid.sheaths} opacity=".9" />
                    <path d={orchid.stemDense} className="ink-orchid-stem" />
                    <path d={orchid.stemLight} className="ink-orchid-stem" opacity=".6" />
                    <path d={orchid.nodes} className="ink-orchid-stem" />
                </g>
                {orchid.blooms.map((bloom, index) => (
                    <g key={index} className={`ink-orchid-bloom ink-orchid-bloom-${index}`}>
                        <g filter="url(#orchid-wash)">
                            <path d={bloom.petals} className="ink-orchid-petals" />
                            <path d={bloom.blush} className="ink-orchid-rims" opacity=".5" />
                            <path d={bloom.rims} className="ink-orchid-rims" />
                        </g>
                        <path d={bloom.hearts} className="ink-orchid-heart" />
                    </g>
                ))}
            </g>
            {stone && <g className="ink-orchid-stone-group" mask="url(#orchid-stone-fade)">
                <g filter="url(#orchid-stone)"><path d={stone.wash} className="ink-orchid-stone" /></g>
                <g filter="url(#orchid-rough)">
                    <path d={stone.dense} />
                    <path d={stone.light} opacity=".55" />
                    <path d={stone.moss} opacity=".9" />
                </g>
            </g>}
        </svg>
    );
}
