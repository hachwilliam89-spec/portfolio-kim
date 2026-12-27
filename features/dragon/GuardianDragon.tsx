'use client';

import { useEffect, useRef } from 'react';
import { body, type DragonBody } from './dragon-mesh';
import { crest, face, wind } from './guardian-ink';
import { DIVE_EVENT, type DiveDetail } from '@/lib/scene-events';

const FLIGHT_QUERY = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)';
const SKY_TOP = 84;
const SKY_WIDTH = 1440;
const SKY_HEIGHT = 450;
const DURATION = 12_500;
const SETTLE_MS = 6400;
// La tête veille dans la trouée entre le titre et l'érable. Le corps passe derrière le toit.
const NEST = { x: 449, y: 348, scale: 1.06, bank: -.13 };
const smooth = (t: number) => {
    const n = Math.min(1, Math.max(0, t));
    return n * n * (3 - 2 * n);
};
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
        const leaves = wind(paint);
        let highPass = 205;
        // Repère du ciel mis à jour au redimensionnement, jamais à chaque mouvement de souris.
        let origin = 0;
        let unit = 1;
        let cursor: number | null = null;
        let gaze = 0;
        function follow(e: PointerEvent) {
            if (motion.matches && e.pointerType !== 'touch') cursor = e.clientX;
        }
        function release() { cursor = null; }
        let nestY = NEST.y;
        /** Dernière position de la tête dessinée (repère du ciel), pour le plongeon du Dragon céleste. */
        const last = { x: NEST.x, y: NEST.y, scale: NEST.scale };
        const surface = document.createElement('canvas');

        const motion = window.matchMedia(FLIGHT_QUERY);
        let timer = 0;
        let frame = 0;
        let generation = 0;
        let dragon: DragonBody | null = null;
        let breathing: Animation | undefined;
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
            origin = matrix.e;
            unit = matrix.a || 1;
            // Le cadrage rogne les côtés sur écran étroit : le museau remonte au-dessus du 404.
            // Sur écran panoramique, la crinière redescend sous la barre de navigation.
            const ratio = box.width / box.height;
            nestY = NEST.y - 115 * smooth((1.58 - ratio) / .24) + 35 * smooth((ratio - 1.8) / .2);
            highPass = Math.max(209, Math.min(308, (box.top + 76 - matrix.f) / matrix.d + 120));
            canvas.style.transform = `matrix(${matrix.a},0,0,${matrix.d},${matrix.e - box.left},${matrix.f - box.top + SKY_TOP * matrix.d})`;
        }

        function drawAt(body: DragonBody, ms: number) {
            const night = document.documentElement.classList.contains('dark');
            const { snout } = body.frame;
            const returning = ms >= DURATION;
            const t = Math.min(1, ms / DURATION);
            const land = smooth((ms - DURATION) / SETTLE_MS);
            const stir = smooth(ms / 610) * (1 - smooth((ms - 840) / 1600));
            const dive = smooth((t - .08) / .20);
            const climb = smooth((t - .22) / .21);
            const approach = smooth((t - .10) / .29);
            const recede = smooth((t - .46) / .52);
            // Il garde la tête dans la trouée pendant que le corps se déploie.
            // La remontée précède l'accélération pour dégager le texte de la partie.
            const x = returning ? NEST.x + (1540 - NEST.x) * (1 - land) : NEST.x - 1590 * t ** 3.7;
            const y = returning ? nestY - 60 * (1 - land)
                : nestY - 19 * stir + 37 * dive + (highPass - nestY - 37) * climb;
            const scale = returning ? .54 + (NEST.scale - .54) * land
                : NEST.scale + (1.84 - NEST.scale) * approach - 1.16 * recede;
            const pose = returning ? 3900 - 2600 * land : ms * .94;
            // Une fois lové, il reprend exactement la pose de repos, jusqu'au bout des moustaches.
            const breeze = returning ? (ms - DURATION) * (1 - land) : ms;
            const awake = returning ? 1 - .58 * smooth((land - .8) / .2) : .42 + .58 * smooth((ms - 120) / 270);
            const alpha = returning ? .52 + .38 * land : .90 + .10 * approach - .32 * recede;
            const bank = returning ? NEST.bank * land
                : NEST.bank * (1 - approach) + .11 * Math.sin(Math.PI * climb);
            const grip = returning ? 0 : (1 - recede) * (stir * .64 + approach * (.5 + .45 * Math.sin(ms / 460)));
            body.draw(pose, night ? NIGHT_INK : DAY_INK, 1, 0, stir, grip);

            last.x = x;
            last.y = y;
            last.scale = scale;
            paint.clearRect(0, 0, SKY_WIDTH, SKY_HEIGHT);
            paint.save();
            paint.translate(0, -SKY_TOP);
            paint.save();
            paint.translate(x, y);
            paint.rotate(bank);
            paint.scale(scale, scale);
            paint.globalAlpha = alpha;
            paint.fillStyle = night ? '#d4bfa3' : '#332b24';
            crest(paint, body.spine, breeze);
            paint.drawImage(surface, -snout[0], -snout[1]);
            const look = cursor === null ? 0 : Math.tanh(((cursor - origin) / unit - x - 28 * scale) / 230);
            gaze += .18 * (look - gaze);
            face(paint, body.spine, breeze, awake, night, gaze, ms);
            paint.restore();
            leaves(ms, night);
            paint.restore();
        }

        function schedule(delay: number) {
            if (motion.matches) timer = window.setTimeout(fly, delay);
        }

        function rest() {
            breathing?.cancel();
            generation++;
            window.clearTimeout(timer);
            cancelAnimationFrame(frame);
            scene.removeAttribute('data-dragon-flight');
            scene.removeAttribute('data-dragon-ready');
            scene.removeAttribute('data-dragon-wake');
            release();
        }

        async function fly() {
            // Le gardien est déjà sur le terrain. Inutile de le dessiner aussi derrière le jeu.
            if (document.querySelector('.dragon-game[open]')) {
                schedule(3000);
                return;
            }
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
                drawAt(guardian, 0);
                scene.setAttribute('data-dragon-ready', '');
                schedule(1450);
                return;
            }
            breathing?.cancel();
            scene.setAttribute('data-dragon-flight', '');
            let previous = performance.now();
            let elapsed = 0;
            let lastPaint = -Infinity;
            function step(now: number) {
                // Une suspension d'onglet ne doit pas téléporter le gardien.
                elapsed += Math.max(0, Math.min(80, now - previous));
                previous = now;
                if (now - lastPaint >= 1000 / 30 - 2) {
                    lastPaint = now;
                    drawAt(guardian, elapsed);
                    // Le souffle suit le vol réel, au déploiement puis quand le
                    // museau franchit la crête de droite. Le plongeon vers le jeu
                    // réutilise le dessin sans déclencher de troisième rafale.
                    const wake = elapsed < DURATION
                        ? elapsed < 4700
                        : last.x < 1420 && last.x > 470;
                    scene.toggleAttribute('data-dragon-wake', wake);
                    if (elapsed >= DURATION + SETTLE_MS) {
                        scene.removeAttribute('data-dragon-flight');
                        // Au repos le dessin reste en cache, sans rendu WebGL continu.
                        breathing = canvas.animate([
                            { translate: '0 0' }, { translate: '0 -3px', offset: .42 }, { translate: '0 0' },
                        ], { duration: 5333, iterations: 3, easing: 'ease-in-out' });
                        schedule(16_000);
                        return;
                    }
                }
                frame = requestAnimationFrame(step);
            }
            frame = requestAnimationFrame(step);
        }

        function reset() {
            rest();
            schedule(0);
        }

        function refreshRest() {
            if (dragon && scene.hasAttribute('data-dragon-ready') && !scene.hasAttribute('data-dragon-flight')) {
                drawAt(dragon, 0);
            }
        }
        // Le Dragon céleste : le gardien plonge vers l'écran, la gueule la première, et l'encre part de sa tête.
        let dive: Animation | undefined;
        function plunge(event: CustomEvent<DiveDetail>) {
            const detail = event.detail;
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !scene.hasAttribute('data-dragon-ready')) return;
            const box = scene.getBoundingClientRect();
            const k = rect.width / SKY_WIDTH;
            const hx = rect.left + last.x * k, hy = rect.top + (last.y - SKY_TOP) * (rect.height / SKY_HEIGHT);
            // L'encre jaillit de la gueule, là où la tête se trouve quand elle touche l'écran.
            detail.origin = motion.matches
                ? { x: hx + (window.innerWidth / 2 - hx) * .4, y: hy + (window.innerHeight * .55 - hy) * .4 }
                : { x: hx, y: hy };
            if (!motion.matches) return;
            rest();
            scene.setAttribute('data-dragon-ready', '');
            const from = canvas.style.transform;
            const x = hx - box.left, y = hy - box.top;
            const toward = `translate(${(window.innerWidth / 2 - hx) * .4}px, ${(window.innerHeight * .55 - hy) * .4}px)`;
            canvas.style.maskImage = 'none';
            dive?.cancel();
            const at = (k: number, turn = 0, shift = '') => `${shift} translate(${x}px, ${y}px) rotate(${turn}deg) scale(${k}) translate(${-x}px, ${-y}px) ${from}`;
            // Il se ramasse un instant (le museau recule), puis fond sur l'écran.
            dive = canvas.animate([
                { transform: at(1), opacity: .96 },
                { transform: at(.9, -4, 'translate(0, -14px)'), opacity: 1, offset: .28, easing: 'cubic-bezier(.6, 0, .9, .5)' },
                { transform: at(2.4, 2, toward), opacity: 1, offset: .62, easing: 'cubic-bezier(.4, 0, 1, 1)' },
                { transform: at(11, 10, `${toward} ${toward}`), opacity: 1 },
            ], { duration: 1050, fill: 'forwards' });
            if (!dragon) return;
            const guardian = dragon;
            const begin = performance.now();
            const writhe = (now: number) => {
                const t = now - begin;
                drawAt(guardian, Math.min(900, t * .8));
                if (t < 1150) frame = requestAnimationFrame(writhe);
            };
            frame = requestAnimationFrame(writhe);
            // Sous l'encre, le gardien reprend sa place : il sera là au retour.
            timer = window.setTimeout(() => {
                dive?.cancel();
                canvas.style.maskImage = '';
                cancelAnimationFrame(frame);
                drawAt(guardian, 0);
                schedule(16_000);
            }, 2600);
        }
        window.addEventListener(DIVE_EVENT, plunge);
        const theme = new MutationObserver(refreshRest);
        theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        const resize = new ResizeObserver(() => {
            align();
            refreshRest();
        });
        resize.observe(view);
        reset();
        motion.addEventListener('change', reset);
        window.addEventListener('pointermove', follow, { passive: true });
        document.addEventListener('pointerleave', release);
        return () => {
            rest();
            resize.disconnect();
            theme.disconnect();
            motion.removeEventListener('change', reset);
            window.removeEventListener('pointermove', follow);
            window.removeEventListener(DIVE_EVENT, plunge);
            dive?.cancel();
            document.removeEventListener('pointerleave', release);
        };
    }, []);

    return <canvas className="ink-404-dragon-flight" ref={ref} width={SKY_WIDTH} height={SKY_HEIGHT} aria-hidden="true" />;
}
