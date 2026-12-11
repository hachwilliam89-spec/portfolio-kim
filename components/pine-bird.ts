'use client';

import { useEffect, type RefObject } from 'react';
import type { Point } from './ink-brush';
import { paintWetBird, WET_FILTER, WET_FLAP, WET_VIEW, wetMarkup } from './ink-wet-bird';

/**
 * Un oiseau caché dans le pin : au clic (ou au toucher) sur un coussin d'aiguilles, il s'envole de la branche
 * vers les montagnes de l'accueil, peint du même pinceau que les oiseaux du ciel. En partant, il appuie sur la
 * branche : elle ploie, remonte, oscille et s'amortit ; le coussin où il était se secoue et lâche des aiguilles.
 * Il bat vite des ailes au départ, plus lentement en montant, plane, puis se fond dans la brume en rapetissant.
 * Rien avec « réduire les animations ».
 */
const FLYER = WET_FLAP.map(pose => paintWetBird(70299, pose));
/** Ordre des temps dans un battement (la remontée repasse par la mi-course) et pose du vol plané. */
const FLAP_CYCLE = [0, 1, 2, 3, 2, 1];
const GLIDE_POSE = 2;
const BIRD_VIEW = WET_VIEW;
/** Où il se fond : dans la brume entre les deux grands sommets (repère du calque des montagnes). */
const DESTINATION: Point = [1130, 505];
/** Envergure du pin vers celle d'un oiseau dans le pin, puis d'un oiseau lointain dans le ciel. */
const SPAN_ON_BRANCH = 36 / 44;
const SPAN_IN_SKY = 16 / 44;
const MAX_FLYING = 2;

let flights = 0;
const markup = () => {
    const id = `ink-flyer-wet-${++flights}`;
    const frames = FLYER.map((strokes, index) => `<g data-pose="${index}"${index === 0 ? '' : ' style="display:none"'}>${wetMarkup(strokes, WET_FLAP[index].tilt)}</g>`).join('');
    return `<svg viewBox="${BIRD_VIEW.join(' ')}" fill="currentColor" aria-hidden="true" focusable="false"><defs>${WET_FILTER(id)}</defs><g filter="url(#${id})">${frames}</g></svg>`;
};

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
            const startSize = Math.max(0.55, branchUnit * SPAN_ON_BRANCH);
            const endSize = mountainMatrix ? Math.max(0.22, mountainMatrix.a * SPAN_IN_SKY) : startSize * 0.4;

            const bird = document.createElement('div');
            bird.className = 'ink-flyer';
            bird.setAttribute('aria-hidden', 'true');
            bird.innerHTML = markup();
            bird.style.width = `${BIRD_VIEW[2]}px`;
            bird.style.height = `${BIRD_VIEW[3]}px`;
            document.body.appendChild(bird);
            flying.add(bird);
            const poses = [...bird.querySelectorAll<SVGGElement>('[data-pose]')];
            let shown = 0;
            const pose = (next: number) => {
                if (next === shown) return;
                poses[shown].style.display = 'none';
                poses[next].style.display = '';
                shown = next;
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
                const rate = 9 - 5 * Math.min(1, t / 0.5);
                beat += Math.max(0, now - previous) / 1000 * rate * FLAP_CYCLE.length;
                previous = now;
                pose(gliding ? GLIDE_POSE : FLAP_CYCLE[Math.floor(beat) % FLAP_CYCLE.length]);
                const bob = gliding ? Math.sin(now / 260) * 2 : 0;

                // Il s'incline dans le sens où il file.
                const dx = x - last[0];
                last = [x, y];
                bank += (clamp(dx * 2.2, -16, 16) - bank) * 0.12;

                const fadeIn = Math.min(1, t / 0.04);
                const fadeOut = 1 - smooth(clamp((t - 0.78) / 0.22, 0, 1));
                bird.style.opacity = (0.92 * fadeIn * fadeOut * (1 - 0.35 * smooth(t))).toFixed(3);
                bird.style.transform = `translate(${(x - BIRD_VIEW[2] / 2).toFixed(1)}px, ${(y + bob - BIRD_VIEW[3] / 2).toFixed(1)}px) rotate(${bank.toFixed(2)}deg) scale(${size.toFixed(3)})`;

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
