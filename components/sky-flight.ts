'use client';

import { useEffect, type RefObject } from 'react';

/**
 * Le vol des oiseaux du ciel de l'accueil (idée validée par Kim) :
 * - `circle` : le grand plane en large ellipse autour de l'astre (~26 s le tour), s'incline dans les virages
 *   et se retourne quand il change de sens, un peu plus grand au bas de l'ellipse (plus proche) ;
 * - `drift` : les petits avancent doucement vers la droite en ondulant, battent des ailes de temps en temps,
 *   sortent par le bord droit et reviennent plus tard depuis le côté de l'astre ;
 * - `far` : le tout petit, au-dessus de la crête, tourne plus petit et plus lentement.
 * Chaque oiseau est un <g data-sky-flight> autour de son dessin ; son centre de repos est dans data-cx / data-cy
 * (unités du calque). Les sprites regardent vers la gauche : on les retourne quand ils vont vers la droite.
 * Mouvement réduit : rien ne bouge. Le hero hors de l'écran (data-running="false") : le vol se met en pause.
 */
const CENTER: [number, number] = [1200, 300];
const SKY_RIGHT = 1440;

type Flight = { node: SVGGElement; kind: string; cx: number; cy: number; seed: number };

function place(flight: Flight, time: number) {
    const { node, kind, cx, cy, seed } = flight;
    let x = cx;
    let y = cy;
    let vx = -1;
    let vy = 0;
    let scale = 1;
    let opacity = 1;
    let flap = 1;
    if (kind === 'circle') {
        // Départ à sa place de repos (bas gauche de l'ellipse), sens inverse des aiguilles d'une montre à l'écran.
        const rx = 150;
        const ry = 96;
        const start = Math.atan2((cy - CENTER[1]) / ry, (cx - CENTER[0]) / rx);
        const angle = start - (time / 26) * Math.PI * 2;
        x = CENTER[0] + rx * Math.cos(angle);
        y = CENTER[1] + ry * Math.sin(angle);
        vx = rx * Math.sin(angle);
        vy = -ry * Math.cos(angle);
        scale = 1 + 0.1 * Math.sin(angle);
    } else if (kind === 'far') {
        const angle = time / 40 * Math.PI * 2 + seed;
        x = cx + 38 * Math.cos(angle) - 38 * Math.cos(seed);
        y = cy + 9 * Math.sin(angle) - 9 * Math.sin(seed);
        vx = -Math.sin(angle);
        vy = Math.cos(angle) * 0.24;
    } else {
        // Un passage : entrée en fondu près de l'astre, dérive vers la droite, sortie par le bord ; puis une pause.
        const travel = 34;
        const cycle = travel + 9;
        const local = (time + seed * cycle) % cycle;
        const t = local / travel;
        const from = cx - 90;
        const to = SKY_RIGHT + 60;
        if (t > 1) { opacity = 0; x = to; } else {
            x = from + (to - from) * t;
            y = cy + 14 * Math.sin(t * Math.PI * 3 + seed * 5);
            vx = 1;
            vy = Math.cos(t * Math.PI * 3 + seed * 5) * 0.12;
            opacity = Math.min(1, t / 0.15);
            // Quelques battements d'ailes, de temps en temps : les ailes se replient et se rouvrent vite.
            const beat = (local + seed * 3) % 7;
            if (beat < 0.75) flap = 1 - 0.4 * Math.abs(Math.sin(beat * Math.PI * 4));
        }
    }
    const speed = Math.hypot(vx, vy) || 1;
    // Il se retourne en passant par la tranche (vu de dessus), sans saut brusque.
    const facing = Math.max(-1, Math.min(1, (-vx / speed) * 3));
    const bank = Math.atan2(vy, Math.abs(vx)) * 180 / Math.PI * 0.45 * Math.sign(-vx || 1);
    node.setAttribute('transform', `translate(${(x - cx).toFixed(1)} ${(y - cy).toFixed(1)}) `
        + `rotate(${bank.toFixed(1)} ${cx} ${cy}) translate(${cx} ${cy}) scale(${(facing * scale).toFixed(3)} ${(scale * flap).toFixed(3)}) translate(${-cx} ${-cy})`);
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
