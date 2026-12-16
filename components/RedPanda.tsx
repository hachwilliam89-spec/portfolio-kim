'use client';

import { useEffect, useRef } from 'react';
import { decorStill } from '@/lib/decor-motion';
import type { Point } from './ink-brush';
import { curve } from './ink-plum';

/**
 * Le panda roux de Kim, chez lui sur le prunier du contact. Ses poses viennent des 4 planches générées par Kim
 * (scripts/panda-roux-planches.py → public/panda-roux/<planche>.webp, 6 cases par bande) : repos et regards,
 * petits gestes, sommeil, marche.
 *
 * Le trait est un masque recoloré en `currentColor` (il s'éclaircit la nuit) ; sous le trait, la silhouette
 * est peinte couleur papier pour cacher la branche. Deux calques de pose se relaient en fondu, comme la grue.
 *
 * Il vit sur son arbre, sans jamais en sortir : la branche de droite est son territoire, entre trois coins.
 * - la fourche, contre le tronc, à l'abri : c'est là qu'il fait sa toilette, bâille, et qu'il dort la nuit ;
 * - le milieu de la branche : il regarde autour de lui, remue la queue, s'étire, se secoue ;
 * - le bout de la branche, près des fleurs : il les regarde, les renifle.
 * Il va de l'un à l'autre en marchant le long de la branche. Pour repartir dans l'autre sens, il se tourne vers
 * nous un instant puis repart : un vrai demi-tour, pas un dessin qui se retourne d'un coup. Le curseur qui
 * approche : il nous regarde ; un clic : il secoue quelques pétales, puis fait le beau. Un coup de vent dans le prunier : il s'assoit et attend
 * que ça passe. La nuit, il rejoint la fourche, se couche et s'endort enroulé dans sa queue, qui se soulève
 * avec sa respiration ; un clic lui fait dresser l'oreille. Au matin, il s'étire avant de reprendre sa journée.
 *
 * Immobile avec « réduire les animations » ; masqué sur téléphone, où le prunier n'est qu'un coin en
 * filigrane sous la carte (ink-landscape.css).
 */
type Sheet = 'repos' | 'gestes' | 'sommeil' | 'marche';
type Pose = [Sheet, number];

const P = {
    stand: ['repos', 0], viewer: ['repos', 1], flowers: ['repos', 2], sniff: ['repos', 3], tail: ['repos', 4], content: ['repos', 5],
    sit: ['gestes', 0], yawn: ['gestes', 1], lick: ['gestes', 2], rub: ['gestes', 3], stretch: ['gestes', 4], shake: ['gestes', 5],
    drowsy: ['sommeil', 0], lie: ['sommeil', 1], doze: ['sommeil', 2], curl: ['sommeil', 3], breathe: ['sommeil', 4], ear: ['sommeil', 5],
} satisfies Record<string, Pose>;
type Step = [pose: Pose, ms: number];
type Scene = { weight: number; steps: Step[] };

/** Ce qu'il fait à chaque coin de la branche (x du milieu de son corps, repère du prunier 360 × 640). */
const SPOTS: Record<'fork' | 'middle' | 'tip', { x: number; scenes: Scene[] }> = {
    // Contre le tronc : il s'assoit, fait sa toilette, bâille, somnole un peu.
    fork: { x: 198, scenes: [
        { weight: 3, steps: [[P.sit, 1200], [P.lick, 1500], [P.sit, 400], [P.lick, 1200], [P.rub, 1500], [P.sit, 1600]] },
        { weight: 2, steps: [[P.sit, 1000], [P.yawn, 1700], [P.sit, 2200]] },
        { weight: 1, steps: [[P.sit, 1400], [P.content, 2600], [P.sit, 900]] },
    ] },
    // Au milieu : il regarde autour de lui, remue la queue, s'étire, se secoue.
    middle: { x: 258, scenes: [
        { weight: 2, steps: [[P.content, 2400]] },
        { weight: 2, steps: [[P.tail, 1800]] },
        { weight: 1, steps: [[P.stretch, 2200]] },
        { weight: 1, steps: [[P.shake, 900]] },
        { weight: 1, steps: [[P.sniff, 1400], [P.stand, 500], [P.sniff, 1200]] },
    ] },
    // Au bout, près des fleurs : il les regarde, les renifle.
    tip: { x: 306, scenes: [
        { weight: 3, steps: [[P.flowers, 2800], [P.stand, 600], [P.flowers, 1800]] },
        { weight: 2, steps: [[P.sniff, 1600], [P.flowers, 2200]] },
    ] },
};
type Spot = keyof typeof SPOTS;

const WALK_FRAMES = 6;
const WALK_FRAME_MS = 150;
/** Vitesse de marche, en unités du dessin du prunier par seconde. */
const SPEED = 15;
/** Demi-tour : il se tourne vers nous ce temps-là (ms). */
const TURN_MS = 750;
/**
 * Du bout de la patte avant au milieu du corps, en unités du prunier : au demi-tour, le panda pivote sur
 * lui-même (le repère du dessin passe d'un côté du corps à l'autre).
 */
const HALF_BODY = 17;
/** Écart entre pattes avant et arrière, pour incliner le panda comme la branche sous lui. */
const BODY = 34;

/** Le dessus de la branche de droite, depuis la fourche (mêmes points que ink-plum.ts). */
const LIMB = curve([[150, 510], [196, 520], [238, 540], [280, 538], [320, 560], [372, 566]], 2);
const limbWidth = (t: number) => 22 - 12 * t;
/** Le dessus de la branche à l'abscisse curviligne s. */
function feetAt(s: number): Point {
    const at = Math.max(0, Math.min(LIMB.length, s));
    let i = LIMB.s.findIndex(v => v >= at);
    if (i < 1) i = 1;
    const [a, b] = [LIMB.pts[i - 1], LIMB.pts[i]];
    const k = (at - LIMB.s[i - 1]) / ((LIMB.s[i] - LIMB.s[i - 1]) || 1);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tx = (b[0] - a[0]) / len, ty = (b[1] - a[1]) / len;
    const lift = limbWidth(at / LIMB.length) / 2 * 0.86;
    return [a[0] + (b[0] - a[0]) * k + ty * lift, a[1] + (b[1] - a[1]) * k - tx * lift];
}
const sAtX = (x: number) => { let s = 0; while (s < LIMB.length && feetAt(s)[0] < x) s += 0.5; return s; };
const SPOT_S = Object.fromEntries(Object.entries(SPOTS).map(([name, spot]) => [name, sAtX(spot.x)])) as Record<Spot, number>;

/** Fondu entre deux poses (ms) ; la respiration du sommeil passe d'une pose à l'autre bien plus lentement. */
const FADE = 220;

const between = (low: number, high: number) => low + Math.random() * (high - low);
const pickScene = (scenes: Scene[]) => {
    let pick = Math.random() * scenes.reduce((sum, s) => sum + s.weight, 0);
    return scenes.find(s => (pick -= s.weight) < 0) ?? scenes[0];
};
const url = (sheet: Sheet, fill: boolean) => `url(/panda-roux/${sheet}${fill ? '-fond' : ''}.webp)`;

export function RedPanda() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const root = ref.current;
        if (!root) return;
        const panda = root.querySelector<HTMLElement>('.ink-panda')!;
        const layers = [...root.querySelectorAll<HTMLElement>('.ink-panda-pose')];
        const plum = root.parentElement?.querySelector<SVGSVGElement>('.ink-plum') ?? null;
        const motion = decorStill();
        const night = () => document.documentElement.classList.contains('dark');

        let front = 0;
        let current: Pose | null = null;
        const paint = (layer: HTMLElement, [sheet, index]: Pose) => {
            const position = `${index * 20}% 0`;
            for (const part of layer.children as HTMLCollectionOf<HTMLElement>) {
                const image = url(sheet, part.classList.contains('ink-panda-paper'));
                part.style.maskImage = image;
                part.style.setProperty('-webkit-mask-image', image);
                part.style.maskPosition = position;
                part.style.setProperty('-webkit-mask-position', position);
            }
        };
        /** Montre une pose : en fondu (par défaut), ou d'un coup (pas de marche). */
        const show = (pose: Pose, fade = FADE) => {
            if (current && current[0] === pose[0] && current[1] === pose[1]) return;
            current = pose;
            if (!fade) { paint(layers[front], pose); return; }
            const next = 1 - front;
            paint(layers[next], pose);
            layers[next].style.transitionDuration = layers[front].style.transitionDuration = `${fade}ms`;
            layers[next].style.opacity = '1';
            layers[front].style.opacity = '0';
            front = next;
        };

        // Où il est : le milieu de son corps (abscisse le long de la branche) et le sens où il regarde (1 = droite).
        let body = SPOT_S.middle;
        let facing: 1 | -1 = 1;
        let spot: Spot | null = 'middle';
        const place = () => {
            // Le repère du dessin est le bout de la patte avant : devant le milieu du corps, dans le sens où il regarde.
            const toe = body + facing * HALF_BODY;
            const heel = toe - facing * BODY;
            const [x, y] = feetAt(toe);
            const [lx, ly] = feetAt(Math.min(toe, heel));
            const [rx, ry] = feetAt(Math.max(toe, heel));
            const angle = Math.atan2(ry - ly, rx - lx) * 180 / Math.PI;
            const unit = root.clientWidth / 360;
            panda.style.transform = `translate3d(${(x * unit).toFixed(1)}px, ${(y * unit).toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg) scaleX(${facing})`;
        };

        let timer = 0;
        let frame = 0;
        let visible = false;
        let started = false;
        let hovering = false;
        let reacting = false;
        let mode: 'walk' | 'rest' | 'night' = 'rest';
        const later = (fn: () => void, ms: number) => { window.clearTimeout(timer); timer = window.setTimeout(fn, ms); };
        const stop = () => { window.clearTimeout(timer); cancelAnimationFrame(frame); };
        const play = (steps: Step[], done: () => void, at = 0) => {
            if (at >= steps.length) { done(); return; }
            const [pose, ms] = steps[at];
            show(pose, Math.min(FADE, ms * .25));
            later(() => play(steps, done, at + 1), ms);
        };

        /** À un coin : une à trois scènes de ce coin, puis il part vers un autre. */
        let scenesLeft = 0;
        const settleAt = (name: Spot) => {
            spot = name;
            scenesLeft = 1 + Math.floor(Math.random() * 3);
            idle();
        };
        const idle = () => {
            mode = 'rest';
            show(hovering ? P.viewer : P.stand);
            later(next, between(2500, 6000));
        };
        const next = () => {
            if (!visible || document.hidden || hovering) { later(next, 2000); return; }
            if (scenesLeft-- > 0 && spot) { play(pickScene(SPOTS[spot].scenes).steps, idle); return; }
            const others = (Object.keys(SPOTS) as Spot[]).filter(name => name !== spot);
            const target = others[Math.floor(Math.random() * others.length)];
            walkTo(SPOT_S[target], () => settleAt(target));
        };
        const nearest = () => (Object.keys(SPOT_S) as Spot[]).reduce((a, b) => Math.abs(SPOT_S[a] - body) < Math.abs(SPOT_S[b] - body) ? a : b);

        /** Marche le long de la branche jusqu'à to ; s'il faut aller dans l'autre sens, il se tourne d'abord. */
        let walkFrame = 0;
        const walkTo = (to: number, done: () => void) => {
            stop();
            spot = null;
            mode = 'walk';
            const direction: 1 | -1 = to >= body ? 1 : -1;
            if (direction !== facing) {
                // Demi-tour : il se tourne vers nous, puis repart de l'autre côté.
                show(P.viewer);
                later(() => { facing = direction; place(); show(['marche', walkFrame], 160); later(() => walkTo(to, done), 160); }, TURN_MS);
                return;
            }
            let last = performance.now(), nextStep = 0;
            const tick = (now: number) => {
                const dt = Math.min(0.05, (now - last) / 1000);
                last = now;
                body += direction * SPEED * dt;
                if ((direction > 0 && body >= to) || (direction < 0 && body <= to)) body = to;
                if (now > nextStep) { walkFrame = (walkFrame + 1) % WALK_FRAMES; show(['marche', walkFrame], 0); nextStep = now + WALK_FRAME_MS; }
                place();
                if (body === to) { done(); return; }
                frame = requestAnimationFrame(tick);
            };
            frame = requestAnimationFrame(tick);
        };

        // Nuit : il rejoint la fourche, s'assoit, se couche, ferme les yeux et s'enroule ; il respire, l'oreille frémit parfois.
        const fallAsleep = () => {
            mode = 'night';
            spot = 'fork';
            play([[P.drowsy, 2200], [P.lie, 2400], [P.doze, 2200], [P.curl, 1600]], breathe);
        };
        const goToSleep = () => { if (spot === 'fork') fallAsleep(); else walkTo(SPOT_S.fork, fallAsleep); };
        const breathe = () => {
            const twitch = Math.random() < 0.12;
            show(twitch ? P.ear : current?.[1] === P.curl[1] ? P.breathe : P.curl, twitch ? 120 : 1600);
            later(breathe, twitch ? 700 : 2400);
        };

        const begin = () => {
            stop();
            reacting = false;
            started = true;
            if (motion.matches) { show(night() ? P.curl : P.stand, 0); return; }
            if (night()) goToSleep();
            // Au réveil, il s'étire avant de reprendre sa journée.
            else if (mode === 'night') play([[P.lie, 1200], [P.drowsy, 1400], [P.stretch, 2000]], () => settleAt('fork'));
            else settleAt(spot ?? nearest());
        };

        // Un clic peut aussi le surprendre en chemin. Il reprend ensuite sa promenade.
        const near = (x: number, y: number) => {
            if (!visible || reacting) return false;
            const box = panda.getBoundingClientRect();
            return x > box.left + box.width * 0.1 && x < box.right - box.width * 0.1 && y > box.top + box.height * 0.1 && y < box.bottom - box.height * 0.2;
        };
        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch' || motion.matches || mode === 'walk') return;
            const was = hovering;
            hovering = near(event.clientX, event.clientY);
            if (hovering !== was && mode === 'rest' && current && (current === P.stand || current === P.viewer)) show(hovering ? P.viewer : P.stand);
        };
        const onClick = (event: MouseEvent) => {
            if (motion.matches || !event.detail || !near(event.clientX, event.clientY)) return;
            if (event.target instanceof Element && event.target.closest('button, a, input, textarea, label')) return;
            const resume = spot ?? nearest();
            stop();
            reacting = true;
            hovering = false;
            if (night()) {
                // Il entrouvre un œil, bâille, puis ramène sa queue sur le museau.
                play([[P.ear, 360], [P.doze, 480], [P.drowsy, 420], [P.yawn, 880], [P.lie, 360], [P.curl, 540]], () => {
                    reacting = false;
                    if (spot === 'fork') breathe();
                    else goToSleep();
                });
                return;
            }
            show(P.viewer, 110);
            later(() => {
                plum?.dispatchEvent(new CustomEvent('ink:shed', { detail: { at: feetAt(body), count: 3 } }));
                play([[P.shake, 350], [P.tail, 460], [P.content, 900], [P.viewer, 600]], () => {
                    reacting = false;
                    if (spot) settleAt(resume);
                    else walkTo(SPOT_S[resume], () => settleAt(resume));
                });
            }, 380);
        };
        // Un fort coup de vent dans le prunier (branch-wind.ts) : il s'assoit et attend que ça passe. Pas à chaque
        // rafale (il y en a souvent) : une fois de temps en temps, et jamais en pleine scène.
        let calmUntil = 0;
        const wind = plum ? new MutationObserver(() => {
            if (!plum.hasAttribute('data-gust') || reacting || night() || mode === 'night' || !started || motion.matches) return;
            const now = performance.now();
            if (now < calmUntil || Math.random() > 0.3 || (mode === 'rest' && current !== P.stand && current !== P.viewer)) return;
            calmUntil = now + 40000;
            stop();
            const resume = spot ?? nearest();
            play([[P.sit, 2800], [P.stand, 500]], () => (spot ? settleAt(resume) : walkTo(SPOT_S[resume], () => settleAt(resume))));
        }) : null;
        if (plum && wind) wind.observe(plum, { attributes: true, attributeFilter: ['data-gust'] });

        // Jour ↔ nuit : il se réveille, ou va se coucher.
        const theme = new MutationObserver(() => { if (started) begin(); });
        theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible && !started) begin();
        }, { threshold: 0.2 });
        observer.observe(root);
        const preload = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            preload.disconnect();
            (['repos', 'gestes', 'sommeil', 'marche'] as Sheet[]).forEach(sheet => {
                [false, true].forEach(fill => { new Image().src = `/panda-roux/${sheet}${fill ? '-fond' : ''}.webp`; });
            });
        }, { rootMargin: '60% 0px' });
        preload.observe(root);
        const onResize = () => place();
        motion.addEventListener('change', begin);
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('click', onClick);
        window.addEventListener('resize', onResize, { passive: true });

        // Avant d'être vu : endormi à la fourche la nuit, debout au milieu de la branche le jour.
        if (night()) {
            body = SPOT_S.fork; facing = -1; spot = 'fork';
            show(P.curl, 0);
            if (!motion.matches) { mode = 'night'; started = true; breathe(); }
        } else show(P.stand, 0);
        place();
        return () => {
            stop();
            theme.disconnect();
            wind?.disconnect();
            observer.disconnect();
            preload.disconnect();
            motion.removeEventListener('change', begin);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('click', onClick);
            window.removeEventListener('resize', onResize);
        };
    }, []);

    return (
        <div ref={ref} className="ink-plum-perch" aria-hidden="true">
            <div className="ink-panda">
                {[0, 1].map(k => (
                    <div key={k} className="ink-panda-pose" style={{ opacity: k === 0 ? 1 : 0 }}>
                        <div className="ink-panda-layer ink-panda-paper" />
                        <div className="ink-panda-layer" />
                    </div>
                ))}
            </div>
        </div>
    );
}
