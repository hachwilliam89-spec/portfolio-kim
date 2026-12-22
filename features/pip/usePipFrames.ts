import { useEffect, type Dispatch, type SetStateAction } from 'react';
import { saveData } from '@/lib/sprite-root';
import { frames, delayFor, gazeSheet, type Pose } from './poses';
import { spriteFile, spriteSource } from './sprites';

type Frame = { pose: Pose; index: number };

export function usePipFrames(pose: Pose, visible: boolean, reducedMotion: boolean, setFrame: Dispatch<SetStateAction<Frame>>) {
    useEffect(() => {
        // Decode the common frames a few at a time. Rare gestures load when they begin.
        // En mode économie de données, chaque image arrive seulement quand Pip en a besoin.
        if (saveData()) return;
        const commonPoses: Pose[] = ['idle', 'work', 'sleep', 'wave', 'eat', 'doze', 'travel-roll', 'edge',
            'dash-left', 'dash-right', 'start-left', 'start-right', 'stop-left', 'stop-right'];
        const sources = [...new Set([
            '/pip-ink/laptop.svg',
            ...commonPoses.flatMap(pose => frames[pose].map(index => spriteSource(pose, index))),
            ...gazeSheet.map(([directory, index]) => spriteFile(directory, index)),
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
    }, []);

    useEffect(() => {
        if (reducedMotion || !visible || saveData()) return;
        const sprites = [...new Set(frames[pose])].map(index => {
            const image = new window.Image();
            image.src = spriteSource(pose, index);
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
