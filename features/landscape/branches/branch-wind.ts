'use client';

import { emitScene } from '@/lib/scene-events';
import { useEffect, type RefObject } from 'react';
import { onBreeze } from '@/lib/ink/scene-wind';
import type { Point } from '@/lib/ink/ink-brush';
import { decorStill } from '@/lib/decor-motion';

/**
 * Le vent dans les branches des sections, dans l'esprit de la forêt de bambou : de temps en temps une rafale
 * (la branche ploie, les aiguilles frémissent, un pétale ou une aiguille se détache et tombe en tournoyant),
 * et un frisson quand le curseur passe dessus. Rien ne bouge avec « réduire les animations », quand la
 * branche est hors de l'écran ou quand l'onglet est caché.
 */
type Kind = 'pine' | 'plum' | 'sakura';

/** Durée d'une rafale : la brise du prunier traverse les rameaux un à un, elle dure plus longtemps. */
const GUST = { pine: 2600, plum: 5400, sakura: 5400 };
const SHIVER = 1400;
const MAX_LITTER = 8;

const between = (low: number, high: number) => low + Math.random() * (high - low);

export function useBranchWind(ref: RefObject<SVGSVGElement | null>, kind: Kind, spots: Point[], view: [x: number, y: number, w: number, h: number]) {
    useEffect(() => {
        const svg = ref.current;
        const host = svg?.parentElement;
        if (!svg || !host) return;
        const motion = decorStill(); // mouvement réduit, ou téléphone (lib/decor-motion.ts)
        let visible = false;
        const lite = document.documentElement.hasAttribute('data-ink-lite');
        const pending = new Set<number>();
        const later = (run: () => void, delay: number) => {
            const id = window.setTimeout(() => { pending.delete(id); run(); }, delay);
            pending.add(id);
        };
        let shiverTimer = 0;
        let frame = 0;
        const litter = new Set<HTMLElement>();

        const still = () => motion.matches || !visible || document.hidden;
        /** Une branche retournée en miroir (CSS scaleX(-1), classe ink-mirror) : x se lit depuis la droite. */
        const mirror = svg.classList.contains('ink-mirror');
        const screenX = (box: DOMRect, x: number) => mirror ? box.right - (x - view[0]) / view[2] * box.width : box.left + (x - view[0]) / view[2] * box.width;

        /** Un point du dessin, à l'écran. */
        const spotOnScreen = () => {
            const box = svg.getBoundingClientRect();
            const [x, y] = spots[Math.floor(Math.random() * spots.length)];
            return { x: screenX(box, x), y: box.top + (y - view[1]) / view[3] * box.height };
        };
        /** Un point donné du dessin, à l'écran, à quelques unités près. */
        const near = ([x, y]: Point, spread: number) => {
            const box = svg.getBoundingClientRect();
            return { x: screenX(box, x + between(-spread, spread)),
                y: box.top + (y + between(-spread * 0.5, spread * 0.5) - view[1]) / view[3] * box.height };
        };
        /** Un pétale (ou une aiguille) se détache d'un point du dessin et tombe en tournoyant. */
        const drop = (max = MAX_LITTER, from?: { x: number; y: number }) => {
            if (still() || litter.size >= max || spots.length === 0) return;
            const base = host.getBoundingClientRect();
            const spot = from ?? spotOnScreen();
            const left = spot.x - base.left;
            const top = spot.y - base.top;
            const bit = document.createElement('span');
            bit.className = kind === 'pine' ? 'ink-fall ink-fall-needle' : kind === 'sakura' ? 'ink-fall ink-fall-petal ink-fall-sakura' : 'ink-fall ink-fall-petal';
            bit.setAttribute('aria-hidden', 'true');
            bit.style.left = `${left}px`;
            bit.style.top = `${top}px`;
            host.appendChild(bit);
            litter.add(bit);
            // Le cerisier : le vent emporte ses pétales vers le titre de la section, où ils se posent et s'effacent.
            const title = kind === 'sakura' ? host.querySelector('h2')?.getBoundingClientRect() : undefined;
            const towardTitle = title && title.width > 0;
            const fall = towardTitle ? title.top + title.height * between(0.15, 0.95) - spot.y : between(180, 320);
            const drift = towardTitle ? title.left + title.width * between(-0.05, 0.85) - spot.x : between(-90, 10);
            const spin = between(260, 620) * (Math.random() < 0.5 ? -1 : 1);
            const flip = between(360, 900);
            const sway = between(14, 30) * (towardTitle ? 0.6 : 1);
            // Vers le titre, le pétale file d'abord avec le vent puis plane en descendant (le chemin se courbe).
            const carry = towardTitle ? [0.3, 0.62, 0.88] : [0.2, 0.45, 0.75];
            const sink = towardTitle ? [0.05, 0.3, 0.7] : [0.18, 0.45, 0.75];
            const animation = bit.animate([
                { transform: 'translate(0, 0) rotate(0deg) rotateX(0deg)', opacity: 0 },
                { transform: `translate(${drift * carry[0] + sway}px, ${fall * sink[0] - sway * 0.4}px) rotate(${spin * 0.2}deg) rotateX(${flip * 0.2}deg)`, opacity: 0.9, offset: 0.12 },
                { transform: `translate(${drift * carry[1] - sway}px, ${fall * sink[1]}px) rotate(${spin * 0.5}deg) rotateX(${flip * 0.5}deg)`, opacity: 0.85, offset: 0.45 },
                { transform: `translate(${drift * carry[2] + sway * 0.6}px, ${fall * sink[2]}px) rotate(${spin * 0.8}deg) rotateX(${flip * 0.8}deg)`, opacity: towardTitle ? 0.8 : 0.6, offset: 0.75 },
                { transform: `translate(${drift}px, ${fall}px) rotate(${spin}deg) rotateX(${flip}deg)`, opacity: 0 },
            ], { duration: towardTitle ? between(6500, 9000) : between(4200, 6800), easing: towardTitle ? 'cubic-bezier(.3,.05,.6,1)' : 'cubic-bezier(.35,.1,.55,1)', fill: 'forwards' });
            animation.onfinish = () => { bit.remove(); litter.delete(bit); };
        };

        const gust = () => {
            if (!still()) {
                svg.dataset.gust = '';
                later(() => { delete svg.dataset.gust; }, GUST[kind]);
                const count = (kind === 'sakura' ? 2 : 1) + Math.floor(Math.random() * 3);
                for (let k = 0; k < count; k++) later(() => drop(), between(400, kind !== 'pine' ? 3200 : 1600));
                // Pip, s'il est dans le coin, peut recevoir une aiguille ou un pétale emporté par cette rafale.
                if (spots.length) emitScene('ink:branch-gust', { kind, from: spotOnScreen() });
            }
        };

        const shiver = () => {
            if (still() || 'shiver' in svg.dataset) return;
            svg.dataset.shiver = '';
            window.clearTimeout(shiverTimer);
            shiverTimer = window.setTimeout(() => { delete svg.dataset.shiver; }, SHIVER);
            if (Math.random() < 0.35) drop();
        };

        /** Le curseur passe-t-il sur la branche ? On teste la boîte du dessin, resserrée vers son cœur. */
        const onMove = (event: PointerEvent) => {
            if (frame || event.pointerType === 'touch' || still()) return;
            const { clientX, clientY } = event;
            frame = requestAnimationFrame(() => {
                frame = 0;
                const box = svg.getBoundingClientRect();
                const [from, to] = mirror ? [box.left, box.right - box.width * 0.15] : [box.left + box.width * 0.15, box.right];
                const inside = clientX > from && clientX < to && clientY > box.top + box.height * 0.1 && clientY < box.bottom - box.height * 0.05;
                if (inside) shiver();
            });
        };

        // Message envoyé : une petite pluie de pétales salue l'envoi.
        const onCelebrate = (event: WindowEventMap['pip:celebrate']) => {
            if (kind !== 'plum' || event.detail !== 'message-sent' || motion.matches || !visible) return;
            for (let k = 0; k < 9; k++) later(() => drop(16), k * 160 + between(0, 120));
        };
        // L'oiseau caché s'envole : le coussin qu'il quitte lâche une poignée d'aiguilles, en quelques instants.
        const onShed = (event: Event) => {
            if (motion.matches) return;
            const { at, count } = (event as CustomEvent<{ at: Point; count: number }>).detail;
            for (let k = 0; k < count; k++) later(() => drop(MAX_LITTER + count, near(at, 26)), 60 + k * between(50, 140));
        };
        svg.addEventListener('ink:shed', onShed);
        window.addEventListener('pip:celebrate', onCelebrate);
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (lite) svg.toggleAttribute('data-ink-sway', visible);
        });
        observer.observe(svg);
        window.addEventListener('pointermove', onMove, { passive: true });
        const stopBreeze = onBreeze(() => {
            if (!still()) later(gust, kind === 'pine' ? 280 : 430);
        });

        return () => {
            observer.disconnect();
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pip:celebrate', onCelebrate);
            svg.removeEventListener('ink:shed', onShed);
            stopBreeze();
            pending.forEach(id => window.clearTimeout(id));
            delete svg.dataset.inkSway;
            delete svg.dataset.gust;
            delete svg.dataset.shiver;
            window.clearTimeout(shiverTimer);
            cancelAnimationFrame(frame);
            litter.forEach(bit => bit.remove());
            litter.clear();
        };
    }, [ref, kind, spots, view]);
}
