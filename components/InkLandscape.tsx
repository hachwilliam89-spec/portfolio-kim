'use client';

import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';

/**
 * Le paysage est découpé en trois calques ancrés aux coins de la section :
 * - en bas à gauche, le bambou (et ses feuilles qui tombent) ;
 * - en bas à droite, les montagnes ;
 * - en haut à droite, le ciel : soleil / lune, oiseaux, étoiles.
 * Chaque calque est mis à l'échelle par la hauteur du hero (plafonnée en largeur d'écran),
 * si bien que la composition reste identique quel que soit le ratio de l'écran.
 * Les coordonnées restent celles du dessin d'origine (1440 × 900).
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
    sky: -0.85,
    birds: -0.65,
    cloudsLeft: -0.7,
    farRidge: -0.55,
    farMist: -0.44,
    midRidge: -0.32,
    cloudsRight: -0.3,
    nearRidge: -0.16,
    ground: -0.12,
    mist: -0.08,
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

/**
 * Feuilles de bambou qui se détachent du feuillage existant.
 * x/y : milieu d'une feuille réelle des tiges (coordonnées du viewBox, calculées depuis les transforms des tiges).
 * Chute jusqu'au sol (~y 900) poussée par un léger vent vers la droite ; durée proportionnelle à la hauteur.
 */
const LEAF_SPOTS: { x: number; y: number; r0: number; delay: number; scale: number }[] = [
    { x: 80, y: 340, r0: 70, delay: 0, scale: 1 },
    { x: 240, y: 455, r0: 105, delay: 2.5, scale: 0.85 },
    { x: 155, y: 615, r0: 80, delay: 5, scale: 1 },
    { x: 95, y: 362, r0: 95, delay: 7.5, scale: 0.95 },
    { x: 305, y: 508, r0: 60, delay: 10, scale: 0.8 },
    { x: 178, y: 668, r0: 110, delay: 12.5, scale: 0.9 },
    { x: 298, y: 726, r0: 75, delay: 15, scale: 0.8 },
];
const FALLING_LEAVES = LEAF_SPOTS.map(l => {
    const fall = 900 - l.y;
    return { ...l, fall, drift: Math.round(fall * 0.12), dur: +(fall / 50 / 0.75).toFixed(1) };
});

/** Nuages au lavis (traînées de pinceau) : à droite parmi les sommets, à gauche au-dessus des bambous. */
const CLOUDS: { x: number; y: number; scale: number; dur: number; delay: number; flip?: boolean }[] = [
    { x: 1050, y: 470, scale: 1, dur: 26, delay: 0 },
    { x: 1130, y: 615, scale: 0.85, dur: 32, delay: -9, flip: true },
    { x: 1270, y: 395, scale: 0.6, dur: 22, delay: -4 },
    { x: 20, y: 180, scale: 0.9, dur: 28, delay: -14 },
    { x: 170, y: 255, scale: 0.6, dur: 24, delay: -6, flip: true },
];

type Point = readonly [number, number];

/**
 * Crêtes, du fond vers l'avant (sommets et cols en alternance, comme dans le dessin d'origine).
 * Le dernier point prolonge la pente au-delà du bord droit : en glissant, une crête n'ouvre jamais de vide.
 * creases : traits de pinceau qui marquent les arêtes de cette crête.
 */
const RIDGES: { depth: number; opacity: number; points: Point[]; creases: string }[] = [
    {
        depth: DEPTH.farRidge,
        opacity: 0.6,
        points: [[570, 860], [716, 699], [757, 726], [854, 574], [894, 615], [928, 556], [999, 678], [1068, 617],
            [1115, 671], [1220, 464], [1265, 523], [1292, 503], [1440, 665], [1530, 763]],
        creases: 'M1220 465L1200 559',
    },
    {
        depth: DEPTH.midRidge,
        opacity: 1,
        points: [[790, 900], [930, 768], [990, 784], [1110, 619], [1140, 642], [1209, 559], [1260, 650], [1310, 617],
            [1440, 758], [1530, 856]],
        creases: 'M1110 620L1087 715 1060 757M1210 560L1191 675 1166 713',
    },
    {
        depth: DEPTH.nearRidge,
        opacity: 1,
        // Prolongement à plat : plus haut, il décalerait le dégradé de la crête (calé sur son point le plus haut).
        points: [[1000, 900], [1137, 809], [1200, 831], [1306, 710], [1345, 736], [1440, 655], [1530, 672]],
        creases: 'M1305 711L1287 802',
    },
];

const ridgeOutline = (points: Point[]) =>
    `M${points.map(([x, y]) => `${x} ${y}`).join(' ')}V900H${points[0][0]}Z`;

/**
 * Face à l'ombre de chaque sommet : la lumière (soleil ou lune) vient du haut à droite,
 * le versant gauche s'assombrit jusqu'à une arête qui descend juste à droite du sommet.
 */
const ridgeFacets = (points: Point[]) => points.flatMap((peak, index) => {
    const valley = points[index - 1];
    const next = points[index + 1];
    if (!valley || !next || peak[1] >= valley[1] || peak[1] >= next[1]) return [];
    const base: Point = [peak[0] + (peak[0] - valley[0]) * 0.12, Math.min(900, valley[1] + (valley[1] - peak[1]) * 0.55)];
    return [`M${valley[0]} ${valley[1]}L${peak[0]} ${peak[1]} ${base[0].toFixed(1)} ${base[1].toFixed(1)}Z`];
});

/** Un plan du relief : le décalage est calculé en CSS à partir de --depth (voir ink-landscape.css). */
function Plane({ depth, children }: { depth: number; children: ReactNode }) {
    return <g className="ink-depth" style={{ '--depth': depth } as CSSProperties}>{children}</g>;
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

/** Définition du nuage, dupliquée dans chaque calque : aucune référence entre deux <svg> distincts. */
function CloudDefs({ id }: { id: string }) {
    return (
        <>
            <linearGradient id={`${id}-wash`} x2="1" y2="0">
                <stop stopColor="currentColor" stopOpacity="0" />
                <stop offset=".3" stopColor="currentColor" stopOpacity=".2" />
                <stop offset=".65" stopColor="currentColor" stopOpacity=".14" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
            <filter id={`${id}-soft`} x="-10%" y="-50%" width="120%" height="200%">
                <feGaussianBlur stdDeviation="1.6" />
            </filter>
            <g id={id} fill={`url(#${id}-wash)`} filter={`url(#${id}-soft)`}>
                <path d="M0 30Q60 8 150 20Q215 13 262 27Q205 33 125 32Q55 40 0 30Z" />
                <path d="M45 47Q125 35 228 45Q150 52 45 47Z" />
                <path d="M92 13Q142 1 205 9Q152 16 92 13Z" opacity=".8" />
            </g>
        </>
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

/** Calque gauche : bambou, feuilles qui tombent, nuages et étoiles de gauche. */
function BambooLayer() {
    return (
        <svg className="ink-layer ink-layer-left" viewBox={`0 0 ${LEFT_WIDTH} 900`} preserveAspectRatio="xMinYMax meet" fill="none" focusable="false">
            <defs>
                <linearGradient id="ink-bamboo" x2="1" y2="0">
                    <stop stopColor="currentColor" stopOpacity=".95" />
                    <stop offset=".5" stopColor="currentColor" stopOpacity=".55" />
                    <stop offset="1" stopColor="currentColor" stopOpacity=".85" />
                </linearGradient>
                <g id="ink-leaves" fill="currentColor">
                    <path d="M0 0 Q34 -30 83 -32 Q52 -6 0 0ZM15 -3Q29 -40 57 -58Q51 -24 15 -3ZM30 -7Q66 -8 94 10Q61 13 30 -7ZM-2 1Q-14 -29 -41 -48Q-33 -14 -2 1ZM-14 -3Q-48 -20 -77 -13Q-43 1 -14 -3ZM-27 -5Q-44 19 -75 30Q-60 2 -27 -5ZM-3 0Q13 21 12 58Q-4 36 -3 0Z" />
                    <path d="M-72 18Q-31 -9 71 -24" stroke="currentColor" strokeWidth="1.3" />
                </g>
                <g id="ink-stalk">
                    {/* Deux nœuds sous le bord du dessin : la tige remonte au défilement sans montrer son pied. */}
                    {[-2, -1, 0, 1, 2, 3, 4, 5].map(i => (
                        <g key={i} transform={`translate(${i * 2} ${-i * 100})`}>
                            <path d="M-8 0Q-5 -48 -6 -94L5 -96Q3 -49 7 0Z" fill="url(#ink-bamboo)" />
                            <path d="M-10 -97Q0 -100 8 -96" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                            <path d="M-3 -9L-2 -83" stroke="var(--color-washi)" strokeOpacity=".3" />
                        </g>
                    ))}
                    <path d="M10 -490Q36 -531 87 -555M8 -302Q-33 -345 -92 -352M5 -203Q60 -266 108 -268" stroke="currentColor" strokeWidth="2" />
                    <use href="#ink-leaves" transform="translate(76 -550) rotate(-18) scale(.95)" />
                    <use href="#ink-leaves" transform="translate(-76 -350) rotate(17) scale(1.2)" />
                    <use href="#ink-leaves" transform="translate(93 -268) rotate(-12) scale(1.2)" />
                    <use href="#ink-leaves" transform="translate(12 -595) rotate(-56) scale(.8)" />
                </g>
                <CloudDefs id="ink-cloud-l" />
            </defs>
            <Plane depth={DEPTH.stars}><Stars side="left" /></Plane>
            <Plane depth={DEPTH.cloudsLeft}><Clouds side="left" href="#ink-cloud-l" /></Plane>
            <Plane depth={DEPTH.leaves}>
                <g className="ink-falling" fill="currentColor">
                    {FALLING_LEAVES.map(l => (
                        <g key={`${l.x}-${l.y}`} transform={`translate(${l.x} ${l.y})`}>
                            <g className="ink-leaf-fall" style={{ '--d': `${l.dur}s`, '--delay': `${l.delay}s`, '--fall': `${l.fall}px`, '--drift': `${l.drift}px` } as CSSProperties}>
                                <g className="ink-leaf-spin" style={{ '--d': `${(l.dur / 4).toFixed(2)}s`, '--delay': `${l.delay}s`, '--r0': `${l.r0}deg` } as CSSProperties}>
                                    <path transform={`scale(${l.scale})`} d="M0 -13Q5 -3 1 12L0 14L-1 12Q-5 -3 0 -13Z" />
                                </g>
                            </g>
                        </g>
                    ))}
                </g>
            </Plane>
            <g className="ink-bamboo" opacity=".38">
                <Plane depth={DEPTH.bambooFront}><use href="#ink-stalk" transform="translate(55 934) rotate(-9) scale(1)" /></Plane>
                <Plane depth={DEPTH.bambooMid}><use href="#ink-stalk" transform="translate(150 942) rotate(8) scale(.78)" opacity=".65" /></Plane>
                <Plane depth={DEPTH.bambooBack}><use href="#ink-stalk" transform="translate(-5 929) rotate(-20) scale(.7)" opacity=".4" /></Plane>
            </g>
            {/* Repères de Pip : ils suivent le bosquet pour qu'il mesure le bambou là où on le voit. */}
            <Plane depth={DEPTH.bambooMid}>
                <circle data-pip-leaf-start cx="190" cy="650" r="1" fill="transparent" />
                <circle data-pip-bamboo-rest cx="205" cy="842" r="1" fill="transparent" />
            </Plane>
        </svg>
    );
}

/** Calque du ciel (ancré en haut à droite) : soleil / lune, éclats, oiseaux et étoiles de droite. */
function SkyLayer() {
    return (
        <svg className="ink-layer ink-layer-sky" viewBox={`${RIGHT_X} 0 ${RIGHT_WIDTH} 900`} preserveAspectRatio="xMaxYMin meet" fill="none" focusable="false">
            <defs>
                <mask id="ink-crescent">
                    <circle cx="1180" cy="230" r="72" fill="white" />
                    <circle cx="1212" cy="204" r="62" fill="black" />
                </mask>
            </defs>
            <Plane depth={DEPTH.stars}><Stars side="right" /></Plane>
            <Plane depth={DEPTH.sky}>
                <g className="ink-sun"><circle cx="1180" cy="230" r="77" fill="#c73e1d" opacity=".85" /><circle cx="1180" cy="230" r="88" stroke="#b8956a" strokeOpacity=".45" /></g>
                <g className="ink-moon" mask="url(#ink-crescent)">
                    <circle data-pip-moon cx="1180" cy="230" r="72" fill="#d8bf89" />
                    <circle cx="1180" cy="230" r="71" stroke="#b8956a" strokeOpacity=".55" strokeWidth="2" />
                </g>
                <Kira className="ink-kira-sun" color="#c73e1d" />
                <Kira className="ink-kira-moon" color="#e8cd97" />
            </Plane>
            <Plane depth={DEPTH.birds}>
                <g className="ink-birds" fill="currentColor" opacity=".65">
                    <path d="M984 297Q960 273 941 283Q967 282 984 303Q1005 288 1026 293Q1007 282 984 297Z" />
                    <path d="M1067 340Q1050 322 1036 325Q1054 327 1067 344Q1080 333 1097 335Q1085 328 1067 340Z" />
                    <path d="M1111 288Q1100 276 1086 279Q1100 280 1111 292Q1124 282 1138 285Q1126 278 1111 288Z" />
                </g>
            </Plane>
        </svg>
    );
}

/** Calque droit (ancré en bas à droite) : montagnes, brumes et nuages de droite. Il passe devant le soleil couchant. */
function MountainLayer() {
    return (
        <svg className="ink-layer ink-layer-right" viewBox={`${RIGHT_X} 0 ${RIGHT_WIDTH} 900`} preserveAspectRatio="xMaxYMax meet" fill="none" focusable="false">
            <defs>
                <linearGradient id="ink-mountain" x2="0" y2="1">
                    <stop stopColor="currentColor" stopOpacity=".3" />
                    <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
                {/* Ombre des versants : encre en clair, nuit en sombre (couleur posée en CSS), bords fondus comme un lavis. */}
                <linearGradient id="ink-facet" x2="0" y2="1">
                    <stop className="ink-facet-stop" />
                    <stop className="ink-facet-stop" offset="1" style={{ stopOpacity: 0 }} />
                </linearGradient>
                <filter id="ink-facet-wash" x="-5%" y="-5%" width="110%" height="110%">
                    <feGaussianBlur stdDeviation="2.4" />
                </filter>
                <CloudDefs id="ink-cloud-r" />
                {/* Fondu fixe au pied des montagnes : au défilement, les crêtes descendent sans tracer de bord net en bas du hero. */}
                <linearGradient id="ink-foot-fade" gradientUnits="userSpaceOnUse" x1="0" y1="780" x2="0" y2="900">
                    <stop stopColor="white" />
                    <stop offset="1" stopColor="black" />
                </linearGradient>
                <mask id="ink-foot" maskUnits="userSpaceOnUse" x={RIGHT_X - 120} y="-200" width={RIGHT_WIDTH + 240} height="1100">
                    <rect x={RIGHT_X - 120} y="-200" width={RIGHT_WIDTH + 240} height="1100" fill="url(#ink-foot-fade)" />
                </mask>
            </defs>
            <g mask="url(#ink-foot)">
                {RIDGES.map((ridge, index) => (
                    <Fragment key={ridge.depth}>
                        {index === 1 && (
                            // Brume entre la crête du fond et celle du milieu : elle sépare les plans.
                            <Plane depth={DEPTH.farMist}>
                                <g className="ink-mist ink-mist-far" fill="var(--color-washi)" opacity=".35"><path d="M600 716Q860 668 1190 700Q1010 690 600 716ZM930 648Q1170 606 1500 632Q1240 624 930 648Z" /></g>
                            </Plane>
                        )}
                        <Plane depth={ridge.depth}>
                            <g opacity={ridge.opacity}>
                                <path fill="url(#ink-mountain)" d={ridgeOutline(ridge.points)} />
                                <g fill="url(#ink-facet)" filter="url(#ink-facet-wash)">
                                    {ridgeFacets(ridge.points).map(facet => <path key={facet} d={facet} />)}
                                </g>
                            </g>
                            <path d={ridge.creases} stroke="currentColor" strokeOpacity=".13" strokeLinecap="round" />
                        </Plane>
                    </Fragment>
                ))}
            </g>
            <Plane depth={DEPTH.ground}>
                <path d="M713 841Q1000 805 1280 865M880 877Q1120 851 1435 885" stroke="currentColor" strokeOpacity=".13" strokeLinecap="round" />
            </Plane>
            <Plane depth={DEPTH.cloudsRight}><Clouds side="right" href="#ink-cloud-r" /></Plane>
            <Plane depth={DEPTH.mist}>
                <g className="ink-mist" fill="var(--color-washi)" opacity=".3"><path d="M680 784Q890 735 1220 772Q1050 757 680 784ZM900 839Q1160 786 1490 817Q1230 800 900 839Z" /></g>
            </Plane>
        </svg>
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
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        const target = { x: 0, y: 0 };
        const current = { x: 0, y: 0 };
        let box = landscape.getBoundingClientRect();
        let frame = 0;
        let scrollFrame = 0;
        let introFrame = 0;
        let previous = 0;
        let intro = 0;

        const placeLantern = () => {
            landscape.style.setProperty('--ink-lx', `${((current.x + 1) / 2 * window.innerWidth - box.left).toFixed(1)}px`);
            landscape.style.setProperty('--ink-ly', `${((current.y + 1) / 2 * window.innerHeight - box.top).toFixed(1)}px`);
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
            landscape.style.setProperty('--ink-x', current.x.toFixed(4));
            landscape.style.setProperty('--ink-y', current.y.toFixed(4));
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
            box = landscape.getBoundingClientRect();
            const scrolled = reduced.matches ? 0 : clamp(-hero.getBoundingClientRect().top, 0, hero.offsetHeight);
            landscape.style.setProperty('--ink-scroll', (scrolled + intro * INTRO_SPREAD).toFixed(1));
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
export default function InkLandscape() {
    const ref = useRef<HTMLDivElement>(null);
    useInkDepth(ref);
    return (
        <div ref={ref} className="ink-landscape" aria-hidden="true">
            <SkyLayer />
            <MountainLayer />
            <BambooLayer />
            {/* Halo de lanterne qui suit le curseur la nuit, en écho aux lanternes des titres (CSS). */}
            <div className="ink-lantern" />
        </div>
    );
}
