'use client';

import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { dryStroke, seeded, stalk, type Point } from './ink-brush';
import { fan, plane, type BambooPlane } from './ink-bamboo';
import TigerDen, { tigerHitArea } from './TigerDen';

/**
 * Après l'accueil, la forêt ne fait plus une bordure : quelques bosquets espacés, comme dans un paysage.
 * (Les tiges de l'accueil continuent elles-mêmes jusqu'aux projets, dans le calque du hero : ink-bamboo.ts.)
 * - Le long des cartes : surtout du papier, quelques tiges fines et pâles au loin.
 * - À l'approche d'« À propos » : un petit bosquet dans la marge gauche, en écho au sakura à droite.
 * - Près du contact : le dernier bosquet, ancré dans une tache de lavis, devant une tanière creusée dans la roche.
 * Chaque bosquet est placé d'après la position réelle de sa section, à l'échelle du bambou du hero.
 * Au défilement, les plans glissent à leur vitesse, comme dans le hero.
 */
type Tone = 'far' | 'back' | 'mid' | 'front';
const TONES: { tone: Tone; className: string; depth: number; dilute?: 'near' | 'far' }[] = [
    { tone: 'far', className: 'ink-grove-far', depth: 0.06, dilute: 'far' },
    { tone: 'back', className: 'ink-grove-back', depth: 0.14, dilute: 'near' },
    { tone: 'mid', className: 'ink-grove-mid', depth: 0.3 },
    { tone: 'front', className: 'ink-grove-front', depth: 0.55 },
];
const DRYNESS: Record<Tone, number> = { far: 0.5, back: 0.7, mid: 1.15, front: 1.25 };
const LEAF: Record<Tone, number> = { far: 0, back: 112, mid: 90, front: 106 };

/** Une tige : elle apparaît puis s'efface entre `from` et `to` (brume en haut, lavis ou brume en bas). */
type Wisp = { art: BambooPlane; from: number; to: number; soft: [number, number] };
type Den = { wash: string; rock: string; cave: string; base: [number, number] };
type Scene = { tone: Tone; wisps: Wisp[] }[];
/** Tache de brume : [x, y, rx, ry, encre]. */
type Pool = [number, number, number, number, number];
/** `origin` : haut de la forêt dans la page (px) ; `view` : hauteur de l'écran (px). */
type Painted = { scale: number; left: number; height: number; origin: number; view: number; scene: Scene; den: Den; mist: Record<'deep' | 'veil', Pool[]>; ground: number };
/** Haut de chaque section, en unités du bambou, depuis le haut de la forêt. */
type Marks = { projects: number; about: number; contact: number; contactEnd: number };

function internodes(random: () => number, reach: number, base: number) {
    const lengths: number[] = [];
    for (let total = 0; total < reach;) {
        const next = Math.round(base * (0.85 + random() * 0.3));
        lengths.push(next);
        total += next;
    }
    return lengths;
}

/**
 * Une tige qui part de `top` vers le bas sur `reach` unités, penchée de `lean` degrés, avec `leaves` éventails
 * sur ses nœuds. `soft` : part fondue en haut et en bas (0 → 1).
 */
function wisp(random: () => number, tone: Tone, x: number, top: number, reach: number, width: number, lean: number, leaves: number, soft: [number, number]): Wisp {
    const stem = stalk(random, [x, top], internodes(random, reach, 124), width, 90 + lean, (random() - 0.5) * 0.4, -0.06, DRYNESS[tone]);
    const sprays: Parameters<typeof plane>[2] = [];
    const usable = stem.joints.slice(0, Math.max(1, stem.joints.length - 2));
    for (let index = 0; index < leaves && usable.length; index++) {
        const joint = usable[Math.floor(random() * usable.length)];
        sprays.push(fan(random, joint.at, random() < 0.7 ? 1 : -1, 14 + random() * 30, 34 + random() * 32, 4 + Math.floor(random() * 3), LEAF[tone] * (0.85 + random() * 0.3)));
    }
    return { art: plane(random, [stem], sprays, 0.26), from: top, to: top + reach, soft };
}

function paint(marks: Marks): { scene: Scene; den: Den; mist: Painted['mist']; ground: number } {
    const random = seeded(20261296);
    const scene: Scene = TONES.map(({ tone }) => ({ tone, wisps: [] }));
    const add = (tone: Tone, item: Wisp) => scene.find(entry => entry.tone === tone)?.wisps.push(item);

    // Le long des cartes : quelques tiges fines et pâles, au loin, qui naissent et se perdent dans la brume.
    // Rien autour de la lanterne ni des filtres : les premières tiges arrivent après la première rangée de cartes.
    const cardsFrom = marks.projects + 900;
    const cardsTo = marks.about - 420;
    for (let y = cardsFrom; y < cardsTo - 400; y += 520 + random() * 380) {
        add('far', wisp(random, 'far', 14 + random() * 120, y, 700 + random() * 600, 5 + random() * 3, (random() - 0.5) * 3, 0, [0.3, 0.3]));
    }

    // À l'approche d'« À propos » : un petit bosquet dans la marge gauche.
    const about = marks.about - 380;
    add('back', wisp(random, 'back', 108, about - 120, 1100, 10, -1.2, 2, [0.25, 0.35]));
    add('back', wisp(random, 'back', 18, about + 60, 900, 9, 0.8, 1, [0.3, 0.35]));
    add('mid', wisp(random, 'mid', 62, about - 40, 1000, 12, -0.6, 3, [0.25, 0.35]));
    add('front', wisp(random, 'front', 6, about + 140, 760, 17, 1.4, 2, [0.3, 0.4]));

    // Entre les deux : une tige pâle, pour que le papier ne soit jamais tout à fait vide.
    if (marks.contact - marks.about > 1400) {
        add('far', wisp(random, 'far', 90, marks.about + 700, 800, 6, 1, 0, [0.35, 0.35]));
    }

    // Près du contact : le dernier bosquet sort d'une tache de lavis, à côté de la tanière.
    const ground = Math.min(marks.contactEnd - 210, marks.contact + 980);
    // Le même lavis qu'au pied du hero : dense en bas à gauche, entre les tiges, il cache le sol.
    const mist: Painted['mist'] = {
        deep: [[-20, ground + 30, 210, 120, 0.95], [90, ground - 10, 160, 70, 0.85], [230, ground + 10, 120, 50, 0.7],
            [10, ground - 110, 120, 60, 0.6], [170, ground - 90, 90, 34, 0.45]],
        veil: [[-10, ground + 40, 170, 80, 0.8], [140, ground + 30, 130, 44, 0.6]],
    };
    const rise = (tone: Tone, x: number, reach: number, width: number, lean: number, leaves: number) =>
        add(tone, wisp(random, tone, x, ground - reach, reach + 30, width, lean, leaves, [0.35, 0.06]));
    rise('far', 150, 1150, 6, 1.5, 0);
    rise('back', 40, 1050, 10, -1, 2);
    rise('back', 236, 820, 9, 1.8, 2);
    rise('mid', 92, 980, 13, -0.8, 3);
    rise('front', 30, 900, 18, 1.2, 2);
    rise('front', 132, 620, 15, -1.6, 2);

    // La tanière : un rocher au lavis, creusé d'une entrée sombre, au pied du bosquet (place pour le tigre devant).
    const denRandom = seeded(20261297);
    const base: Point = [178, ground];
    const k = 0.72;
    const outline: Point[] = ([
        [-150, 0], [-140, -70], [-95, -128], [-30, -156], [45, -150], [110, -112], [150, -52], [168, 0],
    ] as Point[]).map(([x, y]): Point => [base[0] + x * k, base[1] + y * k]);
    const wash = `M${outline.map(point => point.join(' ')).join('L')}Z`;
    const rock = outline.slice(0, -1).map((point, index) => {
        const stroke = dryStroke(denRandom, point, outline[index + 1], 7 - Math.abs(index - 3) * 0.9, 1.3);
        return stroke.dense + stroke.light;
    }).join('');
    const cave = `M${base[0] - 70 * k} ${base[1]}C${base[0] - 70 * k} ${base[1] - 70 * k} ${base[0] - 30 * k} ${base[1] - 96 * k} ${base[0] + 12 * k} ${base[1] - 96 * k}`
        + `C${base[0] + 58 * k} ${base[1] - 96 * k} ${base[0] + 82 * k} ${base[1] - 62 * k} ${base[0] + 86 * k} ${base[1]}Z`;
    return { scene, den: { wash, rock, cave, base: [base[0], base[1]] }, mist, ground };
}

export default function BambooTrail() {
    const ref = useRef<HTMLDivElement>(null);
    const [painted, setPainted] = useState<Painted | null>(null);
    const [pokes, setPokes] = useState(0);

    useEffect(() => {
        const host = ref.current;
        if (!host) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        let frame = 0;
        let scrollFrame = 0;
        let key = '';
        const measure = () => {
            frame = 0;
            const grove = document.querySelector<SVGSVGElement>('.ink-bamboo');
            if (!grove) return;
            const box = grove.getBoundingClientRect();
            const scale = box.width / 500;
            if (!(scale > 0)) return;
            const top = host.getBoundingClientRect().top;
            const at = (selector: string, end = false) => {
                const element = document.querySelector(selector);
                if (!element) return 0;
                const rect = element.getBoundingClientRect();
                return Math.round(((end ? rect.bottom : rect.top) - top) / scale);
            };
            const marks: Marks = { projects: at('#projects'), about: at('#about'), contact: at('#contact'), contactEnd: at('#contact', true) };
            const height = Math.ceil(host.offsetHeight / scale);
            const origin = Math.round(top + window.scrollY);
            const view = window.innerHeight;
            const next = [scale.toFixed(3), Math.round(box.left), height, origin, view, marks.projects, marks.about, marks.contact, marks.contactEnd].join('|');
            if (next === key) return;
            key = next;
            setPainted({ scale, left: Math.round(box.left), height, origin, view, ...paint(marks) });
        };
        const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
        const scroll = () => {
            scrollFrame = 0;
            host.style.setProperty('--trail-scroll', reduced.matches ? '0' : window.scrollY.toFixed(1));
        };
        const onScroll = () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(scroll); };
        const observer = new ResizeObserver(schedule);
        observer.observe(host);
        const hero = document.querySelector('.ink-hero');
        if (hero) observer.observe(hero);
        schedule();
        scroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
            cancelAnimationFrame(scrollFrame);
            window.removeEventListener('scroll', onScroll);
        };
    }, []);

    if (!painted) return <div ref={ref} className="ink-trail" aria-hidden="true" />;
    const { scale, left, height, origin, view, scene, den, mist, ground } = painted;
    // Défilement auquel un point du dessin passe au milieu de l'écran : c'est là que son plan est à sa place.
    const anchor = (y: number) => `${Math.round(origin + y * scale - view / 2)}`;
    const hit = tigerHitArea(den.base);
    return (
        <>
        <div ref={ref} className="ink-trail" aria-hidden="true">
            <svg viewBox={`0 0 500 ${height}`} preserveAspectRatio="xMinYMin meet" fill="currentColor" focusable="false"
                style={{ left, width: scale * 500 }}>
                <defs>
                    <filter id="ink-trail-wash" x="-40%" y="-80%" width="180%" height="260%">
                        <feTurbulence type="fractalNoise" baseFrequency=".02 .06" numOctaves="3" seed="21" result="noise" />
                        <feDisplacementMap in="SourceGraphic" in2="noise" scale="34" result="moved" />
                        <feGaussianBlur in="moved" stdDeviation="8" />
                    </filter>
                </defs>
                {TONES.map(({ tone, className, depth, dilute }) => (
                    <Fragment key={tone}>
                    <g className={className} filter={dilute ? `url(#ink-dilute-${dilute})` : undefined}>
                        {scene.find(entry => entry.tone === tone)?.wisps.map((item, index) => {
                            const id = `ink-wisp-${tone}-${index}`;
                            const span = item.to - item.from;
                            return (
                                <g key={id} className="ink-trail-item" style={{ '--depth': depth, '--anchor': anchor((item.from + item.to) / 2) } as CSSProperties}>
                                    <defs>
                                        <linearGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" x1="0" y1={item.from} x2="0" y2={item.to}>
                                            <stop offset="0" stopColor="#fff" stopOpacity="0" />
                                            <stop offset={item.soft[0]} stopColor="#fff" />
                                            <stop offset={1 - item.soft[1]} stopColor="#fff" />
                                            <stop offset="1" stopColor="#fff" stopOpacity="0" />
                                        </linearGradient>
                                        <mask id={id} maskUnits="userSpaceOnUse" x="-300" y={item.from - 300} width="1100" height={span + 600}>
                                            <rect x="-300" y={item.from} width="1100" height={span} fill={`url(#${id}-g)`} />
                                        </mask>
                                    </defs>
                                    <g mask={`url(#${id})`}><Grove art={item.art} /></g>
                                </g>
                            );
                        })}
                    </g>
                    {/* Brume entre les plans : derrière les tiges moyennes, puis un voile devant elles. */}
                    {(tone === 'back' || tone === 'mid') && (
                        <g className="ink-forest-mist ink-trail-item" fill="currentColor" filter="url(#ink-forest-mist)"
                            style={{ '--depth': tone === 'back' ? 0.3 : 0.42, '--anchor': anchor(ground) } as CSSProperties}>
                            {mist[tone === 'back' ? 'deep' : 'veil'].map(([x, y, rx, ry, ink]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={rx} ry={ry} fillOpacity={ink} />)}
                        </g>
                    )}
                    {tone === 'back' && <>{/* Le sol du dernier bosquet, posé sur la brume du fond : une tache de lavis, et la tanière dans la roche. */}
                    <g className="ink-trail-ground ink-trail-item" style={{ '--depth': 0.3, '--anchor': anchor(ground) } as CSSProperties}>
                        <g className="ink-den">
                            <path d={den.wash} filter="url(#ink-trail-wash)" fillOpacity=".32" />
                            <path d={den.cave} filter="url(#ink-dilute-near)" fillOpacity=".8" />
                            <path d={den.rock} fillOpacity=".85" />
                        </g>
                    </g>
                    {/* Le tigre, devant sa tanière et derrière les tiges du bosquet. */}
                    <g className="ink-trail-item ink-den" style={{ '--depth': 0.3, '--anchor': anchor(ground) } as CSSProperties}>
                        <TigerDen base={den.base} pokes={pokes} />
                    </g>
                    </>}
                    </Fragment>
                ))}
            </svg>
        </div>
            {/* La forêt passe sous les sections : le clic sur la tanière passe par ce bouton invisible, posé au-dessus. */}
            <button type="button" className="ink-tiger-button" tabIndex={-1} aria-hidden="true" onClick={() => setPokes(count => count + 1)}
                style={{ left: left + hit.x * scale, top: hit.y * scale, width: hit.width * scale, height: hit.height * scale }} />
        </>
    );
}

function Grove({ art }: { art: BambooPlane }) {
    return (
        <>
            <path d={art.dense} />
            <path d={art.light} fillOpacity=".5" />
            <path d={art.knots} />
            {art.sprays.map(spray => (
                <g key={`${spray.origin[0]}-${spray.origin[1]}`}>
                    <path d={spray.twig} />
                    {spray.leaves.map((item, leaf) => <path key={leaf} d={item.shape} fillOpacity={item.tone.toFixed(2)} />)}
                    <path fill="var(--color-washi)" fillOpacity=".9" d={spray.leaves.map(item => item.vein + item.streaks).join('')} />
                </g>
            ))}
        </>
    );
}
