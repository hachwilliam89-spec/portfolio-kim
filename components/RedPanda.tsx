'use client';

import { useEffect, useRef } from 'react';
import { decorStill } from '@/lib/decor-motion';

/**
 * Le panda roux de Kim, sur la branche du prunier du contact, là où elle quitte le tronc. Ses poses viennent
 * des 4 planches générées par Kim (scripts/panda-roux-planches.py → public/panda-roux/<planche>.webp, 6 cases
 * par bande) : repos et regards, petits gestes, sommeil, marche.
 *
 * Le trait est un masque recoloré en `currentColor` (il s'éclaircit la nuit) ; sous le trait, la silhouette
 * est peinte couleur papier pour cacher la branche. Deux calques de pose se relaient en fondu, comme la grue.
 *
 * Le jour, il arrive en marchant depuis le tronc, puis vit sa vie : il regarde autour de lui (vers nous quand
 * le curseur approche, vers les fleurs), renifle la branche, s'assoit pour sa toilette, bâille, s'étire, se
 * secoue. La nuit, il s'assoit, se couche et s'endort enroulé dans sa queue, qui se soulève avec sa respiration ;
 * un clic lui fait dresser l'oreille. Immobile avec « réduire les animations » ; masqué sur téléphone, où le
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
const WALK_MS = 3600;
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
        let walkFrame = 0;
        let visible = false;
        let started = false;
        let hovering = false;
        let mode: 'walk' | 'day' | 'night' = 'day';
        const later = (fn: () => void, ms: number) => { window.clearTimeout(timer); timer = window.setTimeout(fn, ms); };

        // Jour : debout, puis une petite scène au hasard de temps en temps.
        const idle = () => {
            mode = 'day';
            show(hovering ? P.viewer : P.stand);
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

        // Nuit : il s'assoit, se couche, ferme les yeux et s'enroule ; puis il respire, et l'oreille frémit parfois.
        const fallAsleep = () => {
            mode = 'night';
            play([[P.drowsy, 2200], [P.lie, 2400], [P.doze, 2200], [P.curl, 1600]], breathe);
        };
        const breathe = () => {
            const twitch = Math.random() < 0.12;
            show(twitch ? P.ear : current?.[1] === P.curl[1] ? P.breathe : P.curl, twitch ? 120 : 1600);
            later(breathe, twitch ? 700 : 2400);
        };

        // Arrivée : il marche depuis le tronc jusqu'à sa place, le long de la branche.
        const walkIn = () => {
            mode = 'walk';
            panda.classList.add('ink-panda-walking');
            const start = performance.now();
            show(['marche', 0], 0);
            const step = () => {
                const t = Math.min(1, (performance.now() - start) / WALK_MS);
                panda.style.setProperty('--walk', (1 - t).toFixed(3));
                if (t >= 1) {
                    panda.classList.remove('ink-panda-walking');
                    panda.style.removeProperty('--walk');
                    idle();
                    return;
                }
                walkFrame = (walkFrame + 1) % WALK_FRAMES;
                show(['marche', walkFrame], 0);
                later(step, WALK_FRAME_MS);
            };
            later(step, WALK_FRAME_MS);
        };

        const begin = () => {
            window.clearTimeout(timer);
            if (motion.matches) { show(night() ? P.curl : P.stand, 0); return; }
            if (night()) fallAsleep();
            else if (!started) walkIn();
            else idle();
            started = true;
        };

        // Le curseur près du panda : il nous regarde. Un clic sur lui : il se secoue (jour) ou dresse l'oreille (nuit).
        const near = (x: number, y: number) => {
            const box = panda.getBoundingClientRect();
            return x > box.left + box.width * 0.15 && x < box.right - box.width * 0.1 && y > box.top + box.height * 0.1 && y < box.bottom - box.height * 0.2;
        };
        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch' || motion.matches) return;
            const was = hovering;
            hovering = near(event.clientX, event.clientY);
            if (hovering !== was && mode === 'day' && current && (current === P.stand || current === P.viewer)) show(hovering ? P.viewer : P.stand);
        };
        const onClick = (event: MouseEvent) => {
            if (motion.matches || mode === 'walk' || !near(event.clientX, event.clientY)) return;
            if (mode === 'night') { show(P.ear, 120); later(breathe, 900); }
            else play([[P.shake, 900], [P.viewer, 1600]], idle);
        };

        // Jour ↔ nuit : il se réveille, ou va se coucher.
        const theme = new MutationObserver(() => { if (started) begin(); });
        theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            // Il n'arrive que quand on le voit ; et on charge ses planches un peu avant.
            if (visible && !started) begin();
        }, { threshold: 0.3 });
        observer.observe(panda);
        const preload = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            preload.disconnect();
            (['repos', 'gestes', 'sommeil', 'marche'] as Sheet[]).forEach(sheet => {
                [false, true].forEach(fill => { new Image().src = `/panda-roux/${sheet}${fill ? '-fond' : ''}.webp`; });
            });
        }, { rootMargin: '60% 0px' });
        preload.observe(panda);
        motion.addEventListener('change', begin);
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('click', onClick);
        // Avant d'être vu : debout (ou endormi), à sa place ; la marche ne commence qu'à l'écran.
        show(night() ? P.curl : P.stand, 0);
        if (!night() && !motion.matches) { panda.style.setProperty('--walk', '1'); panda.classList.add('ink-panda-walking'); show(['marche', 0], 0); }
        return () => {
            window.clearTimeout(timer);
            theme.disconnect();
            observer.disconnect();
            preload.disconnect();
            motion.removeEventListener('change', begin);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('click', onClick);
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
