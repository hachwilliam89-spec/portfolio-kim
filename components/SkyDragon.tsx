'use client';

import { useEffect, useRef } from 'react';

/**
 * Le dragon de Kim (planche « dragon abstrait » de Kim, détourée par scripts/tanuki-dragon-kim.py) : un easter egg
 * du ciel de l'accueil. Un clic sur le soleil (ou la lune) le réveille : il sort de derrière les montagnes de
 * droite, glisse devant l'astre et file en haut du ciel avant de se perdre dans les nuages à gauche.
 * Une seule pose, la plus allongée, nage : une onde parcourt le corps de la tête vers la queue (le dessin est
 * découpé en fines tranches verticales, chacune décalée selon l'onde), la tête bouge peu, la queue ondule le plus.
 * Le dessin regarde à gauche et ne se retourne jamais (règle de Kim pour les dessins 2D) : il ne va que vers la
 * gauche. Pip le suit des yeux (ink:bird-flight). Masqué sur téléphone avec le reste du ciel ; rien en mouvement réduit.
 */

const STRIP = '/yokai/dragon.webp';
const FRAME = [460, 360] as const;
const POSES = 6;
/** La pose la plus allongée de la planche : tête à gauche, corps à l'horizontale. */
const POSE = 5;
const DURATION = 11000;
/** Onde du corps : longueur (en largeurs de dragon), période (ms), amplitude (en hauteurs de dragon). */
const WAVELENGTH = 0.85;
const PERIOD = 1500;
const AMPLITUDE = 0.11;
/** Largeur d'une tranche du dessin, en pixels de la planche. */
const SLICE = 3;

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

/** La pose, recadrée au plus près de l'encre. */
async function loadPose() {
    const image = new Image();
    image.src = STRIP;
    await image.decode();
    const scale = image.naturalWidth / (FRAME[0] * POSES);
    const sw = FRAME[0] * scale;
    const sh = FRAME[1] * scale;
    const cut = document.createElement('canvas');
    cut.width = Math.round(sw);
    cut.height = Math.round(sh);
    const context = cut.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(image, POSE * sw, 0, sw, sh, 0, 0, sw, sh);
    const { data } = context.getImageData(0, 0, cut.width, cut.height);
    let left = cut.width, right = 0, top = cut.height, bottom = 0;
    for (let y = 0; y < cut.height; y++) {
        for (let x = 0; x < cut.width; x++) {
            if (data[(y * cut.width + x) * 4 + 3] > 24) {
                left = Math.min(left, x);
                right = Math.max(right, x);
                top = Math.min(top, y);
                bottom = Math.max(bottom, y);
            }
        }
    }
    const pose = document.createElement('canvas');
    pose.width = right - left + 1;
    pose.height = bottom - top + 1;
    pose.getContext('2d')!.drawImage(cut, left, top, pose.width, pose.height, 0, 0, pose.width, pose.height);
    return pose;
}

export default function SkyDragon() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const landscape = canvas?.closest<HTMLElement>('.ink-landscape');
        const hero = canvas?.closest<HTMLElement>('.ink-hero');
        const context = canvas?.getContext('2d');
        if (!canvas || !landscape || !hero || !context) return;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let frame = 0;
        let flying = false;
        let hovering = false;
        let pose: Promise<HTMLCanvasElement> | null = null;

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
            pose ??= loadPose();
            let art: HTMLCanvasElement;
            try {
                art = await pose;
            } catch {
                flying = false;
                pose = null;
                return;
            }
            // Encre du thème : le dessin sert de masque, la couleur vient de la feuille de style.
            const tinted = document.createElement('canvas');
            tinted.width = art.width;
            tinted.height = art.height;
            const tint = tinted.getContext('2d')!;
            tint.drawImage(art, 0, 0);
            tint.globalCompositeOperation = 'source-in';
            tint.fillStyle = getComputedStyle(canvas).color;
            tint.fillRect(0, 0, art.width, art.height);

            const box = landscape.getBoundingClientRect();
            const W = box.width;
            const H = box.height;
            const sun: Point = [sky.x - box.left, sky.y - box.top];
            const width = clamp(W * 0.17, 170, 300);
            const height = width * art.height / art.width;
            const swing = height * AMPLITUDE;
            const ratio = Math.min(2, window.devicePixelRatio || 1);
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round((height + swing * 2) * ratio);
            canvas.style.width = `${width.toFixed(0)}px`;
            canvas.style.height = `${(height + swing * 2).toFixed(0)}px`;
            context.setTransform(ratio, 0, 0, ratio, 0, 0);

            // Une seule courbe douce : de derrière les montagnes de droite, devant l'astre, le haut du ciel, puis à gauche.
            const a: Point = [Math.min(W + width * 0.2, sun[0] + width * 1.1), sun[1] + H * 0.36];
            const b: Point = [sun[0] + width * 0.2, sun[1] - height * 0.2];
            const c: Point = [W * 0.55, Math.max(height, sun[1] - height * 1.3)];
            const d: Point = [-width * 1.2, Math.max(height * 0.8, sun[1] - height * 1.6)];
            let began = -1;
            let tilt = 0;
            let last = bezier(a, b, c, d, 0);
            const slices = Math.ceil(art.width / SLICE);
            const lift = art.height * AMPLITUDE;
            const bent = document.createElement('canvas');
            bent.width = art.width;
            bent.height = Math.ceil(art.height + lift * 2);
            const bend = bent.getContext('2d')!;
            const step = (now: number) => {
                if (began < 0) began = now;
                const elapsed = now - began;
                const t = Math.min(1, elapsed / DURATION);
                // Un léger élan au départ, puis une vitesse presque égale.
                const [x, y] = bezier(a, b, c, d, 0.8 * t + 0.2 * smooth(t));
                const dx = x - last[0];
                const dy = y - last[1];
                last = [x, y];
                // La tête se lève quand il monte, s'abaisse quand il descend ; il ne se retourne jamais.
                if (Math.abs(dx) + Math.abs(dy) > 0.1) tilt += (clamp(Math.atan2(-dy, -dx) * 180 / Math.PI, -18, 24) - tilt) * 0.04;

                // L'onde va de la tête (à gauche) vers la queue : la tête bouge à peine, la queue ondule le plus.
                // Les tranches sont posées à la résolution du dessin, bord à bord, puis l'ensemble est réduit d'un coup :
                // aucune couture entre deux tranches.
                const phase = elapsed / PERIOD * Math.PI * 2;
                bend.clearRect(0, 0, bent.width, bent.height);
                for (let index = 0; index < slices; index++) {
                    const sx = index * SLICE;
                    const along = sx / art.width;
                    const reach = 0.25 + 0.75 * Math.pow(along, 0.8);
                    const offset = Math.sin(along / WAVELENGTH * Math.PI * 2 - phase) * lift * reach;
                    const sw = Math.min(SLICE, art.width - sx);
                    bend.drawImage(tinted, sx, 0, sw, art.height, sx, lift + offset, sw, art.height);
                }
                context.clearRect(0, 0, width, height + swing * 2);
                context.drawImage(bent, 0, 0, width, height + swing * 2);

                const fade = smooth(clamp(t / 0.1, 0, 1)) * (1 - smooth(clamp((t - 0.86) / 0.14, 0, 1)));
                canvas.style.opacity = fade.toFixed(3);
                canvas.style.transform = `translate(${(x - width / 2).toFixed(1)}px, ${(y - height / 2 - swing).toFixed(1)}px) rotate(${tilt.toFixed(2)}deg)`;
                if (t >= 1) {
                    canvas.style.opacity = '0';
                    flying = false;
                    return;
                }
                frame = requestAnimationFrame(step);
            };
            window.dispatchEvent(new CustomEvent('ink:bird-flight', { detail: { bird: canvas, duration: DURATION } }));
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

    return <canvas ref={ref} className="ink-dragon" aria-hidden="true" />;
}
