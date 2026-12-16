'use client';

import { useEffect, useRef } from 'react';
import { body, type DragonBody } from './dragon-mesh';
import DRAGON from './dragon-spine';

const FLIGHT_QUERY = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)';
const SKY_TOP = 84;
const SKY_WIDTH = 1440;
const SKY_HEIGHT = 282;
const DURATION = 14_000;
const SCALE = 680 / DRAGON.length;
const DAY_INK: [number, number, number] = [0.20, 0.17, 0.14];
const NIGHT_INK: [number, number, number] = [0.83, 0.75, 0.64];

export default function GuardianDragon() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const target = ref.current;
        const root = target?.closest<HTMLElement>('.ink-404-passage');
        const sky = root?.querySelector<SVGSVGElement>('.ink-404-wide.ink-404-sky');
        if (!target || !root || !sky) return;
        const canvas = target;
        const scene = root;
        const view = sky;
        const context = canvas.getContext('2d');
        if (!context) return;
        const paint = context;
        const surface = document.createElement('canvas');

        const motion = window.matchMedia(FLIGHT_QUERY);
        let timer = 0;
        let frame = 0;
        let generation = 0;
        let dragon: DragonBody | null = null;
        let strip: Promise<void> | null = null;

        async function prepare() {
            const art = new Image();
            art.src = '/yokai/dragon-vol.webp';
            await art.decode();
            const gl = surface.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
            if (!gl) return;
            dragon = body(gl, art);
            if (!dragon) return;
            const { width, height } = dragon.frame;
            surface.width = width;
            surface.height = height;
        }

        function align() {
            const matrix = view.getScreenCTM();
            if (!matrix) return;
            const box = scene.getBoundingClientRect();
            canvas.style.transform = `matrix(${matrix.a},0,0,${matrix.d},${matrix.e - box.left},${matrix.f - box.top + SKY_TOP * matrix.d})`;
        }

        function schedule(delay: number) {
            if (motion.matches && !document.hidden) timer = window.setTimeout(fly, delay);
        }

        function rest() {
            generation++;
            window.clearTimeout(timer);
            cancelAnimationFrame(frame);
            scene.removeAttribute('data-dragon-flight');
        }

        async function fly() {
            const pass = generation;
            try {
                strip ??= prepare();
                await strip;
            } catch {
                strip = null;
                return;
            }
            if (!dragon || pass !== generation) return;

            const { draw, frame: { snout } } = dragon;
            align();
            scene.setAttribute('data-dragon-flight', '');
            const started = performance.now();
            let lastPaint = -Infinity;
            function step(now: number) {
                const elapsed = now - started;
                if (elapsed >= DURATION) {
                    rest();
                    schedule(20_000);
                    return;
                }
                // Le museau passe derrière le toit, puis prend de la hauteur ; la queue suit au-dessus des crêtes.
                if (now - lastPaint >= 1000 / 30 - 2) {
                    lastPaint = now;
                    const t = elapsed / DURATION;
                    const x = 1130 - 1650 * t;
                    const y = 305 - 82 * Math.sin(t * Math.PI * .8);
                    const ink = canvas.closest('.dark') ? NIGHT_INK : DAY_INK;
                    draw(4300 + elapsed * .44, ink, Math.min(1, elapsed / 2200), Math.max(0, (elapsed - 11_000) / 3000));
                    paint.clearRect(0, 0, SKY_WIDTH, SKY_HEIGHT);
                    paint.drawImage(surface, x - snout[0] * SCALE, y - SKY_TOP - snout[1] * SCALE,
                        surface.width * SCALE, surface.height * SCALE);
                }
                frame = requestAnimationFrame(step);
            }
            frame = requestAnimationFrame(step);
        }

        function reset() {
            rest();
            schedule(2800);
        }

        const resize = new ResizeObserver(align);
        resize.observe(view);
        reset();
        motion.addEventListener('change', reset);
        document.addEventListener('visibilitychange', reset);
        return () => {
            rest();
            resize.disconnect();
            motion.removeEventListener('change', reset);
            document.removeEventListener('visibilitychange', reset);
        };
    }, []);

    return <canvas className="ink-404-dragon-flight" ref={ref} width={SKY_WIDTH} height={SKY_HEIGHT} aria-hidden="true" />;
}
