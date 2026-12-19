'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { STEPS } from './ink-torii';
import { useAntics, type Phase, type Place, type TanukiGame } from './useTanukiGame';
import { sfx } from '@/lib/sound';

/**
 * « Un, deux, trois… tanuki ! » (quatrième défi de Sumi) : il se tient sous le torii, de dos (planche de Kim).
 * On monte l'escalier en maintenant un bouton (ou la barre d'espace) ; il jette un coup d'œil par-dessus
 * l'épaule (avertissement), puis se retourne et scrute. Qui bouge pendant qu'il regarde redescend quelques
 * marches, et Sumi le montre du doigt en riant. Arriver au torii : gagné (score = temps). Vu trois fois : perdu.
 */

/** Images de la planche « de dos » (TanukiPassage) : de dos, gourde, coup d'œil, surpris, scrute, montre du doigt. */
const BACK = 48, GOURD = 49, GLANCE = 50, TURNED = 51, SCRUTINY = 52, POINTING = 53;
export const PAS_CATCHES = 3;
/** Marches de départ et d'arrivée (juste sous Sumi), et durée d'une montée sans arrêt. */
const BOTTOM = 1;
export const PAS_TOP = 5;
/** Sumi attend sur la marche au-dessus de l'arrivée, un peu grandi pour que ses regards se lisent. */
const SUMMIT_STEP = STEPS[PAS_TOP + 1];
export const PAS_SUMMIT: Place = { x: SUMMIT_STEP.x, y: SUMMIT_STEP.y + 3, height: 172 * (0.14 + 0.86 * SUMMIT_STEP.depth) * 1.4 };
const CLIMB_MS = 7200;
/** Après s'être retourné, il laisse au visiteur le temps de lâcher le bouton. */
const GRACE = 230;
const KNOCK_BACK = 0.3;

export type PasStage = 'back' | 'glance' | 'watch' | 'caught' | null;
export type Pas = TanukiGame & {
    stage: PasStage;
    /** Avancée dans l'escalier, de 0 (en bas) à 1 (sous le torii). */
    progress: number;
    beat: number;
    moving: boolean;
    caughtTimes: number;
    hold: (on: boolean) => void;
};

const wait = (value: number) => new Promise<void>(resolve => window.setTimeout(resolve, value));
const between = (low: number, high: number) => low + Math.random() * (high - low);

/** Point de l'escalier à une avancée donnée (repère du décor). */
export function stairPoint(progress: number) {
    const at = BOTTOM + progress * (PAS_TOP - BOTTOM);
    const low = STEPS[Math.floor(at)];
    const high = STEPS[Math.min(PAS_TOP, Math.floor(at) + 1)];
    const k = at - Math.floor(at);
    return { x: low.x + (high.x - low.x) * k, y: low.y + (high.y - low.y) * k, half: low.half + (high.half - low.half) * k, depth: low.depth + (high.depth - low.depth) * k };
}

export function usePas(summit: Place = PAS_SUMMIT, onWin?: (time: number) => void): Pas {
    const [phase, setPhase] = useState<Phase>('idle');
    const [stage, setStage] = useState<PasStage>(null);
    const [antic] = useAntics(phase, false);
    const [shown, setShown] = useState(BACK);
    const [progress, setProgress] = useState(0);
    const [beat, setBeat] = useState(0);
    const [moving, setMoving] = useState(false);
    const [caughtTimes, setCaughtTimes] = useState(0);
    const [time, setTime] = useState(0);
    const holding = useRef(false);
    const at = useRef(0);
    const stageRef = useRef<PasStage>(null);
    const watchSince = useRef(0);
    const began = useRef(0);
    const catches = useRef(0);
    const run = useRef(0);
    const alive = useRef(true);

    useEffect(() => {
        alive.current = true;
        return () => { alive.current = false; };
    }, []);

    const enter = useCallback((next: PasStage) => {
        stageRef.current = next;
        setStage(next);
    }, []);

    const finish = useCallback((won: boolean) => {
        run.current++;
        holding.current = false;
        setMoving(false);
        enter(null);
        setPhase(won ? 'won' : 'lost');
        if (!won) sfx('lose');
        if (won) {
            const spent = Math.round(performance.now() - began.current);
            setTime(spent);
            onWin?.(spent);
        }
    }, [enter, onWin]);

    /** Le cycle de Sumi : de dos (un, deux, trois…), coup d'œil, il se retourne et scrute, puis se détourne. */
    const cycle = useCallback(async (id: number) => {
        while (alive.current && run.current === id) {
            enter('back');
            // Une pulsation par mot, plus vive à mesure qu’on approche.
            const interval = between(510, 940) * (1 - 0.3 * at.current);
            for (const [index, pose] of [BACK, GOURD, BACK].entries()) {
                setBeat(index);
                // Un coup de taiko par mot, plus fort à mesure qu'on approche.
                sfx('step', at.current);
                setShown(pose);
                await wait(interval);
                if (!alive.current || run.current !== id) return;
            }
            enter('glance');
            setShown(GLANCE);
            await wait(between(380, 520));
            if (!alive.current || run.current !== id) return;
            enter('watch');
            sfx('turn');
            watchSince.current = performance.now();
            setShown(TURNED);
            await wait(200);
            if (!alive.current || run.current !== id) return;
            setShown(SCRUTINY);
            // Pendant qu'il scrute, la boucle d'images (plus bas) vérifie si l'on bouge.
            await wait(between(1100, 1700));
            if (run.current !== id || stageRef.current === 'caught') return;
            setShown(GLANCE);
            await wait(260);
        }
    }, [enter]);

    const caught = useCallback(async () => {
        const id = ++run.current;
        enter('caught');
        setShown(POINTING);
        sfx('miss');
        holding.current = false;
        setMoving(false);
        catches.current++;
        setCaughtTimes(catches.current);
        at.current = Math.max(0, at.current - KNOCK_BACK);
        setProgress(at.current);
        await wait(1400);
        if (run.current !== id || !alive.current) return;
        if (catches.current >= PAS_CATCHES) { finish(false); return; }
        cycle(id);
    }, [enter, cycle, finish]);

    // Boucle d'images pendant la partie : on avance tant que le bouton est tenu ; vu s'il regarde.
    useEffect(() => {
        if (phase !== 'play') return;
        let frame = 0;
        let last = performance.now();
        let painted = last;
        const tick = (now: number) => {
            const dt = Math.min(64, now - last);
            last = now;
            const stage = stageRef.current;
            if (holding.current && stage !== 'caught') {
                if (stage === 'watch') {
                    if (now - watchSince.current > GRACE) caught();
                } else {
                    at.current = Math.min(1, at.current + dt / CLIMB_MS);
                    // La jauge interpole entre deux mesures. Inutile de redessiner le décor à chaque image.
                    if (now - painted >= 80 || at.current === 1) {
                        setProgress(at.current);
                        painted = now;
                    }
                    if (at.current >= 1) { finish(true); return; }
                }
            }
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [phase, caught, finish]);

    const hold = useCallback((on: boolean) => {
        if (phase !== 'play' || stageRef.current === 'caught') on = false;
        if (!on) setProgress(at.current);
        holding.current = on;
        setMoving(on);
    }, [phase]);

    // Barre d'espace : maintenue, on monte.
    useEffect(() => {
        if (phase !== 'play') return;
        const down = (event: KeyboardEvent) => {
            if (event.code !== 'Space') return;
            if (event.target instanceof Element && event.target.closest('button:not(.sumi-pas-climb), input, textarea, a')) return;
            event.preventDefault();
            if (!event.repeat) hold(true);
        };
        const up = (event: KeyboardEvent) => { if (event.code === 'Space') hold(false); };
        const blur = () => hold(false);
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        window.addEventListener('blur', blur);
        return () => {
            window.removeEventListener('keydown', down);
            window.removeEventListener('keyup', up);
            window.removeEventListener('blur', blur);
        };
    }, [phase, hold]);

    const start = useCallback(() => {
        if (phase !== 'idle' && phase !== 'won' && phase !== 'lost') return;
        at.current = 0;
        catches.current = 0;
        setProgress(0);
        setCaughtTimes(0);
        setTime(0);
        began.current = performance.now();
        setPhase('play');
        cycle(++run.current);
    }, [phase, cycle]);

    const reset = useCallback(() => {
        run.current++;
        holding.current = false;
        setMoving(false);
        at.current = 0;
        setProgress(0);
        enter(null);
        setPhase('idle');
    }, [enter]);

    return {
        phase, stage, progress, beat, moving, caughtTimes, hold, start, reset, time,
        face: phase === 'play' ? shown : antic,
        place: summit, vanishing: false, puffs: [],
        // Le reste du contrat du cache-cache, sans objet ici.
        round: 0, caught: 0, tell: 'tail', objects: [], left: 0, best: 0, shaking: [], misses: caughtTimes, pick: () => {},
    };
}
