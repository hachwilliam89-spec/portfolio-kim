'use client';

import { useEffect, type RefObject } from 'react';

/**
 * Le vol des oiseaux du ciel de l'accueil. Les dessins sont à plat et regardent vers la gauche : ils ne se
 * retournent jamais (Kim : un dessin 2D qui se retourne casse l'illusion), ils ne vont que vers l'avant.
 * - `circle` : le grand tourne sur place dans un courant chaud, petite boucle lente et inclinaison ;
 * - `drift` : les petits entrent par le bord droit, glissent vers la gauche en ondulant avec quelques battements
 *   d'ailes, se perdent dans la brume un peu après leur place, puis repassent plus tard ;
 * - `far` : le tout petit, au-dessus de la crête, fait une boucle minuscule.
 * Chaque oiseau est un <g data-sky-flight> autour de son dessin ; son centre de repos est dans data-cx / data-cy
 * (unités du calque). Les sprites regardent vers la gauche : on les retourne quand ils vont vers la droite.
 * Mouvement réduit : rien ne bouge. Le hero hors de l'écran (data-running="false") : le vol se met en pause.
 */
const SKY_RIGHT = 1440;

type Flight = { node: SVGGElement; kind: string; cx: number; cy: number; seed: number };

function place(flight: Flight, time: number) {
    const { node, kind, cx, cy, seed } = flight;
    let dx = 0;
    let dy = 0;
    let bank = 0;
    let scale = 1;
    let opacity = 1;
    let flap = 1;
    if (kind === 'circle') {
        // Il tourne sur place dans un courant chaud : petite boucle lente, il s'incline au rythme de la boucle.
        const angle = time / 14 * Math.PI * 2;
        dx = 24 * Math.cos(angle) - 24;
        dy = 12 * Math.sin(angle);
        bank = 5 * Math.sin(angle + 0.6);
        scale = 1 + 0.04 * Math.sin(angle);
    } else if (kind === 'far') {
        const angle = time / 22 * Math.PI * 2 + seed;
        dx = 7 * Math.cos(angle) - 7 * Math.cos(seed);
        dy = 3 * Math.sin(angle) - 3 * Math.sin(seed);
        bank = 3 * Math.sin(angle);
    } else {
        // Un passage, dans le sens où il regarde : entrée par le bord droit, glisse vers la gauche en ondulant
        // jusqu'à un peu après sa place, puis se perd dans la brume ; une pause, et il repasse.
        const travel = 30;
        const cycle = travel + 8;
        const local = (time + seed * cycle) % cycle;
        const t = local / travel;
        const from = SKY_RIGHT + 60;
        const to = cx - 150;
        if (t > 1) { opacity = 0; dx = from - cx; } else {
            dx = from + (to - from) * t - cx;
            const wave = t * Math.PI * 3 + seed * 5;
            dy = 12 * Math.sin(wave);
            bank = -4 * Math.cos(wave);
            opacity = Math.min(1, (1 - t) / 0.25);
            // Quelques battements d'ailes, de temps en temps : les ailes se replient et se rouvrent vite.
            const beat = (local + seed * 3) % 7;
            if (beat < 0.75) flap = 1 - 0.35 * Math.abs(Math.sin(beat * Math.PI * 4));
        }
    }
    // Jamais de miroir : ce sont des dessins à plat, ils gardent le sens où Kim les a peints.
    node.setAttribute('transform', `translate(${dx.toFixed(1)} ${dy.toFixed(1)}) rotate(${bank.toFixed(2)} ${cx} ${cy}) `
        + `translate(${cx} ${cy}) scale(${scale.toFixed(3)} ${(scale * flap).toFixed(3)}) translate(${-cx} ${-cy})`);
    node.style.opacity = opacity.toFixed(3);
}

export function useSkyFlight(ref: RefObject<HTMLElement | null>, painted: boolean) {
    useEffect(() => {
        const root = ref.current;
        if (!root || !painted || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const flights: Flight[] = [...root.querySelectorAll<SVGGElement>('[data-sky-flight]')].map(node => ({
            node,
            kind: node.dataset.skyFlight ?? 'drift',
            cx: Number(node.dataset.cx),
            cy: Number(node.dataset.cy),
            seed: Number(node.dataset.seed ?? 0),
        }));
        const hero = root.closest<HTMLElement>('.ink-hero');
        let frame = 0;
        let clock = 0;
        let previous: number | undefined;
        const tick = (now: number) => {
            const dt = Math.min((now - (previous ?? now)) / 1000, 0.1);
            previous = now;
            if (hero?.dataset.running !== 'false') {
                clock += dt;
                flights.forEach(flight => place(flight, clock));
            }
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(frame);
            flights.forEach(({ node }) => { node.removeAttribute('transform'); node.style.opacity = ''; });
        };
    }, [ref, painted]);
}
