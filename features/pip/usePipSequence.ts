import { useCallback, useEffect, useRef } from 'react';
import type { Pose } from './poses';

/** Réveil, routine nocturne et roulade partagent la même file, interrompue dès le départ de Pip. */
export function usePipSequence(play: (pose: Pose, duration: number) => void) {
    const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
    const cancelSequence = useCallback(() => {
        const active = timers.current.size > 0;
        timers.current.forEach(clearTimeout);
        timers.current.clear();
        return active;
    }, []);

    useEffect(() => () => { cancelSequence(); }, [cancelSequence]);

    const schedule = useCallback((delay: number, run: () => void) => {
        const timer = setTimeout(() => {
            timers.current.delete(timer);
            run();
        }, delay);
        timers.current.add(timer);
    }, []);

    const playSequence = useCallback((steps: [Pose, number][]) => {
        let elapsed = 0;
        for (const [pose, duration] of steps) {
            if (elapsed === 0) play(pose, duration);
            else schedule(elapsed, () => play(pose, duration));
            elapsed += duration;
        }
        // La dernière pose reste interruptible pendant toute sa durée.
        schedule(elapsed, () => {});
    }, [play, schedule]);

    return { schedule, cancelSequence, playSequence };
}
