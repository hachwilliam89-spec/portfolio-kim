'use client';

import { useEffect, useRef } from 'react';
import { body, type DragonBody } from './dragon-mesh';
import DRAGON from './dragon-spine';

const FLIGHT_QUERY = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)';
const SKY_TOP = 84;
const SKY_WIDTH = 1440;
const SKY_HEIGHT = 405;
const DURATION = 13_500;
const SETTLE_MS = 1750;
const NEST = { x: 1090, y: 361, scale: .58 };
const smooth = (t: number) => {
    const n = Math.min(1, Math.max(0, t));
    return n * n * (3 - 2 * n);
};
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

        function drawAt(body: DragonBody, pose: number, x: number, y: number, scale: number, opacity: number, stir = 0) {
            const { snout } = body.frame;
            const ink = canvas.closest('.dark') ? NIGHT_INK : DAY_INK;
            body.draw(pose, ink, 1, 0, stir);
            paint.clearRect(0, 0, SKY_WIDTH, SKY_HEIGHT);
            paint.globalAlpha = opacity;
            paint.drawImage(surface, x - snout[0] * scale, y - SKY_TOP - snout[1] * scale,
                surface.width * scale, surface.height * scale);
        }

        function schedule(delay: number) {
            if (motion.matches && !document.hidden) timer = window.setTimeout(fly, delay);
        }

        function rest() {
            generation++;
            window.clearTimeout(timer);
            cancelAnimationFrame(frame);
            scene.removeAttribute('data-dragon-flight');
            scene.removeAttribute('data-dragon-ready');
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

            const guardian = dragon;
            align();
            // La même silhouette au repos et au départ. Le cou mène le déroulé avant que le corps traverse.
            if (!scene.hasAttribute('data-dragon-ready')) {
                drawAt(guardian, 0, NEST.x, NEST.y, NEST.scale, .72);
                scene.setAttribute('data-dragon-ready', '');
                schedule(1450);
                return;
            }
            scene.setAttribute('data-dragon-flight', '');
            const started = performance.now();
            let lastPaint = -Infinity;
            function step(now: number) {
                const elapsed = now - started;
                if (now - lastPaint >= 1000 / 30 - 2) {
                    lastPaint = now;
                    if (elapsed < DURATION) {
                        const t = elapsed / DURATION;
                        const x = NEST.x - 1590 * t ** 1.28;
                        // Il passe à mi-hauteur derrière le torii, puis s'élève avant d'atteindre le texte.
                        const y = NEST.y + 13 * Math.sin(Math.PI * smooth(t / .49)) - 129 * smooth((t - .19) / .48);
                        const scale = NEST.scale + (SCALE - NEST.scale) * smooth(t / .31);
                        const opacity = (.72 + .28 * smooth(t / .22)) * (1 - smooth((t - .84) / .16));
                        const stir = smooth(elapsed / 600) * (1 - smooth((elapsed - 820) / 1500));
                        drawAt(guardian, elapsed * .86, x, y, scale, opacity, stir);
                    } else {
                        const settle = (elapsed - DURATION) / SETTLE_MS;
                        drawAt(guardian, 0, NEST.x, NEST.y, NEST.scale, .72 * smooth(settle));
                        if (settle >= 1) {
                            scene.removeAttribute('data-dragon-flight');
                            schedule(16_000);
                            return;
                        }
                    }
                }
                frame = requestAnimationFrame(step);
            }
            frame = requestAnimationFrame(step);
        }

        function reset() {
            rest();
            schedule(720);
        }

        const theme = new MutationObserver(() => {
            if (dragon && scene.hasAttribute('data-dragon-ready') && !scene.hasAttribute('data-dragon-flight')) {
                drawAt(dragon, 0, NEST.x, NEST.y, NEST.scale, .72);
            }
        });
        theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        const resize = new ResizeObserver(align);
        resize.observe(view);
        reset();
        motion.addEventListener('change', reset);
        document.addEventListener('visibilitychange', reset);
        return () => {
            rest();
            resize.disconnect();
            theme.disconnect();
            motion.removeEventListener('change', reset);
            document.removeEventListener('visibilitychange', reset);
        };
    }, []);

    return <canvas className="ink-404-dragon-flight" ref={ref} width={SKY_WIDTH} height={SKY_HEIGHT} aria-hidden="true" />;
}
