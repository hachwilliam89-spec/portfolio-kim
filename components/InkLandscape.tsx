'use client';

import { Fragment, useEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { BAMBOO, BAMBOO_FOOT, BAMBOO_TAIL, FOREST_FADE, FOREST_MIST, PIP_BAMBOO_REST, PIP_LEAF_START, type BambooPlane } from './ink-bamboo';
import { useInkWind } from './ink-wind';
import { RIDGE_ART } from './ink-ridges';
import { MOON, SUN } from './ink-sky';
import { FAR_BIRD, SKY_BIRDS, SKY_WING_FRAMES, type SkyBird } from './ink-birds';
import { useSkyFlight, type SkyFlightKind } from './sky-flight';
import SkyDragon from './SkyDragon';
import SecretTorii from './SecretTorii';
import { decorStill } from '@/lib/decor-motion';
import { useBakedInk } from './use-baked-ink';
import { bakeCloud, bakeFade, bakeMist } from './ink-bake';
import { setInkPointer } from './ink-pointer';

/**
 * Le paysage est découpé en trois calques ancrés aux coins de la section :
 * - en bas à gauche, le bambou (et ses feuilles qui tombent) ;
 * - en bas à droite, les montagnes ;
 * - en haut à droite, le ciel : soleil / lune, oiseaux, étoiles.
 * Chaque calque est mis à l'échelle par la hauteur du hero (plafonnée en largeur d'écran),
 * si bien que la composition reste identique quel que soit le ratio de l'écran.
 * Les coordonnées restent celles du dessin d'origine (1440 × 900).
 *
 * Le bambou et les montagnes sont peints à l'encre (ink-brush.ts) : pinceau sec, lavis, bords humides.
 * Ces dessins sont posés dans des calques sans animation interne, pour ne pas être repeints à chaque image ;
 * étoiles, nuages, brumes et feuilles qui tombent vivent dans des calques à part.
 *
 * Relief : à l'intérieur des calques, chaque plan (étoiles, astre, crêtes, brumes, tiges de bambou)
 * porte une profondeur. Le titre est le plan de mise au point : ce qui est derrière suit le curseur,
 * ce qui est devant (le bambou) part à l'opposé, comme vu à travers une fenêtre. Au défilement,
 * le fond descend moins vite que la page et le bambou plus vite.
 */
const LEFT_WIDTH = 500;
const RIGHT_X = 560;
const RIGHT_WIDTH = 1440 - RIGHT_X;

/** Profondeur des plans, de -1 (le plus lointain) à +1 (le plus proche) ; 0 = plan du titre. */
const DEPTH = {
    stars: -1,
    // Soleil et lune : presque immobiles, un point fixe pour le regard pendant que le bambou et la brume bougent.
    sky: -0.12,
    birds: -0.65,
    cloudsLeft: -0.7,
    farRidge: -0.55,
    farMist: -0.44,
    midRidge: -0.32,
    cloudsRight: -0.3,
    nearRidge: -0.16,
    ground: -0.12,
    mist: -0.08,
    bambooFar: 0.06,
    bambooBack: 0.14,
    bambooMid: 0.3,
    leaves: 0.42,
    bambooFront: 0.55,
} as const;

/** Étoiles du mode sombre : positions dans le viewBox, hors de la zone de texte centrale. */
const STARS: { x: number; y: number; r: number; delay: number; dur: number; cross?: boolean }[] = [
    // Haut, sur toute la largeur
    { x: 60, y: 55, r: 2.2, delay: 0, dur: 3.2 },
    { x: 245, y: 40, r: 1.8, delay: 1.3, dur: 2.9, cross: true },
    { x: 480, y: 70, r: 1.8, delay: 0.6, dur: 3.7 },
    { x: 750, y: 45, r: 2.4, delay: 2.1, dur: 2.6, cross: true },
    { x: 1010, y: 60, r: 1.8, delay: 0.9, dur: 3.4 },
    { x: 1210, y: 35, r: 2.6, delay: 1.6, dur: 3.0, cross: true },
    { x: 1390, y: 85, r: 1.8, delay: 3.2, dur: 4.0 },
    // Ciel dégagé à gauche : sous la navigation et au-dessus des bambous.
    { x: 80, y: 132, r: 1.4, delay: -1.5, dur: 4.6 },
    { x: 225, y: 188, r: 1.3, delay: -2.7, dur: 5.2 },
    { x: 390, y: 118, r: 1.5, delay: -3.2, dur: 4.8 },
    { x: 115, y: 240, r: 1.6, delay: -0.8, dur: 5.6, cross: true },
    { x: 345, y: 222, r: 1.3, delay: -4.1, dur: 6.0 },
    { x: 55, y: 298, r: 1.2, delay: -2.0, dur: 4.4 },
    { x: 200, y: 282, r: 1.6, delay: -3.6, dur: 5.4 },
    { x: 305, y: 320, r: 1.4, delay: -1.3, dur: 4.9, cross: true },
    { x: 395, y: 278, r: 1.1, delay: -2.9, dur: 5.8 },
    { x: 135, y: 345, r: 1.1, delay: -4.5, dur: 6.2 },
    // Gauche, au-dessus du bambou
    { x: 35, y: 200, r: 2, delay: 2.4, dur: 3.5 },
    { x: 300, y: 150, r: 1.8, delay: 0.4, dur: 2.8, cross: true },
    { x: 170, y: 115, r: 1.6, delay: 3.8, dur: 3.3 },
    // Droite, autour de la lune et au-dessus des sommets
    { x: 1060, y: 170, r: 2, delay: 3.0, dur: 3.1, cross: true },
    { x: 1330, y: 180, r: 1.8, delay: 0.7, dur: 2.7 },
    { x: 1300, y: 330, r: 2, delay: 1.5, dur: 3.5, cross: true },
    { x: 1405, y: 260, r: 1.6, delay: 2.7, dur: 3.0 },
    { x: 1250, y: 410, r: 1.6, delay: 0.2, dur: 3.8 },
];

/** Lucioles de la nuit : point de départ et rythme de dérive, entre les tiges, à l'écart du texte. */
const FIREFLIES: { x: number; y: number; d: number; delay: number; path: 1 | 2 | 3 }[] = [
    { x: 120, y: 520, d: 17, delay: -3, path: 1 },
    { x: 250, y: 660, d: 21, delay: -9, path: 2 },
    { x: 70, y: 760, d: 19, delay: -5, path: 3 },
    { x: 300, y: 430, d: 23, delay: -14, path: 1 },
    { x: 190, y: 840, d: 20, delay: -7, path: 3 },
    { x: 40, y: 610, d: 18, delay: -11, path: 2 },
    { x: 170, y: 360, d: 22, delay: -2, path: 3 },
    { x: 280, y: 760, d: 16, delay: -16, path: 2 },
];

/** Nuages au lavis (traînées de pinceau) : à droite parmi les sommets, à gauche au-dessus des bambous. */
const CLOUDS: { x: number; y: number; scale: number; dur: number; delay: number; flip?: boolean }[] = [
    { x: 1050, y: 470, scale: 1, dur: 26, delay: 0 },
    { x: 1130, y: 615, scale: 0.85, dur: 32, delay: -9, flip: true },
    { x: 1270, y: 395, scale: 0.6, dur: 22, delay: -4 },
    { x: 20, y: 180, scale: 0.9, dur: 28, delay: -14 },
    { x: 170, y: 255, scale: 0.6, dur: 24, delay: -6, flip: true },
];

/** Crêtes du fond vers l'avant : profondeur et densité du lavis (géométrie dans ink-ridges.ts). */
const RIDGES = [
    { depth: DEPTH.farRidge, opacity: 0.6 },
    { depth: DEPTH.midRidge, opacity: 1 },
    { depth: DEPTH.nearRidge, opacity: 1 },
].map((ridge, index) => ({ ...ridge, art: RIDGE_ART[index] }));

/** Cadrage d'un calque : même viewBox et même ancrage pour tous ses plans. */
type View = { viewBox: string; fit: string; uw: number; uh: number };
const LEFT_VIEW: View = { viewBox: `0 0 ${LEFT_WIDTH} 900`, fit: 'xMinYMax meet', uw: LEFT_WIDTH, uh: 900 };
const BAMBOO_VIEW: View = { viewBox: `0 0 ${LEFT_WIDTH} ${900 + BAMBOO_FOOT}`, fit: 'xMinYMin meet', uw: LEFT_WIDTH, uh: 900 + BAMBOO_FOOT };
const SKY_VIEW: View = { viewBox: `${RIGHT_X} 0 ${RIGHT_WIDTH} 900`, fit: 'xMaxYMin meet', uw: RIGHT_WIDTH, uh: 900 };
const RIGHT_VIEW: View = { viewBox: `${RIGHT_X} 0 ${RIGHT_WIDTH} 900`, fit: 'xMaxYMax meet', uw: RIGHT_WIDTH, uh: 900 };

/**
 * Un plan du relief, dans son propre <svg> empilé dans le calque (même cadrage) : useInkDepth pose son décalage
 * (selon data-depth, en unités du dessin data-uw × data-uh) directement sur le <svg> entier. Safari et Firefox le déplacent alors
 * comme une image déjà peinte, au lieu de repeindre tout le calque et ses filtres d'encre à chaque image.
 * Sans depth, le plan ne bouge pas (définitions, feuilles qui tombent).
 */
function Plane({ view, depth, dilute, children }: { view: View; depth?: number; dilute?: 'near' | 'far'; children: ReactNode }) {
    return (
        <svg className={depth === undefined ? 'ink-plane' : 'ink-plane ink-depth'} viewBox={view.viewBox} preserveAspectRatio={view.fit}
            fill="none" focusable="false" data-depth={depth} data-uw={view.uw} data-uh={view.uh} data-dilute={dilute}>
            {children}
        </svg>
    );
}

/** Éclat « kira » façon anime : traits de vitesse rayonnants + étoile à quatre branches. */
function Kira({ className, color }: { className: string; color: string }) {
    return (
        <g className={`ink-kira ${className}`} stroke={color} strokeLinecap="round">
            {Array.from({ length: 12 }, (_, i) => {
                const a = (i * 30 + 8) * Math.PI / 180;
                const [r1, r2] = i % 2 ? [100, 122] : [96, 140];
                return <path key={i} strokeWidth={i % 2 ? 2 : 3} d={`M${(1180 + Math.cos(a) * r1).toFixed(1)} ${(230 + Math.sin(a) * r1).toFixed(1)}L${(1180 + Math.cos(a) * r2).toFixed(1)} ${(230 + Math.sin(a) * r2).toFixed(1)}`} />;
            })}
            <path className="ink-kira-star" fill={color} stroke="none" d="M1262 150L1266 166L1282 170L1266 174L1262 190L1258 174L1242 170L1258 166Z" />
        </g>
    );
}

const { href: CLOUD_IMAGE, ...CLOUD_BOX } = bakeCloud();

/** Une image alpha commune aux deux côtés, teintée avec l'encre du thème. */
function CloudDefs({ id }: { id: string }) {
    return (
        <g id={id} fill="currentColor">
            <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" style={{ maskType: 'alpha' }} {...CLOUD_BOX}>
                <image href={CLOUD_IMAGE} {...CLOUD_BOX} />
            </mask>
            <rect {...CLOUD_BOX} mask={`url(#${id}-mask)`} />
        </g>
    );
}

function Clouds({ side, href }: { side: 'left' | 'right'; href: string }) {
    return (
        <g className="ink-clouds">
            {CLOUDS.filter(c => (c.x < LEFT_WIDTH) === (side === 'left')).map(c => (
                <g key={`${c.x}-${c.y}`} transform={`translate(${c.x} ${c.y}) scale(${c.flip ? -c.scale : c.scale} ${c.scale})${c.flip ? ' translate(-262 0)' : ''}`}>
                    <g className="ink-cloud" style={{ '--d': `${c.dur}s`, '--delay': `${c.delay}s` } as CSSProperties}>
                        <use href={href} />
                    </g>
                </g>
            ))}
        </g>
    );
}

function Stars({ side }: { side: 'left' | 'right' }) {
    return (
        <g className="ink-stars" fill="currentColor">
            {STARS.filter(s => (s.x < LEFT_WIDTH) === (side === 'left')).map(s => (
                <g key={`${s.x}-${s.y}`} className="ink-star" style={{ '--d': `${s.dur}s`, '--delay': `${s.delay}s` } as CSSProperties}>
                    {s.cross
                        ? <path transform={`translate(${s.x} ${s.y}) scale(${s.r * 0.75})`} d="M0 -6L1 -1L6 0L1 1L0 6L-1 1L-6 0L-1 -1Z" />
                        : <circle cx={s.x} cy={s.y} r={s.r} />}
                </g>
            ))}
        </g>
    );
}

/**
 * Un plan de la forêt : tiges au pinceau sec (bords denses, centre usé) et nœuds, puis chaque éventail
 * dans son propre groupe, qui frémit autour de son attache (rafales, passage de la souris).
 * Le plan entier ploie autour du pied des tiges pendant une rafale : `bend` en donne l'amplitude.
 */
function Grove({ art, className, dilute, bend }: { art: BambooPlane; className: string; dilute?: 'near' | 'far'; bend: number }) {
    return (
        <g className={`ink-grove ${className}`} fill="currentColor" data-bake-ink={dilute ? '' : undefined} filter={dilute ? `url(#ink-dilute-${dilute})` : undefined}
            style={{ '--bend': bend } as CSSProperties}>
            <path d={art.dense} />
            <path d={art.light} fillOpacity=".5" />
            <path d={art.knots} />
            {art.sprays.map(spray => (
                <g key={`${spray.origin[0]}-${spray.origin[1]}`} className="ink-spray" data-ink-spray=""
                    style={{ transformOrigin: `${spray.origin[0].toFixed(1)}px ${spray.origin[1].toFixed(1)}px`, '--wave': `${(spray.origin[0] / 900).toFixed(2)}s` } as CSSProperties}>
                    <path d={spray.twig} />
                    {spray.leaves.map((item, index) => <path key={index} d={item.shape} fillOpacity={item.tone.toFixed(2)} />)}
                    <path fill="var(--color-washi)" fillOpacity=".9" d={spray.leaves.map(item => item.vein + item.streaks).join('')} />
                </g>
            ))}
        </g>
    );
}

/**
 * Calque gauche, en deux : d'abord les détails animés (étoiles, nuages, lucioles), puis le bosquet peint.
 * Chaque plan est son propre <svg> (voir Plane) : la parallaxe le déplace en bloc, sans repeindre ses filtres.
 */
function BambooLayer() {
    return (
        <>
            <div className="ink-layer ink-layer-left">
                <Plane view={LEFT_VIEW} depth={DEPTH.stars}><Stars side="left" /></Plane>
                <Plane view={LEFT_VIEW} depth={DEPTH.cloudsLeft}>
                    <defs><CloudDefs id="ink-cloud-l" /></defs>
                    <Clouds side="left" href="#ink-cloud-l" />
                </Plane>
                {/* Lucioles (la nuit seulement) : elles dérivent lentement entre les tiges. */}
                <Plane view={LEFT_VIEW} depth={DEPTH.bambooMid}>
                    <defs>
                        <radialGradient id="ink-firefly-glow">
                            <stop stopColor="#ffd77a" stopOpacity=".55" />
                            <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
                        </radialGradient>
                    </defs>
                    <g className="ink-fireflies">
                        {FIREFLIES.map(f => (
                            <g key={`${f.x}-${f.y}`} transform={`translate(${f.x} ${f.y})`}>
                                <g className={`ink-firefly ink-firefly-${f.path}`} style={{ '--d': `${f.d}s`, '--delay': `${f.delay}s` } as CSSProperties}>
                                    <circle r="9" fill="url(#ink-firefly-glow)" />
                                    <circle r="1.6" fill="#ffe7a6" />
                                </g>
                            </g>
                        ))}
                    </g>
                </Plane>
            </div>
            <div className="ink-layer ink-layer-left ink-bamboo">
                <Plane view={BAMBOO_VIEW}>
                    <defs>
                        {/* Feuillage dilué : bords fondus, comme une encre très allongée d'eau. */}
                        <filter id="ink-dilute-near" x="-10%" y="-10%" width="120%" height="120%">
                            <feGaussianBlur stdDeviation="1.6" />
                        </filter>
                        <filter id="ink-dilute-far" x="-10%" y="-10%" width="120%" height="120%">
                            <feGaussianBlur stdDeviation="2.6" />
                        </filter>
                        {/* Sous le bord du hero, chaque plan s'efface dans un fondu ondulé très flou, cuit en image (ink-bake.ts). */}
                        {(Object.keys(FOREST_FADE) as (keyof typeof FOREST_FADE)[]).map(key => (
                            <mask key={key} id={`ink-forest-fade-${key}`} maskUnits="userSpaceOnUse" style={{ maskType: 'alpha' }} {...FADE_BOX}>
                                <image href={FADE_IMAGES[key]} {...FADE_BOX} preserveAspectRatio="none" />
                            </mask>
                        ))}
                    </defs>
                </Plane>
                {/* Sous le bord du hero, chaque plan s'efface à sa hauteur dans la brume ; le premier plan descend le plus bas. */}
                <Plane view={BAMBOO_VIEW} depth={DEPTH.bambooFar} dilute="far"><g mask="url(#ink-forest-fade-far)"><Grove art={BAMBOO.far} className="ink-grove-far" dilute="far" bend={0.25} /></g></Plane>
                <Plane view={BAMBOO_VIEW} depth={DEPTH.bambooBack} dilute="near"><g mask="url(#ink-forest-fade-back)"><Grove art={BAMBOO.back} className="ink-grove-back" dilute="near" bend={0.45} /></g></Plane>
                <Plane view={BAMBOO_VIEW} depth={DEPTH.bambooMid}>
                    <ForestMist id="ink-forest-mist-deep" mist={FOREST_MIST_IMAGES.deep} />
                    <g mask="url(#ink-forest-fade-mid)"><Grove art={BAMBOO.mid} className="ink-grove-mid" bend={0.7} /></g>
                    {/* Repères de Pip : ils suivent le bosquet pour qu'il mesure le bambou là où on le voit. */}
                    <circle data-pip-leaf-start cx={PIP_LEAF_START[0].toFixed(1)} cy={PIP_LEAF_START[1].toFixed(1)} r="1" fill="transparent" />
                    <circle data-pip-bamboo-rest cx={PIP_BAMBOO_REST[0]} cy={PIP_BAMBOO_REST[1]} r="1" fill="transparent" />
                </Plane>
                <Plane view={BAMBOO_VIEW} depth={(DEPTH.bambooMid + DEPTH.bambooFront) / 2}><ForestMist id="ink-forest-mist-veil" mist={FOREST_MIST_IMAGES.veil} /></Plane>
                <Plane view={BAMBOO_VIEW} depth={DEPTH.bambooFront}>
                    <g className="ink-forest-fade-front" mask="url(#ink-forest-fade-front)">
                        <Grove art={BAMBOO.front} className="ink-grove-front" bend={1} />
                        <Grove art={BAMBOO_TAIL.front} className="ink-grove-front" bend={1} />
                    </g>
                </Plane>
                {/* Feuilles détachées par le vent ou par le curseur (ajoutées et retirées par ink-wind.ts). */}
                <Plane view={BAMBOO_VIEW}><g className="ink-litter" data-ink-litter="" /></Plane>
            </div>
        </>
    );
}

/** Zone des masques de fondu des tiges (unités du dessin) et leurs images cuites, calculées une fois. */
const FADE_BOX = { x: -100, y: -700, width: 720, height: 2400 };
const FADE_IMAGES = Object.fromEntries(
    (Object.keys(FOREST_FADE) as (keyof typeof FOREST_FADE)[]).map(key => [key, bakeFade(FOREST_FADE[key], FADE_BOX)]),
) as Record<keyof typeof FOREST_FADE, string>;
const FOREST_MIST_IMAGES = { deep: bakeMist(FOREST_MIST.deep), veil: bakeMist(FOREST_MIST.veil) };

/**
 * Brume entre les tiges, sous le hero : taches de lavis irrégulières (gris washi le jour, gris chaud la nuit).
 * Le lavis est cuit en image (ink-bake.ts) et sert de masque à un aplat de la couleur du thème.
 */
export function ForestMist({ id, mist, className = '', style }: { id: string; mist: ReturnType<typeof bakeMist>; className?: string; style?: CSSProperties }) {
    const box = { x: mist.x, y: mist.y, width: mist.width, height: mist.height };
    return (
        <g className={`ink-forest-mist ${className}`} fill="currentColor" style={style}>
            <mask id={id} maskUnits="userSpaceOnUse" style={{ maskType: 'alpha' }} {...box}>
                <image href={mist.href} {...box} preserveAspectRatio="none" />
            </mask>
            <rect {...box} mask={`url(#${id})`} />
        </g>
    );
}

/** Un oiseau de Kim : l'image sert de masque, il prend la couleur de l'encre du thème. */
function InkBird({ bird, id }: { bird: SkyBird; id: string }) {
    const wingSize = bird.width * 1.24;
    const wingX = bird.x + (bird.width - wingSize) / 2;
    const wingY = bird.y + (bird.height - wingSize) / 2;
    return (
        <g opacity={bird.opacity}
            transform={`rotate(${bird.rotate} ${bird.x + bird.width / 2} ${bird.y + bird.height / 2})`}>
            <mask id={id} maskUnits="userSpaceOnUse" style={{ maskType: 'alpha' }} x={bird.x} y={bird.y} width={bird.width} height={bird.height}>
                <image href={bird.src} x={bird.x} y={bird.y} width={bird.width} height={bird.height} />
            </mask>
            <rect data-wing-base x={bird.x} y={bird.y} width={bird.width} height={bird.height} mask={`url(#${id})`} />
            <mask id={`${id}-wings`} maskUnits="userSpaceOnUse" style={{ maskType: 'alpha' }}
                x={wingX} y={wingY} width={wingSize} height={wingSize}>
                <image data-wing-atlas={bird.wingAtlas} data-wing-x={wingX} data-wing-size={wingSize}
                    x={wingX} y={wingY} width={wingSize * SKY_WING_FRAMES} height={wingSize} />
            </mask>
            <rect data-wing-pose visibility="hidden" x={wingX} y={wingY} width={wingSize} height={wingSize} mask={`url(#${id}-wings)`} />
        </g>
    );
}

/** Un oiseau qui vole (sky-flight.ts) : son centre de repos sert de pivot. */
function Flight({ bird, kind, variant, children }: { bird: SkyBird; kind: SkyFlightKind; variant?: 'wide' | 'narrow'; children: ReactNode }) {
    return (
        <g className={variant && `ink-bird-${variant}`} data-sky-flight={kind} data-sky-variant={variant} data-cx={bird.x + bird.width / 2} data-cy={bird.y + bird.height / 2}>
            {children}
        </g>
    );
}

/** Calque du ciel (ancré en haut à droite) : soleil / lune, éclats, oiseaux et étoiles de droite. */
function SkyLayer() {
    return (
        <div className="ink-layer ink-layer-sky">
            <Plane view={SKY_VIEW} depth={DEPTH.stars}><Stars side="right" /></Plane>
            <Plane view={SKY_VIEW} depth={DEPTH.sky}>
                <g className="ink-sun">
                    <path d={SUN.disc} fill="#c73e1d" fillOpacity=".85" />
                    <g fill="#8a2410">
                        <path d={SUN.pools} fillOpacity=".38" />
                        <path d={SUN.grains} fillOpacity=".3" />
                    </g>
                    {/* Grain du papier qui transparaît dans le haut du disque, en trois valeurs. */}
                    <g fill="#faf9f6">
                        {SUN.pale.map((veil, index) => <path key={`pale-${index}`} d={veil} fillOpacity=".07" />)}
                        {SUN.grain.map((group, index) => <path key={index} d={group} fillOpacity={[0.34, 0.22, 0.12][index]} />)}
                    </g>
                    <g fill="#c73e1d">
                        {SUN.arc.map((stroke, index) => <path key={index} d={stroke.d} fillOpacity={(stroke.tone * 0.6).toFixed(2)} />)}
                    </g>
                </g>
                <g className="ink-moon">
                    {/* Repère de Pip : le disque entier de la lune, même là où le geste ne passe pas. */}
                    <circle data-pip-moon cx="1180" cy="230" r="72" fill="transparent" />
                    <path d={MOON} fill="#f0e5cb" />
                </g>
                {/* Repère du dragon (SkyDragon) : la place de l'astre, soleil ou lune, hors de leurs mouvements jour/nuit. */}
                <circle data-sky-disc cx="1180" cy="230" r="80" fill="transparent" />
                <Kira className="ink-kira-sun" color="#c73e1d" />
                <Kira className="ink-kira-moon" color="#f0e5cb" />
            </Plane>
            <Plane view={SKY_VIEW} depth={DEPTH.birds}>
                {/* Trois oiseaux à l'encre : le proche plane, les deux autres, plus pâles, vers l'astre. */}
                <g className="ink-birds" fill="currentColor">
                    {SKY_BIRDS.map((bird, index) => (
                        <Fragment key={bird.wide.src}>
                            <Flight bird={bird.wide} kind={bird.path} variant="wide">
                                <InkBird bird={bird.wide} id={`ink-sky-bird-${index}`} />
                            </Flight>
                            <Flight bird={bird.narrow} kind={bird.path} variant="narrow">
                                <InkBird bird={bird.narrow} id={`ink-sky-bird-n${index}`} />
                            </Flight>
                        </Fragment>
                    ))}
                </g>
            </Plane>
        </div>
    );
}

/**
 * Calque droit (ancré en bas à droite), en deux : les montagnes en lavis, sans animation interne, puis les nuages
 * et la brume qui dérivent par-dessus. Il passe devant le soleil couchant.
 */
function MountainLayer() {
    return (
        <>
            <div className="ink-layer ink-layer-right">
                <Plane view={RIGHT_VIEW}>
                    <defs>
                        <linearGradient id="ink-moon-wash" gradientUnits="userSpaceOnUse" x1="850" x2="1420">
                            <stop stopColor="#ffe8be" stopOpacity="0" />
                            <stop offset=".58" stopColor="#ffe8be" stopOpacity=".54" />
                            <stop offset="1" stopColor="#ffe8be" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id="ink-mountain" x2="0" y2="1">
                            {/* Lavis : dense sous l'arête, il s'éclaircit vite puis se perd dans le papier. */}
                            <stop stopColor="currentColor" stopOpacity=".32" />
                            <stop offset=".35" stopColor="currentColor" stopOpacity=".16" />
                            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                        </linearGradient>
                        {/* Brume couleur du papier, dense au centre : la crête s'y perd. */}
                        <radialGradient id="ink-haze">
                            <stop style={{ stopColor: 'var(--color-washi)', stopOpacity: 0.82 }} />
                            <stop offset=".45" style={{ stopColor: 'var(--color-washi)', stopOpacity: 0.5 }} />
                            <stop offset="1" style={{ stopColor: 'var(--color-washi)', stopOpacity: 0 }} />
                        </radialGradient>
                    </defs>
                    {/* Repère fixe du calque (vol de la grue du pin, pine-bird.ts). */}
                    <g data-ink-mountain-frame="" />
                </Plane>
                {/* Fondu fixe au pied des montagnes (CSS, .ink-foot) : au défilement, les crêtes descendent sans tracer de bord net en bas du hero. */}
                <div className="ink-foot">
                    {RIDGES.map((ridge, index) => (
                        <Fragment key={ridge.depth}>
                            {index === 1 && (
                                // Brume entre la crête du fond et celle du milieu : elle sépare les plans.
                                <Plane view={RIGHT_VIEW} depth={DEPTH.farMist}>
                                    <g fill="var(--color-washi)" opacity=".35"><path d="M600 716Q860 668 1190 700Q1010 690 600 716ZM930 648Q1170 606 1500 632Q1240 624 930 648Z" /></g>
                                </Plane>
                            )}
                            <Plane view={RIGHT_VIEW} depth={ridge.depth}>
                                <g opacity={ridge.opacity} fill="currentColor">
                                    <path fill="url(#ink-mountain)" d={ridge.art.outline} />
                                    {/* Bord humide : le pigment s'accumule le long de la crête en séchant. */}
                                    {ridge.art.wetEdges.map(edge => <path key={edge.slice(-24)} d={edge} fillOpacity=".06" />)}
                                    {/* Arête au pinceau sec, nette là où le lavis a séché. */}
                                    <path d={ridge.art.crest} fillOpacity=".32" />
                                    <path className="ink-moon-edge" d={ridge.art.crest} fill="url(#ink-moon-wash)" />
                                    <path className="ink-touch" d={ridge.art.touches} />
                                </g>
                                {ridge.art.lost.map(([cx, cy, rx, ry]) => <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#ink-haze)" />)}
                                {index === RIDGES.length - 1 && <SecretTorii />}
                            </Plane>
                        </Fragment>
                    ))}
                </div>
                {/* Un oiseau au loin, juste au-dessus de la crête de droite. */}
                <Plane view={RIGHT_VIEW} depth={DEPTH.midRidge}>
                    <g className="ink-birds-far" fill="currentColor"><Flight bird={FAR_BIRD} kind="far"><InkBird bird={FAR_BIRD} id="ink-far-bird" /></Flight></g>
                </Plane>
                <Plane view={RIGHT_VIEW} depth={DEPTH.ground}>
                    <path d="M713 841Q1000 805 1280 865M880 877Q1120 851 1435 885" stroke="currentColor" strokeOpacity=".13" strokeLinecap="round" />
                </Plane>
            </div>
            <div className="ink-layer ink-layer-right">
                <Plane view={RIGHT_VIEW} depth={DEPTH.cloudsRight}>
                    <defs><CloudDefs id="ink-cloud-r" /></defs>
                    <Clouds side="right" href="#ink-cloud-r" />
                </Plane>
                <Plane view={RIGHT_VIEW} depth={DEPTH.mist}>
                    <g className="ink-mist" fill="var(--color-washi)" opacity=".3"><path d="M680 784Q890 735 1220 772Q1050 757 680 784ZM900 839Q1160 786 1490 817Q1230 800 900 839Z" /></g>
                </Plane>
            </div>
        </>
    );
}

const clamp = (value: number, minimum: number, maximum: number) => Math.max(minimum, Math.min(maximum, value));

/** Écart des plans au chargement (px de défilement simulé) et durée de la mise au point. */
const INTRO_SPREAD = 240;
const INTRO_DURATION = 1700;

/**
 * Pose sur le paysage, en variables CSS uniquement (aucun rendu React) :
 * - --ink-x / --ink-y : curseur lissé, de -1 à 1 (souris seulement) ;
 * - --ink-scroll : défilement du hero en px, plus l'écart de la mise au point à l'arrivée ;
 * - --ink-lx / --ink-ly : position du halo de lanterne (mode sombre), en px dans le hero.
 * Rien en mouvement réduit, ni quand le hero est hors écran. Pendant une scène de Pip (bambou, lune),
 * le décor se fige : il a mesuré ses repères au départ et doit les retrouver à la même place.
 */
function useInkDepth(ref: RefObject<HTMLDivElement | null>) {
    useEffect(() => {
        const landscape = ref.current;
        const hero = landscape?.closest<HTMLElement>('.ink-hero');
        if (!landscape || !hero) return;
        const root = document.documentElement;
        const reduced = decorStill(); // mouvement réduit, ou téléphone (lib/decor-motion.ts)
        const target = { x: 0, y: 0 };
        const current = { x: 0, y: 0 };
        let box = landscape.getBoundingClientRect();
        let frame = 0;
        let scrollFrame = 0;
        let introFrame = 0;
        let previous = 0;
        let intro = 0;

        // Les plans sont posés un par un (style.transform du <svg>), jamais par une variable CSS héritée :
        // celle-ci faisait recalculer le style des milliers de tracés du paysage à chaque image (Safari, Firefox).
        let scroll = 0;
        let planes: SVGSVGElement[] = [];
        const placePlanes = () => {
            if (!planes.length || !planes[0].isConnected) planes = [...landscape.querySelectorAll<SVGSVGElement>('svg.ink-depth')];
            for (const plane of planes) {
                const depth = Number(plane.dataset.depth);
                const x = current.x * depth * -32 / Number(plane.dataset.uw) * 100;
                const y = (current.y * 14 + scroll * 0.3) * depth * -1 / Number(plane.dataset.uh) * 100;
                const transform = `translate(${x.toFixed(3)}%, ${y.toFixed(3)}%)`;
                // Rien à réécrire quand le plan n'a pas bougé (accueil hors de l'écran) : pas de style à recalculer.
                if (plane.dataset.at !== transform) {
                    plane.dataset.at = transform;
                    plane.style.transform = transform;
                }
            }
        };
        const placeLantern = () => {
            // Le halo reste dans le hero : le hero ne coupe plus ce qui dépasse en bas (bambous prolongés), et un halo
            // placé sous le curseur alors qu'on est loin en bas allongeait la page sous le pied de page.
            const x = Math.min(Math.max((current.x + 1) / 2 * window.innerWidth - box.left, 0), box.width);
            const y = Math.min(Math.max((current.y + 1) / 2 * window.innerHeight - box.top, 0), box.height);
            const lantern = landscape.querySelector<HTMLElement>('.ink-lantern');
            const transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
            if (lantern && lantern.style.transform !== transform) lantern.style.transform = transform;
        };
        const settle = (time: number) => {
            const elapsed = previous ? Math.min(time - previous, 64) : 16;
            previous = time;
            const step = 1 - Math.exp(-elapsed / 140);
            current.x += (target.x - current.x) * step;
            current.y += (target.y - current.y) * step;
            const moving = Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > 0.002;
            if (!moving) {
                current.x = target.x;
                current.y = target.y;
            }
            // Les tiges qui continuent sous le hero (BambooTrail) suivent le même curseur (ink-pointer.ts).
            setInkPointer(current.x);
            placePlanes();
            placeLantern();
            frame = moving ? requestAnimationFrame(settle) : 0;
            if (!moving) previous = 0;
        };
        const aim = (x: number, y: number) => {
            target.x = x;
            target.y = y;
            if (!frame) frame = requestAnimationFrame(settle);
        };
        const sceneRunning = () => document.querySelector('[data-pip-scene]') !== null;
        const onPointerMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse' || reduced.matches || hero.dataset.running !== 'true' || sceneRunning()) return;
            landscape.dataset.lantern = '';
            aim(clamp(event.clientX / window.innerWidth * 2 - 1, -1, 1), clamp(event.clientY / window.innerHeight * 2 - 1, -1, 1));
        };
        // Le curseur quitte la fenêtre : la lanterne s'éteint et le décor revient doucement au repos.
        const onPointerOut = (event: PointerEvent) => {
            if (event.relatedTarget !== null) return;
            delete landscape.dataset.lantern;
            if (!sceneRunning()) aim(0, 0);
        };
        const updateScroll = () => {
            scrollFrame = 0;
            // Accueil loin au-dessus de l'écran : ses plans sont déjà à leur dernière place, rien à mesurer.
            if (window.scrollY > hero.offsetTop + hero.offsetHeight * 2 && scroll >= hero.offsetHeight && !intro) return;
            box = landscape.getBoundingClientRect();
            const scrolled = reduced.matches ? 0 : clamp(-hero.getBoundingClientRect().top, 0, hero.offsetHeight);
            scroll = scrolled + intro * INTRO_SPREAD;
            placePlanes();
            placeLantern();
        };
        const onScroll = () => {
            if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
        };
        const onMotionPreference = () => {
            if (reduced.matches) {
                cancelAnimationFrame(introFrame);
                intro = 0;
                delete landscape.dataset.lantern;
                aim(0, 0);
            }
            updateScroll();
        };

        // Mise au point à l'arrivée : les plans partent écartés (posés par le script d'en-tête,
        // avant même l'hydratation) et se rejoignent ; on voit tout de suite qu'il y a de la profondeur.
        if (root.hasAttribute('data-ink-intro')) {
            const visibleAtTop = box.bottom > 0 && window.scrollY < 40 && document.visibilityState === 'visible';
            if (visibleAtTop && !reduced.matches) {
                intro = 1;
                const start = performance.now();
                const play = (time: number) => {
                    const progress = Math.min((time - start) / INTRO_DURATION, 1);
                    intro = Math.pow(1 - progress, 4);
                    updateScroll();
                    introFrame = progress < 1 ? requestAnimationFrame(play) : 0;
                };
                introFrame = requestAnimationFrame(play);
            }
        }
        updateScroll();
        root.removeAttribute('data-ink-intro');
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('pointerout', onPointerOut);
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        reduced.addEventListener('change', onMotionPreference);
        return () => {
            cancelAnimationFrame(frame);
            cancelAnimationFrame(scrollFrame);
            cancelAnimationFrame(introFrame);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerout', onPointerOut);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            reduced.removeEventListener('change', onMotionPreference);
        };
    }, [ref]);
}

/** Dessin à l'encre statique ; seuls des calques et des plans entiers bougent (CSS). */
const subscribeNothing = () => () => {};

/**
 * Le dessin (plusieurs centaines de Ko de tracés) n'est pas envoyé dans le HTML : il est calculé dans le
 * navigateur, juste après le chargement, et apparaît en fondu pendant la mise au point des plans.
 * Le HTML reste léger et le texte du hero s'affiche aussitôt.
 */
export default function InkLandscape() {
    const ref = useRef<HTMLDivElement>(null);
    const painted = useSyncExternalStore(subscribeNothing, () => true, () => false);
    useInkDepth(ref);
    useBakedInk(ref, painted);
    // Le dessin arrive après l'hydratation : ses plans prennent tout de suite leur place de défilement.
    useEffect(() => { if (painted) window.dispatchEvent(new Event('scroll')); }, [painted]);
    // Safari et Firefox : le flou de dilution des bosquets lointains passe du filtre SVG (recalculé par le
    // processeur à chaque repeinte du plan) à un flou CSS sur le plan entier, fait par la carte graphique.
    // Il faut l'échelle du plan (pixels par unité du dessin) pour garder le même flou : --ink-k.
    useEffect(() => {
        const landscape = ref.current;
        if (!painted || !landscape || !document.documentElement.hasAttribute('data-ink-lite')) return;
        const planes = [...landscape.querySelectorAll<SVGSVGElement>('svg[data-dilute]')];
        const measure = () => {
            for (const plane of planes) {
                const matrix = plane.querySelector<SVGGraphicsElement>('g')?.getScreenCTM();
                if (matrix) plane.style.setProperty('--ink-k', Math.hypot(matrix.a, matrix.b).toFixed(3));
            }
        };
        measure();
        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
    }, [painted]);
    useInkWind(ref, painted);
    useSkyFlight(ref, painted);
    return (
        <div ref={ref} className="ink-landscape" aria-hidden="true" data-painted={painted ? '' : undefined}>
            {painted && (
                <>
                    <SkyLayer />
                    {/* Le dragon passe devant l'astre et derrière les montagnes. */}
                    <SkyDragon />
                    <MountainLayer />
                    <BambooLayer />
                </>
            )}
            {/* Halo de lanterne qui suit le curseur la nuit, en écho aux lanternes des titres (CSS). */}
            <div className="ink-lantern" />
        </div>
    );
}
