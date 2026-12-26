import { useCallback, useRef, useState } from 'react';
import type { Phase } from '@/features/sumi/games/useTanukiGame';

export const DRAGON_GOAL = 12;
export const DRAGON_LIVES = 3;

export type Honour = { firstSeal: boolean; record: boolean };
export type Dragon = {
    phase: Phase;
    /** Meilleur temps gagné pendant la visite (ms). */
    time: number;
    open: boolean;
    start: () => void;
    reset: () => void;
    /** Appelé par le jeu à la douzième perle. */
    win: (time: number) => Honour;
    /** Referme le jeu ; vrai si la page est gagnée. */
    leave: () => boolean;
};

/**
 * Le défi vu du sanctuaire. `onSave` inscrit chaque victoire tout de suite, pour qu'un onglet fermé ne la perde pas
 * (`again` : la visite en compte déjà une). `onReturn` la fête au retour sous le torii.
 */
export function useDragon(onSave: (time: number, again: boolean) => Honour, onReturn: () => void): Dragon {
    const [phase, setPhase] = useState<Phase>('idle');
    const [time, setTime] = useState(0);
    const [open, setOpen] = useState(false);
    const best = useRef<number | null>(null);
    const start = useCallback(() => {
        best.current = null;
        setPhase('play');
        setOpen(true);
    }, []);
    const reset = useCallback(() => {
        best.current = null;
        setPhase('idle');
        setOpen(false);
    }, []);
    const win = useCallback((ms: number) => {
        const honour = onSave(ms, best.current !== null);
        best.current = Math.min(ms, best.current ?? ms);
        return honour;
    }, [onSave]);
    const leave = useCallback(() => {
        setOpen(false);
        if (best.current === null) return false;
        setTime(best.current);
        setPhase('won');
        onReturn();
        return true;
    }, [onReturn]);
    return { phase, time, open, start, reset, win, leave };
}
