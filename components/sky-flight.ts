'use client';

import { useEffect, type RefObject } from 'react';
import { decorStill } from '@/lib/decor-motion';

export type SkyFlightKind = 'near' | 'drift' | 'far';

const paths = {
    near: { cycle: 25, duration: 18, start: 92, end: 64, lift: 16, phase: 0.3 },
    drift: { cycle: 38, duration: 29, start: 160, end: 56, lift: 13, phase: 0.12 },
    far: { cycle: 31, duration: 24, start: 19, end: 18, lift: 4, phase: 0.26 },
} satisfies Record<SkyFlightKind, { cycle: number; duration: number; start: number; end: number; lift: number; phase: number }>;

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
type Flight = { node: SVGGElement; kind: SkyFlightKind; cx: number; cy: number; seed: number; wings: Wings | null };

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

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function place({ node, kind, cx, cy, seed, wings }: Flight, time: number) {
    const path = paths[kind];
    const cycle = path.cycle * (1 + seed * 0.11);
    const local = (time + (path.phase + seed) * cycle) % cycle;
    const t = Math.min(local / path.duration, 1);
    // Chaque passage avance vers la gauche. Le retour au départ se fait pendant la pause, dans la brume.
    const progress = 0.68 * t + 0.32 * smooth(t);
    const dx = path.start - (path.start + path.end) * progress;
    const wave = t * Math.PI * 2 + seed * 3;
    const burst = (local + seed * 9) % (kind === 'far' ? 8.5 : 6.7 + seed);
    const stroke = kind === 'near' ? 0.53 : 0.43;
    const inStroke = burst < stroke * 2 && t > 0.1 && t < 0.86;
    const beat = inStroke ? (burst / stroke) % 1 : 0;
    const wingFrame = inStroke ? strokeEnds.findIndex(end => beat < end) : 0;
    showWingFrame(wings, wingFrame);
    const impulse = inStroke ? -(Math.sin(beat * Math.PI) ** 2) * Math.min(3, path.lift * 0.24) : 0;
    const dy = Math.sin(wave) * path.lift + impulse;
    const bank = -Math.cos(wave) * Math.min(9, path.lift * 0.45);
    const opacity = smooth(clamp01(t / 0.16)) * smooth(clamp01((1 - t) / 0.2));
    node.setAttribute('transform', `translate(${dx.toFixed(1)} ${dy.toFixed(1)}) rotate(${bank.toFixed(2)} ${cx} ${cy})`);
    node.style.opacity = opacity.toFixed(3);
}

export function useSkyFlight(ref: RefObject<HTMLElement | null>, painted: boolean) {
    useEffect(() => {
        const root = ref.current;
        if (!root || !painted) return;
        const motion = decorStill();
        const flights: Flight[] = [...root.querySelectorAll<SVGGElement>('[data-sky-flight]')].map(node => ({
            node,
            kind: (node.dataset.skyFlight ?? 'drift') as SkyFlightKind,
            cx: Number(node.dataset.cx),
            cy: Number(node.dataset.cy),
            seed: Number(node.dataset.seed ?? 0),
            wings: attachWings(node),
        }));
        const hero = root.closest<HTMLElement>('.ink-hero');
        let frame = 0;
        let clock = 0;
        let previous: number | undefined;
        let active = true;
        const preloads = new Map<string, Promise<void>>();
        const loadWings = () => flights.forEach(({ wings }) => {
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
            node.style.opacity = '';
        });
        const tick = (now: number) => {
            clock += Math.min((now - (previous ?? now)) / 1000, 0.1);
            previous = now;
            flights.forEach(flight => place(flight, clock));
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
        const visibility = new MutationObserver(sync);
        if (hero) visibility.observe(hero, { attributes: true, attributeFilter: ['data-running'] });
        motion.addEventListener('change', sync);
        document.addEventListener('visibilitychange', sync);
        sync();
        return () => {
            active = false;
            cancelAnimationFrame(frame);
            visibility.disconnect();
            motion.removeEventListener('change', sync);
            document.removeEventListener('visibilitychange', sync);
            reset();
        };
    }, [ref, painted]);
}
