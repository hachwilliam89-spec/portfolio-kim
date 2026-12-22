'use client';

import { useMemo, useRef, useSyncExternalStore, type CSSProperties } from 'react';
import { useBakedInk } from '@/lib/ink/use-baked-ink';
import { useBranchRelief } from './branch-relief';
import { useBranchWind } from './branch-wind';
import { CRANE } from '@/features/landscape/birds/ink-birds';
import { cranePaper } from '@/features/landscape/ink-paper';
import { usePineBird } from '@/features/landscape/birds/pine-bird';
import type { Point } from '@/lib/ink/ink-brush';
import { paintPine } from './ink-pine';
import { paintPlum } from './ink-plum';
import { paintSakura, SAKURA_VIEW } from './ink-sakura';
import { SakuraButterfly } from './SakuraButterfly';
import { RedPanda } from '@/features/landscape/red-panda/RedPanda';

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
    '--amp': (1.4 + ((index * 7) % 5) * 0.2).toFixed(2),
} as CSSProperties);

/**
 * Pétales en l'air : hors du dessin de la branche (ils ne suivent pas son balancement), chacun dérive seul,
 * à son rythme, en tournant un peu.
 */
function Drifting({ shapes, className, depth }: { shapes: string[]; className: string; depth: number }) {
    return (
        <g className="ink-relief" style={{ '--depth': depth } as CSSProperties}>
            {shapes.map((d, k) => (
                <path key={k} d={d} className={`ink-drift ${className}`}
                    style={{ animationDuration: `${6.5 + (k * 37 % 11) * 0.45}s`, animationDelay: `${-((k * 2.3) % 9)}s` }} />
            ))}
        </g>
    );
}

export function PineBranch({ className }: { className?: string }) {
    if (!usePainted()) return null;
    return <PinePainting className={className} />;
}

function PinePainting({ className }: { className?: string }) {
    const pine = useMemo(() => paintPine(), []);
    const spots = useMemo<Point[]>(() => pine.pads.map(pad => pad.at), [pine]);
    const ref = useRef<SVGSVGElement>(null);
    useBranchWind(ref, 'pine', spots, PINE_VIEW);
    useBranchRelief(ref);
    useBakedInk(ref);
    usePineBird(ref, spots, PINE_VIEW);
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
                {/* Ressort : la branche ploie et rebondit quand l'oiseau caché s'envole (pine-bird.ts). */}
                <g className="ink-spring" style={{ transformOrigin: '440px 30px' }}>
                <g className="ink-gust" style={{ transformOrigin: '440px 30px' }}>
                    <g className="ink-relief" style={{ '--depth': -1 } as CSSProperties}>
                        <g data-bake-ink="" filter="url(#pine-wash)"><path d={pine.wash} className="ink-pine-wash" /></g>
                        <g data-bake-ink="" filter="url(#pine-cushion)" className="ink-pine-cushion">{pine.pads.map((p, i) => <path key={i} d={p.wash} />)}</g>
                    </g>
                    <g className="ink-relief" style={{ '--depth': .8 } as CSSProperties}>
                    {pine.pads.map((p, i) => (
                        <g key={i} className="ink-pad" data-pad={i} style={pad(p.at, i)}><g className="ink-pad-shake" style={pad(p.at, i)}>
                            <path d={p.light} className="ink-pine-light" />
                        </g></g>
                    ))}
                    </g>
                    <g data-bake-ink="" filter="url(#pine-rough)">
                        <path d={pine.dense} />
                        <path d={pine.light} opacity=".5" />
                        <path d={pine.twigs} opacity=".9" />
                    </g>
                    <g className="ink-relief" style={{ '--depth': .8 } as CSSProperties}>
                    {pine.pads.map((p, i) => (
                        <g key={i} className="ink-pad" data-pad={i} style={pad(p.at, i)}><g className="ink-pad-shake" style={pad(p.at, i)}>
                            <path d={p.mid} className="ink-pine-mid" />
                            <path d={p.dark} className="ink-pine-dark" />
                        </g></g>
                    ))}
                    </g>
                    {/* La grue de Kim, posée sur la branche, devant les aiguilles : au clic, elle s'envole (pine-bird.ts). */}
                    <svg className="ink-crane" x={CRANE.perch.x} y={CRANE.perch.y} width={CRANE.frame[0] * CRANE.perch.scale}
                        height={CRANE.frame[1] * CRANE.perch.scale} viewBox={`0 0 ${CRANE.frame[0]} ${CRANE.frame[1]}`} overflow="hidden">
                        <rect data-crane-anchor="" x={CRANE.anchor[0] - .5} y={CRANE.anchor[1] - .5}
                            width="1" height="1" visibility="hidden" />
                        <rect data-crane-scale="" x={CRANE.anchor[0] + CRANE.scaleRuler - .5} y={CRANE.anchor[1] - .5}
                            width="1" height="1" visibility="hidden" />
                        <mask id="pine-crane-fill" maskUnits="userSpaceOnUse" x="0" y="0" width={CRANE.frame[0]} height={CRANE.frame[1]} style={{ maskType: 'alpha' }}>
                            <image href={CRANE.fill} width={CRANE.frame[0] * CRANE.poses} height={CRANE.frame[1]} />
                        </mask>
                        <mask id="pine-crane" maskUnits="userSpaceOnUse" x="0" y="0" width={CRANE.frame[0]} height={CRANE.frame[1]} style={{ maskType: 'alpha' }}>
                            <image href={CRANE.src} width={CRANE.frame[0] * CRANE.poses} height={CRANE.frame[1]} />
                        </mask>
                        {/* Coupe en biais au creux du cou. Les deux traits se recouvrent légèrement au pivot. */}
                        <defs>
                            <g id="pine-crane-ink">
                                <path d={cranePaper(0)} fillRule="evenodd" mask="url(#pine-crane-fill)" fill="var(--color-washi)" />
                                <rect width={CRANE.frame[0]} height={CRANE.frame[1]} mask="url(#pine-crane)" />
                            </g>
                            <clipPath id="pine-crane-chest"><path d="M0 135H130L140 124H360V320H0Z" /></clipPath>
                            <clipPath id="pine-crane-body"><path d="M0 113H94L119 83L165 106H360V320H0Z" /></clipPath>
                            <clipPath id="pine-crane-head"><path d="M0 0H360V110H165L119 87L94 117H0Z" /></clipPath>
                        </defs>
                        <path data-neck-paper="" fill="var(--color-washi)" />
                        <path data-neck-ink="" />
                        <use data-crane-body="" href="#pine-crane-ink" clipPath="url(#pine-crane-body)" />
                        <g className="ink-crane-head">
                            <g data-crane-skull="">
                                <use href="#pine-crane-ink" clipPath="url(#pine-crane-head)" />
                            </g>
                        </g>
                    </svg>
                </g>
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
    useBranchRelief(ref);
    useBakedInk(ref);
    return (<>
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
            <g className="ink-relief" style={{ '--depth': -1 } as CSSProperties}>
                <g data-bake-ink="" filter="url(#plum-wash)"><path d={plum.wash} className="ink-plum-wash" /></g>
                <g data-bake-ink="" filter="url(#plum-mottle)"><path d={plum.mottle} className="ink-plum-wash" /></g>
            </g>
            <g data-bake-ink="" filter="url(#plum-rough)">
                <path d={plum.dense} />
                <path d={plum.light} opacity=".5" />
                <path d={plum.specks} opacity=".85" />
            </g>
            </g></g>
            <Drifting shapes={plum.fallen} className="ink-plum-fallen" depth={1.4} />
            {/* Les gerbes : chaque rameau et ses fleurs bougent seuls, autour de leur point d'attache. */}
            <g className="ink-relief" style={{ '--depth': 1 } as CSSProperties}>
            {plum.sprigs.map((sprig, i) => (
                <g key={i} className="ink-sprig" style={sprigStyle(sprig.origin, i)}><g className="ink-sprig-shake" style={sprigStyle(sprig.origin, i)}>
                    <path d={sprig.twigs} opacity=".85" />
                    <path d={sprig.petals} className="ink-plum-petals" />
                    <g data-bake-ink="" filter="url(#plum-blush)"><path d={sprig.blush} className="ink-plum-blush" /></g>
                    <path d={sprig.rims} className="ink-plum-rims" />
                    <path d={sprig.buds} className="ink-plum-buds" />
                    <path d={sprig.stamens} className="ink-plum-stamens" />
                </g></g>
            ))}
            </g>
        </svg>
        {/* Le panda roux de Kim, sur la branche qui quitte le tronc. */}
        <RedPanda />
    </>);
}

export function SakuraBranch({ className }: { className?: string }) {
    if (!usePainted()) return null;
    return <SakuraPainting className={className} />;
}

/** Branche de cerisier au-dessus d'« À propos » : chaque rameau fleuri bouge seul au vent. */
function SakuraPainting({ className }: { className?: string }) {
    const sakura = useMemo(() => paintSakura(), []);
    const ref = useRef<SVGSVGElement>(null);
    useBranchWind(ref, 'sakura', sakura.spots, SAKURA_VIEW);
    useBranchRelief(ref);
    useBakedInk(ref);
    const cluster = (at: Point, index: number) => ({
        transformOrigin: `${at[0]}px ${at[1]}px`, '--wave': (index * 5) % 11, '--x': (at[0] / SAKURA_VIEW[2]).toFixed(2),
        // Les fleurs pendent au bout de longs pédoncules : elles se balancent plus que les rameaux du prunier.
        '--amp': (2.6 + ((index * 7) % 5) * 0.4).toFixed(2),
    } as CSSProperties);
    return (<>
        <svg ref={ref} viewBox={SAKURA_VIEW.join(' ')} className={className} aria-hidden="true" focusable="false" fill="currentColor">
            <defs>
                <filter id="sakura-wash" x="-5%" y="-5%" width="110%" height="110%">
                    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="6" result="moved" />
                    <feGaussianBlur in="moved" stdDeviation=".8" />
                </filter>
                <filter id="sakura-rough" x="-5%" y="-5%" width="110%" height="110%">
                    <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="7" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" />
                </filter>
                {/* Pétales : lavis mouillé, bord qui a bu le papier ; le rouge du cœur diffuse davantage. */}
                <filter id="sakura-wet" x="-20%" y="-20%" width="140%" height="140%">
                    <feTurbulence type="fractalNoise" baseFrequency=".08" numOctaves="2" seed="5" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.6" result="moved" />
                    <feGaussianBlur in="moved" stdDeviation=".5" />
                </filter>
                <filter id="sakura-pool" x="-30%" y="-30%" width="160%" height="160%">
                    <feTurbulence type="fractalNoise" baseFrequency=".1" numOctaves="2" seed="8" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" result="moved" />
                    <feGaussianBlur in="moved" stdDeviation="1.1" />
                </filter>
            </defs>
            <g className="ink-sway" style={{ transformOrigin: '0px 22px' }}><g className="ink-gust" style={{ transformOrigin: '0px 22px' }}>
                <g className="ink-relief" style={{ '--depth': -1 } as CSSProperties}><g data-bake-ink="" filter="url(#sakura-wash)"><path d={sakura.wash} className="ink-sakura-wash" /></g></g>
                <g data-bake-ink="" filter="url(#sakura-rough)">
                    <path d={sakura.dense} />
                    <path d={sakura.light} opacity=".5" />
                    <path d={sakura.knots} />
                </g>
            <g className="ink-relief" style={{ '--depth': 1 } as CSSProperties}>
            {sakura.clusters.map((c, i) => (
                <g key={i} className="ink-sprig" style={cluster(c.origin, i)}><g className="ink-sprig-shake" style={cluster(c.origin, i)}>
                    <path d={c.twigs} opacity=".9" />
                    <g data-bake-ink="" filter="url(#sakura-wet)">
                        <path d={c.pale} className="ink-sakura-pale" />
                        <path d={c.overlap} className="ink-sakura-pale" />
                    </g>
                    <g data-bake-ink="" filter="url(#sakura-pool)">
                        <path d={c.mid} className="ink-sakura-mid" />
                        <path d={c.core} className="ink-sakura-core" />
                    </g>
                    <path d={c.rims} className="ink-sakura-rims" />
                    <path d={c.buds} className="ink-sakura-bud" />
                    <path d={c.ink} className="ink-sakura-stamens" />
                </g></g>
            ))}
            </g>
            </g></g>
            <g filter="url(#sakura-wet)">
                <Drifting shapes={sakura.fallen} className="ink-sakura-fallen" depth={1.6} />
                <Drifting shapes={sakura.flecks} className="ink-sakura-fleck" depth={1.3} />
            </g>
        </svg>
        {/* Un papillon à l'encre qui voltige autour de la branche et se pose sur ses fleurs. */}
        <SakuraButterfly svgRef={ref} spots={sakura.blooms} view={SAKURA_VIEW} />
    </>);
}
