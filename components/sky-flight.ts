'use client';

import { FLIGHT_EVENT, type FlightDetail } from '@/lib/scene-events';
import { useEffect, type RefObject } from 'react';
import { decorStill } from '@/lib/decor-motion';

export type SkyFlightKind = 'near' | 'middle' | 'upper' | 'far';

const paths = {
    near: { cycle: 17, x: 54, y: 23, tilt: -0.22, phase: 0.18, flaps: 5.8, stroke: 0.53 },
    middle: { cycle: 12.5, x: 46, y: 31, tilt: 0.28, phase: 0.62, flaps: 4.7, stroke: 0.43 },
    upper: { cycle: 10, x: 27, y: 21, tilt: -0.38, phase: 0.38, flaps: 4.1, stroke: 0.38 },
    far: { cycle: 23, x: 19, y: 8, tilt: 0.12, phase: 0.83, flaps: 8.5, stroke: 0.48 },
} satisfies Record<SkyFlightKind, { cycle: number; x: number; y: number; tilt: number; phase: number; flaps: number; stroke: number }>;

type Wings = {
    image: SVGImageElement;
    base: SVGRectElement;
    pose: SVGRectElement;
    url: string;
    x: number;
    size: number;
    ready: boolean;
    frame: number;
};
type Flight = {
    node: SVGGElement;
    kind: SkyFlightKind;
    variant: string | undefined;
    cx: number;
    cy: number;
    wings: Wings | null;
};

// Poussée rapide vers le bas, puis remontée plus longue, ailes repliées.
const strokeEnds = [0.07, 0.23, 0.34, 0.51, 0.73, 1];

function attachWings(node: SVGGElement): Wings | null {
    const image = node.querySelector<SVGImageElement>('[data-wing-atlas]');
    const base = node.querySelector<SVGRectElement>('[data-wing-base]');
    const pose = node.querySelector<SVGRectElement>('[data-wing-pose]');
    const url = image?.dataset.wingAtlas;
    if (!image || !base || !pose || !url) return null;
    return { image, base, pose, url, x: Number(image.dataset.wingX), size: Number(image.dataset.wingSize),
        ready: false, frame: -1 };
}

function showWingFrame(wings: Wings | null, frame: number) {
    if (!wings?.ready || wings.frame === frame) return;
    if (frame < 0 || wings.frame < 0) {
        wings.base.setAttribute('visibility', frame < 0 ? 'visible' : 'hidden');
        wings.pose.setAttribute('visibility', frame < 0 ? 'hidden' : 'visible');
    }
    wings.frame = frame;
    if (frame >= 0) wings.image.setAttribute('x', String(wings.x - frame * wings.size));
}

function place({ node, kind, cx, cy, wings }: Flight, time: number, passage: number) {
    const path = paths[kind];
    const angle = 2 * Math.PI * (time / path.cycle + path.phase);
    const across = Math.cos(angle);
    const around = Math.sin(angle);
    // Le dragon monte depuis l'astre. Le premier plan plonge, les silhouettes du haut s'écartent.
    const u = (passage - path.phase * .06) / .32;
    const evade = u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 2 : 0;
    const dx = path.x * across + evade * (kind === 'near' ? -33 : 16);
    const dy = path.y * around + dx * path.tilt + evade * (kind === 'upper' ? -36 : path.y * 1.55);

    // Les séries n'ont pas toutes la même durée. Après la relance, le corps s'élève avec un léger retard.
    const clock = time / path.flaps + path.phase;
    const series = Math.floor(clock);
    const burst = (clock - series) * path.flaps;
    const beats = 1 + (series + Math.round(path.phase * 10)) % 3;
    const stroke = path.stroke * (1 + .11 * Math.sin(series * 2.4 + path.phase * 6));
    const progress = Math.min(1, burst / (beats * stroke));
    const cycle = beats * (progress + .13 * progress * (1 - progress));
    const beat = cycle % 1;
    showWingFrame(wings, progress < 1 ? strokeEnds.findIndex(end => beat < end) : 0);
    const inertia = Math.max(0, Math.min(1, (burst - .07) / (beats * stroke)));
    const impulse = -Math.sin(inertia * Math.PI) * (1.7 + 1.3 * Math.sin(inertia * beats * Math.PI) ** 2)
        * Math.min(1, path.y / 18);

    // Un virage montre l'oiseau de biais avant qu'il reparte dans l'autre sens.
    const facing = around < 0 ? -1 : 1;
    const turn = Math.min(1, Math.abs(around) * 2.4);
    const bank = Math.atan2(path.y * across - path.x * path.tilt * around, path.x * Math.abs(around)) * 11 * turn;
    const profile = 0.52 + 0.48 * turn;
    node.setAttribute('transform', `translate(${dx.toFixed(1)} ${(dy + impulse).toFixed(1)}) `
        + `rotate(${(bank * facing).toFixed(2)} ${cx} ${cy}) `
        + `translate(${cx} ${cy}) scale(${(facing * profile).toFixed(3)} 1) translate(${-cx} ${-cy})`);
}

export function useSkyFlight(ref: RefObject<HTMLElement | null>, painted: boolean) {
    useEffect(() => {
        const root = ref.current;
        if (!root || !painted) return;
        const motion = decorStill();
        const narrow = window.matchMedia('(max-width: 1023px)');
        const flights: Flight[] = [...root.querySelectorAll<SVGGElement>('[data-sky-flight]')].map(node => ({
            node,
            kind: (node.dataset.skyFlight ?? 'near') as SkyFlightKind,
            variant: node.dataset.skyVariant,
            cx: Number(node.dataset.cx),
            cy: Number(node.dataset.cy),
            wings: attachWings(node),
        }));
        const hero = root.closest<HTMLElement>('.ink-hero');
        const visibleFlights = () => {
            const variant = narrow.matches ? 'narrow' : 'wide';
            return flights.filter(flight => !flight.variant || flight.variant === variant);
        };
        let visible = visibleFlights();
        let frame = 0;
        let clock = 0;
        let previous: number | undefined;
        let active = true;
        const preloads = new Map<string, Promise<void>>();
        const loadWings = () => visible.forEach(({ wings }) => {
            if (!wings || wings.ready) return;
            let preload = preloads.get(wings.url);
            if (!preload) {
                const image = new window.Image();
                image.src = wings.url;
                preload = image.decode();
                preloads.set(wings.url, preload);
            }
            void preload.then(() => {
                if (!active) return;
                wings.image.setAttribute('href', wings.url);
                wings.ready = true;
            }).catch(() => { /* Keep the original silhouette if the atlas is unavailable. */ });
        });
        const reset = () => flights.forEach(({ node, wings }) => {
            showWingFrame(wings, -1);
            node.removeAttribute('transform');
        });
        let dragonStart = -Infinity;
        let duration = 1;
        const onFlight = (event: CustomEvent<FlightDetail>) => {
            const detail = event.detail;
            if (detail.source !== 'dragon') return;
            dragonStart = performance.now();
            duration = detail.duration;
        };
        window.addEventListener(FLIGHT_EVENT, onFlight);
        const near = paths.near;
        let nextPass = (.25 - near.phase) * near.cycle;
        const tick = (now: number) => {
            clock += Math.min((now - (previous ?? now)) / 1000, 0.1);
            previous = now;
            const passage = (now - dragonStart) / duration;
            visible.forEach(flight => place(flight, clock, passage));
            // Au point bas du vol, le plus proche passe au-dessus du pin.
            if (clock >= nextPass) {
                nextPass += near.cycle;
                window.dispatchEvent(new Event('ink:over-pine'));
            }
            frame = requestAnimationFrame(tick);
        };
        const sync = () => {
            if (motion.matches || document.hidden || hero?.dataset.running === 'false') {
                cancelAnimationFrame(frame);
                frame = 0;
                previous = undefined;
                if (motion.matches) reset();
            } else if (frame === 0) {
                loadWings();
                frame = requestAnimationFrame(tick);
            }
        };
        const updateViewport = () => {
            visible = visibleFlights();
            if (frame) loadWings();
        };
        const visibility = new MutationObserver(sync);
        if (hero) visibility.observe(hero, { attributes: true, attributeFilter: ['data-running'] });
        narrow.addEventListener('change', updateViewport);
        motion.addEventListener('change', sync);
        document.addEventListener('visibilitychange', sync);
        sync();
        return () => {
            active = false;
            cancelAnimationFrame(frame);
            window.removeEventListener(FLIGHT_EVENT, onFlight);
            visibility.disconnect();
            narrow.removeEventListener('change', updateViewport);
            motion.removeEventListener('change', sync);
            document.removeEventListener('visibilitychange', sync);
            reset();
        };
    }, [ref, painted]);
}
