'use client';

import { announceFlight } from '@/lib/scene-events';
import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import type { Point } from '@/lib/ink/ink-brush';
import { useLanguage } from '@/lib/i18n';
import { decorStill } from '@/lib/decor-motion';

/**
 * Un papillon à l'encre qui vit autour de la branche de cerisier d'« À propos » : ailes au lavis gris (bord
 * qui a bu le papier, plus soutenu vers l'extérieur, deux touches d'encre près de la pointe), corps et
 * antennes au pinceau fin. Il est vu de profil, ailes dressées, comme dans les lavis de fleurs et d'insectes.
 *
 * Sur ordinateur, il voltige près de la branche, se pose sur une fleur, ouvre et ferme lentement les ailes,
 * puis repart. Au clic sur une fleur, il dessine une boucle et vient y poser ses pattes. Sur téléphone
 * et avec « réduire les animations », il reste posé sur une fleur, immobile (lib/decor-motion.ts : sur
 * téléphone, seuls Pip et la grue bougent).
 *
 * Chaque aile est un <svg> à part, et ce sont ces <svg> racines qu'on transforme : les filtres du lavis sont
 * peints une fois et jamais recalculés pendant le vol (voir la règle perf de PR 25).
 */

/** Repère du dessin : 100 × 90. Les pattes, posées sur la fleur, sont en FOOT ; la charnière des ailes en HINGE. */
const VIEW = '0 0 100 90';
const FOOT: Point = [38, 70];
const HINGE: Point = [46, 62];

const between = (low: number, high: number) => low + Math.random() * (high - low);
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

type Wing = { d: string; tone: 'far' | 'near'; veins: string; spots?: string };

/** Ailes dans l'ordre de peinture : celles du fond d'abord, plus pâles, puis celles de devant. */
const FAR_HIND: Wing = { tone: 'far', veins: 'M53 62Q64 56 74 55M57 61L72 61', d: 'M50 62C56 54 68 50 76 54C80 58 72 64 60 66C55 66 51 64 50 62Z' };
const FAR_FORE: Wing = { tone: 'far',
    veins: 'M43 58Q35 32 43 7M40 30L34 16M40 37Q50 29 55 15M48 30L54 26', d: 'M40 60C30 46 28 22 38 8C44 1 54 3 56 12C58 26 52 44 46 58C44 61 42 62 40 60Z',
    spots: 'M41 9c1.8-1.6 4.2-1.4 4.8.2-1 1.2-3.2 1.5-4.8-.2Z' };
const NEAR_HIND: Wing = { tone: 'near',
    veins: 'M56 64Q72 62 94 69M56 65Q76 73 83 84M71 69L90 81M72 64Q78 62 83 58',
    spots: 'M84 76Q87 72 90 75Q88 79 84 76M78 77Q80 75 82 78Q80 80 78 77', d: 'M54 64C62 58 80 54 92 62C100 70 94 84 82 85C70 86 60 76 55 68C54 66 54 65 54 64Z' };
const NEAR_FORE: Wing = { tone: 'near',
    veins: 'M46 61Q48 28 66 6M52 39Q68 39 83 13M55 38Q60 28 61 24L75 6M62 35Q73 35 88 25M48 55Q71 48 85 35M61 49L72 37M54 26L54 15', d: 'M42 61C40 40 50 14 64 5C74-1 90 8 90 22C90 36 76 48 64 57C60 60 56 63 52 64C47 65 43 64 42 61Z',
    spots: 'M66 8.5c2.6-2.3 6-1.9 6.6.5-1.4 1.8-4.7 2.1-6.6-.5ZM77.5 11.5c1.6-1.4 3.8-1.2 4.2.3-.9 1.1-3 1.3-4.2-.3Z' };

function WingSvg({ wing, id, className }: { wing: Wing; id: string; className: string }) {
    return (
        <svg viewBox={VIEW} className={`ink-butterfly-part ${className}`} aria-hidden="true" focusable="false">
            <defs>
                {/* Lavis : pâle vers le corps, l'eau a poussé le pigment vers le bord de l'aile. */}
                <radialGradient id={`${id}-wash`} cx={HINGE[0]} cy={HINGE[1]} r="56" gradientUnits="userSpaceOnUse">
                    <stop offset="0" className="ink-butterfly-stop" stopOpacity=".04" />
                    <stop offset=".5" className="ink-butterfly-stop" stopOpacity=".12" />
                    <stop offset=".81" className="ink-butterfly-blush" stopOpacity={wing.tone === 'near' ? '.45' : '.23'} />
                    <stop offset="1" className="ink-butterfly-stop" stopOpacity={wing.tone === 'near' ? '.66' : '.39'} />
                </radialGradient>
                <filter id={`${id}-wet`} x="-15%" y="-15%" width="130%" height="130%">
                    <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed={wing.tone === 'near' ? 3 : 9} result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="3.4" result="moved" />
                    <feGaussianBlur in="moved" stdDeviation=".7" />
                </filter>
                <filter id={`${id}-dry`} x="-15%" y="-15%" width="130%" height="130%">
                    <feTurbulence type="fractalNoise" baseFrequency=".3" numOctaves="1" seed="5" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.6" />
                </filter>
            </defs>
            <clipPath id={`${id}-clip`}><path d={wing.d} /></clipPath>
            <g filter={`url(#${id}-wet)`}>
                <path d={wing.d} fill={`url(#${id}-wash)`} />
                {/* Bord : l'eau a poussé le pigment vers la lisière, qui fonce en mourant vers l'intérieur. */}
                <path d={wing.d} fill="none" clipPath={`url(#${id}-clip)`} className="ink-butterfly-pool"
                    strokeWidth={wing.tone === 'near' ? 9 : 7} />
                {/* Liseré : là où l'eau a séché, un trait plus foncé, interrompu. */}
                <path d={wing.d} fill="none" className="ink-butterfly-rim" strokeWidth={wing.tone === 'near' ? 1.1 : .8}
                    strokeDasharray="30 8 16 12 44 6" strokeLinecap="round" />
            </g>
            {/* Nervures et petites ocelles laissées en réserve dans le lavis. */}
            <path d={wing.veins} stroke="currentColor" fill="none" strokeLinecap="round" strokeWidth=".78"
                opacity={wing.tone === 'near' ? .5 : .31} clipPath={`url(#${id}-clip)`} />
            {wing.spots && <path d={wing.spots} className="ink-butterfly-spots" filter={`url(#${id}-dry)`} />}
        </svg>
    );
}

/** Corps, tête, antennes à massue et pattes : quelques gestes de pinceau fin. */
const LEG_POSES = {
    perched: 'M33.5 65.4L31 69.6M36.5 65.8L37.6 70.4M39.4 65.4L42.4 69.6',
    tucked: 'M33.5 65.4l2.2 1.8 2.8-.6M36.5 65.8l3.6 2 3.2-.5M39.4 65.4l4 2.6 2.7-.5',
    reaching: 'M33.5 65.4l-3.1 2.3-1.6 4.9M36.5 65.8l-.4 3.4 1.6 4.5M39.4 65.4l2.9 3.2.7 4.5',
} as const;

function BodySvg() {
    return (
        <svg viewBox={VIEW} className="ink-butterfly-part ink-butterfly-body" aria-hidden="true" focusable="false">
            <defs>
                <filter id="bf-body-dry" x="-20%" y="-20%" width="140%" height="140%">
                    <feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="1" seed="2" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.4" />
                </filter>
            </defs>
            <g filter="url(#bf-body-dry)" className="ink-butterfly-ink">
                {/* Abdomen effilé, anneaux marqués par de petites interruptions du trait. */}
                <path d="M38 61.5C44 60.5 52 62 60 66.5C62 67.6 62 69 60.4 68.8C53 67.6 45 66.4 38.6 65.2C36.6 64.6 36.4 62 38 61.5Z" />
                <path d="M46 62.2l.9 3.4M51 63.2l.8 3.3M55.5 64.6l.6 2.8" stroke="var(--color-washi)" strokeWidth=".7" strokeLinecap="round" opacity=".55" />
                {/* Thorax et tête. */}
                <ellipse cx="35.5" cy="62.6" rx="4.6" ry="3.6" />
                <circle cx="29.6" cy="60.4" r="2.9" />
                {/* Pattes, accrochées sous le thorax. */}
                <path data-butterfly-legs d={LEG_POSES.perched} fill="none" stroke="currentColor" strokeWidth=".6" strokeLinecap="round" />
            </g>
            {/* Les antennes mobiles restent hors du filtre du corps. */}
            <g className="ink-butterfly-ink" strokeLinecap="round">
                <g data-antenna>
                    <path d="M29 58C24 49 17 41 8 36" fill="none" stroke="currentColor" strokeWidth=".8" />
                    <ellipse cx="7.6" cy="35.7" rx="1.8" ry="1.05" transform="rotate(32 7.6 35.7)" />
                </g>
                <g data-antenna>
                    <path d="M30.5 57.6C28 47 23 38 16 31" fill="none" stroke="currentColor" strokeWidth=".75" />
                    <ellipse cx="15.6" cy="30.6" rx="1.7" ry="1" transform="rotate(48 15.6 30.6)" />
                </g>
            </g>
        </svg>
    );
}

type Mode = 'perched' | 'flying' | 'landing';

export function SakuraButterfly({ svgRef, spots, view }: { svgRef: RefObject<SVGSVGElement | null>; spots: Point[]; view: [number, number, number, number] }) {
    const ref = useRef<HTMLDivElement>(null);
    const { lang } = useLanguage();

    useEffect(() => {
        const el = ref.current;
        const svg = svgRef.current;
        const host = el?.offsetParent as HTMLElement | null;
        if (!el || !svg || !host || spots.length === 0) return;
        const motion = decorStill();
        const button = el.querySelector<HTMLButtonElement>('.ink-animal-hit')!;
        const parts = {
            nearFore: el.querySelector<SVGSVGElement>('.ink-butterfly-near-fore')!,
            nearHind: el.querySelector<SVGSVGElement>('.ink-butterfly-near-hind')!,
            farFore: el.querySelector<SVGSVGElement>('.ink-butterfly-far-fore')!,
            farHind: el.querySelector<SVGSVGElement>('.ink-butterfly-far-hind')!,
        };
        const [left, right] = el.querySelectorAll<SVGGElement>('[data-antenna]');
        let sweep = 0;
        // Descente vive puis retour plus doux, avec un léger retard des ailes postérieures.
        const stroke = (angle: number) => (1 - Math.cos(angle + .18 * (1 - Math.cos(angle)))) / 2;
        const legs = el.querySelector<SVGPathElement>('[data-butterfly-legs]')!;
        let legPose: keyof typeof LEG_POSES = 'perched';
        const setLegs = (pose: keyof typeof LEG_POSES) => {
            if (pose === legPose) return;
            legPose = pose;
            legs.setAttribute('d', LEG_POSES[pose]);
        };
        const mirror = svg.classList.contains('ink-mirror');
        const flowers = spots;
        const navbar = document.querySelector<HTMLElement>('.ink-navbar');

        /** Une fleur du dessin, dans le repère de la section (en tenant compte du relief au défilement). */
        const flowerAt = (index: number): Point => {
            const box = svg.getBoundingClientRect();
            const base = host.getBoundingClientRect();
            const scale = box.width / view[2];
            const style = getComputedStyle(svg);
            const p = parseFloat(style.getPropertyValue('--br-p')) || 0;
            const bx = parseFloat(style.getPropertyValue('--br-x')) || 0;
            const by = parseFloat(style.getPropertyValue('--br-y')) || 0;
            // Plan des fleurs : --depth 1 (voir .ink-relief dans ink-landscape.css).
            const dx = -5 * bx, dy = by * 2.5 + p * 16;
            const [x, y] = flowers[index];
            const sx = mirror ? box.right - (x + dx - view[0]) * scale : box.left + (x + dx - view[0]) * scale;
            const sy = box.top + (y + dy - view[1]) * scale;
            return [sx - base.left, sy - base.top];
        };

        let size = 0;
        const measure = () => { size = el.offsetWidth || 56; };
        measure();

        /** Ailes : 0 = dressées et serrées au-dessus du dos (au repos), 1 = rabattues en bas du battement. */
        let hindBeat = 0;
        const setWings = (beat: number, dt = 0) => {
            // Les ailes arrière suivent avec un léger retard, indépendant de la cadence de l'écran.
            hindBeat += (beat - hindBeat) * (dt ? 1 - Math.exp(-dt * 42) : 1);
            const near = Math.cos(beat * Math.PI * 0.64);
            const far = 1 - beat * 0.78;
            const hind = Math.cos(hindBeat * Math.PI * 0.64);
            parts.nearFore.style.transform = `scaleY(${near.toFixed(3)}) rotate(${(beat * 12 - 3).toFixed(2)}deg)`;
            parts.nearHind.style.transform = `scaleY(${(hind * 0.92 + 0.08).toFixed(3)}) rotate(${(-hindBeat * 10).toFixed(2)}deg)`;
            parts.farFore.style.transform = `scaleY(${far.toFixed(3)})`;
            parts.farHind.style.transform = `scaleY(${(1 - hindBeat * 0.78).toFixed(3)})`;
        };

        const state = {
            mode: 'perched' as Mode, x: 0, y: 0, vx: 0, vy: 0, flower: 0, target: [0, 0] as Point,
            facing: 1, turn: 1, beat: 0, phase: 0, until: 0, glideUntil: 0, nextGlide: 0, tilt: 0,
        };
        const place = () => {
            const u = size / 100;
            // Le papillon tourne autour de ses pattes ; facing -1 = il regarde vers la droite (demi-tour en
            // profondeur : la largeur passe par 0, jamais un retournement sec).
            el.style.transform = `translate3d(${(state.x - FOOT[0] * u).toFixed(1)}px, ${(state.y - FOOT[1] * u).toFixed(1)}px, 0) rotate(${state.tilt.toFixed(2)}deg) scaleX(${state.turn.toFixed(3)})`;
        };

        /** Choisit une fleur visible dans la section (sur téléphone, la branche dépasse du bord). */
        const visibleFlower = () => {
            const width = host.clientWidth;
            const order = flowers.map((_, i) => i).sort(() => Math.random() - 0.5);
            return order.find(i => { const [x] = flowerAt(i); return x > size * 0.6 && x < width - size * 0.4; }) ?? -1;
        };
        const perchOn = (index: number) => {
            const [x, y] = flowerAt(index);
            Object.assign(state, { mode: 'perched', flower: index, x, y, vx: 0, vy: 0, tilt: -8 });
        };

        // Posé, immobile : téléphone et « réduire les animations ».
        const settle = () => {
            measure();
            const index = visibleFlower();
            el.style.visibility = index < 0 ? 'hidden' : '';
            if (index < 0) return;
            perchOn(index);
            sweep = 0;
            left.removeAttribute('transform');
            right.removeAttribute('transform');
            setWings(0.12);
            setLegs('perched');
            place();
        };

        let frame = 0;
        let last = 0;
        let visible = false;
        let pointer: Point | null = null;

        /** Zone de vol : autour de la branche, sans descendre sur le texte. */
        const airBox = () => {
            const box = svg.getBoundingClientRect();
            const base = host.getBoundingClientRect();
            const left = Math.max(size, box.left - base.left - box.width * 0.25);
            const right = Math.min(host.clientWidth - size * 0.5, box.right - base.left);
            const bottom = box.bottom - base.top - box.height * .05;
            // Le lien « À propos » cadre le rameau juste sous la barre fixe.
            const ceiling = (navbar?.offsetHeight ?? 0) - base.top + size * .72;
            const top = Math.min(bottom, Math.max(ceiling, size, box.top - base.top + box.height * .05));
            return { left, right, top, bottom };
        };
        const wander = () => {
            const a = airBox();
            state.target = [between(a.left, a.right), between(a.top, a.bottom)];
        };
        let restingUntil = 0;
        const takeOff = (away?: Point) => {
            if (state.mode !== 'perched' || performance.now() < restingUntil) return;
            state.mode = 'flying';
            state.until = performance.now() + between(5000, 11000);
            state.vy = -between(60, 110);
            state.vx = away ? Math.sign(state.x - away[0] || 1) * between(70, 120) : between(-60, 60);
            wander();
            if (away) {
                const a = airBox();
                state.target = [clamp(state.x + Math.sign(state.vx) * size * 3, a.left, a.right), Math.max(a.top, state.y - size * 2)];
            }
        };

        // Au clic, une boucle dans l'espace libre du rameau. Le point d'arrivée
        // suit la fleur même si le visiteur fait défiler la page pendant le vol.
        let loop: { start: number; x: number; y: number; radius: number; flower: number } | null = null;
        const startLoop = (flower = visibleFlower()) => {
            if (!visible || motion.matches || loop || flower < 0) return;
            const a = airBox();
            const radius = Math.max(0, Math.min(size * .83, (a.right - a.left) / 3, (a.bottom - a.top) / 2));
            const below = (state.y + flowerAt(flower)[1]) / 2 < (a.top + a.bottom) / 2;
            announceFlight({ source: 'butterfly', bird: el, duration: 1660, quiet: true });
            loop = { start: performance.now(), x: state.x, y: state.y, radius: below ? -radius : radius, flower };
            state.mode = 'flying';
        };
        const onButterfly = () => startLoop();
        const onClick = (event: MouseEvent) => {
            if (!visible || motion.matches || !event.detail || loop) return;
            if (event.target instanceof Element && event.target.closest('button, a, input, textarea, label')) return;
            const rect = host.getBoundingClientRect();
            const x = event.clientX - rect.left, y = event.clientY - rect.top;
            const a = airBox();
            if (x < a.left - size || x > a.right + size || y < a.top - size || y > a.bottom + size) return;
            let flower = -1, distance = size * .65;
            flowers.forEach((_, i) => {
                const [fx, fy] = flowerAt(i);
                const d = Math.hypot(fx - x, fy - y);
                if (d < distance && fx > size * .4 && fx < rect.width - size * .4) {
                    flower = i;
                    distance = d;
                }
            });
            startLoop(flower);
        };

        const tick = (now: number) => {
            frame = 0;
            if (!visible || document.hidden || motion.matches) return;
            const dt = Math.min(0.05, (now - (last || now)) / 1000);
            last = now;
            const s = state;

            if (loop) {
                const t = clamp((now - loop.start) / 1860, 0, 1);
                const ease = t * t * (3 - 2 * t);
                const [fx, fy] = flowerAt(loop.flower);
                const a = airBox();
                const r = loop.radius * Math.sin(Math.PI * t);
                const angle = 2 * Math.PI * t;
                setLegs(t < .11 || t > .83 ? 'reaching' : 'tucked');
                const prev = s.x;
                const cx = loop.x + (fx - loop.x) * ease;
                const cy = loop.y + (fy - loop.y) * ease;
                s.x = clamp(cx + Math.abs(r) * Math.cos(angle), Math.min(cx, a.left), Math.max(cx, a.right));
                s.y = clamp(cy - r * (.62 + .65 * Math.sin(angle)), Math.min(cy, a.top), Math.max(cy, a.bottom));
                if (Math.abs(s.x - prev) > dt * 30) s.facing = s.x < prev ? 1 : -1;
                s.turn += (s.facing - s.turn) * (1 - Math.exp(-dt * 12));
                s.tilt = -8 - 13 * Math.sin(angle);
                // Le battement ralentit à l'approche, puis l'insecte ferme ses ailes sur la fleur.
                const amplitude = t < .72 ? .92 : .24 + .68 * (1 - t) / .28;
                s.beat = .05 + amplitude * stroke(24 * Math.PI * (t + .14 * t * (1 - t)));
                if (t === 1) {
                    perchOn(loop.flower);
                    svg.dispatchEvent(new CustomEvent('ink:shed', { detail: { at: flowers[loop.flower], count: 2 } }));
                    restingUntil = now + 2100;
                    s.until = now + 5200;
                    s.phase = 0;
                    pointer = null;
                    loop = null;
                }
            } else if (s.mode === 'perched') {
                setLegs('perched');
                // Suit sa fleur (relief, vent) ; ouvre et ferme lentement les ailes, parfois les dresse longtemps.
                const [x, y] = flowerAt(s.flower);
                s.x += (x - s.x) * 0.3; s.y += (y - s.y) * 0.3;
                s.phase += dt * 0.9;
                const breath = (1 - Math.cos(s.phase * Math.PI * 2 / 2.6)) / 2;
                s.beat = 0.05 + Math.pow(breath, 2.4) * 0.42;
                s.tilt += (-8 - s.tilt) * 0.1;
                if (pointer && Math.hypot(pointer[0] - s.x, pointer[1] - s.y) < size * 1.4) takeOff(pointer);
                else if (now > s.until) takeOff();
            } else {
                // Vol de papillon : battements rapides, petits planés, trajectoire qui sautille.
                if (s.mode === 'landing') s.target = flowerAt(s.flower);
                const [tx, ty] = s.target;
                const dx = tx - s.x, dy = ty - s.y;
                const dist = Math.hypot(dx, dy) || 1;
                const landing = s.mode === 'landing';
                setLegs(landing && dist < size * .5 ? 'reaching' : 'tucked');
                const pull = landing ? 260 : 140;
                s.vx += (dx / dist * pull + between(-260, 260)) * dt;
                s.vy += (dy / dist * pull + between(-260, 260) + Math.sin(now / 90) * 180) * dt;
                const max = landing ? clamp(dist * 2.2, 22, 120) : 120;
                const speed = Math.hypot(s.vx, s.vy);
                if (speed > max) { s.vx *= max / speed; s.vy *= max / speed; }
                s.vx *= 1 - dt * 0.8; s.vy *= 1 - dt * 0.8;
                // Bords mous : il ne s'égare ni sur le texte ni hors de la section.
                if (!landing) {
                    const a = airBox();
                    if (s.y > a.bottom) s.vy -= (s.y - a.bottom) * 6 * dt;
                    if (s.y < a.top) s.vy += ((a.top - s.y) * 20 - s.vy * 7) * dt;
                    if (s.x < a.left) s.vx += (a.left - s.x) * 6 * dt;
                    if (s.x > a.right) s.vx -= (s.x - a.right) * 6 * dt;
                }
                s.x += s.vx * dt; s.y += s.vy * dt;

                if (now > s.nextGlide && !landing) { s.glideUntil = now + between(200, 420); s.nextGlide = now + between(900, 2200); }
                if (now < s.glideUntil) s.beat += (0.18 - s.beat) * 0.2;
                else {
                    s.phase += dt * (6 + Math.min(speed, max) / 60);
                    s.beat = stroke(s.phase * Math.PI * 2);
                }
                s.tilt += (clamp(s.vy * 0.06, -14, 14) - 6 - s.tilt) * 0.15;

                // Il regarde là où il va, et ne fait demi-tour que franchement (pas à chaque zigzag).
                if (Math.abs(s.vx) > 35) s.facing = s.vx < 0 ? 1 : -1;
                s.turn += (s.facing - s.turn) * Math.min(1, dt * 7);

                if (!landing && dist < size * 0.5) wander();
                if (!landing && now > s.until) {
                    const index = visibleFlower();
                    if (index >= 0) { s.mode = 'landing'; s.flower = index; }
                    else s.until = now + 3000;
                }
                if (landing && dist < 3) {
                    perchOn(s.flower);
                    s.until = now + between(4500, 9000);
                    s.phase = 0;
                }
            }
            if (s.mode === 'perched') s.turn += (s.facing - s.turn) * (1 - Math.exp(-dt * 12));
            // Les antennes se couchent dans le vent et se redressent séparément à la pose.
            const draught = loop ? 12 : Math.min(12, Math.hypot(s.vx, s.vy) / 9);
            sweep += (draught - sweep) * (1 - Math.exp(-dt * 9));
            const twitch = Math.max(0, Math.sin(now / 615)) ** 8 * Math.sin(now / 62);
            left.setAttribute('transform', `rotate(${(sweep + 4 * twitch - s.beat * 3).toFixed(1)} 29 58)`);
            right.setAttribute('transform', `rotate(${(.8 * sweep - 3 * twitch + 2 * Math.sin(now / 280)).toFixed(1)} 30.5 57.6)`);
            setWings(s.beat, dt);
            place();
            schedule();
        };
        const schedule = () => { if (!frame && visible && !motion.matches) frame = requestAnimationFrame(tick); };

        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch' || motion.matches || !visible) return;
            if (event.target === button) { pointer = null; return; }
            const base = host.getBoundingClientRect();
            pointer = [event.clientX - base.left, event.clientY - base.top];
        };
        // Un coup de vent ou un frisson dans la branche : le papillon décolle (souvent, pas toujours).
        const branchStir = new MutationObserver(() => {
            if (('gust' in svg.dataset && Math.random() < 0.6) || 'shiver' in svg.dataset) takeOff();
        });
        branchStir.observe(svg, { attributes: true, attributeFilter: ['data-gust', 'data-shiver'] });

        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            last = 0;
            if (visible) schedule();
        }, { rootMargin: '10% 0px' });

        const start = () => {
            cancelAnimationFrame(frame); frame = 0;
            loop = null;
            restingUntil = 0;
            state.turn = state.facing;
            settle();
            if (motion.matches) return;
            if (el.style.visibility === 'hidden') { el.style.visibility = ''; perchOn(0); place(); }
            state.until = performance.now() + between(2500, 5000);
            schedule();
        };
        const onResize = () => {
            measure();
            // Une cible calculée sur grand écran peut tomber hors cadre après redimensionnement.
            const { left, right } = airBox();
            if (motion.matches || state.mode === 'perched' || state.x < left || state.x > right) {
                loop = null;
                state.turn = state.facing;
                settle();
                state.until = performance.now() + 3200;
            } else if (!loop && state.mode === 'flying') wander();
        };

        start();
        observer.observe(host);
        motion.addEventListener('change', start);
        window.addEventListener('resize', onResize, { passive: true });
        button.addEventListener('click', onButterfly);
        window.addEventListener('click', onClick);
        document.addEventListener('visibilitychange', schedule);
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
            branchStir.disconnect();
            motion.removeEventListener('change', start);
            window.removeEventListener('resize', onResize);
            button.removeEventListener('click', onButterfly);
            window.removeEventListener('click', onClick);
            document.removeEventListener('visibilitychange', schedule);
            window.removeEventListener('pointermove', onMove);
        };
    }, [svgRef, spots, view]);

    const origin = { '--bf-hinge': `${HINGE[0]}% ${HINGE[1] / 0.9}%`, '--bf-foot': `${FOOT[0]}% ${FOOT[1] / 0.9}%` } as CSSProperties;
    return (
        <div ref={ref} className="ink-butterfly" style={origin}>
            <WingSvg wing={FAR_HIND} id="bf-fh" className="ink-butterfly-far-hind" />
            <WingSvg wing={FAR_FORE} id="bf-ff" className="ink-butterfly-far-fore" />
            <BodySvg />
            <WingSvg wing={NEAR_HIND} id="bf-nh" className="ink-butterfly-near-hind" />
            <WingSvg wing={NEAR_FORE} id="bf-nf" className="ink-butterfly-near-fore" />
            <button type="button" className="ink-animal-hit ink-butterfly-hit"
                aria-label={lang === 'fr' ? 'Faire voltiger le papillon' : 'Set the butterfly in flight'} />
        </div>
    );
}
