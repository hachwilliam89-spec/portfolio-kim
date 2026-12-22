'use client';

import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { onBreeze } from '@/lib/ink/scene-wind';
import { seeded, stalk, type Point } from '@/lib/ink/ink-brush';
import { fan, plane, type BambooPlane } from './ink-bamboo';
import TigerDen, { tigerHitArea } from '@/features/landscape/tiger/TigerDen';
import { ForestMist } from '@/features/landscape/InkLandscape';
import DenRocks from '@/features/landscape/tiger/DenRocks';
import { useBakedInk } from '@/lib/ink/use-baked-ink';
import { bakeMist } from '@/lib/ink/ink-bake';
import { inkPointer, onInkPointer } from '@/lib/ink/ink-pointer';
import { useLanguage } from '@/lib/i18n';
import { decorStill } from '@/lib/decor-motion';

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
type Wisp = { perch?: Point; art: BambooPlane; from: number; to: number; soft: [number, number] };
type Den = { base: [number, number] };
type Scene = { tone: Tone; wisps: Wisp[] }[];
/** Tache de brume : [x, y, rx, ry, encre]. */
type Pool = [number, number, number, number, number];
/** `origin` : haut de la forêt dans la page (px) ; `view` : hauteur de l'écran (px). */
type Painted = { scale: number; left: number; height: number; origin: number; view: number; scene: Scene; den: Den; mist: Record<'deep' | 'veil', Pool[]>; ground: number; swarms: Swarm[]; baked: Baked };
/** Lavis cuits en images (ink-bake.ts) : brumes, calculées une fois par mise en page. */
type Baked = { deep: ReturnType<typeof bakeMist>; veil: ReturnType<typeof bakeMist> };
/** Lucioles de la nuit, comme dans le hero : départ (unités du bambou), rythme de dérive, trajet 1 à 3. */
type Firefly = { x: number; y: number; d: number; delay: number; path: 1 | 2 | 3; right?: boolean };
/** Un essaim glisse au défilement avec son bosquet (`depth`, centré sur `at`). */
type Swarm = { at: number; depth: number; flies: Firefly[] };
/** Haut de chaque section, en unités du bambou, depuis le haut de la forêt. */
type Marks = { projects: number; about: number; contact: number; contactEnd: number; floor: number };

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
    return { perch: stem.joints[Math.floor(stem.joints.length / 2)]?.at, art: plane(random, [stem], sprays, 0.26), from: top, to: top + reach, soft };
}

/**
 * Les lucioles du hero continuent dans toute la forêt, sans trou : un semis régulier du haut des projets
 * jusqu'en bas de la page, plus serré dans le bosquet d'« À propos » et autour de Pip et de la tanière.
 * Dans la marge gauche, entre les tiges, et dans la marge droite (pin, sakura, prunier), à l'écart du texte :
 * `x` se compte depuis le bord de son côté. Tirage à part : les tiges ne changent pas.
 */
function fireflies(marks: Marks, scene: Scene): Swarm[] {
    const random = seeded(20261298);
    const fly = (x: number, y: number, right = false): Firefly => ({
        x, y, right, d: 15 + random() * 9, delay: -random() * 20, path: (1 + Math.floor(random() * 3)) as 1 | 2 | 3,
    });
    const about = marks.about - 380;
    const ground = marks.floor;
    // Plus serré dans les bosquets (À propos, bas de page), plus clairsemé le long des cartes.
    const gap = (y: number) => (y > about - 200 && y < about + 1000) || y > ground - 1200 ? 70 + random() * 45 : 105 + random() * 70;
    const flies: Firefly[] = [];
    for (let y = Math.max(120, marks.projects - 300); y < ground - 40; y += gap(y)) {
        flies.push(fly(18 + random() * 222, y));
    }
    // À droite, un peu moins serré (il n'y a pas de bambous, seulement les arbres des sections).
    for (let y = Math.max(160, marks.projects - 200); y < ground - 60; y += 1.4 * gap(y)) {
        flies.push(fly(14 + random() * 150, y, true));
    }
    // Par tranches de 1200 : chaque essaim glisse au défilement avec les tiges de sa hauteur.
    const swarms: Swarm[] = [];
    for (const item of flies) {
        const index = Math.floor(item.y / 1200);
        let swarm = swarms.find(entry => entry.at === index * 1200 + 600);
        if (!swarm) swarms.push(swarm = { at: index * 1200 + 600, depth: index % 2 ? 0.3 : 0.14, flies: [] });
        swarm.flies.push(item);
    }
    // Quelques lucioles se posent sur un vrai nœud. Elles partagent la parallaxe de leur tige.
    for (const { tone, depth } of TONES) {
        if (tone !== 'mid' && tone !== 'back') continue;
        for (const { perch, from, to } of scene.find(layer => layer.tone === tone)?.wisps ?? []) {
            if (!perch || perch[0] < 0 || perch[0] > 170) continue;
            swarms.push({ at: (from + to) / 2, depth, flies: [fly(...perch)] });
        }
    }
    return swarms;
}

function paint(marks: Marks): { scene: Scene; den: Den; mist: Painted['mist']; ground: number; swarms: Swarm[] } {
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

    // Tout en bas, là où Pip s'assoit quand on arrive au contact : une petite forêt de bambous autour de lui,
    // posée dans le lavis, et la tanière du tigre juste à sa droite. `ground` : sous les pattes de Pip.
    const ground = marks.floor;
    const mist: Painted['mist'] = {
        deep: [[-30, ground + 10, 230, 110, 0.95], [110, ground - 20, 200, 70, 0.85], [300, ground, 150, 50, 0.7],
            [20, ground - 150, 140, 70, 0.6], [200, ground - 130, 110, 40, 0.45], [80, ground - 330, 120, 50, 0.4]],
        veil: [[0, ground + 20, 180, 60, 0.8], [190, ground + 16, 160, 40, 0.6], [360, ground + 10, 90, 26, 0.5]],
    };
    const rise = (tone: Tone, x: number, reach: number, width: number, lean: number, leaves: number) =>
        add(tone, wisp(random, tone, x, ground - reach, reach + 40, width, lean, leaves, [0.3, 0.04]));
    // Au fond, beaucoup de tiges pâles, serrées, de hauteurs différentes : la forêt continue hors champ.
    for (const [x, reach] of [[8, 1500], [46, 1250], [88, 1650], [128, 1350], [176, 1450], [214, 1200], [262, 1550], [318, 1100], [372, 900]] as const) {
        rise('far', x, reach, 5 + random() * 2.5, (random() - 0.5) * 3, 0);
    }
    for (const [x, reach, leaves] of [[24, 1350, 2], [70, 1120, 2], [150, 1250, 3], [196, 980, 2], [290, 1060, 2], [352, 760, 1]] as const) {
        rise('back', x, reach, 9 + random() * 2, (random() - 0.5) * 3.2, leaves);
    }
    rise('mid', 2, 1200, 13, 1.1, 3);
    rise('mid', 168, 1080, 12, -0.9, 3);
    rise('mid', 246, 860, 12, 1.4, 2);
    // Devant : une grosse tige qui sort par le bord gauche, et une tige nette qui passe devant le tigre.
    rise('front', -18, 1300, 22, 2, 2);
    rise('front', 214, 640, 15, -1.2, 2);

    // L'entrée reste à gauche du colophon, même sur tablette.
    return { scene, den: { base: [312, ground - 26] }, mist, ground, swarms: fireflies(marks, scene) };
}

export default function BambooTrail() {
    const ref = useRef<HTMLDivElement>(null);
    const [painted, setPainted] = useState<Painted | null>(null);
    const { lang } = useLanguage();
    const wakeTiger = useRef<() => void>(null);
    useBakedInk(ref, painted);

    useEffect(() => {
        const host = ref.current;
        if (!host) return;
        const reduced = decorStill(); // mouvement réduit, ou téléphone (lib/decor-motion.ts)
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
            // La forêt descend jusqu'en bas du document (sous le pied de page) : Pip s'y assoit en fin de page.
            // Bas du pied de page, pas scrollHeight : la forêt elle-même compte dans scrollHeight, et la page
            // s'allongeait d'elle-même (zone vide sous le pied de page).
            const footer = document.querySelector('footer');
            const docBottom = footer ? footer.getBoundingClientRect().bottom : (host.parentElement ?? host).getBoundingClientRect().bottom;
            const extra = Math.max(0, Math.round(docBottom - (host.parentElement ?? host).getBoundingClientRect().bottom));
            host.style.bottom = `${-extra}px`;
            // Pip, rangé dans son coin, a les pattes à ~20 px du bas de l'écran.
            const floor = Math.round((docBottom - 18 - top) / scale);
            const marks: Marks = { projects: at('#projects'), about: at('#about'), contact: at('#contact'), contactEnd: at('#contact', true), floor };
            const height = Math.ceil(((host.parentElement ?? host).offsetHeight + extra) / scale);
            const origin = Math.round(top + window.scrollY);
            const view = window.innerHeight;
            const next = [scale.toFixed(3), Math.round(box.left), height, origin, view, marks.projects, marks.about, marks.contact, marks.contactEnd, marks.floor].join('|');
            if (next === key) return;
            key = next;
            const art = paint(marks);
            const baked: Baked = {
                deep: bakeMist(art.mist.deep), veil: bakeMist(art.mist.veil),
            };
            setPainted({ scale, left: Math.round(box.left), height, origin, view, ...art, baked });
        };
        const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
        const observer = new ResizeObserver(schedule);
        observer.observe(host);
        const hero = document.querySelector('.ink-hero');
        if (hero) observer.observe(hero);
        observer.observe(document.body);
        schedule();
        // La forêt fixe ne réclame ni écoute du curseur ni écriture de transform au défilement.
        if (document.documentElement.hasAttribute('data-ink-lite')) {
            return () => {
                observer.disconnect();
                cancelAnimationFrame(frame);
            };
        }
        // Défilement et curseur : chaque plan (et chaque essaim de lucioles) reçoit sa position en style.transform.
        // Pas de variable CSS posée sur le calque : héritée par des milliers de tracés, elle faisait recalculer
        // leur style à chaque image (Safari, Firefox).
        let cache: { key: string; planes: SVGSVGElement[]; swarms: HTMLElement[] } = { key: '', planes: [], swarms: [] };
        const scroll = () => {
            scrollFrame = 0;
            if (cache.key !== host.dataset.key) {
                cache = {
                    key: host.dataset.key ?? '',
                    planes: [...host.querySelectorAll<SVGSVGElement>('svg.ink-trail-plane')],
                    swarms: [...host.querySelectorAll<HTMLElement>('.ink-trail-swarm')],
                };
            }
            const still = reduced.matches;
            const y = still ? 0 : window.scrollY;
            const x = still ? 0 : inkPointer.x;
            const k = Number(host.dataset.k) || 1;
            for (const plane of cache.planes) {
                const depth = Number(plane.dataset.depth);
                plane.style.transform = `translate(${(x * depth * -32 * k).toFixed(2)}px, ${(y * 0.2 * depth * -k).toFixed(2)}px)`;
            }
            for (const swarm of cache.swarms) {
                const depth = Number(swarm.dataset.depth);
                const shift = still ? 0 : (y - Number(swarm.dataset.anchor)) * 0.2 * depth;
                swarm.style.transform = `translate(${(x * depth * -32).toFixed(2)}px, ${(-shift).toFixed(2)}px)`;
            }
        };
        const onScroll = () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(scroll); };
        const stopPointer = onInkPointer(onScroll);
        // Le déplacement s'ajoute à la parallaxe sur les racines SVG, sans refaire les lavis.
        let sways: Animation[] = [];
        const stopBreeze = onBreeze(() => {
            if (reduced.matches) return;
            sways = cache.planes.flatMap(plane => {
                if (!plane.classList.contains('ink-trail-side')) return [];
                const box = plane.getBoundingClientRect();
                if (box.bottom < 0 || box.top > window.innerHeight) return [];
                const depth = Number(plane.dataset.depth);
                return plane.animate([0, 3, -1.2, .5, 0].map(x => ({
                    translate: `${x * (.45 + depth)}px 0`, easing: 'ease-in-out',
                })), { duration: 2700, delay: 90 + depth * 150 });
            });
        });
        scroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
            cancelAnimationFrame(scrollFrame);
            window.removeEventListener('scroll', onScroll);
            stopBreeze();
            sways.forEach(sway => sway.cancel());
            stopPointer();
        };
    }, []);
    // Un nouveau dessin (mise en page) : ses plans prennent tout de suite leur place de défilement.
    useEffect(() => { if (painted && !document.documentElement.hasAttribute('data-ink-lite')) window.dispatchEvent(new Event('scroll')); }, [painted]);

    // Hors champ, les lucioles n'ont pas besoin de leur calque animé.
    useEffect(() => {
        const host = ref.current;
        if (!painted || !host || !document.documentElement.hasAttribute('data-ink-lite')) return;
        const observer = new IntersectionObserver(entries => {
            for (const { target, isIntersecting } of entries) target.toggleAttribute('data-near', isIntersecting);
        }, { rootMargin: '220px' });
        host.querySelectorAll('.ink-trail-fly').forEach(fly => observer.observe(fly));
        return () => observer.disconnect();
    }, [painted]);

    if (!painted) return <div ref={ref} className="ink-trail" aria-hidden="true" />;
    const { scale, left, height, origin, view, scene, den, ground, swarms, baked } = painted;
    // Défilement auquel un point du dessin passe au milieu de l'écran : c'est là que son plan est à sa place.
    const anchor = (y: number) => `${Math.round(origin + y * scale - view / 2)}`;
    const hit = tigerHitArea(den.base);
    const frame: CSSProperties = { left, width: scale * 500 };
    const lite = document.documentElement.hasAttribute('data-ink-lite');
    // La forêt fixe peut cadrer chaque plan sur ses tracés, sans réserver de surface pour la parallaxe.
    const pad = Math.ceil(height * 0.2);
    const planeProps = (depth: number, from: number, to: number) => {
        const top = lite ? Math.floor(from) : -pad;
        const span = lite ? Math.ceil(to) - top : height + pad * 2;
        return {
            className: 'ink-trail-plane', viewBox: `0 ${top} 500 ${span}`, preserveAspectRatio: 'xMinYMin meet', fill: 'currentColor',
            focusable: 'false' as const, 'data-depth': depth,
            style: { ...frame, top: top * scale, height: span * scale, '--depth': depth } as CSSProperties,
        };
    };
    return (
        <>
        <div ref={ref} className="ink-trail" aria-hidden="true" data-k={scale.toFixed(4)} data-key={`${scale}|${height}|${origin}|${view}`}>
            {/* Chaque plan garde son fondu latéral. La tanière et le tigre gardent leur encre. */}
            {TONES.map(({ tone, className, depth, dilute }) => {
                const wisps = scene.find(entry => entry.tone === tone)?.wisps ?? [];
                const from = Math.min(...wisps.map(item => item.from));
                const to = Math.max(...wisps.map(item => item.to));
                const mist = tone === 'back' ? baked.deep : tone === 'mid' ? baked.veil : null;
                return (
                    <Fragment key={tone}>
                        {wisps.length > 0 && <svg {...planeProps(depth, from, to)} className="ink-trail-plane ink-trail-side">
                            <g className={className}>
                                {wisps.map((item, index) => {
                                    const id = `ink-wisp-${tone}-${index}`;
                                    const span = item.to - item.from;
                                    return (
                                        <g key={id} className="ink-trail-shift" style={{ '--anchor': anchor((item.from + item.to) / 2) } as CSSProperties}>
                                            <defs>
                                                <linearGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" x1="0" y1={item.from} x2="0" y2={item.to}>
                                                    <stop offset="0" stopColor="#fff" stopOpacity="0" />
                                                    <stop offset={item.soft[0]} stopColor="#fff" />
                                                    <stop offset={1 - item.soft[1]} stopColor="#fff" />
                                                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                                                </linearGradient>
                                                <mask id={id} {...(lite
                                                    ? { x: '-12%', y: '-12%', width: '124%', height: '124%' }
                                                    : { maskUnits: 'userSpaceOnUse' as const, x: -300, y: item.from - 300, width: 1100, height: span + 600 })}>
                                                    <rect x="-300" y={item.from} width="1100" height={span} fill={`url(#${id}-g)`} />
                                                </mask>
                                            </defs>
                                            <g mask={`url(#${id})`}>
                                                <g data-bake-ink={dilute ? '' : undefined} filter={dilute ? `url(#ink-dilute-${dilute})` : undefined}>
                                                    <Grove art={item.art} />
                                                </g>
                                            </g>
                                        </g>
                                    );
                                })}
                            </g>
                        </svg>}
                        {/* Brume entre les plans : derrière les tiges moyennes, puis un voile devant elles (lavis cuit, ink-bake.ts). */}
                        {mist && (
                            <svg {...planeProps(tone === 'back' ? 0.3 : 0.42, mist.y, mist.y + mist.height)}>
                                <g className="ink-trail-shift" style={{ '--anchor': anchor(ground) } as CSSProperties}>
                                    <ForestMist id={`ink-trail-mist-${tone}`} mist={mist} />
                                </g>
                            </svg>
                        )}
                        {tone === 'back' && <>{/* Le sol du dernier bosquet, posé sur la brume du fond : une tache de lavis, et la tanière dans la roche. */}
                            <svg {...planeProps(0.3, ground - 400, ground + 200)}>
                                <g className="ink-trail-ground ink-trail-shift" style={{ '--anchor': anchor(ground) } as CSSProperties}>
                                    <DenRocks base={den.base} />
                                </g>
                            </svg>
                            {/* Le tigre, devant sa tanière et derrière les tiges du bosquet. */}
                            <svg {...planeProps(0.3, ground - 400, ground + 200)}>
                                <g className="ink-trail-shift ink-den" style={{ '--anchor': anchor(ground) } as CSSProperties}>
                                    <TigerDen base={den.base} ref={wakeTiger} />
                                </g>
                            </svg>
                        </>}
                    </Fragment>
                );
            })}
            {/* Lucioles (la nuit seulement), hors du SVG : de simples points animés en transform/opacité, sans
                repeindre les tiges et leurs filtres d'encre. Immobiles sur téléphone (seuls Pip et la grue bougent). */}
            <div className="ink-fireflies ink-trail-fireflies">
                {swarms.map((swarm, group) => (
                    <div key={group} className="ink-trail-item ink-trail-swarm" data-depth={swarm.depth} data-anchor={anchor(swarm.at)}>
                        {swarm.flies.map((f, index) => (
                            <div key={index} className={f.x > (f.right ? 70 : 110) ? 'ink-trail-fly ink-trail-fly-inner' : 'ink-trail-fly'} style={{ ...(f.right ? { right: f.x * scale } : { left: left + f.x * scale }), top: f.y * scale, scale: scale.toFixed(3) }}>
                                <span className={`ink-firefly ink-firefly-${f.path}`} style={{ '--d': `${f.d.toFixed(1)}s`, '--delay': `${f.delay.toFixed(1)}s` } as CSSProperties} />
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        </div>
            {/* La forêt passe sous les sections : le clic sur la tanière passe par ce bouton invisible, posé au-dessus. */}
            <button type="button" className="ink-tiger-button"
                aria-label={lang === 'fr' ? 'Réveiller le tigre et remonter en haut de page' : 'Wake the tiger and return to the top'}
                onClick={event => {
                    if (event.detail === 0) document.querySelector<HTMLElement>('a[href="/#home"]')?.focus({ preventScroll: true });
                    wakeTiger.current?.();
                }}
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
            {art.sprays.map((spray, index) => (
                <g key={index}>
                    <path d={spray.twig} />
                    {spray.leaves.map((item, leaf) => <path key={leaf} d={item.shape} fillOpacity={item.tone.toFixed(2)} />)}
                    <path fill="var(--color-washi)" fillOpacity=".9" d={spray.leaves.map(item => item.vein + item.streaks).join('')} />
                </g>
            ))}
        </>
    );
}
