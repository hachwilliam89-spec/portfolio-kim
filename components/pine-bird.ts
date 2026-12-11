'use client';

import { useEffect, type RefObject } from 'react';
import type { Point } from './ink-brush';
import { FLYER } from './ink-birds';

/**
 * Un oiseau caché dans le pin : au clic (ou au toucher) sur un coussin d'aiguilles, il s'envole de la branche
 * vers les montagnes de l'accueil. En partant, il appuie sur la branche : elle ploie, remonte, oscille et
 * s'amortit ; le coussin où il était se secoue et lâche des aiguilles ; Pip sursaute et le suit des yeux.
 * Il bat vite des ailes au départ, plus lentement en montant, plane, puis se fond dans la brume en rapetissant.
 * Rien avec « réduire les animations ».
 *
 * L'oiseau qui s'envole est celui de Kim, aux ailes levées, découpé en trois calques : chaque aile tourne
 * autour de son épaule pour battre. Le dessin regarde à gauche ; il se retourne quand il file à droite.
 */
const BIRD_W = 124;
const BIRD_H = Math.round(BIRD_W * FLYER.ratio);
/** Où il se fond : dans la brume entre les deux grands sommets (repère du calque des montagnes). */
const DESTINATION: Point = [1130, 505];
/** Taille de l'oiseau rapportée à l'échelle du pin, puis à celle des montagnes. */
const SIZE_ON_BRANCH = 0.62;
const SIZE_IN_SKY = 0.3;
const MAX_FLYING = 2;
/** Débattement des ailes au battement bas (degrés) et pose du vol plané. */
const NEAR_STROKE = 62;
const FAR_STROKE = -40;
const GLIDE = 0.45;

const part = (src: string, pivot?: readonly [number, number]) =>
    `<span class="ink-flyer-part" style="--src:url(${src});${pivot ? `transform-origin:${pivot[0]}% ${pivot[1]}%` : ''}"></span>`;
const markup = () => part(FLYER.farWing.src, FLYER.farWing.pivot) + part(FLYER.body.src) + part(FLYER.nearWing.src, FLYER.nearWing.pivot);

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const bezier = (a: Point, b: Point, c: Point, d: Point, t: number): Point => {
    const u = 1 - t;
    return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
        u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
};

/** Oscillation amortie d'une branche qu'on vient de quitter : elle ploie d'abord, puis rebondit. */
function springFrames(amplitude: number, frequency: number, damping: number, duration: number) {
    const steps = 40;
    return Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps * duration;
        const push = Math.min(1, t / 0.09);
        return { rotate: `${(-amplitude * push * Math.exp(-damping * t) * Math.cos(2 * Math.PI * frequency * Math.max(0, t - 0.09))).toFixed(3)}deg` };
    });
}

export function usePineBird(ref: RefObject<SVGSVGElement | null>, pads: Point[], view: [x: number, y: number, w: number, h: number]) {
    useEffect(() => {
        const svg = ref.current;
        const host = svg?.parentElement;
        if (!svg || !host) return;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        // Les calques de l'oiseau sont chargés d'avance : au premier clic, il doit être là tout de suite.
        if (!motion.matches) [FLYER.farWing.src, FLYER.body.src, FLYER.nearWing.src].forEach(src => { new Image().src = src; });
        const flying = new Set<HTMLElement>();
        const frames = new Map<HTMLElement, number>();
        let lastTakeoff = 0;
        let hovering = false;

        const toScreen = ([x, y]: Point): Point => {
            const box = svg.getBoundingClientRect();
            return [box.left + (x - view[0]) / view[2] * box.width, box.top + (y - view[1]) / view[3] * box.height];
        };
        /** Le coussin d'aiguilles sous le doigt ou le curseur, s'il y en a un. */
        const padAt = (x: number, y: number) => {
            const box = svg.getBoundingClientRect();
            if (box.width === 0) return -1;
            const unit = box.width / view[2];
            let best = -1;
            let distance = 34 * unit;
            pads.forEach((pad, index) => {
                const [px, py] = toScreen(pad);
                const d = Math.hypot(px - x, py - y);
                if (d < distance) { distance = d; best = index; }
            });
            return best;
        };
        const interactive = (target: EventTarget | null) =>
            target instanceof Element && !!target.closest('a, button, input, textarea, select, label, [role="button"], [data-pip-project]');

        const shake = (index: number) => {
            const reach = clamp((440 - pads[index][0]) / 340, 0.3, 1);
            svg.querySelector<SVGGElement>('.ink-spring')?.animate(springFrames(2.6 * reach, 1.5, 2.4, 2.2), { duration: 2200, easing: 'linear' });
            // Le coussin quitté se secoue plus fort et plus vite, ses voisins un peu.
            svg.querySelectorAll<SVGGElement>('[data-pad]').forEach(pad => {
                const other = pads[Number(pad.dataset.pad)];
                const near = Math.hypot(other[0] - pads[index][0], other[1] - pads[index][1]);
                if (near > 120) return;
                const strength = near < 1 ? 1 : 0.45 * (1 - near / 120);
                pad.animate(springFrames(9 * strength, 3.2, 3.6, 1.4), { duration: 1400, easing: 'linear', delay: near * 2 });
            });
            svg.dispatchEvent(new CustomEvent('ink:shed', { detail: { at: pads[index], count: 4 + Math.floor(Math.random() * 3) } }));
        };

        const fly = (index: number) => {
            const mountains = document.querySelector<SVGSVGElement>('.ink-layer-right');
            const mountainMatrix = mountains?.getScreenCTM();
            const branchUnit = svg.getBoundingClientRect().width / view[2];
            const startSize = Math.max(0.36, branchUnit * SIZE_ON_BRANCH);
            const endSize = mountainMatrix ? Math.max(0.16, mountainMatrix.a * SIZE_IN_SKY) : startSize * 0.4;

            const bird = document.createElement('div');
            bird.className = 'ink-flyer';
            bird.setAttribute('aria-hidden', 'true');
            bird.innerHTML = markup();
            bird.style.width = `${BIRD_W}px`;
            bird.style.height = `${BIRD_H}px`;
            document.body.appendChild(bird);
            flying.add(bird);
            const [far, , near] = [...bird.querySelectorAll<HTMLElement>('.ink-flyer-part')];
            /** Ailes : 0 = levées comme sur le dessin, 1 = rabattues au bas du battement. */
            const wings = (down: number) => {
                near.style.rotate = `${(NEAR_STROKE * down).toFixed(1)}deg`;
                far.style.rotate = `${(FAR_STROKE * down).toFixed(1)}deg`;
            };

            // Les deux bouts du vol sont relus à chaque image : le défilement les déplace ensemble.
            const start = () => toScreen(pads[index]);
            const end = (): Point => {
                const matrix = mountains?.isConnected ? mountains.getScreenCTM() : null;
                if (!matrix) return [start()[0] - 260, -120];
                const point = new DOMPoint(DESTINATION[0], DESTINATION[1]).matrixTransform(matrix);
                return [point.x, point.y];
            };
            const [sx, sy] = start();
            const [ex, ey] = end();
            const distance = Math.hypot(ex - sx, ey - sy);
            const duration = clamp(distance / 260, 3.4, 5.6) * 1000;
            const away = ex < sx ? -1 : 1;
            window.dispatchEvent(new CustomEvent('ink:bird-flight', { detail: { bird, duration } }));

            // Le temps part de la première image (l'horodatage d'une image peut précéder performance.now()).
            let began = -1;
            let beat = 0;
            let previous = 0;
            let bank = 0;
            let facing = away < 0 ? 1 : -1;
            let last: Point = [sx, sy];
            const step = (now: number) => {
                if (began < 0) { began = now; previous = now; }
                const t = Math.min(1, Math.max(0, (now - began) / duration));
                const a = start();
                const b = end();
                const lift = Math.abs(b[1] - a[1]);
                // Il se laisse tomber un peu en quittant la branche, file vers le côté, puis remonte en longue courbe.
                const c1: Point = [a[0] + away * 150, a[1] + 40];
                const c2: Point = [b[0] - away * 40, b[1] + lift * 0.5];
                const progress = 0.35 * t + 0.65 * smooth(t);
                const [x, y0] = bezier(a, c1, c2, b, progress);
                const size = startSize + (endSize - startSize) * Math.pow(smooth(t), 0.8);
                const y = y0 + Math.sin(Math.PI * Math.min(1, t / 0.12)) * 16 * startSize;

                // Battements : rapides à l'envol, plus amples ensuite ; il plane deux fois, et à la fin.
                const gliding = (t > 0.46 && t < 0.58) || t > 0.82;
                const rate = 6 - 3 * Math.min(1, t / 0.5);
                beat += Math.max(0, now - previous) / 1000 * rate;
                previous = now;
                // Le battement bas est plus vif que la remontée.
                const phase = beat % 1;
                const down = phase < 0.4 ? smooth(phase / 0.4) : 1 - smooth((phase - 0.4) / 0.6);
                wings(gliding ? GLIDE + Math.sin(now / 300) * 0.05 : down);
                // Le corps monte quand les ailes poussent vers le bas.
                const bob = gliding ? Math.sin(now / 260) * 2 : (down - 0.5) * -6 * size;

                // Il regarde où il va, et s'incline en montant.
                const dx = x - last[0];
                const dy = y - last[1];
                last = [x, y];
                if (Math.abs(dx) > 0.6) facing = dx > 0 ? -1 : 1;
                bank += (clamp(dy * 2.4 * facing, -22, 22) - bank) * 0.12;

                const fadeIn = Math.min(1, t / 0.04);
                const fadeOut = 1 - smooth(clamp((t - 0.78) / 0.22, 0, 1));
                bird.style.opacity = (0.92 * fadeIn * fadeOut * (1 - 0.35 * smooth(t))).toFixed(3);
                const left = x - BIRD_W * FLYER.centre[0] / 100;
                const top = y + bob - BIRD_H * FLYER.centre[1] / 100;
                bird.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) rotate(${bank.toFixed(2)}deg) scale(${(size * facing).toFixed(3)}, ${size.toFixed(3)})`;

                if (t < 1) {
                    frames.set(bird, requestAnimationFrame(step));
                } else {
                    bird.remove();
                    flying.delete(bird);
                    frames.delete(bird);
                }
            };
            frames.set(bird, requestAnimationFrame(step));
        };

        const onClick = (event: MouseEvent) => {
            if (motion.matches || interactive(event.target)) return;
            const index = padAt(event.clientX, event.clientY);
            const now = performance.now();
            if (index < 0 || flying.size >= MAX_FLYING || now - lastTakeoff < 700) return;
            lastTakeoff = now;
            shake(index);
            // Il pousse sur ses pattes avant de s'élancer : la branche ploie un instant avant qu'on le voie.
            window.setTimeout(() => fly(index), 70);
        };
        // Le curseur devient une main sur le feuillage : on devine qu'il y a quelque chose à toucher.
        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch') return;
            const over = !motion.matches && !interactive(event.target) && padAt(event.clientX, event.clientY) >= 0;
            if (over === hovering) return;
            hovering = over;
            host.style.cursor = over ? 'pointer' : '';
        };
        window.addEventListener('click', onClick);
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => {
            window.removeEventListener('click', onClick);
            window.removeEventListener('pointermove', onMove);
            frames.forEach(cancelAnimationFrame);
            flying.forEach(bird => bird.remove());
            host.style.cursor = '';
        };
    }, [ref, pads, view]);
}
