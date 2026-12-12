'use client';

import { useEffect, type RefObject } from 'react';
import type { Point } from './ink-brush';
import { CRANE } from './ink-birds';

/**
 * La grue de Kim, posée sur le pin : au clic (ou au toucher) sur elle ou sur le feuillage, elle déploie les ailes,
 * s'élance et s'envole vers les montagnes de l'accueil. En partant, elle appuie sur la branche : elle ploie,
 * remonte, oscille et s'amortit ; le coussin d'à côté se secoue et lâche des aiguilles ; Pip sursaute et la suit
 * des yeux. Elle bat vite des ailes au départ, plus lentement en montant, plane, puis se fond dans la brume.
 * Un moment après, elle revient en vol (dès que le pin est à l'écran) et se pose sur sa branche, qui ploie. Rien avec « réduire les animations » (elle reste posée).
 *
 * Les six poses de la grue sont dans une bande (scripts/grue-kim.py) ; entre deux poses du battement, la
 * suivante apparaît en fondu pendant que la précédente s'efface, pour que le vol reste fluide.
 */
const [FRAME_W, FRAME_H] = CRANE.frame;
/** Où elle se fond : dans la brume entre les deux grands sommets (repère du calque des montagnes). */
const DESTINATION: Point = [1130, 505];
/** Taille dans le ciel, rapportée à l'échelle des montagnes. */
const SIZE_IN_SKY = 0.13;
/** Poses : posée, ailes qui s'ouvrent, envol ; puis le battement en vol (ailes hautes, mi-course, basses, mi-course). */
const TAKEOFF = [{ pose: 0, until: 110 }, { pose: 1, until: 300 }, { pose: 2, until: 520 }];
const FLAP = [5, 4, 5, 3];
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
    const beat = (0.65 * p + 0.35 * smooth(p)) * count;
    const index = Math.floor(beat * FLAP.length);
    return {
        a: FLAP[index % FLAP.length],
        b: FLAP[(index + 1) % FLAP.length],
        mix: smooth(beat * FLAP.length - index),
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
const layer = () => `<span class="ink-flyer-pose" style="opacity:0"><span class="ink-flyer-part ink-flyer-fill" style="--src:url(${CRANE.fill})"></span><span class="ink-flyer-part" style="--src:url(${CRANE.src})"></span></span>`;

export function usePineBird(ref: RefObject<SVGSVGElement | null>, pads: Point[], view: [x: number, y: number, w: number, h: number]) {
    useEffect(() => {
        const svg = ref.current;
        const host = svg?.parentElement;
        const perched = svg?.querySelector<SVGSVGElement>('.ink-crane');
        if (!svg || !host || !perched) return;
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

        /** Une grue volante (deux calques de pose pour les fondus), posée dans le document. */
        const makeFlyer = () => {
            const flyer = document.createElement('div');
            flyer.className = 'ink-flyer';
            flyer.setAttribute('aria-hidden', 'true');
            flyer.innerHTML = layer() + layer();
            flyer.style.width = `${FRAME_W}px`;
            flyer.style.height = `${FRAME_H}px`;
            flyer.style.transformOrigin = `${CRANE.anchor[0] / FRAME_W * 100}% ${CRANE.anchor[1] / FRAME_H * 100}%`;
            document.body.appendChild(flyer);
            const [back, front] = [...flyer.querySelectorAll<HTMLElement>('.ink-flyer-pose')];
            /** Montre la pose a, et la pose b qui arrive par-dessus en fondu (mix de 0 à 1). */
            const show = (a: number, b = a, mix = 0) => {
                back.style.setProperty('--pose', `${a * 100 / (CRANE.poses - 1)}%`);
                front.style.setProperty('--pose', `${b * 100 / (CRANE.poses - 1)}%`);
                back.style.opacity = (b === a ? 1 : Math.min(1, 2 * (1 - mix))).toFixed(2);
                front.style.opacity = (b === a ? 0 : Math.min(1, 2 * mix)).toFixed(2);
            };
            return { flyer, show };
        };
        /** Ancre du corps dans le SVG imbriqué, avec le balancement réel du pin. */
        const perch = () => {
            const matrix = perched.getScreenCTM();
            if (matrix) {
                const point = new DOMPoint(...CRANE.anchor).matrixTransform(matrix);
                return { at: [point.x, point.y] as Point, size: Math.hypot(matrix.a, matrix.b),
                    angle: Math.atan2(matrix.b, matrix.a) * 180 / Math.PI };
            }
            const box = perched.getBoundingClientRect();
            const size = box.width / FRAME_W;
            return { at: [box.left + CRANE.anchor[0] * size, box.top + CRANE.anchor[1] * size] as Point, size, angle: 0 };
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
            let began = -1;
            const step = (now: number) => {
                if (began < 0) began = now;
                const t = Math.min(1, (now - began) / duration);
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
                    show(wing.a, wing.b, wing.mix);
                    y -= wing.lift * 15 * size;
                } else if (t < 0.68) show(GLIDE_POSE);
                else if (t < 0.82) show(GLIDE_POSE, 2, smooth((t - 0.68) / 0.14));
                else if (t < 0.93) show(2, 1, smooth((t - 0.82) / 0.11));
                else show(1, 0, smooth((t - 0.93) / 0.07));
                const opacity = Math.min(1, t / 0.12) * (1 - (1 - dim) * smooth(clamp((t - 0.6) / 0.4, 0, 1)));
                const flare = smooth(clamp((t - 0.66) / 0.22, 0, 1));
                const contact = smooth(clamp((t - 0.88) / 0.12, 0, 1));
                const approach = pitch(a, c1, c2, d, progress) * (1 - flare) + 7 * flare;
                const bank = approach * (1 - contact) + angle * contact;
                flyer.style.opacity = opacity.toFixed(3);
                flyer.style.transform = `translate(${(x - CRANE.anchor[0]).toFixed(1)}px, ${(y - CRANE.anchor[1]).toFixed(1)}px) rotate(${bank.toFixed(2)}deg) scale(${size.toFixed(3)})`;
                if (t >= 1) {
                    perched.classList.remove('ink-crane-away');
                    shake(feet);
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

        const takeOff = () => {
            const mountains = document.querySelector<SVGGElement>('[data-ink-mountain-frame]');
            const { at: [sx, sy], size: startSize } = perch();
            const matrix = mountains?.getScreenCTM();
            const endSize = matrix ? Math.max(0.05, matrix.a * SIZE_IN_SKY) : startSize * 0.35;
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
                    const next = TAKEOFF[index + 1]?.pose ?? FLAP[0];
                    show(phase.pose, mix > 0.6 ? next : phase.pose, mix > 0.6 ? (mix - 0.6) / 0.4 : 0);
                    if (index === 0) y += Math.sin(mix * Math.PI) * 4 * size;
                    if (index === 2) {
                        const push = smooth(mix);
                        x += launchX * push;
                        y += launchY * push;
                        if (mix > 0.14 && !shaken) { shaken = true; shake(feet); }
                        if (mix > 0.55) facing = flightFacing;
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
                    show(wing.a, wing.b, wing.mix);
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
            window.dispatchEvent(new CustomEvent('ink:bird-flight', { detail: { bird: flyer, duration: duration + lift } }));
            frame = requestAnimationFrame(step);
        };

        const onClick = (event: MouseEvent) => {
            if (motion.matches || interactive(event.target) || !perchedHere() || !onPine(event.clientX, event.clientY)) return;
            takeOff();
        };
        // Le curseur devient une main sur la grue et le feuillage : on devine qu'il y a quelque chose à toucher.
        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch') return;
            const over = !motion.matches && perchedHere() && !interactive(event.target) && onPine(event.clientX, event.clientY);
            if (over === hovering) return;
            hovering = over;
            host.style.cursor = over ? 'pointer' : '';
        };
        // Safari (iPhone surtout, où le pin ne bouge pas) peint la grue avant d'avoir chargé ses masques : le papier
        // blanc sous le trait couvrait alors le pin, sans trait par-dessus, jusqu'au premier clic. La grue reste
        // cachée tant que ses deux planches ne sont pas décodées ; l'afficher force Safari à la repeindre.
        let alive = true;
        const loaded = new Promise<void>(done => {
            if (document.readyState === 'complete') done();
            else window.addEventListener('load', () => done(), { once: true });
        });
        Promise.all([loaded, ...[CRANE.fill, CRANE.src].map(src => { const image = new Image(); image.src = src; return image.decode(); })])
            .catch(() => undefined)
            .then(() => {
                if (!alive) return;
                // Les masques sont relus (même adresse) pour que Safari oublie la version vide gardée en cache.
                perched.querySelectorAll('mask image').forEach(image => image.setAttribute('href', image.getAttribute('href') ?? ''));
                requestAnimationFrame(() => { perched.dataset.ready = ''; });
            });
        window.addEventListener('click', onClick);
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => {
            alive = false;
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
