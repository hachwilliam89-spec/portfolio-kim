import { useEffect } from 'react';
import type { FrameTrack } from './frame-track';
import { saveData } from '@/lib/sprite-root';
import { frames, delayFor, gazeSheet, type Pose } from './poses';
import { spriteFile, spriteSource } from './sprites';

export function usePipFrames(pose: Pose, visible: boolean, reducedMotion: boolean, setFrame: FrameTrack['setFrame']) {
    useEffect(() => {
        // Les premiers pas et les prises doivent être prêts dès le premier défilement.
        // Les poses de repos dépendent de l’heure et du thème, on les décode à part.
        if (!visible || reducedMotion || saveData()) return;
        const commonPoses: Pose[] = ['travel-roll', 'edge', 'start-left', 'dash-left', 'stop-left'];
        const sources = [...new Set([
            '/pip-ink/laptop.svg',
            ...commonPoses.flatMap(pose => frames[pose].map(index => spriteSource(pose, index))),
        ])];
        const images: HTMLImageElement[] = [];
        const canIdle = typeof window.requestIdleCallback === 'function';
        let next = 0;
        let handle = 0;
        const later = (run: () => void) => canIdle
            ? window.requestIdleCallback(run, { timeout: 1200 }) : window.setTimeout(run, 120);
        const load = () => {
            sources.slice(next, next + 10).forEach(source => {
                const image = new window.Image();
                image.fetchPriority = 'low';
                image.decoding = 'async';
                image.src = source;
                void image.decode().catch(() => {});
                images.push(image);
            });
            next += 10;
            if (next < sources.length) handle = later(load);
        };
        handle = later(load);
        return () => {
            if (canIdle) window.cancelIdleCallback(handle);
            else window.clearTimeout(handle);
            images.forEach(image => { image.src = ''; });
        };
    }, [visible, reducedMotion]);

    useEffect(() => {
        if (reducedMotion || !visible || saveData()) return;
        // Si le visiteur défile avant le premier temps libre, décoder sa pose en priorité.
        const sources = [...new Set(frames[pose])].map(index => spriteSource(pose, index));
        if (pose === 'idle' || pose === 'work') {
            sources.push(...gazeSheet.map(([directory, index]) => spriteFile(directory, index)));
        }
        const sprites = sources.map(source => {
            const image = new window.Image();
            image.src = source;
            void image.decode().catch(() => {});
            return image;
        });
        return () => { sprites.forEach(image => { image.src = ''; }); };
    }, [pose, reducedMotion, visible]);

    useEffect(() => {
        if (reducedMotion || !visible || pose === 'travel-roll' || pose === 'edge' || pose === 'portal-look') return;
        const delay = delayFor(pose);
        const transition = pose === 'stow' || pose === 'unstow' || pose === 'wake' || pose === 'winded' || pose.startsWith('start-') || pose.startsWith('stop-');
        const firstStep = transition || pose.startsWith('run-') || pose.startsWith('dash-') ? 1 : 0;
        const interval = window.setInterval(() => setFrame(previous => {
            const step = previous.pose === pose ? previous.index + 1 : firstStep;
            const count = frames[pose].length;
            if (transition && step >= count) return previous;
            return { pose, index: step % count };
        }), delay);
        return () => clearInterval(interval);
    }, [pose, reducedMotion, visible, setFrame]);
}
