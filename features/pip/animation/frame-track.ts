import type { Pose } from './poses.ts';

type Frame = { pose: Pose; index: number };

// L'escalade et les minuteries écrivent dans la même séquence. Seuls le dessin
// et les onomatopées en ont besoin, pas le compagnon entier ni ses trophées.
export function createFrameTrack() {
    let frame: Frame = { pose: 'idle', index: 0 };
    const listeners = new Set<() => void>();
    return {
        read: () => frame,
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
        setFrame(update: Frame | ((previous: Frame) => Frame)) {
            const next = typeof update === 'function' ? update(frame) : update;
            if (next.index === frame.index && next.pose === frame.pose) return;
            frame = next;
            listeners.forEach(listener => listener());
        },
    };
}

export type FrameTrack = ReturnType<typeof createFrameTrack>;
