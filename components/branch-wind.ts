'use client';

import { useEffect, type RefObject } from 'react';
import type { Point } from './ink-brush';

/**
 * Le vent dans les branches des sections, dans l'esprit de la forêt de bambou : de temps en temps une rafale
 * (la branche ploie, les aiguilles frémissent, un pétale ou une aiguille se détache et tombe en tournoyant),
 * et un frisson quand le curseur passe dessus. Rien ne bouge avec « réduire les animations », quand la
 * branche est hors de l'écran ou quand l'onglet est caché.
 */
type Kind = 'pine' | 'plum';

/** Durée d'une rafale : la brise du prunier traverse les rameaux un à un, elle dure plus longtemps. */
const GUST = { pine: 2600, plum: 5400 };
const SHIVER = 1400;
const MAX_LITTER = 8;

const between = (low: number, high: number) => low + Math.random() * (high - low);

export function useBranchWind(ref: RefObject<SVGSVGElement | null>, kind: Kind, spots: Point[], view: [x: number, y: number, w: number, h: number]) {
    useEffect(() => {
        const svg = ref.current;
        const host = svg?.parentElement;
        if (!svg || !host) return;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let visible = false;
        let gustTimer = 0;
        let shiverTimer = 0;
        let frame = 0;
        const litter = new Set<HTMLElement>();

        const still = () => motion.matches || !visible || document.hidden;

        /** Un pétale (ou une aiguille) se détache d'un point du dessin et tombe en tournoyant. */
        const drop = () => {
            if (litter.size >= MAX_LITTER || spots.length === 0) return;
            const box = svg.getBoundingClientRect();
            const base = host.getBoundingClientRect();
            const [x, y] = spots[Math.floor(Math.random() * spots.length)];
            const left = box.left - base.left + (x - view[0]) / view[2] * box.width;
            const top = box.top - base.top + (y - view[1]) / view[3] * box.height;
            const bit = document.createElement('span');
            bit.className = kind === 'plum' ? 'ink-fall ink-fall-petal' : 'ink-fall ink-fall-needle';
            bit.setAttribute('aria-hidden', 'true');
            bit.style.left = `${left}px`;
            bit.style.top = `${top}px`;
            host.appendChild(bit);
            litter.add(bit);
            const fall = between(180, 320);
            const drift = between(-90, 10);
            const spin = between(260, 620) * (Math.random() < 0.5 ? -1 : 1);
            const flip = between(360, 900);
            const sway = between(14, 30);
            const animation = bit.animate([
                { transform: 'translate(0, 0) rotate(0deg) rotateX(0deg)', opacity: 0 },
                { transform: `translate(${drift * 0.2 + sway}px, ${fall * 0.18}px) rotate(${spin * 0.2}deg) rotateX(${flip * 0.2}deg)`, opacity: 0.9, offset: 0.12 },
                { transform: `translate(${drift * 0.45 - sway}px, ${fall * 0.45}px) rotate(${spin * 0.5}deg) rotateX(${flip * 0.5}deg)`, opacity: 0.85, offset: 0.45 },
                { transform: `translate(${drift * 0.75 + sway * 0.6}px, ${fall * 0.75}px) rotate(${spin * 0.8}deg) rotateX(${flip * 0.8}deg)`, opacity: 0.6, offset: 0.75 },
                { transform: `translate(${drift}px, ${fall}px) rotate(${spin}deg) rotateX(${flip}deg)`, opacity: 0 },
            ], { duration: between(4200, 6800), easing: 'cubic-bezier(.35,.1,.55,1)', fill: 'forwards' });
            animation.onfinish = () => { bit.remove(); litter.delete(bit); };
        };

        const gust = () => {
            window.clearTimeout(gustTimer);
            if (!still()) {
                svg.dataset.gust = '';
                window.setTimeout(() => { delete svg.dataset.gust; }, GUST[kind]);
                const count = 1 + Math.floor(Math.random() * 3);
                for (let k = 0; k < count; k++) window.setTimeout(drop, between(400, kind === 'plum' ? 3200 : 1600));
            }
            gustTimer = window.setTimeout(gust, kind === 'plum' ? between(6500, 13000) : between(8000, 15000));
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
            if (frame || event.pointerType === 'touch') return;
            const { clientX, clientY } = event;
            frame = requestAnimationFrame(() => {
                frame = 0;
                const box = svg.getBoundingClientRect();
                const inside = clientX > box.left + box.width * 0.15 && clientX < box.right && clientY > box.top + box.height * 0.1 && clientY < box.bottom - box.height * 0.05;
                if (inside) shiver();
            });
        };

        const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
        observer.observe(svg);
        window.addEventListener('pointermove', onMove, { passive: true });
        gustTimer = window.setTimeout(gust, between(2500, 5000));

        return () => {
            observer.disconnect();
            window.removeEventListener('pointermove', onMove);
            window.clearTimeout(gustTimer);
            window.clearTimeout(shiverTimer);
            cancelAnimationFrame(frame);
            litter.forEach(bit => bit.remove());
            litter.clear();
        };
    }, [ref, kind, spots, view]);
}
