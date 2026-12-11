'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { MOON, SUN } from './ink-sky';
import { MISTS, MOMIJI, PASSAGE, PETALS, RIDGES, STAIR_BANKS, STAIR_RISERS, STAIR_SIDES, STAIR_TREADS, STAIR_TUFTS, STEPS, TORII, TORII_TOP } from './ink-torii';
import './not-found.css';

/**
 * Le passage de la page 404 (géométrie dans ink-torii.ts) et son gardien, le tanuki de Kim (planche Gemini de
 * Kim, détourée par scripts/tanuki-dragon-kim.py). Le tanuki est le farceur du folklore : c'est lui qui a égaré
 * la page. Assis sur une marche, il respire et penche la tête de temps en temps ; au clic, il disparaît dans
 * une bouffée d'encre et réapparaît plus haut sur l'escalier, jusqu'au torii, puis revient en bas.
 * Pip le suit des yeux (événement ink:bird-flight, le même que pour l'oiseau du pin).
 * Deux cadrages du même dessin : large (le passage à droite, le texte à gauche) et étroit (téléphone).
 */

const STRIP = '/yokai/tanuki.webp';
const FILL = '/yokai/tanuki-fond.webp';
const FRAME = [340, 380] as const;
const POSES = 6;
/** Poses de repos (tête droite) et poses où il penche la tête. */
const CALM = [0, 1, 4, 5];
const TILT = [2, 3];

/** Où il peut s'asseoir : une marche, et de quel côté. Le dernier est sous le torii. */
const SPOTS = [
    { step: 1, side: -0.58 },
    { step: 5, side: 0.6 },
    { step: 9, side: -0.55 },
    { step: 14, side: 0.42 },
].map(({ step, side }) => {
    const at = STEPS[step];
    const height = 172 * (0.14 + 0.86 * at.depth);
    return { x: at.x + side * at.half, y: at.y + 3, height, width: height * FRAME[0] / FRAME[1] };
});

const VIEWS = {
    wide: '0 0 1440 900',
    narrow: `${PASSAGE.x - 260} ${TORII_TOP - 50} 520 ${900 - TORII_TOP + 50}`,
} as const;

type View = keyof typeof VIEWS;

function Tanuki({ view, spot, pose, vanishing, onTrick }: { view: View; spot: number; pose: number; vanishing: boolean; onTrick: () => void }) {
    const place = SPOTS[spot];
    const id = `ink-tanuki-${view}`;
    return (
        <g className="ink-tanuki" data-tanuki={view} data-vanishing={vanishing || undefined}
            transform={`translate(${(place.x - place.width / 2).toFixed(1)} ${(place.y - place.height).toFixed(1)})`}>
            <svg width={place.width} height={place.height} viewBox={`0 0 ${FRAME[0]} ${FRAME[1]}`} overflow="visible"
                role="button" tabIndex={0} aria-label="Tanuki" className="ink-tanuki-button" onClick={onTrick}
                onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onTrick(); } }}>
                <defs>
                    {Array.from({ length: POSES }, (_, index) => (
                        <g key={index}>
                            <mask id={`${id}-ink-${index}`} maskUnits="userSpaceOnUse" x="0" y="0" width={FRAME[0]} height={FRAME[1]} style={{ maskType: 'alpha' }}>
                                <image href={STRIP} x={-index * FRAME[0]} y="0" width={FRAME[0] * POSES} height={FRAME[1]} />
                            </mask>
                            <mask id={`${id}-fill-${index}`} maskUnits="userSpaceOnUse" x="0" y="0" width={FRAME[0]} height={FRAME[1]} style={{ maskType: 'alpha' }}>
                                <image href={FILL} x={-index * FRAME[0]} y="0" width={FRAME[0] * POSES} height={FRAME[1]} />
                            </mask>
                        </g>
                    ))}
                </defs>
                {/* Zone de clic : tout le cadre, même là où il n'y a que du papier. */}
                <rect width={FRAME[0]} height={FRAME[1]} fill="transparent" />
                <g className="ink-tanuki-body">
                    {Array.from({ length: POSES }, (_, index) => (
                        <g key={index} className="ink-tanuki-pose" data-shown={index === pose || undefined}>
                            <rect width={FRAME[0]} height={FRAME[1]} mask={`url(#${id}-fill-${index})`} className="ink-tanuki-fill" />
                            <rect width={FRAME[0]} height={FRAME[1]} mask={`url(#${id}-ink-${index})`} fill="currentColor" />
                        </g>
                    ))}
                </g>
            </svg>
        </g>
    );
}

/** Bouffée d'encre : quelques taches qui s'ouvrent et se diluent, là où le tanuki était (ou arrive). */
function Puff({ spot, run, view }: { spot: number; run: number; view: View }) {
    const place = SPOTS[spot];
    const size = place.height / 172;
    return (
        <g key={run} className="ink-puff" transform={`translate(${place.x.toFixed(1)} ${(place.y - place.height * 0.45).toFixed(1)}) scale(${size.toFixed(3)})`}
            filter={`url(#ink-404-bleed-${view})`}>
            {[[-28, 10, 34], [22, -6, 40], [0, -38, 30], [-40, -30, 22], [40, 28, 24], [4, 34, 28]].map(([x, y, r], index) => (
                <circle key={index} cx={x} cy={y} r={r} style={{ '--i': index } as CSSProperties} />
            ))}
        </g>
    );
}

function Scene({ view, spot, pose, vanishing, puffs, onTrick }: {
    view: View; spot: number; pose: number; vanishing: boolean; puffs: { spot: number; run: number }[]; onTrick: () => void;
}) {
    return (
        <svg className={`ink-404-scene ink-404-${view}`} viewBox={VIEWS[view]} preserveAspectRatio={view === 'wide' ? 'xMidYMax slice' : 'xMidYMax meet'}
            fill="none" focusable="false" aria-hidden={false}>
            <defs>
                <linearGradient id={`ink-404-ridge-${view}`} x2="0" y2="1">
                    <stop stopColor="currentColor" stopOpacity=".2" />
                    <stop offset=".22" stopColor="currentColor" stopOpacity=".07" />
                    <stop offset=".55" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
                <radialGradient id={`ink-404-mist-${view}`}>
                    <stop style={{ stopColor: 'var(--color-washi)', stopOpacity: 1 }} />
                    <stop offset=".55" style={{ stopColor: 'var(--color-washi)', stopOpacity: 0.6 }} />
                    <stop offset="1" style={{ stopColor: 'var(--color-washi)', stopOpacity: 0 }} />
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

            {/* Brume entre les crêtes et au pied du torii (le jour seulement : la nuit, elle faisait des auréoles). */}
            <g className="ink-404-mist">
                {MISTS.map(([cx, cy, rx, ry, opacity]) => (
                    <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#ink-404-mist-${view})`} opacity={opacity} />
                ))}
            </g>

            {/* Le torii, en lavis vermillon, le toit à l'encre. */}
            <g className="ink-404-torii">
                <path d={TORII.feet} fill="currentColor" fillOpacity=".14" />
                <g filter={`url(#ink-404-wash-${view})`}>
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

            {/* Érables momiji le long des marches : tronc à l'encre, feuillage en lavis vermillon. */}
            {MOMIJI.map((tree, index) => (
                <g key={index} className="ink-404-momiji" style={{ '--sway': `${5 + index * 1.3}s` } as CSSProperties}>
                    <path d={tree.trunk} className="ink-404-trunk" />
                    <g filter={`url(#ink-404-wash-${view})`}>
                        {tree.leaves.map(leaf => <path key={leaf.d.slice(0, 24)} d={leaf.d} className="ink-404-vermillon" style={{ fillOpacity: leaf.tone.toFixed(2) }} />)}
                    </g>
                    <path d={tree.stars} className="ink-404-momiji-star" />
                </g>
            ))}

            {/* Quelques pétales vermillon emportés par le vent devant le passage. */}
            <g className="ink-404-petals">
                {PETALS.map(petal => (
                    <path key={petal.d.slice(0, 16)} d={petal.d} style={{ '--dx': `${petal.dx}px`, '--dy': `${petal.dy}px`, '--t': `${petal.duration}s`, '--delay': `${petal.delay}s` } as CSSProperties} />
                ))}
            </g>

            {puffs.map(puff => <Puff key={puff.run} spot={puff.spot} run={puff.run} view={view} />)}
            <Tanuki view={view} spot={spot} pose={pose} vanishing={vanishing} onTrick={onTrick} />
        </svg>
    );
}

export default function TanukiPassage() {
    const [spot, setSpot] = useState(0);
    const [pose, setPose] = useState(0);
    const [vanishing, setVanishing] = useState(false);
    const [puffs, setPuffs] = useState<{ spot: number; run: number }[]>([]);
    const busy = useRef(false);
    const run = useRef(0);
    const root = useRef<HTMLDivElement>(null);

    // Au repos : il change de pose de temps en temps, et penche parfois la tête.
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        let timer = 0;
        const next = () => {
            setPose(current => {
                if (TILT.includes(current)) return CALM[Math.floor(Math.random() * CALM.length)];
                const pool = Math.random() < 0.35 ? TILT : CALM.filter(item => item !== current);
                return pool[Math.floor(Math.random() * pool.length)];
            });
            timer = window.setTimeout(next, 1800 + Math.random() * 2600);
        };
        timer = window.setTimeout(next, 2200);
        return () => clearTimeout(timer);
    }, []);

    // Relief : les crêtes glissent un peu avec la souris, les lointaines moins que les proches.
    useEffect(() => {
        const node = root.current;
        if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        let frame = 0;
        const target = { x: 0, y: 0 };
        const current = { x: 0, y: 0 };
        const tick = () => {
            current.x += (target.x - current.x) * 0.06;
            current.y += (target.y - current.y) * 0.06;
            node.style.setProperty('--p-x', current.x.toFixed(4));
            node.style.setProperty('--p-y', current.y.toFixed(4));
            frame = Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > 0.001 ? requestAnimationFrame(tick) : 0;
        };
        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch') return;
            target.x = event.clientX / window.innerWidth * 2 - 1;
            target.y = event.clientY / window.innerHeight * 2 - 1;
            if (!frame) frame = requestAnimationFrame(tick);
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => {
            window.removeEventListener('pointermove', onMove);
            cancelAnimationFrame(frame);
        };
    }, []);

    const trick = useCallback(() => {
        if (busy.current) return;
        busy.current = true;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const from = spot;
        const to = (spot + 1) % SPOTS.length;
        setVanishing(true);
        setPuffs(list => [...list.slice(-3), { spot: from, run: ++run.current }]);
        window.setTimeout(() => {
            setSpot(to);
            setPose(CALM[0]);
            setPuffs(list => [...list.slice(-3), { spot: to, run: ++run.current }]);
            window.setTimeout(() => {
                setVanishing(false);
                busy.current = false;
                // Pip sursaute et le cherche des yeux à sa nouvelle place.
                const tanuki = [...document.querySelectorAll('[data-tanuki]')].find(node => node.getBoundingClientRect().width > 0);
                if (tanuki) window.dispatchEvent(new CustomEvent('ink:bird-flight', { detail: { bird: tanuki, duration: 1600 } }));
            }, reduced ? 0 : 260);
        }, reduced ? 0 : 520);
    }, [spot]);

    return (
        <div ref={root} className="ink-404-passage" aria-hidden="false">
            {(['wide', 'narrow'] as const).map(view => (
                <Scene key={view} view={view} spot={spot} pose={pose} vanishing={vanishing} puffs={puffs} onTrick={trick} />
            ))}
        </div>
    );
}
