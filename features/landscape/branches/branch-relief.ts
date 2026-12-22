'use client';

import { useEffect, type RefObject } from 'react';
import { decorStill } from '@/lib/decor-motion';

/**
 * Relief des branches des sections, sur le principe du paysage de l'accueil : chaque branche est peinte en
 * plans (<g class="ink-relief" style="--depth">, -1 = le lavis du fond, 0 = la branche, +1 = les fleurs ou
 * les aiguilles devant). Au défilement, les plans glissent l'un sur l'autre selon la place de la branche dans
 * l'écran (--br-p, de -1 en haut à 1 en bas) ; à la souris, ils suivent un peu le curseur (--br-x, --br-y).
 * Rien ne bouge avec « réduire les animations » ; au toucher, seul le défilement compte.
 */
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function useBranchRelief(ref: RefObject<SVGSVGElement | null>) {
    useEffect(() => {
        const svg = ref.current;
        if (!svg) return;
        const motion = decorStill(); // mouvement réduit, ou téléphone (lib/decor-motion.ts)
        // Safari et Firefox : pas de relief dans les branches. Chaque plan glissait à l'intérieur d'un dessin filtré
        // (turbulence, flou), que ces navigateurs repeignaient en entier à chaque image de défilement.
        if (motion.matches || document.documentElement.hasAttribute('data-ink-lite')) return;
        let visible = false;
        let frame = 0;
        const target = { x: 0, y: 0 };
        const current = { x: 0, y: 0 };

        const paint = () => {
            frame = 0;
            const box = svg.getBoundingClientRect();
            const progress = clamp((box.top + box.height / 2 - window.innerHeight / 2) / window.innerHeight, -1, 1);
            current.x += (target.x - current.x) * 0.08;
            current.y += (target.y - current.y) * 0.08;
            svg.style.setProperty('--br-p', progress.toFixed(3));
            svg.style.setProperty('--br-x', current.x.toFixed(3));
            svg.style.setProperty('--br-y', current.y.toFixed(3));
            // Le curseur est lissé : on continue tant que les plans n'ont pas rejoint leur place.
            if (visible && (Math.abs(target.x - current.x) > 0.002 || Math.abs(target.y - current.y) > 0.002)) schedule();
        };
        const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
        const onScroll = () => { if (visible) schedule(); };
        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch') return;
            target.x = clamp(event.clientX / window.innerWidth * 2 - 1, -1, 1);
            target.y = clamp(event.clientY / window.innerHeight * 2 - 1, -1, 1);
            if (visible) schedule();
        };

        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible) schedule();
        }, { rootMargin: '25% 0px' });
        observer.observe(svg);
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => {
            observer.disconnect();
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            window.removeEventListener('pointermove', onMove);
            cancelAnimationFrame(frame);
        };
    }, [ref]);
}
