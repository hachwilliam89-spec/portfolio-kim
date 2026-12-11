'use client';

import { useEffect, useRef, type CSSProperties } from 'react';

/**
 * Le dragon de Kim (planche « dragon abstrait » de Kim, détourée par scripts/tanuki-dragon-kim.py) : un easter egg
 * du ciel de l'accueil. Un clic sur le soleil (ou la lune) le réveille : il sort de derrière les montagnes de
 * droite, monte devant l'astre en ondulant, traverse le haut du ciel et se perd dans les nuages à gauche.
 * Le dessin regarde à gauche et ne se retourne jamais (règle de Kim pour les dessins 2D) : il ne va que vers la
 * gauche. Ses six poses se relaient en fondu pour faire onduler le corps. Pip le suit des yeux (ink:bird-flight).
 * Masqué sur téléphone avec le reste du ciel ; rien en mouvement réduit.
 */

const FRAME = [460, 360] as const;
/** Poses tête levée (la montée), poses allongées (la traversée). */
const RISE = [1, 4];
const CRUISE = [2, 5, 3, 5];
const DURATION = 9500;
const POSE_TIME = 620;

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

export default function SkyDragon() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const dragon = ref.current;
        const landscape = dragon?.closest<HTMLElement>('.ink-landscape');
        const hero = dragon?.closest<HTMLElement>('.ink-hero');
        if (!dragon || !landscape || !hero) return;
        const poses = [...dragon.querySelectorAll<HTMLElement>('.ink-dragon-pose')];
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let frame = 0;
        let flying = false;
        let hovering = false;

        /** Le disque de l'astre visible (soleil le jour, lune la nuit), en coordonnées écran. */
        const disc = () => {
            const node = document.querySelector('[data-sky-disc]');
            const box = node?.getBoundingClientRect();
            if (!box || box.width === 0) return null;
            return { x: box.left + box.width / 2, y: box.top + box.height / 2, r: box.width / 2 * 1.1 };
        };
        const onDisc = (x: number, y: number) => {
            const sky = disc();
            return !!sky && Math.hypot(x - sky.x, y - sky.y) < sky.r;
        };
        const interactive = (target: EventTarget | null) =>
            target instanceof Element && !!target.closest('a, button, input, textarea, select, label, [role="button"], [data-pip-project]');

        const show = (from: number, to: number, mix: number) => {
            poses.forEach((pose, index) => {
                pose.style.opacity = index === from ? '1' : index === to ? mix.toFixed(3) : '0';
            });
        };

        const fly = () => {
            const sky = disc();
            if (!sky) return;
            flying = true;
            const box = landscape.getBoundingClientRect();
            const W = box.width;
            const H = box.height;
            const sun: Point = [sky.x - box.left, sky.y - box.top];
            const width = clamp(W * 0.24, 230, 420);
            const height = width * FRAME[1] / FRAME[0];
            dragon.style.width = `${width.toFixed(0)}px`;
            dragon.style.height = `${height.toFixed(0)}px`;
            // Derrière les montagnes de droite, puis devant l'astre, puis le haut du ciel, puis les nuages à gauche.
            const a: Point = [Math.min(W - width * 0.2, sun[0] + width * 0.6), sun[1] + H * 0.42];
            const b: Point = [sun[0] + width * 0.5, sun[1] - height * 0.4];
            const c: Point = [W * 0.5, Math.max(height * 0.2, sun[1] - height * 1.1)];
            const d: Point = [-width * 0.9, sun[1] - height * 0.3];
            let began = -1;
            let last = a;
            let tilt = 0;
            const step = (now: number) => {
                if (began < 0) began = now;
                const elapsed = now - began;
                const t = Math.min(1, elapsed / DURATION);
                // Il prend son élan en montant, puis file à vitesse régulière.
                const progress = 0.35 * t + 0.65 * smooth(t);
                const [x, along] = bezier(a, b, c, d, progress);
                // Le corps nage : une ondulation lente, perpendiculaire à sa course.
                const y = along + Math.sin(elapsed / 900) * height * 0.08;
                const dx = x - last[0];
                const dy = y - last[1];
                last = [x, y];
                // Incliné dans le sens de la course (vers la gauche), sans jamais se retourner.
                if (Math.abs(dx) + Math.abs(dy) > 0.2) tilt += (clamp(Math.atan2(-dy, -dx) * 180 / Math.PI, -32, 26) - tilt) * 0.06;
                const pool = t < 0.28 ? RISE : CRUISE;
                const beat = elapsed / POSE_TIME;
                const k = Math.floor(beat);
                const mix = beat - k;
                show(pool[k % pool.length], pool[(k + 1) % pool.length], mix > 0.45 ? smooth((mix - 0.45) / 0.55) : 0);
                const fade = smooth(clamp(t / 0.12, 0, 1)) * (1 - smooth(clamp((t - 0.84) / 0.16, 0, 1)));
                dragon.style.opacity = fade.toFixed(3);
                dragon.style.transform = `translate(${(x - width / 2).toFixed(1)}px, ${(y - height / 2).toFixed(1)}px) rotate(${(-tilt).toFixed(2)}deg)`;
                if (t >= 1) {
                    dragon.style.opacity = '0';
                    flying = false;
                    return;
                }
                frame = requestAnimationFrame(step);
            };
            window.dispatchEvent(new CustomEvent('ink:bird-flight', { detail: { bird: dragon, duration: DURATION } }));
            frame = requestAnimationFrame(step);
        };

        const onClick = (event: MouseEvent) => {
            if (flying || motion.matches || interactive(event.target) || !onDisc(event.clientX, event.clientY)) return;
            fly();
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
        <div ref={ref} className="ink-dragon" aria-hidden="true">
            {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="ink-dragon-pose" style={{ '--pose': `${index * 20}%` } as CSSProperties} />
            ))}
        </div>
    );
}
