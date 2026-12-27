'use client';

import { Valley, VotiveLights, Summit, StairGarden } from './Sanctuary';
import { decorStill } from '@/lib/decor-motion';
import GuardianDragon from '@/features/dragon/GuardianDragon';
import ToriiThreshold, { ToriiBurst } from '@/features/torii/ToriiThreshold';
import Link from 'next/link';
import { memo, useSyncExternalStore, useEffect, useRef, type MouseEventHandler, type CSSProperties } from 'react';
import { momijiLeaf, tailShape, transformLeaf } from './ink-hideouts';
import { MOON, SUN } from '@/lib/ink/ink-sky';
import type { Placed, Tell } from './games/tanuki-game';
import type { Place, Puff as PuffAt, TanukiGame } from './games/useTanukiGame';
import { MISTS, MOMIJI, PASSAGE, PETALS, RIDGES, STAIR_BANKS, STAIR_RISERS, STAIR_SIDES, STAIR_TREADS, STAIR_TUFTS, STEPS, TORII, TORII_TOP } from '@/features/torii/ink-torii';
import { useBakedInk } from '@/lib/ink/use-baked-ink';
import BonneteauKettles from './games/BonneteauKettles';
import type { Bonneteau } from './games/useBonneteau';
import { PAS_TOP, stairPoint } from './games/usePas';
import { useSumiFace, type Preview } from './useSumiFace';
import './not-found.css';

/**
 * Le passage de la page 404 (géométrie dans ink-torii.ts) et son gardien, le tanuki de Kim.
 * Le tanuki est le farceur du folklore : c'est lui qui a égaré la page. Assis sur une marche, il respire ;
 * au clic commence le cache-cache (useTanukiGame) : il pose une
 * feuille sur sa tête et se change en un des objets du passage (ink-hideouts.ts), qu'il faut retrouver.
 * Pip le suit des yeux (événement ink:bird-flight, le même que pour l'oiseau du pin).
 * Deux cadrages du même dessin : large (le passage à droite, le texte à gauche) et étroit (téléphone).
 */

/**
 * Planches du tanuki, six cases par rangée. Les gestes 6 à 11 gardent leurs numéros mais changent de planche.
 * Les six expressions d'origine reprennent le dessin des poses récentes. Partie 2 : grimaces (42 à 47),
 * Sumi de dos pour « un, deux, trois » (48 à 53).
 */
const STRIPS = [
    { start: 0, src: 'tanuki-expressions', rows: 1 },
    { start: 12, src: 'tanuki-malices', rows: 1 },
    { start: 18, src: 'tanuki-tour', rows: 2 },
    { start: 30, src: 'tanuki-final', rows: 2 },
    { start: 42, src: 'sumi-grimaces', rows: 1 },
    { start: 48, src: 'sumi-dos', rows: 1 },
];
export const FRAME = [340, 360] as const;
const FACES = 6;

/** Sa place au repos (une marche en bas), et celle de la fin de partie (sous le torii). */
const sitting = (step: number, side: number): Place => {
    const at = STEPS[step];
    return { x: at.x + side * at.half, y: at.y + 3, height: 172 * (0.14 + 0.86 * at.depth) };
};
export const TANUKI_HOME = sitting(1, -0.58);
export const TANUKI_SUMMIT = sitting(9, -0.35);

const VIEWS = {
    wide: '0 0 1440 900',
    narrow: `${PASSAGE.x - 260} ${TORII_TOP - 101} 520 ${900 - TORII_TOP + 101}`,
} as const;

type View = keyof typeof VIEWS;

const MATCHED: Partial<Record<number, number>> = { 6: 26, 7: 28, 8: 30, 9: 15, 10: 17, 11: 29, 16: 44, 27: 17 };

function Tanuki({ view, game, preview, label: playLabel }: { preview: Preview; view: View; game: TanukiGame; label: string }) {
    const { place, vanishing, phase } = game;
    const face = useSumiFace(phase, preview, game.face);
    const hidden = phase === 'hunt';
    const width = place.height * FRAME[0] / FRAME[1];
    // On conserve les numéros pour les gestes CSS, mais on écarte les anciens museaux et le chapeau qui saute.
    const drawing = MATCHED[face] ?? face;
    const sheet = STRIPS.find(({ start, rows }) => drawing >= start && drawing < start + rows * FACES) ?? STRIPS[0];
    const y = Math.floor((drawing - sheet.start) / FACES) * FRAME[1];
    const interactive = !vanishing && (phase === 'idle' || phase === 'won' || phase === 'lost');
    return (
        <g className="ink-tanuki" data-action={phase} data-face={face} data-tanuki={hidden ? undefined : view} data-vanishing={vanishing || hidden || undefined}
            transform={`translate(${(place.x - width / 2).toFixed(1)} ${(place.y - place.height).toFixed(1)})`}>
            <svg width={width} height={place.height} viewBox={`0 0 ${FRAME[0]} ${FRAME[1]}`} overflow="visible"
                role={interactive ? 'button' : 'img'} tabIndex={interactive ? 0 : -1} aria-hidden={vanishing || hidden}
                aria-label={interactive ? playLabel : 'Sumi'} className="ink-tanuki-button" onClick={interactive ? game.start : undefined}
                onKeyDown={event => { if (interactive && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); game.start(); } }}>
                {/* Zone de clic : tout le cadre, même là où il n'y a que du papier. */}
                <rect width={FRAME[0]} height={FRAME[1]} fill="transparent" />
                <g className="ink-tanuki-body">
                    <ellipse cx="170" cy="351" rx="117" ry="9" className="ink-hide-ground" />
                    <g className="ink-tanuki-gesture">
                        <svg width={FRAME[0]} height={FRAME[1]} overflow="hidden"
                            viewBox={`${drawing % FACES * FRAME[0]} ${y} ${FRAME[0]} ${FRAME[1]}`}>
                            {/* Les deux dernières planches servent aussi aux vignettes du menu. */}
                            {STRIPS.map(({ src, rows }) => (
                                <image key={src} href={`/yokai/${src}.webp`} width={FRAME[0] * FACES} height={FRAME[1] * rows}
                                    opacity={sheet.src === src ? 1 : 0} />
                            ))}
                        </svg>
                        {(face === 6 || face === 26) && <path className="ink-tanuki-surprise" d="M66 70L8 49L16 34ZM83 52L46 1L62 -5ZM106 34L93 -20L110 -18Z" />}
                        {face === 9 && <path className="ink-tanuki-surprise" d="M36 119Q4 119 -1 84Q10 110 36 119M28 140Q-6 146 -14 116Q3 137 28 140Z" />}
                    </g>
                </g>
            </svg>
        </g>
    );
}

/** Bouffée d'encre : quelques taches qui s'ouvrent et se diluent, là où le tanuki était (ou arrive). */
function Puff({ puff, view }: { puff: PuffAt; view: View }) {
    return (
        <g transform={`translate(${puff.x.toFixed(1)} ${puff.y.toFixed(1)}) scale(${puff.size.toFixed(3)})`} pointerEvents="none">
            <g className="ink-puff" filter={`url(#ink-404-bleed-${view})`}>
                {[[-28, 10, 34], [22, -6, 40], [0, -38, 30], [-40, -30, 22], [40, 28, 24], [4, 34, 28]].map(([x, y, r], index) => (
                    <circle key={index} cx={x} cy={y} r={r} style={{ '--i': index } as CSSProperties} />
                ))}
            </g>
            {/* Le cercle et les feuilles tournent hors du calque filtré. */}
            <g className="ink-trick">
                <path className="ink-hide-bronze" d="M-72 3C-67 -73 29 -93 65 -29C20 -85 -51 -60 -72 3M72 4C51 95 -50 77 -67 28C-35 74 42 73 72 4M-55 -42Q-14 -90 36 -60Q-13 -84 -55 -42" />
                {[0, 72, 144, 216, 288].map(angle => (
                    <g key={angle} transform={`rotate(${angle})`}>
                        <path d={momijiLeaf(angle + puff.run, [0, -70], 10)} className="ink-hide-momiji" />
                        <path d="M12 -68L32 -65L18 -66ZM25 -69L40 -62L30 -65Z" className="ink-hide-bronze" />
                    </g>
                ))}
            </g>
        </g>
    );
}

/** Au téléphone, le décor est réduit : les objets y sont un peu plus gros pour rester lisibles au doigt. */
export const NARROW_ZOOM = 1.3;

export type Names = Record<Placed['kind'] | 'tanuki', string>;

/** Un objet du passage : peut-être le tanuki métamorphosé. Ce qui le trahit dépend de la manche (tell). */
function Hideout({ item, tell, index, shaking, onPick, name, zoom }: { item: Placed; tell: Tell; index: number; shaking: boolean; onPick: (item: Placed) => void; name: string; zoom: number }) {
    const { hideout, tanuki, seed } = item;
    const scale = item.scale * zoom;
    const tail = tanuki && (tell === 'tail' || tell === 'tip') ? tailShape(seed, hideout.tail, tell === 'tail' ? 1 : 0.35) : null;
    const flip = seed % 2 ? -1 : 1;
    const leaf = tanuki && tell === 'leaf' ? transformLeaf(seed, hideout.top) : null;
    const pad = Math.max(8, 26 / scale - hideout.half);
    return (
        <g className="ink-hide" transform={`translate(${item.x.toFixed(1)} ${item.y.toFixed(1)}) scale(${scale.toFixed(3)})`}
            role="button" tabIndex={0} aria-label={name} onClick={() => onPick(item)}
            onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onPick(item); } }}>
            <g className="ink-hide-body" data-shaking={shaking || undefined} data-breathing={tanuki && tell === 'tip' ? true : undefined}
                style={{ '--i': index, '--blink': `${(seed % 1700) / 1000}s` } as CSSProperties}>
                {/* Ombre lavée au pied : l'objet est posé sur la pierre, pas collé dessus. */}
                <ellipse cx="0" cy="-1" rx={hideout.half * 1.05} ry="4" className="ink-hide-ground" />
                {tail && (
                    <g transform={`scale(${flip} 1) ${tail.transform}`}>
                        <g className="ink-hide-tail">
                            <path d={tail.body} className="ink-tail ink-hide-outline" />
                            <path d={tail.rings} className="ink-tail-ring" />
                            <path d={tail.light} className="ink-hide-paper" />
                        </g>
                    </g>
                )}
                {hideout.parts.map((part, key) => (
                    <path key={key} d={part.d} className={`ink-hide-${part.tone}${part.outline ? ' ink-hide-outline' : ''}`} />
                ))}
                {leaf && <g transform={leaf.transform}><path d={leaf.shape} className="ink-leaf" /><path d={leaf.vein} className="ink-leaf-vein" /><path d={leaf.light} className="ink-hide-paper" /></g>}
                {item.momiji && <path d={momijiLeaf(seed, [hideout.top[0] + (seed % 7) - 3, hideout.top[1] + 3])} className="ink-hide-momiji" />}
                {tanuki && tell === 'blink' && (
                    <g className="ink-hide-eyes" transform={`translate(${hideout.eyes[0]} ${hideout.eyes[1]})`}>
                        {[-1, 1].map(side => (
                            <g key={side} transform={`translate(${side * hideout.eyeGap} 0)`}>
                                <path d="M-4 0Q-1 -6 4 -1Q2 5 -4 0" className="ink-eye-glint" />
                                <ellipse rx="2.35" ry="2.7" className="ink-eye" />
                                <circle cx=".8" cy="-1" r=".95" className="ink-eye-glint" />
                                <path d="M-4 -2Q-2 -6 4 -3Q0 -4 -4 -2" className="ink-eye" />
                            </g>
                        ))}
                    </g>
                )}
            </g>
            {/* Zone de clic généreuse (au doigt, les objets lointains sont petits). */}
            <rect x={-hideout.half - pad} y={-hideout.height - pad} width={2 * (hideout.half + pad)} height={hideout.height + pad + 6} fill="transparent" />
        </g>
    );
}

function RestingDragon({ view }: { view: View }) {
    const ink = `ink-404-dragon-ink-${view}`;
    const wash = `ink-404-dragon-wash-${view}`;
    // Depuis le passage, le dragon est tout près : son corps s’étend sur plusieurs crêtes.
    const position = view === 'wide' ? 'translate(426 204) scale(1.06)' : 'translate(742 224) scale(.76)';

    return (
        <g className="ink-404-dragon-rest" transform={position} aria-hidden="true">
            <defs>
                {/* La première pose de la planche de Kim : le dragon reste lové dans les crêtes. */}
                <mask id={ink} maskUnits="userSpaceOnUse" x="0" y="0" width="460" height="360" style={{ maskType: 'alpha' }}>
                    <image href="/yokai/dragon.webp" width="2760" height="360" />
                </mask>
                {/* Le bas du dessin se perd dans le lavis, même lorsque le papier est sombre. */}
                <linearGradient id={wash} x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="currentColor" />
                    <stop offset=".57" stopColor="currentColor" stopOpacity=".88" />
                    <stop offset="1" stopColor="currentColor" stopOpacity=".18" />
                </linearGradient>
            </defs>
            <g className="ink-404-dragon">
                <rect width="460" height="360" fill={`url(#${wash})`} mask={`url(#${ink})`} />
            </g>
        </g>
    );
}

type PassageProps = { preview: Preview; game: TanukiGame; names: Names; exit?: { home: string; label: string; onClick: MouseEventHandler<HTMLAnchorElement> };
    /** Le bonneteau, quand c'est le défi choisi : ses bouilloires passent sous le tanuki. */
    kettles?: { game: Bonneteau; label: string };
    /** « Un, deux, trois » : les empreintes du visiteur qui monte l'escalier. */
    climb?: { progress: number; moving: boolean } };

/** Empreintes de pattes à l'encre, une par demi-marche gravie, de plus en plus petites en montant. */
function ClimbTracks({ progress, moving }: { progress: number; moving: boolean }) {
    const count = Math.floor(progress * PAS_TOP * 2);  // environ une empreinte par demi-marche
    return (
        <g className="sumi-climb" data-moving={moving || undefined} aria-hidden="true">
            {Array.from({ length: count + 1 }, (_, index) => {
                const at = stairPoint(Math.min(progress, index / (PAS_TOP * 2)));
                const side = index % 2 ? 1 : -1;
                const size = 0.6 + 2.2 * at.depth;
                return (
                    <g key={index} data-last={index === count || undefined}
                        transform={`translate(${(at.x + side * 11 * size).toFixed(1)} ${(at.y - 4 * size).toFixed(1)}) scale(${size.toFixed(2)}) rotate(${side * 12})`}>
                        <ellipse cy="2.7" rx="4.3" ry="3.1" />
                        <ellipse cx="-4" cy="-2.6" rx="1.55" ry="1.9" />
                        <ellipse cy="-4" rx="1.55" ry="1.9" />
                        <ellipse cx="4" cy="-2.6" rx="1.55" ry="1.9" />
                    </g>
                );
            })}
        </g>
    );
}

// Les milliers de traits du feuillage restent fixes pendant les tours de jeu.
const Maples = memo(function Maples({ view }: { view: View }) {
    return (
        <>
            {MOMIJI.map((tree, index) => (
                <g key={index} className="ink-404-momiji">
                    <g data-bake-ink="" filter={`url(#ink-404-wash-${view})`}><path d={tree.wash} className="ink-momiji-bark-wash" /></g>
                    <g data-bake-ink="" filter={`url(#ink-404-cloud-${view})`} className="ink-momiji-cloud">{tree.clouds.flatMap((c, k) => c.wash.map((d, j) => <path key={`${k}-${j}`} d={d} />))}</g>
                    {/* Les lavis restent fixes. Seules les pointes des rameaux et les feuilles prennent le vent. */}
                    <g className="sumi-bough" style={{ '--gust-delay': index * .42 + 's' } as CSSProperties}>
                        <g className="sumi-crown" style={{ '--sway': (6.2 + index * .83) + 's' } as CSSProperties}>
                            {tree.clouds.map((c, k) => <path key={k} d={c.light} className="ink-momiji-light" />)}
                            <g className="ink-momiji-ink">
                                <path d={tree.dense} />
                                <path d={tree.light} opacity=".5" />
                                <path d={tree.twigs} opacity=".9" />
                            </g>
                            <g className="sumi-foliage">
                                {tree.clouds.map((c, k) => (
                                    <g key={k}>
                                        <path d={c.mid} className="ink-momiji-mid" />
                                        <path d={c.dark} className="ink-momiji-dark" />
                                    </g>
                                ))}
                            </g>
                        </g>
                    </g>
                    {tree.clouds.slice(0, 4).map(({ at }, i) => (
                        <g key={i} transform={`translate(${at.join(' ')}) scale(${index ? .62 : 1})`}>
                            <path className="sumi-loose-leaf" d="M0 6-7 2-4 1-7-5-2-3 0-10 2-3 7-6 5 1 8 2 1 5 0 10Z"
                                style={{ '--lag': (.25 + index * .42 + i * .15) + 's', '--drift': (-124 - i * 36) + 'px' } as CSSProperties} />
                        </g>
                    ))}
                </g>
            ))}
        </>
    );
});

function Scene({ view, preview, game, names, exit, kettles, climb }: PassageProps & { view: View }) {
    const framing = { viewBox: VIEWS[view], preserveAspectRatio: view === 'wide' ? 'xMidYMax slice' : 'xMidYMax meet' };
    const sceneClass = `ink-404-scene ink-404-${view}`;
    // Safari et Firefox : les lavis fixes (torii, érables) deviennent des images ; sinon chaque pétale
    // ou souffle du tanuki rejouait leurs filtres de turbulence à chaque image.
    const scene = useRef<SVGSVGElement>(null);
    useBakedInk(scene);
    return <>
        <svg className={`${sceneClass} ink-404-sky`} {...framing} fill="none" focusable="false" aria-hidden="true">
            <defs>
                <linearGradient id={`ink-404-ridge-${view}`} x2="0" y2="1">
                    <stop stopColor="currentColor" stopOpacity=".2" />
                    <stop offset=".22" stopColor="currentColor" stopOpacity=".07" />
                    <stop offset=".55" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
                <radialGradient id={`ink-404-mist-${view}`}>
                    <stop style={{ stopColor: 'var(--sumi-mist)', stopOpacity: 1 }} />
                    <stop offset=".55" style={{ stopColor: 'var(--sumi-mist)', stopOpacity: 0.6 }} />
                    <stop offset="1" style={{ stopColor: 'var(--sumi-mist)', stopOpacity: 0 }} />
                </radialGradient>
                {/* L'escalier se perd dans la brume en montant : fondu de l'encre vers le haut. */}
                <radialGradient id={`ink-404-bank-${view}`} gradientUnits="userSpaceOnUse" cx={PASSAGE.x} cy="900" r="520">
                    <stop offset=".35" stopColor="currentColor" stopOpacity=".09" />
                    <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`ink-404-climb-${view}`} gradientUnits="userSpaceOnUse" x1="0" y1={PASSAGE.top - 10} x2="0" y2="900">
                    <stop stopColor="white" stopOpacity=".35" />
                    <stop offset=".22" stopColor="white" stopOpacity=".8" />
                    <stop offset=".6" stopColor="white" />
                </linearGradient>
                <mask id={`ink-404-climb-mask-${view}`} maskUnits="userSpaceOnUse" x="-100" y="0" width="1640" height="960">
                    <rect x="-100" y="0" width="1640" height="960" fill={`url(#ink-404-climb-${view})`} />
                </mask>
                {/* Bord du lavis vermillon : un peu mangé par le papier, comme le disque du soleil. */}
                <filter id={`ink-404-wash-${view}`} x="-10%" y="-10%" width="120%" height="120%">
                    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" />
                    <feDisplacementMap in="SourceGraphic" scale="2.6" />
                </filter>
                {/* Masse du feuillage des érables : un lavis vermillon qui a coulé dans le papier. */}
                <filter id={`ink-404-cloud-${view}`} x="-20%" y="-20%" width="140%" height="140%">
                    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="5" />
                    <feDisplacementMap in="SourceGraphic" scale="8" />
                    <feGaussianBlur stdDeviation="2" />
                </filter>
                <filter id={`ink-404-bleed-${view}`} x="-50%" y="-50%" width="200%" height="200%">
                    <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="7" />
                    <feDisplacementMap in="SourceGraphic" scale="30" />
                    <feGaussianBlur stdDeviation="4" />
                </filter>
            </defs>

            {/* L'astre derrière le toit du torii : le soleil en lavis vermillon le jour, la lune la nuit. */}
            <g className="ink-404-sun" transform={`translate(${TORII.sky[0]} ${TORII.sky[1]}) scale(1.35) translate(-1180 -230)`}>
                <path d={SUN.disc} fill="#c73e1d" fillOpacity=".55" />
                <g fill="#8a2410">
                    <path d={SUN.pools} fillOpacity=".22" />
                    <path d={SUN.grains} fillOpacity=".18" />
                </g>
                <g fill="#faf9f6">
                    {SUN.grain.map((group, index) => <path key={index} d={group} fillOpacity={[0.3, 0.2, 0.1][index]} />)}
                </g>
            </g>
            <g className="ink-404-moon" transform={`translate(${TORII.sky[0] + 30} ${TORII.sky[1] - 10}) scale(1.1) translate(-1180 -230)`}>
                <path d={MOON} fill="#f0e5cb" />
            </g>

            {/* Crêtes sans fin, du fond vers l'avant, chacune sur son plan de relief. */}
            {RIDGES.map(ridge => (
                <g key={ridge.base} className="ink-404-depth" style={{ '--depth': ridge.depth.toFixed(2) } as CSSProperties}>
                    <g opacity={ridge.opacity.toFixed(2)} fill="currentColor">
                        <path d={ridge.outline} fill={`url(#ink-404-ridge-${view})`} />
                        <path d={ridge.edge} fillOpacity=".1" className="ink-404-ridge-edge" />
                    </g>
                </g>
            ))}

            <Valley id={view} />
            <RestingDragon view={view} />
        </svg>
        {view === 'wide' && <GuardianDragon />}
        <svg ref={scene} className={sceneClass} {...framing} fill="none" focusable="false" aria-hidden={false}>

            <g className="ink-404-mist">
                {MISTS.map(([cx, cy, rx, ry, opacity], i) => (
                    <g key={cx} className="sumi-fog" style={{ '--lag': -i * 3.2 + 's', '--duration': (16 + i * 1.8) + 's' } as CSSProperties}>
                        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#ink-404-mist-${view})`} opacity={opacity} />
                    </g>
                ))}
            </g>

            {/* Le torii, en lavis vermillon, le toit à l'encre. */}
            <g className="ink-404-torii">
                <Summit id={view} />
                <g transform={`translate(${TORII.foot.join(' ')})`}>
                    <ToriiThreshold shrine id={`threshold-${view}`} />
                    {exit && <Link className="ink-threshold-exit" href={exit.home} aria-label={exit.label} onClick={exit.onClick}>
                        <rect x="-62" y="-159" width="124" height="159" fill="transparent" />
                    </Link>}
                    <rect data-tanuki-exit x="-1" y="-90" width="2" height="2" visibility="hidden" />
                </g>
                <path d={TORII.feet} fill="currentColor" fillOpacity=".14" />
                <g data-bake-ink="" filter={`url(#ink-404-wash-${view})`}>
                    <path d={TORII.body} className="ink-404-vermillon" />
                    <path d={TORII.streaks} className="ink-404-vermillon-dark" />
                    <g className="ink-404-roof">
                        <path d={TORII.roof} fillOpacity=".78" />
                        <path d={TORII.roofUnder} fillOpacity=".35" />
                        <path d={TORII.roofEdge} fillOpacity=".9" />
                        <path d={TORII.roofDry} className="ink-404-roof-dry" />
                        <path d={TORII.dark} fillOpacity=".82" />
                    </g>
                </g>
                <VotiveLights id={view} />
            </g>

            {/* L'escalier, qui pâlit en montant vers la brume. */}
            <g className="ink-404-stairs" mask={`url(#ink-404-climb-mask-${view})`} fill="currentColor">
                {STAIR_BANKS.map(bank => <path key={bank.slice(0, 20)} d={bank} fill={`url(#ink-404-bank-${view})`} filter={`url(#ink-404-wash-${view})`} />)}
                {STAIR_RISERS.map(riser => (
                    <g key={riser.d.slice(0, 20)}>
                        <path d={riser.d} fillOpacity={(0.06 + 0.1 * riser.depth).toFixed(3)} />
                        <path d={riser.lip} fillOpacity={(0.06 + 0.12 * riser.depth).toFixed(3)} />
                        {riser.joints && <path d={riser.joints} fillOpacity=".3" />}
                    </g>
                ))}
                {STAIR_TREADS.map((tread, index) => <path key={index} d={tread.d} fillOpacity={(0.4 + 0.45 * tread.depth).toFixed(2)} />)}
                {STAIR_SIDES.map(side => <path key={side.slice(0, 20)} d={side} fillOpacity=".55" />)}
                <path d={STAIR_TUFTS} fillOpacity=".6" />
            </g>

            <StairGarden id={view} />
            <g className="ink-404-threshold-echo" transform={`translate(${TORII.foot.join(' ')})`} aria-hidden="true">
                <svg x="-138" y="-146" width="276" height="276" overflow="visible">
                    <ToriiBurst className="ink-threshold-echo-burst" />
                </svg>
                {/* Deux traces traversent le seuil avant de se fondre dans les marches. */}
                <g className="ink-threshold-tracks">
                    {[[-13, 26], [13, 52], [-11, 80]].map(([x, y]) => (
                        <g key={y} transform={`translate(${x} ${y}) rotate(${x < 0 ? -16 : 14})`}>
                            <ellipse cy="2.7" rx="4.3" ry="3.1" />
                            <ellipse cx="-4" cy="-2.6" rx="1.55" ry="1.9" />
                            <ellipse cy="-4" rx="1.55" ry="1.9" />
                            <ellipse cx="4" cy="-2.6" rx="1.55" ry="1.9" />
                        </g>
                    ))}
                </g>
            </g>

            <Maples view={view} />

            {/* Quelques pétales vermillon emportés par le vent devant le passage. */}
            <g className="ink-404-petals">
                {PETALS.map(petal => (
                    <path key={petal.d.slice(0, 16)} d={petal.d} style={{ '--dx': `${petal.dx}px`, '--dy': `${petal.dy}px`, '--t': `${petal.duration}s`, '--delay': `${petal.delay}s` } as CSSProperties} />
                ))}
            </g>

            <g className="ink-hideouts" data-phase={game.phase}>
                {game.objects.map((item, index) => (
                    <Hideout key={item.id} item={item} tell={game.tell} index={index} shaking={game.shaking.includes(item.id)} onPick={game.pick} name={names[item.kind]} zoom={view === 'narrow' ? NARROW_ZOOM : 1} />
                ))}
            </g>
            {kettles && <BonneteauKettles game={kettles.game} label={kettles.label} />}
            {climb && <ClimbTracks {...climb} />}
            {game.puffs.map(puff => <Puff key={puff.run} puff={puff} view={view} />)}
            <Tanuki preview={preview} view={view} game={game} label={names.tanuki} />
        </svg>
    </>;
}

const smallScreen = '(max-width: 1023px)';
function subscribeView(change: () => void) {
    const query = window.matchMedia(smallScreen);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
}

const readView = (): View => window.matchMedia(smallScreen).matches ? 'narrow' : 'wide';
const serverView = (): View => 'wide';

export default function TanukiPassage(props: PassageProps) {
    const view = useSyncExternalStore(subscribeView, readView, serverView);
    const root = useRef<HTMLDivElement>(null);

    // Relief : les crêtes glissent un peu avec la souris, les lointaines moins que les proches.
    useEffect(() => {
        const node = root.current;
        if (!node) return;
        const still = decorStill();
        const observer = new IntersectionObserver(([entry]) => node.toggleAttribute('data-still', !entry.isIntersecting));
        observer.observe(node);
        const ridges = [...node.querySelectorAll<SVGGElement>('.ink-404-depth')]
            .map(ridge => ({ node: ridge, depth: Number.parseFloat(ridge.style.getPropertyValue('--depth')) || 0 }));
        let frame = 0;
        const target = { x: 0, y: 0 };
        const current = { x: 0, y: 0 };
        const tick = () => {
            current.x += (target.x - current.x) * 0.06;
            current.y += (target.y - current.y) * 0.06;
            // Transform posé crête par crête : une variable CSS sur la racine recalculait le style de toute la scène (Safari).
            for (const ridge of ridges) {
                const k = ridge.depth - 0.2;
                ridge.node.style.transform = `translate(${(current.x * k * -18).toFixed(2)}px, ${(current.y * k * -6).toFixed(2)}px)`;
            }
            frame = Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > 0.001 ? requestAnimationFrame(tick) : 0;
        };
        const onMove = (event: PointerEvent) => {
            if (still.matches || event.pointerType === 'touch') return;
            target.x = event.clientX / window.innerWidth * 2 - 1;
            target.y = event.clientY / window.innerHeight * 2 - 1;
            if (!frame) frame = requestAnimationFrame(tick);
        };
        const reset = () => {
            cancelAnimationFrame(frame);
            frame = 0;
            current.x = current.y = 0;
            for (const ridge of ridges) ridge.node.style.removeProperty('transform');
        };
        still.addEventListener('change', reset);
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => {
            observer.disconnect();
            still.removeEventListener('change', reset);
            window.removeEventListener('pointermove', onMove);
            cancelAnimationFrame(frame);
        };
    }, [view]);

    return (
        <div ref={root} className="ink-404-passage" aria-hidden="false">
            <Scene key={view} view={view} {...props} />
        </div>
    );
}
