'use client';

import { useMemo, useRef, useSyncExternalStore, type CSSProperties } from 'react';
import { useBranchWind } from './branch-wind';
import type { Point } from './ink-brush';
import { paintPine } from './ink-pine';
import { paintPlum } from './ink-plum';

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
            <g className="ink-sway" style={{ transformOrigin: '40px 640px' }}><g className="ink-gust" style={{ transformOrigin: '40px 640px' }}>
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
            </g></g>
        </svg>
    );
}
