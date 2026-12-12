'use client';

import { useEffect, useRef } from 'react';

import DRAGON from './dragon-spine';

/**
 * Le dragon de Kim : un easter egg du ciel de l'accueil. Un clic sur le soleil (ou la lune) le réveille : il sort
 * de derrière les montagnes de droite, roulé en S, se déploie devant l'astre, puis s'allonge et file en ondulant
 * en haut du ciel avant de se perdre dans les nuages à gauche.
 * Les poses viennent des deux planches de Kim (scripts/dragon-vol.py) : 4 poses de déploiement, du S compact au vol
 * allongé, puis 6 poses de vol en boucle où une onde parcourt le corps de la tête vers la queue. Le museau est au
 * même point dans toutes les poses : la tête mène, le corps suit. Entre deux poses allongées, les deux dessins
 * sont pliés sur une ligne du dos intermédiaire avant d'être mêlés (pas de fondu flou) : l'onde coule en continu.
 * Le dessin regarde à gauche et ne se retourne jamais (règle de Kim pour les dessins 2D) : il ne va que vers la
 * gauche. Pip le suit des yeux (ink:bird-flight). Masqué sur téléphone avec le reste du ciel ; rien en mouvement réduit.
 */

const STRIP = '/yokai/dragon-vol.webp';
const [FW, FH] = DRAGON.frame;
const [AX, AY] = DRAGON.anchor;
const LENGTH = DRAGON.length;
const DEPLOY_POSES = DRAGON.deploy;
const LOOP_POSES = DRAGON.loop;
const SPINES = DRAGON.spines as readonly (readonly number[] | null)[];
const DURATION = 12500;
/** Le déploiement (S compact → vol allongé), le raccord vers la boucle, puis une onde complète du corps. */
const DEPLOY = 2600;
const BRIDGE = 450;
const PERIOD = 1700;
/** Marge au-dessus et au-dessous de la case : la queue peut dépasser un peu pendant un pli. */
const MARGIN = 24;
/** Largeur d'une tranche du dessin, en pixels de la bande. */
const SLICE = 3;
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
const RAMP = 0.26;
const travel = (t: number) => {
    const k = 1 / (2 * RAMP - RAMP * RAMP);
    return t < RAMP ? k * t * t : k * (RAMP * RAMP + 2 * RAMP * (t - RAMP));
};
/** Hauteur de la ligne du dos d'une pose allongée, à la colonne x de la case. */
const spineAt = (pose: number, x: number) => {
    const line = SPINES[pose]!;
    const at = clamp((x - AX) / LENGTH, 0, 1) * (line.length - 1);
    const index = Math.min(line.length - 2, Math.floor(at));
    return line[index] + (line[index + 1] - line[index]) * (at - index);
};

/** Les deux poses à mêler à cet instant, et de combien. */
function posesAt(elapsed: number): [number, number, number] {
    if (elapsed < DEPLOY) {
        const f = (elapsed / DEPLOY) * (DEPLOY_POSES - 1);
        const from = Math.min(DEPLOY_POSES - 2, Math.floor(f));
        // Chaque pose tient, puis cède vite la place à la suivante : un fondu court, sans double image qui traîne.
        return [from, from + 1, smooth(clamp((f - from - 0.55) / 0.45, 0, 1))];
    }
    if (elapsed < DEPLOY + BRIDGE) return [DEPLOY_POSES - 1, DEPLOY_POSES, smooth((elapsed - DEPLOY) / BRIDGE)];
    const f = (((elapsed - DEPLOY - BRIDGE) / PERIOD) * LOOP_POSES) % LOOP_POSES;
    const from = Math.floor(f);
    return [DEPLOY_POSES + from, DEPLOY_POSES + ((from + 1) % LOOP_POSES), f - from];
}

async function loadStrip() {
    const image = new Image();
    image.src = STRIP;
    await image.decode();
    return image;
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
        let strip: Promise<HTMLImageElement> | null = null;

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
            // L'échelle de la bande : la planche peut être servie plus petite que ce que décrit dragon-spine.ts.
            const unit = art.naturalWidth / (FW * (DEPLOY_POSES + LOOP_POSES));
            const ink = getComputedStyle(canvas).color;

            const box = landscape.getBoundingClientRect();
            const W = box.width;
            const H = box.height;
            const sun: Point = [sky.x - box.left, sky.y - box.top];
            // Longueur du dragon allongé à l'écran.
            const length = clamp(W * 0.24, 220, 400);
            const k = length / LENGTH;
            const width = FW * k;
            const height = (FH + MARGIN * 2) * k;
            const ratio = Math.min(2, window.devicePixelRatio || 1);
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            canvas.style.width = `${width.toFixed(0)}px`;
            canvas.style.height = `${height.toFixed(0)}px`;
            const pivot: Point = [(AX + LENGTH * PIVOT) * k, (AY + MARGIN) * k];
            canvas.style.transformOrigin = `${pivot[0].toFixed(1)}px ${pivot[1].toFixed(1)}px`;
            context.setTransform(ratio, 0, 0, ratio, 0, 0);

            // Une seule courbe douce : il monte de derrière les montagnes sous l'astre, s'y déploie bien en vue (jamais
            // coupé par le bord droit), puis file en haut du ciel et part à gauche.
            const room = W - length * 0.45;
            const a: Point = [Math.min(sun[0] + length * 0.05, room), sun[1] + H * 0.17];
            const b: Point = [Math.min(sun[0] - length * 0.3, room - length * 0.35), sun[1] + H * 0.02];
            const c: Point = [W * 0.5, Math.max(FH * k, sun[1] - FH * k * 0.9)];
            const d: Point = [-length * 0.9, Math.max(FH * k * 0.8, sun[1] - FH * k * 1.1)];
            let began = -1;
            let tilt = 0;
            let last = bezier(a, b, c, d, 0);

            // Les poses sont mêlées à la résolution de la bande, puis teintées et réduites d'un coup.
            const bent = document.createElement('canvas');
            bent.width = FW;
            bent.height = FH + MARGIN * 2;
            const bend = bent.getContext('2d')!;
            const draw = (pose: number, alpha: number, other: number) => {
                if (alpha <= 0.002) return;
                bend.globalAlpha = alpha;
                const source = pose * FW * unit;
                // Deux poses allongées : chacune est pliée sur la ligne du dos intermédiaire (la tête reste rigide).
                if (!SPINES[pose] || !SPINES[other]) {
                    bend.drawImage(art, source, 0, FW * unit, FH * unit, 0, MARGIN, FW, FH);
                    return;
                }
                const t = pose === other ? 0 : alpha;
                for (let sx = 0; sx < FW; sx += SLICE) {
                    const here = spineAt(pose, sx);
                    const target = here + (spineAt(other, sx) - here) * (1 - t);
                    const rigid = smooth(clamp((sx - AX) / (LENGTH * 0.18), 0, 1));
                    const sw = Math.min(SLICE, FW - sx);
                    bend.drawImage(art, source + sx * unit, 0, sw * unit, FH * unit, sx, MARGIN + (target - here) * rigid, sw, FH);
                }
            };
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

                // Les deux poses s'additionnent (« lighter ») : là où elles se recouvrent, l'encre ne double pas.
                const [from, to, mix] = posesAt(elapsed);
                bend.globalCompositeOperation = 'source-over';
                bend.globalAlpha = 1;
                bend.clearRect(0, 0, bent.width, bent.height);
                bend.globalCompositeOperation = 'lighter';
                draw(from, 1 - mix, to);
                draw(to, mix, from);
                // Encre du thème : le dessin sert de masque, la couleur vient de la feuille de style.
                bend.globalCompositeOperation = 'source-in';
                bend.globalAlpha = 1;
                bend.fillStyle = ink;
                bend.fillRect(0, 0, bent.width, bent.height);
                context.clearRect(0, 0, width, height);
                context.drawImage(bent, 0, 0, width, height);

                const fade = smooth(clamp(t / 0.08, 0, 1)) * (1 - smooth(clamp((t - 0.88) / 0.12, 0, 1)));
                canvas.style.opacity = fade.toFixed(3);
                canvas.style.transform = `translate(${(x - pivot[0]).toFixed(1)}px, ${(y - pivot[1]).toFixed(1)}px) rotate(${tilt.toFixed(2)}deg)`;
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
