'use client';

import { useEffect, useRef } from 'react';
import { decorStill } from '@/lib/decor-motion';
import type { Point } from './ink-brush';
import { curve, type Path } from './ink-plum';

/**
 * Le panda roux de Kim, sur la branche du prunier du contact, là où elle quitte le tronc. Ses poses viennent
 * des 4 planches générées par Kim (scripts/panda-roux-planches.py → public/panda-roux/<planche>.webp, 6 cases
 * par bande) : repos et regards, petits gestes, sommeil, marche.
 *
 * Le trait est un masque recoloré en `currentColor` (il s'éclaircit la nuit) ; sous le trait, la silhouette
 * est peinte couleur papier pour cacher la branche. Deux calques de pose se relaient en fondu, comme la grue.
 *
 * Le jour, il se balade : il monte le long du tronc depuis le bas de la page, puis soit il prend la branche
 * de droite et s'y installe un moment (il regarde autour de lui, vers nous quand le curseur approche, vers les
 * fleurs ; renifle, fait sa toilette, bâille, s'étire, se secoue au clic) avant de filer par le bout de la
 * branche, soit il grimpe tout le tronc (avec une pause) et disparaît en haut. Puis il revient par le bas. Il
 * ne fait jamais demi-tour (pas de dessin retourné). La nuit, il rejoint sa place, s'assoit, se couche et
 * s'endort enroulé dans sa queue, qui se soulève avec sa respiration ; un clic lui fait dresser l'oreille. Immobile avec « réduire les animations » ; masqué sur téléphone, où le
 * prunier n'est qu'un coin en filigrane sous la carte (ink-landscape.css).
 */
type Sheet = 'repos' | 'gestes' | 'sommeil' | 'marche';
type Pose = [Sheet, number];

const P = {
    stand: ['repos', 0], viewer: ['repos', 1], flowers: ['repos', 2], sniff: ['repos', 3], tail: ['repos', 4], content: ['repos', 5],
    sit: ['gestes', 0], yawn: ['gestes', 1], lick: ['gestes', 2], rub: ['gestes', 3], stretch: ['gestes', 4], shake: ['gestes', 5],
    drowsy: ['sommeil', 0], lie: ['sommeil', 1], doze: ['sommeil', 2], curl: ['sommeil', 3], breathe: ['sommeil', 4], ear: ['sommeil', 5],
} satisfies Record<string, Pose>;
type Step = [pose: Pose, ms: number];

/** Petites scènes du jour : une suite de poses (et leur durée), puis retour debout. */
const DAY: { weight: number; steps: Step[] }[] = [
    { weight: 3, steps: [[P.flowers, 2600]] },
    { weight: 2, steps: [[P.sniff, 1400], [P.stand, 500], [P.sniff, 1200]] },
    { weight: 2, steps: [[P.tail, 1800]] },
    { weight: 2, steps: [[P.content, 2400]] },
    { weight: 2, steps: [[P.sit, 1200], [P.lick, 1500], [P.sit, 400], [P.lick, 1200], [P.rub, 1500], [P.sit, 1400]] },
    { weight: 2, steps: [[P.sit, 1000], [P.yawn, 1700], [P.sit, 1500]] },
    { weight: 1, steps: [[P.stretch, 2200]] },
    { weight: 1, steps: [[P.shake, 900]] },
];
const WALK_FRAMES = 6;
const WALK_FRAME_MS = 150;
/** Vitesse de marche, en unités du dessin du prunier (repère 360 × 640) par seconde. */
const SPEED = 16;

/**
 * Les chemins, dans le repère du prunier (mêmes points que ink-plum.ts) : le dessus du tronc, et le dessus de
 * la branche de droite à partir de la fourche. Ils commencent et finissent hors du dessin.
 */
const TRUNK: Point[] = [[14, 760], [30, 700], [52, 640], [88, 586], [128, 546], [150, 512], [168, 470], [200, 430], [236, 402],
    [256, 360], [268, 316], [292, 278], [326, 246], [372, 222], [430, 196]];
const FORK = 5;
const LIMB: Point[] = [[196, 520], [238, 540], [280, 538], [320, 560], [372, 566], [430, 578]];
/** Les pattes se posent sur le dessus de la branche : décalage vers le haut, selon l'épaisseur peinte (sur le
 * tronc, très pentu, le panda le serre de près : on ne prend qu'une partie de sa largeur). */
const trunkWidth = (t: number) => (66 - 34 * t) * 0.4;
const limbWidth = (t: number) => 22 - 12 * t;
/** Place au repos sur la branche de droite (x du bout de la patte avant). */
const REST_X = 297;
/** Longueur du corps (pour l'inclinaison, prise entre les pattes avant et arrière) et fondu aux bouts du chemin. */
const BODY = 46;
const EDGE = 45;

type Route = { path: Path; width: (s: number) => number };
function route(points: Point[], width: (s: number) => number, limbFrom = -1): Route {
    const path = curve(points, 2);
    return { path, width: limbFrom < 0 ? s => width(s / path.length) : s => s < limbFrom ? trunkWidth(s / 700) : limbWidth((s - limbFrom) / 230) };
}
const ROUTES = {
    trunk: route(TRUNK, trunkWidth),
    limb: (() => { const trunk = curve(TRUNK.slice(0, FORK + 1), 2); return route([...TRUNK.slice(0, FORK + 1), ...LIMB], trunkWidth, trunk.length); })(),
};
/** Le dessus de la branche à l'abscisse curviligne s : point, et la normale vers le haut à gauche. */
function feetAt({ path, width }: Route, s: number): Point {
    const at = Math.max(0, Math.min(path.length, s));
    let i = path.s.findIndex(v => v >= at);
    if (i < 1) i = 1;
    const [a, b] = [path.pts[i - 1], path.pts[i]];
    const k = (at - path.s[i - 1]) / ((path.s[i] - path.s[i - 1]) || 1);
    const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tx = (b[0] - a[0]) / len, ty = (b[1] - a[1]) / len;
    const lift = width(at) / 2 * 0.86;
    return [x + ty * lift, y - tx * lift];
}
const REST_S = (() => { const r = ROUTES.limb; let s = 0; while (s < r.path.length && feetAt(r, s)[0] < REST_X) s += 1; return s; })();
/** Fondu entre deux poses (ms) ; la respiration du sommeil passe d'une pose à l'autre bien plus lentement. */
const FADE = 220;

const between = (low: number, high: number) => low + Math.random() * (high - low);
const url = (sheet: Sheet, fill: boolean) => `url(/panda-roux/${sheet}${fill ? '-fond' : ''}.webp)`;

export function RedPanda() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const root = ref.current;
        if (!root) return;
        const panda = root.querySelector<HTMLElement>('.ink-panda')!;
        const layers = [...root.querySelectorAll<HTMLElement>('.ink-panda-pose')];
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

        let timer = 0;
        let frame = 0;
        let visible = false;
        let started = false;
        let hovering = false;
        let mode: 'walk' | 'rest' | 'away' | 'night' = 'away';
        const later = (fn: () => void, ms: number) => { window.clearTimeout(timer); timer = window.setTimeout(fn, ms); };

        /** Place le panda : le bout de sa patte avant sur le point (repère du prunier), incliné comme la branche. */
        const placeAt = (r: Route, s: number) => {
            const [x, y] = feetAt(r, s);
            const [bx, by] = feetAt(r, s - BODY);
            const angle = Math.atan2(y - by, x - bx) * 180 / Math.PI;
            const unit = root.clientWidth / 360;
            const fade = Math.min(1, Math.max(0, s / EDGE), Math.max(0, (r.path.length - s) / EDGE));
            panda.style.transform = `translate3d(${(x * unit).toFixed(1)}px, ${(y * unit).toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg)`;
            panda.style.opacity = fade.toFixed(2);
        };
        let place: [Route, number] = [ROUTES.limb, REST_S];
        const settle = () => placeAt(...place);

        // Au repos sur la branche : debout, puis une petite scène au hasard de temps en temps ; il repart au bout d'un moment.
        let leaveAt = 0;
        const idle = () => {
            mode = 'rest';
            show(hovering ? P.viewer : P.stand);
            if (performance.now() > leaveAt && !hovering) { later(() => walk(ROUTES.limb, REST_S, ROUTES.limb.path.length, away), between(1500, 3000)); return; }
            later(scene, between(3500, 8000));
        };
        const scene = () => {
            if (!visible || document.hidden) { later(scene, 2000); return; }
            if (hovering) { idle(); return; }
            const total = DAY.reduce((sum, s) => sum + s.weight, 0);
            let pick = Math.random() * total;
            const chosen = DAY.find(s => (pick -= s.weight) < 0) ?? DAY[0];
            play(chosen.steps, idle);
        };
        const play = (steps: Step[], done: () => void, at = 0) => {
            if (at >= steps.length) { done(); return; }
            const [pose, ms] = steps[at];
            show(pose);
            later(() => play(steps, done, at + 1), ms);
        };

        /** Marche le long d'un chemin, de from à to (toujours vers l'avant), puis done. Une pause possible en chemin. */
        const walk = (r: Route, from: number, to: number, done: () => void, pauseAt = -1) => {
            mode = 'walk';
            window.clearTimeout(timer);
            cancelAnimationFrame(frame);
            let s = from, last = performance.now(), nextStep = 0, paused = false;
            const tick = (now: number) => {
                const dt = Math.min(0.05, (now - last) / 1000);
                last = now;
                if (!paused) {
                    s = Math.min(to, s + SPEED * dt);
                    if (now > nextStep) { walkFrame = (walkFrame + 1) % WALK_FRAMES; show(['marche', walkFrame], 0); nextStep = now + WALK_FRAME_MS; }
                }
                place = [r, s];
                placeAt(r, s);
                if (!paused && pauseAt > 0 && s >= pauseAt) {
                    // Une pause sur le tronc : il regarde autour de lui, renifle, puis reprend.
                    paused = true;
                    pauseAt = -1;
                    play([[P.stand, 900], [Math.random() < 0.5 ? P.viewer : P.sniff, 1800], [P.stand, 600]], () => { paused = false; last = performance.now(); });
                }
                if (s >= to) { done(); return; }
                frame = requestAnimationFrame(tick);
            };
            frame = requestAnimationFrame(tick);
        };
        let walkFrame = 0;

        /** Parti : il revient par le bas du tronc un peu plus tard, par un des deux chemins. */
        const away = () => {
            mode = 'away';
            panda.style.opacity = '0';
            later(stroll, between(4000, 9000));
        };
        const stroll = () => {
            if (!visible || document.hidden) { later(stroll, 2500); return; }
            if (night()) { goToSleep(); return; }
            if (Math.random() < 0.6) {
                walk(ROUTES.limb, 0, REST_S, () => { leaveAt = performance.now() + between(25000, 45000); idle(); });
            } else {
                const length = ROUTES.trunk.path.length;
                walk(ROUTES.trunk, 0, length, away, length * between(0.45, 0.6));
            }
        };

        // Nuit : il rejoint sa place, s'assoit, se couche, ferme les yeux et s'enroule ; il respire, l'oreille frémit parfois.
        const goToSleep = () => {
            const [r, s] = place;
            if (mode === 'rest' || (r === ROUTES.limb && Math.abs(s - REST_S) < 1)) fallAsleep();
            else walk(ROUTES.limb, r === ROUTES.limb && s < REST_S ? s : 0, REST_S, fallAsleep);
        };
        const fallAsleep = () => {
            mode = 'night';
            play([[P.drowsy, 2200], [P.lie, 2400], [P.doze, 2200], [P.curl, 1600]], breathe);
        };
        const breathe = () => {
            const twitch = Math.random() < 0.12;
            show(twitch ? P.ear : current?.[1] === P.curl[1] ? P.breathe : P.curl, twitch ? 120 : 1600);
            later(breathe, twitch ? 700 : 2400);
        };

        const begin = () => {
            window.clearTimeout(timer);
            cancelAnimationFrame(frame);
            if (motion.matches) { place = [ROUTES.limb, REST_S]; settle(); show(night() ? P.curl : P.stand, 0); return; }
            if (night()) goToSleep();
            else if (!started) stroll();
            else if (mode === 'night') { leaveAt = performance.now() + between(15000, 30000); idle(); }
            started = true;
        };

        // Le curseur près du panda : il nous regarde. Un clic sur lui : il se secoue (jour) ou dresse l'oreille (nuit).
        const near = (x: number, y: number) => {
            if (mode !== 'rest' && mode !== 'night') return false;
            const box = panda.getBoundingClientRect();
            return x > box.left + box.width * 0.15 && x < box.right - box.width * 0.1 && y > box.top + box.height * 0.1 && y < box.bottom - box.height * 0.2;
        };
        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch' || motion.matches) return;
            const was = hovering;
            hovering = near(event.clientX, event.clientY);
            if (hovering !== was && mode === 'rest' && current && (current === P.stand || current === P.viewer)) show(hovering ? P.viewer : P.stand);
        };
        const onClick = (event: MouseEvent) => {
            if (motion.matches || !near(event.clientX, event.clientY)) return;
            if (mode === 'night') { show(P.ear, 120); later(breathe, 900); }
            else play([[P.shake, 900], [P.viewer, 1600]], idle);
        };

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
        const onResize = () => settle();
        motion.addEventListener('change', begin);
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('click', onClick);
        window.addEventListener('resize', onResize, { passive: true });
        // Avant d'être vu : endormi à sa place la nuit, ou pas encore là le jour (il arrive par le bas du tronc).
        settle();
        show(night() ? P.curl : P.stand, 0);
        if (night() || motion.matches) { started = !motion.matches && night(); if (started) { mode = 'night'; breathe(); } }
        else panda.style.opacity = '0';
        return () => {
            window.clearTimeout(timer);
            cancelAnimationFrame(frame);
            theme.disconnect();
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
