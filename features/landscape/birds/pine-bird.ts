'use client';

import { announceFlight } from '@/lib/scene-events';
import { useEffect, type RefObject } from 'react';
import type { Point } from '@/lib/ink/ink-brush';
import { CRANE } from './ink-birds';
import { inspectBranch } from './crane-look';
import { cranePaper } from '@/features/landscape/ink-paper';
import { sfx } from '@/lib/sound';

/**
 * La grue de Kim, posée sur le pin : au clic (ou au toucher) sur elle ou sur le feuillage, elle déploie les ailes,
 * s'élance et s'envole vers les montagnes de l'accueil. En partant, elle appuie sur la branche : elle ploie,
 * remonte, oscille et s'amortit ; le coussin d'à côté se secoue et lâche des aiguilles ; Pip sursaute et la suit
 * des yeux. Elle bat vite des ailes au départ, plus lentement en montant, plane, puis se fond dans la brume.
 * Un moment après, elle revient en vol (dès que le pin est à l'écran) et se pose sur sa branche, qui ploie. Rien avec « réduire les animations » (elle reste posée).
 *
 * Les vingt-quatre poses de la grue sont réparties sur deux planches. Un seul dessin est visible à la fois
 * pour garder un trait net, surtout quand elle replie le cou pour lisser ses plumes.
 */
const [FRAME_W, FRAME_H] = CRANE.frame;
/** Où elle se fond : dans la brume entre les deux grands sommets (repère du calque des montagnes). */
const DESTINATION: Point = [1130, 505];
/** Taille dans le ciel, rapportée à l'échelle des montagnes. */
const SIZE_IN_SKY = 0.13;
/** Poses : posée, ailes qui s'ouvrent, envol ; puis le battement en vol (ailes hautes, mi-course, basses, mi-course). */
const TAKEOFF = [
    { pose: 0, until: 60 }, { pose: 12, until: 156 }, { pose: 6, until: 248 }, { pose: 1, until: 336 },
    { pose: 15, until: 422 }, { pose: 7, until: 506 }, { pose: 2, until: 626 }, { pose: 20, until: 720 },
];
// Les rémiges s'ouvrent à la poussée et se replient au retour. Les deux ailes passent ensemble au plané.
// Tenir le sommet du battement deux temps. La pose 4 a un fond entièrement transparent.
const FLAP = [5, 17, 8, 16, 16, 8, 5, 9, 18, 3, 10, 19];
const GLIDE_POSE = 5;
/** Temps avant qu'elle revienne sur la branche, après la fin de son vol. */
const RETURN_AFTER = 7000;

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const bezier = (a: Point, b: Point, c: Point, d: Point, t: number): Point => {
    const u = 1 - t;
    return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
        u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
};

/** Une série de battements commence et finit ailes ouvertes, dans la pose de plané. */
function wingBeats(t: number, from: number, to: number, count: number) {
    const p = clamp((t - from) / (to - from), 0, 1);
    const clock = (0.65 * p + 0.35 * smooth(p)) * count;
    const beat = clock - .043 * Math.sin(2 * Math.PI * clock);
    const index = Math.round(beat * FLAP.length);
    return {
        pose: FLAP[index % FLAP.length],
        lift: Math.sin(2 * Math.PI * beat) * Math.sin(Math.PI * p),
    };
}

/** Inclinaison selon la tangente de la trajectoire, indépendante du défilement. */
function pitch(a: Point, b: Point, c: Point, d: Point, t: number) {
    const before = bezier(a, b, c, d, Math.max(0, t - 0.004));
    const after = bezier(a, b, c, d, Math.min(1, t + 0.004));
    return clamp(Math.atan2(before[1] - after[1], Math.abs(after[0] - before[0])) * 22, -9, 13);
}

/** Oscillation amortie d'une branche qu'on vient de quitter : elle ploie d'abord, puis rebondit. */
function springFrames(amplitude: number, frequency: number, damping: number, duration: number) {
    const steps = 40;
    return Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps * duration;
        const push = Math.min(1, t / 0.09);
        return { rotate: `${(-amplitude * push * Math.exp(-damping * t) * Math.cos(2 * Math.PI * frequency * Math.max(0, t - 0.09))).toFixed(3)}deg` };
    });
}

/** Un calque de pose : la silhouette couleur papier, puis le trait. */
const layer = () => `<span class="ink-flyer-part ink-flyer-fill" style="--src:url(${CRANE.fill});--gestes:url(${CRANE.gesturesFill})"></span><span class="ink-flyer-part" style="--src:url(${CRANE.src});--gestes:url(${CRANE.gestures})"></span>`;

export function usePineBird(ref: RefObject<SVGSVGElement | null>, pads: Point[], view: [x: number, y: number, w: number, h: number]) {
    useEffect(() => {
        const svg = ref.current;
        const host = svg?.parentElement;
        const perched = svg?.querySelector<SVGSVGElement>('.ink-crane');
        const anchor = perched?.querySelector<SVGRectElement>('[data-crane-anchor]');
        const ruler = perched?.querySelector<SVGRectElement>('[data-crane-scale]');
        if (!svg || !host || !perched || !anchor || !ruler) return;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let bird: HTMLElement | null = null;
        let frame = 0;
        let returnTimer = 0;
        let hovering = false;

        const toScreen = ([x, y]: Point): Point => {
            const box = svg.getBoundingClientRect();
            return [box.left + (x - view[0]) / view[2] * box.width, box.top + (y - view[1]) / view[3] * box.height];
        };
        const perchedHere = () => !bird && !perched.classList.contains('ink-crane-away');
        /** Le feuillage ou la grue sous le doigt ou le curseur ? */
        const onPine = (x: number, y: number) => {
            const box = svg.getBoundingClientRect();
            if (box.width === 0) return false;
            const crane = perched.getBoundingClientRect();
            if (x > crane.left + crane.width * 0.2 && x < crane.right - crane.width * 0.2 && y > crane.top && y < crane.bottom) return true;
            const reach = 34 * box.width / view[2];
            return pads.some(pad => { const [px, py] = toScreen(pad); return Math.hypot(px - x, py - y) < reach; });
        };
        const interactive = (target: EventTarget | null) =>
            target instanceof Element && !!target.closest('a, button, input, textarea, select, label, [role="button"], [data-pip-project]');

        /** La branche sous les pattes ploie, le coussin le plus proche se secoue et perd des aiguilles. */
        const shake = (at: Point) => {
            let index = 0;
            pads.forEach((pad, k) => { if (Math.hypot(pad[0] - at[0], pad[1] - at[1]) < Math.hypot(pads[index][0] - at[0], pads[index][1] - at[1])) index = k; });
            const reach = clamp((440 - at[0]) / 340, 0.3, 1);
            // Safari et Firefox repeignent tout le pin (filtres compris) si un groupe intérieur bouge :
            // là-bas, c'est le <svg> entier qui ploie (composé avec son balancement), sans secousse des coussins.
            if (document.documentElement.hasAttribute('data-ink-lite')) {
                svg.animate(springFrames(2.8 * reach, 1.5, 2.4, 2.2).map(({ rotate }) => ({ transform: `rotate(${rotate})` })), { duration: 2200, easing: 'linear' });
                svg.dispatchEvent(new CustomEvent('ink:shed', { detail: { at: pads[index], count: 4 + Math.floor(Math.random() * 3) } }));
                return;
            }
            svg.querySelector<SVGGElement>('.ink-spring')?.animate(springFrames(2.8 * reach, 1.5, 2.4, 2.2), { duration: 2200, easing: 'linear' });
            svg.querySelectorAll<SVGGElement>('[data-pad]').forEach(pad => {
                const other = pads[Number(pad.dataset.pad)];
                const near = Math.hypot(other[0] - pads[index][0], other[1] - pads[index][1]);
                if (near > 120) return;
                const strength = near < 1 ? 1 : 0.45 * (1 - near / 120);
                pad.animate(springFrames(9 * strength, 3.2, 3.6, 1.4), { duration: 1400, easing: 'linear', delay: near * 2 });
            });
            svg.dispatchEvent(new CustomEvent('ink:shed', { detail: { at: pads[index], count: 4 + Math.floor(Math.random() * 3) } }));
        };

        /** Le repère des pattes est partagé avec la grue posée dans le pin. */
        const makeFlyer = () => {
            const flyer = document.createElement('div');
            flyer.className = 'ink-flyer';
            flyer.setAttribute('aria-hidden', 'true');
            flyer.innerHTML = layer();
            const paper = flyer.querySelector<HTMLElement>('.ink-flyer-fill')!;
            flyer.style.width = `${FRAME_W}px`;
            flyer.style.height = `${FRAME_H}px`;
            flyer.style.transformOrigin = `${CRANE.anchor[0] / FRAME_W * 100}% ${CRANE.anchor[1] / FRAME_H * 100}%`;
            document.body.appendChild(flyer);
            const show = (index: number) => {
                if (flyer.dataset.pose === String(index)) return;
                flyer.dataset.pose = String(index);
                paper.style.clipPath = `path(evenodd, "${cranePaper(index)}")`;
                const k = index - CRANE.poses;
                flyer.classList.toggle('ink-flyer-extra', k >= 0);
                flyer.style.setProperty('--pose', k < 0 ? `${index * 100 / (CRANE.poses - 1)}%` : `${k % 6 * 20}%`);
                flyer.style.setProperty('--ligne', k >= 6 ? '100%' : '0%');
            };
            return { flyer, show };
        };
        // Les deux repères donnent l'échelle et l'angle réellement peints, y compris le balancement CSS du pin.
        const perch = () => {
            const a = anchor.getBoundingClientRect();
            const b = ruler.getBoundingClientRect();
            const at: Point = [a.left + a.width / 2, a.top + a.height / 2];
            const dx = b.left + b.width / 2 - at[0];
            const dy = b.top + b.height / 2 - at[1];
            return { at, size: Math.hypot(dx, dy) / CRANE.scaleRuler, angle: Math.atan2(dy, dx) * 180 / Math.PI };
        };
        const feet: Point = [CRANE.perch.x + 150 * CRANE.perch.scale, CRANE.perch.y + 292 * CRANE.perch.scale];

        /**
         * Le retour : elle revient du haut de l'écran, côté droit (le dessin regarde à gauche, elle ne vole jamais
         * à reculons), bat des ailes, plane, tend les pattes, freine ailes ouvertes et se pose ; la branche ploie.
         */
        const land = () => {
            const { flyer, show } = makeFlyer();
            bird = flyer;
            const dim = Number.parseFloat(getComputedStyle(svg).opacity) || 1;
            const duration = 3200;
            let touched = false;
            let began = -1;
            const step = (now: number) => {
                if (began < 0) began = now;
                const elapsed = now - began;
                const t = Math.min(1, elapsed / duration);
                const { at: d, size, angle } = perch();
                const a: Point = [window.innerWidth + FRAME_W * size, Math.max(-FRAME_H * size, d[1] - window.innerHeight * 0.55)];
                const c1: Point = [a[0] - 160, a[1] + 30];
                const c2: Point = [d[0] + 150, d[1] - 70];
                // Elle arrive vite et freine en approchant de la branche.
                const progress = 1 - Math.pow(1 - t, 2.2);
                const [x, glideY] = bezier(a, c1, c2, d, progress);
                let y = glideY;
                if (t < 0.54) {
                    const wing = wingBeats(t, 0, 0.54, 3);
                    show(wing.pose);
                    y -= wing.lift * 15 * size;
                } else if (t < .70) show(GLIDE_POSE);
                else if (t < .76) show(20);
                else if (t < .825) show(11);
                else if (t < .885) show(21);
                else if (t < .935) show(22);
                else if (t < .98) show(14);
                else {
                    // Elle lisse ses plumes une fois son équilibre retrouvé.
                    const rest = elapsed - duration;
                    if (rest < 170) show(23);
                    else if (rest < 410) show(12);
                    else if (rest < 960) show(13);
                    else if (rest < 1140) show(12);
                    else if (rest < 1340) show(14);
                    else show(0);
                }
                const opacity = Math.min(1, t / 0.12) * (1 - (1 - dim) * smooth(clamp((t - 0.6) / 0.4, 0, 1)));
                const flare = smooth(clamp((t - 0.66) / 0.22, 0, 1));
                if (!touched && t >= .89) { touched = true; shake(feet); }
                const contact = smooth(clamp((t - 0.88) / 0.12, 0, 1));
                const approach = pitch(a, c1, c2, d, progress) * (1 - flare) + 7 * flare;
                const bank = approach * (1 - contact) + angle * contact;
                flyer.style.opacity = opacity.toFixed(3);
                flyer.style.transform = `translate(${(x - CRANE.anchor[0]).toFixed(1)}px, ${(y - CRANE.anchor[1]).toFixed(1)}px) rotate(${bank.toFixed(2)}deg) scale(${size.toFixed(3)})`;
                if (elapsed >= duration + 1500) {
                    perched.classList.remove('ink-crane-away');
                    flyer.remove();
                    bird = null;
                    return;
                }
                frame = requestAnimationFrame(step);
            };
            frame = requestAnimationFrame(step);
        };
        /** Le pin est-il à l'écran (assez pour voir la grue se poser) ? */
        const pineInView = () => {
            const box = perched.getBoundingClientRect();
            return box.bottom > 40 && box.top < window.innerHeight - 40 && box.width > 0;
        };
        /** Elle revient quand on peut la voir arriver ; sinon, elle attend que le pin repasse à l'écran. */
        const comeBack = () => {
            if (motion.matches) { perched.classList.remove('ink-crane-away'); return; }
            if (pineInView()) land();
            else returnTimer = window.setTimeout(comeBack, 700);
        };

        const glanceDuration = 2130;
        const head = perched.querySelector<SVGGElement>('.ink-crane-head');
        let glance: Animation | undefined;
        let inspection: ReturnType<typeof inspectBranch> | undefined;
        let inspectionTimer = 0;
        const stopWatching = () => {
            window.clearTimeout(inspectionTimer);
            inspection?.stop();
            glance?.cancel();
        };
        const watch = () => {
            if (!head || hovering || inspection || motion.matches || !perchedHere() || !pineInView() || glance?.playState === 'running') return;
            // Le bec se relève vivement, suit l'oiseau puis revient au repos sans entraîner le corps.
            glance = head.animate([
                { transform: 'rotate(0deg)', easing: 'cubic-bezier(.3,0,.2,1)' },
                { transform: 'rotate(16deg)', offset: .19, easing: 'ease-out' },
                { transform: 'rotate(14deg)', offset: .28, easing: 'ease-in-out' },
                { transform: 'rotate(18deg)', offset: .58, easing: 'cubic-bezier(.5,0,.2,1)' },
                { transform: 'rotate(0deg)' },
            ], { duration: glanceDuration });
        };
        window.addEventListener('ink:over-pine', watch);

        const takeOff = () => {
            stopWatching();
            const mountains = document.querySelector<SVGGElement>('[data-ink-mountain-frame]');
            const { at: [sx, sy], size: startSize } = perch();
            const matrix = mountains?.getScreenCTM();
            if (startSize <= 0) return;
            const endSize = matrix ? clamp(Math.abs(matrix.a) * SIZE_IN_SKY, Math.min(0.05, startSize), startSize) : startSize * 0.35;
            // La branche est pâlie la nuit et sur mobile : la grue part avec la même pâleur, puis s'affirme en vol.
            const dim = Number.parseFloat(getComputedStyle(svg).opacity) || 1;

            const { flyer, show } = makeFlyer();
            bird = flyer;
            show(0);
            perched.classList.add('ink-crane-away');

            // Les deux bouts du vol sont relus à chaque image : le défilement les déplace ensemble.
            const start = perch;
            const end = (): Point => {
                const m = mountains?.isConnected ? mountains.getScreenCTM() : null;
                if (!m) return [start().at[0] - 260, -120];
                const point = new DOMPoint(DESTINATION[0], DESTINATION[1]).matrixTransform(m);
                return [point.x, point.y];
            };
            const [ex, ey] = end();
            const duration = clamp(Math.hypot(ex - sx, ey - sy) / 240, 3.6, 6) * 1000;
            const lift = TAKEOFF[TAKEOFF.length - 1].until;
            const away = ex < sx ? -1 : 1;
            let shaken = false;
            let began = -1;
            const flightFacing = away === 1 ? -1 : 1;
            const launchX = away * 22 * startSize;
            const launchY = -19 * startSize;

            const step = (now: number) => {
                if (began < 0) began = now;
                const elapsed = now - began;
                const { at: a, angle } = start();
                let x = a[0], y = a[1], size = startSize, opacity = dim;
                let bank = angle, facing = 1;
                if (elapsed < lift) {
                    // Sur la branche : elle s'accroupit, ouvre les ailes, puis pousse sur ses pattes.
                    const index = TAKEOFF.findIndex(phase => elapsed < phase.until);
                    const phase = TAKEOFF[index];
                    const from = index === 0 ? 0 : TAKEOFF[index - 1].until;
                    const mix = (elapsed - from) / (phase.until - from);
                    show(phase.pose);
                    if (index === 0) y += Math.sin(mix * Math.PI) * 4 * size;
                    if (index >= 5) {
                        const progress = (elapsed - TAKEOFF[4].until) / (lift - TAKEOFF[4].until);
                        const push = smooth(progress);
                        x += launchX * push;
                        y += launchY * push;
                        if (progress > 0.14 && !shaken) { shaken = true; shake(feet); }
                        if (progress > 0.55) facing = flightFacing;
                    }
                } else {
                    const t = Math.min(1, (elapsed - lift) / duration);
                    const b = end();
                    const rise = Math.abs(b[1] - a[1]);
                    const launch: Point = [a[0] + launchX, a[1] + launchY];
                    const c1: Point = [a[0] + away * 145, a[1] - Math.max(34, rise * 0.16)];
                    const c2: Point = [b[0] - away * 40, b[1] + rise * 0.38];
                    const progress = 0.38 * t + 0.62 * smooth(t);
                    [x, y] = bezier(launch, c1, c2, b, progress);
                    size = startSize + (endSize - startSize) * Math.pow(smooth(t), 0.75);
                    facing = flightFacing;
                    const release = smooth(clamp(t / 0.15, 0, 1));
                    bank = angle * (1 - release) + pitch(launch, c1, c2, b, progress) * flightFacing * release;

                    // Chaque série revient à la pose de plané, sans rupture de cadence ni saut en hauteur.
                    const wing = t < 0.46 ? wingBeats(t, 0, 0.46, 4) : wingBeats(t, 0.62, 0.83, 1);
                    show(wing.pose);
                    y -= wing.lift * 24 * size;
                    opacity = (dim + (1 - dim) * smooth(clamp(t / 0.3, 0, 1))) * (1 - smooth(clamp((t - 0.8) / 0.2, 0, 1)));
                    if (t >= 1) {
                        flyer.remove();
                        bird = null;
                        returnTimer = window.setTimeout(comeBack, RETURN_AFTER);
                        return;
                    }
                }
                flyer.style.opacity = opacity.toFixed(3);
                flyer.style.transform = `translate(${(x - CRANE.anchor[0]).toFixed(1)}px, ${(y - CRANE.anchor[1]).toFixed(1)}px) rotate(${bank.toFixed(2)}deg) scale(${(size * facing).toFixed(3)}, ${size.toFixed(3)})`;
                frame = requestAnimationFrame(step);
            };
            announceFlight({ source: 'crane', bird: flyer, duration: duration + lift });
            frame = requestAnimationFrame(step);
        };

        const onClick = (event: MouseEvent) => {
            if (motion.matches || interactive(event.target) || !perchedHere() || !onPine(event.clientX, event.clientY)) return;
            // Les aiguilles du pin bruissent, puis les ailes de la grue battent.
            sfx('leaves');
            window.setTimeout(() => sfx('wings'), 250);
            if (inspection) inspection.rise(takeOff);
            else takeOff();
        };
        // Le curseur devient une main sur la grue et le feuillage : on devine qu'il y a quelque chose à toucher.
        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch') return;
            const over = !motion.matches && perchedHere() && !interactive(event.target) && onPine(event.clientX, event.clientY);
            if (over === hovering) return;
            hovering = over;
            host.style.cursor = over ? 'pointer' : '';
            window.clearTimeout(inspectionTimer);
            if (!over || inspection) return;
            // Si elle suit déjà un oiseau, elle termine son regard avant de se pencher.
            const remaining = glance?.playState === 'running' ? glanceDuration - Number(glance.currentTime) : 0;
            inspectionTimer = window.setTimeout(() => {
                if (motion.matches || !perchedHere() || !pineInView() || glance?.playState === 'running') return;
                inspection = inspectBranch(perched, () => { inspection = undefined; });
            }, Math.max(430, remaining + 100));
        };
        // Interrompre le vol si la préférence change pendant la traversée.
        const still = () => {
            if (!motion.matches) return;
            stopWatching();
            cancelAnimationFrame(frame);
            window.clearTimeout(returnTimer);
            bird?.remove();
            bird = null;
            perched.classList.remove('ink-crane-away');
        };
        // Les deux masques doivent être prêts dès le premier frémissement du cou.
        const preload = new IntersectionObserver(entries => {
            if (!entries.some(entry => entry.isIntersecting)) return;
            preload.disconnect();
            if (!motion.matches) {
                for (const src of [CRANE.gestures, CRANE.gesturesFill]) new Image().src = src;
            }
        }, { rootMargin: '240px' });
        preload.observe(svg);
        motion.addEventListener('change', still);
        window.addEventListener('click', onClick);
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => {
            stopWatching();
            window.removeEventListener('ink:over-pine', watch);
            preload.disconnect();
            motion.removeEventListener('change', still);
            window.removeEventListener('click', onClick);
            window.removeEventListener('pointermove', onMove);
            cancelAnimationFrame(frame);
            window.clearTimeout(returnTimer);
            bird?.remove();
            perched.classList.remove('ink-crane-away');
            host.style.cursor = '';
        };
    }, [ref, pads, view]);
}
