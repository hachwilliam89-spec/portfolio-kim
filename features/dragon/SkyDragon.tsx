'use client';

import { announceFlight } from '@/lib/scene-events';
import { useEffect, useRef } from 'react';

import { body, type DragonBody } from './dragon-mesh';
import DRAGON from './dragon-spine';
import { useSumi } from '@/features/sumi/storage';

/**
 * Le dragon de Kim : un easter egg du ciel de l'accueil. Un clic sur le soleil (ou la lune) le réveille : il monte
 * sous l'astre, roulé en S, s'y déploie, puis s'allonge et file en ondulant en haut du ciel avant de se perdre
 * dans les nuages à gauche.
 * Les mouvements viennent des planches de Kim (scripts/dragon-vol.py) : 8 poses de déploiement, du S compact
 * au vol allongé, puis 12 poses de vol en boucle où une onde parcourt le corps de la tête vers la queue. De chaque
 * pose on garde la colonne vertébrale ; un seul dessin, la pose allongée, est plié en continu le long d'une colonne
 * qui passe d'une pose à l'autre sans à-coup (features/dragon/dragon-mesh.ts, WebGL). Aucun fondu : le corps garde sa
 * longueur, la tête reste rigide et mène, la queue suit.
 * Le dessin regarde à gauche et ne se retourne jamais (règle de Kim pour les dessins 2D) : il ne va que vers la
 * gauche. Pip le suit des yeux (ink:bird-flight). Masqué sur téléphone avec le reste du ciel ; rien en mouvement réduit.
 */

const STRIP = '/yokai/dragon-vol.webp';
const LENGTH = DRAGON.length;
const DURATION = 13500;
/** La brume qui se condense en dragon, puis celle où il se dissout. */
const APPEAR = 2000;
const VANISH = 1800;
/** Le point du corps qui suit la trajectoire (et autour duquel il s'incline) : un peu derrière la tête. */
const PIVOT = 0.3;

type Point = [number, number];
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const bezier = (a: Point, b: Point, c: Point, d: Point, t: number): Point => {
    const u = 1 - t;
    return [
        u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
        u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
    ];
};
/** Lent pendant le déploiement, puis il prend de la vitesse et file à vitesse égale. */
const RAMP = 0.3;
const travel = (t: number) => {
    const k = 1 / (2 * RAMP - RAMP * RAMP);
    return t < RAMP ? k * t * t : k * (RAMP * RAMP + 2 * RAMP * (t - RAMP));
};

async function loadStrip() {
    const image = new Image();
    image.src = STRIP;
    await image.decode();
    return image;
}

/** La perle gardée (sceau du Dragon céleste) : dans la serre avant, sous la colonne (repère du dessin). */
const CLAW_VERTEBRA = 21;
const CLAW_DEPTH = 36;

export default function SkyDragon() {
    const ref = useRef<HTMLCanvasElement>(null);
    const pearlRef = useRef<HTMLDivElement>(null);
    // Récompense du Dragon céleste (404) : il a récupéré son trésor et garde sa perle dorée dans la serre.
    const keepsPearl = useSumi().seals.dragon !== undefined;
    const keeps = useRef(keepsPearl);
    useEffect(() => { keeps.current = keepsPearl; }, [keepsPearl]);

    useEffect(() => {
        const canvas = ref.current;
        const landscape = canvas?.closest<HTMLElement>('.ink-landscape');
        const hero = canvas?.closest<HTMLElement>('.ink-hero');
        // Sans WebGL, pas de dragon : l'astre reste un simple astre.
        const gl = canvas?.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
        if (!canvas || !landscape || !hero || !gl) return;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let frame = 0;
        let flying = false;
        let hovering = false;
        let strip: Promise<HTMLImageElement> | null = null;
        let dragon: DragonBody | null = null;

        /** Le disque de l'astre visible (soleil le jour, lune la nuit), en coordonnées écran. */
        const disc = () => {
            const box = document.querySelector('[data-sky-disc]')?.getBoundingClientRect();
            if (!box || box.width === 0) return null;
            return { x: box.left + box.width / 2, y: box.top + box.height / 2, r: box.width / 2 * 1.1 };
        };
        const onDisc = (x: number, y: number) => {
            const sky = disc();
            return !!sky && Math.hypot(x - sky.x, y - sky.y) < sky.r;
        };
        const interactive = (target: EventTarget | null) =>
            target instanceof Element && !!target.closest('a, button, input, textarea, select, label, [role="button"], [data-pip-project]');

        const fly = async () => {
            const sky = disc();
            if (!sky) return;
            flying = true;
            strip ??= loadStrip();
            let art: HTMLImageElement;
            try {
                art = await strip;
            } catch {
                flying = false;
                strip = null;
                return;
            }
            dragon ??= body(gl, art);
            if (!dragon) {
                flying = false;
                return;
            }
            const draw = dragon.draw;
            const room = dragon.frame;
            const [r, g, b0] = (getComputedStyle(canvas).color.match(/[\d.]+/g) ?? ['0', '0', '0']).map(Number);
            const ink: [number, number, number] = [r / 255, g / 255, b0 / 255];

            const box = landscape.getBoundingClientRect();
            const W = box.width;
            const H = box.height;
            const sun: Point = [sky.x - box.left, sky.y - box.top];
            // Longueur du dragon allongé à l'écran.
            const length = clamp(W * 0.24, 220, 400);
            const k = length / LENGTH;
            const width = room.width * k;
            const height = room.height * k;
            const ratio = Math.min(2, window.devicePixelRatio || 1);
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            canvas.style.width = `${width.toFixed(0)}px`;
            canvas.style.height = `${height.toFixed(0)}px`;
            const pivot: Point = [(room.snout[0] + LENGTH * PIVOT) * k, room.snout[1] * k];
            canvas.style.transformOrigin = `${pivot[0].toFixed(1)}px ${pivot[1].toFixed(1)}px`;
            const FH = DRAGON.frame[1];

            // Une seule courbe douce : il monte de derrière les montagnes sous l'astre, s'y déploie bien en vue (jamais
            // coupé par le bord droit), puis file en haut du ciel et part à gauche.
            const edge = W - length * 0.45;
            const a: Point = [Math.min(sun[0] + length * 0.05, edge), sun[1] + H * 0.17];
            const b: Point = [Math.min(sun[0] - length * 0.3, edge - length * 0.35), sun[1] + H * 0.02];
            const c: Point = [W * 0.5, Math.max(FH * k, sun[1] - FH * k * 0.9)];
            const d: Point = [-length * 0.9, Math.max(FH * k * 0.8, sun[1] - FH * k * 1.1)];
            let began = -1;
            let tilt = 0;
            let last = bezier(a, b, c, d, 0);

            const step = (now: number) => {
                if (began < 0) began = now;
                const elapsed = now - began;
                const t = Math.min(1, elapsed / DURATION);
                const [x, y] = bezier(a, b, c, d, travel(t));
                const dx = x - last[0];
                const dy = y - last[1];
                last = [x, y];
                // La tête se lève un peu quand il monte : un corps si long ne pivote presque pas d'un bloc. Il ne se retourne jamais.
                if (Math.abs(dx) + Math.abs(dy) > 0.1) tilt += (clamp(Math.atan2(-dy, -dx) * 180 / Math.PI * 0.4, -6, 9) - tilt) * 0.04;

                // Il naît d'une brume d'encre (APPEAR) et s'y dissout en partant (VANISH) : pas de simple fondu.
                const reveal = smooth(clamp(elapsed / APPEAR, 0, 1));
                const vanish = smooth(clamp((elapsed - (DURATION - VANISH)) / VANISH, 0, 1));
                // Le cou se tend à la sortie du nuage. Les serres se desserrent à la fin de chaque ondulation.
                const rise = reveal * (1 - smooth(clamp((t - .13) / .16, 0, 1)));
                const grip = (1 - vanish) * (.44 * rise + .22 * (1 - Math.cos(elapsed / 510)));
                draw(elapsed, ink, reveal, vanish, .38 * rise, grip);
                canvas.style.opacity = '1';
                canvas.style.transform = `translate(${(x - pivot[0]).toFixed(1)}px, ${(y - pivot[1]).toFixed(1)}px) rotate(${tilt.toFixed(2)}deg)`;
                const pearl = pearlRef.current;
                if (pearl && keeps.current && dragon) {
                    const spine = dragon.spine;
                    const i = CLAW_VERTEBRA * 2;
                    const angle = Math.atan2(spine[i + 3] - spine[i + 1], spine[i + 2] - spine[i]);
                    const px = spine[i] - Math.sin(angle) * CLAW_DEPTH, py = spine[i + 1] + Math.cos(angle) * CLAW_DEPTH;
                    pearl.style.transformOrigin = canvas.style.transformOrigin;
                    pearl.style.transform = canvas.style.transform;
                    pearl.style.opacity = String(reveal * (1 - vanish));
                    (pearl.firstElementChild as HTMLElement).style.translate = `${((px - room.left) * k).toFixed(1)}px ${((py - room.top) * k).toFixed(1)}px`;
                }
                if (t >= 1) {
                    if (pearl) pearl.style.opacity = '0';
                    canvas.style.opacity = '0';
                    flying = false;
                    return;
                }
                frame = requestAnimationFrame(step);
            };
            announceFlight({ source: 'dragon', bird: canvas, duration: DURATION });
            frame = requestAnimationFrame(step);
        };

        const onClick = (event: MouseEvent) => {
            if (flying || motion.matches || interactive(event.target) || !onDisc(event.clientX, event.clientY)) return;
            void fly();
        };
        // Le curseur devient une main sur l'astre : on devine qu'il y a quelque chose à réveiller.
        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch') return;
            const over = !motion.matches && !flying && !interactive(event.target) && onDisc(event.clientX, event.clientY);
            if (over === hovering) return;
            hovering = over;
            hero.style.cursor = over ? 'pointer' : '';
        };
        window.addEventListener('click', onClick);
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('click', onClick);
            window.removeEventListener('pointermove', onMove);
            hero.style.cursor = '';
        };
    }, []);

    return (
        <>
            <canvas ref={ref} className="ink-dragon" aria-hidden="true" />
            <div ref={pearlRef} className="ink-dragon-pearl" aria-hidden="true"><span /></div>
        </>
    );
}
