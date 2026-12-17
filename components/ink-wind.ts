'use client';

import { useEffect, type RefObject } from 'react';
import { onBreeze } from './scene-wind';
import { LEAF_SPOTS } from './ink-bamboo';
import { decorStill } from '@/lib/decor-motion';

/**
 * Le vent dans la forêt de bambou.
 * - Des rafales passent de temps en temps : `data-gust` sur le paysage fait ployer les plans (plus devant
 *   qu'au fond) et frémir les éventails, de gauche à droite (ink-landscape.css). Une à trois feuilles se
 *   détachent pendant la rafale ; certaines se posent au sol un moment avant de s'effacer.
 * - Le curseur qui frôle un éventail le fait frissonner, et parfois en décroche une feuille.
 * Rien en mouvement réduit, ni quand le hero est hors écran, ni pendant une scène de Pip.
 */

const SVG = 'http://www.w3.org/2000/svg';
const LEAF_PATH = 'M0 -13Q5 -3 1 12L0 14L-1 12Q-5 -3 0 -13Z';
/** Allure d'une feuille qui tombe selon son plan (0 : derrière, 1 : milieu, 2 : devant) et hauteur du sol. */
const PLANES = [
    { scale: 0.8, opacity: 0.22, ground: 866 },
    { scale: 0.95, opacity: 0.42, ground: 880 },
    { scale: 1.15, opacity: 0.72, ground: 894 },
] as const;
const GUST_DURATION = 2800;
const MAX_LEAVES = 9;

const between = (low: number, high: number) => low + Math.random() * (high - low);

export function useInkWind(ref: RefObject<HTMLDivElement | null>, painted: boolean) {
    useEffect(() => {
        const landscape = ref.current;
        const hero = landscape?.closest<HTMLElement>('.ink-hero');
        const litter = landscape?.querySelector<SVGGElement>('[data-ink-litter]');
        const svg = litter?.ownerSVGElement;
        if (!painted || !landscape || !hero || !litter || !svg) return;
        const bamboo = landscape.querySelector('.ink-bamboo');
        const sprays = [...landscape.querySelectorAll<SVGGElement>('[data-ink-spray]')];
        const reduced = decorStill(); // mouvement réduit, ou téléphone (lib/decor-motion.ts)
        const timers = new Set<number>();
        const later = (run: () => void, delay: number) => {
            const id = window.setTimeout(() => {
                timers.delete(id);
                run();
            }, delay);
            timers.add(id);
        };
        const still = () => reduced.matches || hero.dataset.running === 'false' || document.hidden
            || document.querySelector('[data-pip-scene]') !== null;

        /** Une feuille se détache en (x, y) du dessin, poussée vers la droite par le vent (push de 0 à 1). */
        const drop = (x: number, y: number, plane: 0 | 1 | 2, push: number) => {
            if (litter.childElementCount >= MAX_LEAVES) return;
            const look = PLANES[plane];
            const outer = document.createElementNS(SVG, 'g');
            outer.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
            outer.setAttribute('opacity', String(look.opacity));
            const fall = document.createElementNS(SVG, 'g');
            const spin = document.createElementNS(SVG, 'g');
            spin.style.transformBox = 'fill-box';
            spin.style.transformOrigin = '50% 0';
            const shape = document.createElementNS(SVG, 'path');
            shape.setAttribute('d', LEAF_PATH);
            shape.setAttribute('fill', 'currentColor');
            shape.setAttribute('transform', `scale(${(look.scale * between(0.85, 1.1)).toFixed(2)})`);
            spin.append(shape);
            fall.append(spin);
            outer.append(fall);
            litter.append(outer);
            // Pip suit des yeux la feuille qui tombe près de lui (PipCompanion).
            window.dispatchEvent(new CustomEvent('ink:leaf', { detail: { leaf: outer } }));

            const height = Math.max(40, look.ground - y);
            const lands = Math.random() < 0.5;
            const drift = height * (0.08 + push * between(0.18, 0.32));
            const duration = height / 52 * 1000 * between(0.9, 1.2);
            const start = between(40, 110);
            // Balancier en feuille morte ; celle qui se pose finit presque à plat.
            const sway = Math.max(2, Math.round(duration / 1100));
            spin.animate([
                { transform: `rotate(${start}deg)` },
                ...Array.from({ length: sway }, (_, index) => ({
                    transform: `rotate(${start + (index % 2 ? 38 : -38)}deg) translateX(${index % 2 ? 10 : -10}px)`,
                })),
                { transform: `rotate(${lands ? between(80, 100) : start + 20}deg)` },
            ], { duration, easing: 'ease-in-out', fill: 'forwards' });
            const falling = fall.animate([
                { transform: 'translate(0, 0)', opacity: 0 },
                { opacity: 1, offset: 0.05 },
                { opacity: 1, offset: lands ? 0.99 : 0.8 },
                { transform: `translate(${drift.toFixed(1)}px, ${(lands ? height : height * 0.92).toFixed(1)}px)`, opacity: lands ? 1 : 0 },
            ], { duration, easing: 'cubic-bezier(.3, 0, .6, 1)', fill: 'forwards' });
            falling.onfinish = () => {
                if (!lands) {
                    outer.remove();
                    return;
                }
                // Posée au sol : elle reste un moment, puis l'encre s'efface.
                later(() => {
                    outer.animate([{ opacity: look.opacity }, { opacity: 0 }], { duration: 900, fill: 'forwards' }).onfinish = () => outer.remove();
                }, between(2500, 4500));
            };
        };

        const gust = () => {
            if (!still()) {
                delete landscape.dataset.gust;
                // Relance les animations CSS de la rafale même si la précédente vient de finir.
                void landscape.offsetWidth;
                landscape.dataset.gust = '';
                later(() => delete landscape.dataset.gust, GUST_DURATION);
                const count = 1 + Math.floor(Math.random() * 3);
                for (let index = 0; index < count; index++) {
                    later(() => {
                        if (still()) return;
                        const spot = LEAF_SPOTS[Math.floor(Math.random() * LEAF_SPOTS.length)];
                        drop(spot.at[0], spot.at[1], spot.plane, 1);
                    }, 350 + index * 500 + Math.random() * 300);
                }
            }
        };
        const stopBreeze = onBreeze(gust);

        // Passage du curseur : l'éventail frôlé frissonne, et lâche parfois une feuille.
        let frame = 0;
        let pointer = { x: 0, y: 0 };
        const brush = () => {
            frame = 0;
            // En dehors du bosquet, une seule boîte suffit. Les feuilles sont rognées par ce calque.
            const bounds = bamboo?.getBoundingClientRect();
            if (bounds && (pointer.x < bounds.left || pointer.x > bounds.right || pointer.y < bounds.top || pointer.y > bounds.bottom)) return;
            for (const spray of sprays) {
                if (spray.dataset.shiver !== undefined) continue;
                const box = spray.getBoundingClientRect();
                const insetX = box.width * 0.15;
                const insetY = box.height * 0.15;
                if (pointer.x < box.left + insetX || pointer.x > box.right - insetX || pointer.y < box.top + insetY || pointer.y > box.bottom - insetY) continue;
                spray.dataset.shiver = '';
                later(() => delete spray.dataset.shiver, 1600);
                const grove = spray.closest('.ink-grove');
                const plane = grove?.classList.contains('ink-grove-front') ? 2 : grove?.classList.contains('ink-grove-mid') ? 1 : 0;
                const matrix = svg.getScreenCTM();
                if (matrix && Math.random() < 0.3) {
                    const at = new DOMPoint(pointer.x, pointer.y).matrixTransform(matrix.inverse());
                    drop(at.x, at.y, plane, 0.3);
                }
            }
        };
        const onPointerMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse' || still()) return;
            pointer = { x: event.clientX, y: event.clientY };
            if (!frame) frame = requestAnimationFrame(brush);
        };
        window.addEventListener('pointermove', onPointerMove, { passive: true });

        // Pip se pose près de la forêt : les éventails à portée frissonnent, et l'un d'eux lâche parfois une feuille.
        const onRustle = (event: Event) => {
            const { x, y } = (event as CustomEvent<{ x: number; y: number }>).detail;
            if (reduced.matches || document.hidden) return;
            let dropped = false;
            for (const spray of sprays) {
                const box = spray.getBoundingClientRect();
                if (Math.hypot(box.left + box.width / 2 - x, box.top + box.height / 2 - y) > 220 || spray.dataset.shiver !== undefined) continue;
                spray.dataset.shiver = '';
                later(() => delete spray.dataset.shiver, 1600);
                const matrix = svg.getScreenCTM();
                if (!dropped && matrix && Math.random() < 0.5) {
                    dropped = true;
                    const grove = spray.closest('.ink-grove');
                    const at = new DOMPoint(box.left + box.width / 2, box.top + box.height / 2).matrixTransform(matrix.inverse());
                    drop(at.x, at.y, grove?.classList.contains('ink-grove-front') ? 2 : grove?.classList.contains('ink-grove-mid') ? 1 : 0, 0.2);
                }
            }
        };
        window.addEventListener('ink:rustle', onRustle);

        return () => {
            stopBreeze();
            timers.forEach(id => window.clearTimeout(id));
            cancelAnimationFrame(frame);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('ink:rustle', onRustle);
            delete landscape.dataset.gust;
            litter.replaceChildren();
        };
    }, [ref, painted]);
}
