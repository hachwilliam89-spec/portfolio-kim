'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAntics, type Phase, type Place, type TanukiGame } from './useTanukiGame';
import { sfx } from '@/lib/sound';

/**
 * Miroir des grimaces (troisième défi de Sumi) : il enchaîne ses grimaces (planche de Kim), il faut les refaire
 * dans l'ordre avec les vignettes du tableau. À chaque manche réussie, il en ajoute une (3, puis 4, 5, 6) et va
 * un peu plus vite. Une erreur : il pointe du doigt en riant et rejoue la même suite. Trois erreurs : perdu.
 */

/** Images des six grimaces dans les planches du tanuki (TanukiPassage), et sa mine neutre entre deux. */
export const GRIMACES = [42, 43, 44, 45, 46, 47];
const NEUTRAL = 0;
const POINTING = 53;
export const GRIMACE_ROUNDS = 4;
export const GRIMACE_MISSES = 3;
const FIRST = 3;
/**
 * Pip, dans son coin, refait la grimace choisie par le visiteur (planche de Kim, Pip sans son ordi) :
 * événement écouté par PipCompanion, avec l'indice de la grimace, ou -1 pour une erreur (Pip fait « oh ! »).
 */
export const MIRROR_EVENT = 'sumi:mirror';
const mirror = (grimace: number) => window.dispatchEvent(new CustomEvent(MIRROR_EVENT, { detail: grimace }));

export type GrimaceStage = 'show' | 'repeat' | 'right' | 'wrong' | null;
export type Grimaces = TanukiGame & {
    stage: GrimaceStage;
    /** Longueur de la suite en cours, et combien de grimaces déjà refaites. */
    length: number;
    typed: number;
    /** Grimace montrée par Sumi (pendant la démonstration) ou refaite par le visiteur. */
    lit: number | null;
    missed: number;
    press: (grimace: number) => void;
};

const wait = (value: number) => new Promise<void>(resolve => window.setTimeout(resolve, value));

function grow(sequence: number[]) {
    let next = Math.floor(Math.random() * GRIMACES.length);
    // Jamais deux fois la même d'affilée : la suite se lit mieux.
    if (next === sequence.at(-1)) next = (next + 1 + Math.floor(Math.random() * (GRIMACES.length - 1))) % GRIMACES.length;
    return [...sequence, next];
}

export function useGrimaces(home: Place, onWin?: (misses: number) => void): Grimaces {
    const [phase, setPhase] = useState<Phase>('idle');
    const [stage, setStage] = useState<GrimaceStage>(null);
    const [antic] = useAntics(phase, false);
    const [shown, setShown] = useState(NEUTRAL);
    const [lit, setLit] = useState<number | null>(null);
    const [round, setRound] = useState(0);
    const [missed, setMissed] = useState(0);
    const [typed, setTyped] = useState(0);
    const sequence = useRef<number[]>([]);
    const [length, setLength] = useState(FIRST);
    const flash = useRef<number | undefined>(undefined);
    const busy = useRef(false);
    // Un retour au menu invalide les séquences encore en attente.
    const session = useRef(0);
    const alive = useRef(true);

    useEffect(() => {
        alive.current = true;
        return () => { alive.current = false; window.clearTimeout(flash.current); };
    }, []);

    /** Il montre la suite, une grimace après l'autre, puis attend le visiteur. */
    const show = useCallback(async (level: number) => {
        const ticket = session.current;
        busy.current = true;
        setStage('show');
        setTyped(0);
        setLit(null);
        setShown(NEUTRAL);
        await wait(700);
        const hold = 820 - level * 90;
        for (const grimace of sequence.current) {
            if (!alive.current || ticket !== session.current) return;
            setShown(GRIMACES[grimace]);
            setLit(grimace);
            sfx('wood');
            await wait(hold);
            if (!alive.current || ticket !== session.current) return;
            setShown(NEUTRAL);
            setLit(null);
            await wait(230);
        }
        if (!alive.current || ticket !== session.current) return;
        setStage('repeat');
        busy.current = false;
    }, []);

    const start = useCallback(() => {
        if (busy.current || (phase !== 'idle' && phase !== 'won' && phase !== 'lost')) return;
        let first: number[] = [];
        for (let index = 0; index < FIRST; index++) first = grow(first);
        sequence.current = first;
        setLength(FIRST);
        setRound(0);
        setMissed(0);
        setPhase('play');
        show(0);
    }, [phase, show]);

    const press = useCallback(async (grimace: number) => {
        const ticket = session.current;
        if (stage !== 'repeat' || busy.current) return;
        // Il fait la même grimace que le visiteur : c'est un miroir. Pip aussi.
        window.clearTimeout(flash.current);
        setShown(GRIMACES[grimace]);
        mirror(sequence.current[typed] === grimace ? grimace : -1);
        setLit(grimace);
        if (sequence.current[typed] === grimace) {
            sfx('wood');
            const done = typed + 1;
            setTyped(done);
            if (done < sequence.current.length) {
                // Le reflet reste visible, mais la touche suivante répond immédiatement.
                flash.current = window.setTimeout(() => {
                    setShown(NEUTRAL);
                    setLit(null);
                }, 260);
                return;
            }
            busy.current = true;
            setStage('right');
            sfx('bell');
            await wait(1000);
            if (!alive.current || ticket !== session.current) return;
            const next = round + 1;
            if (next >= GRIMACE_ROUNDS) {
                setStage(null);
                setPhase('won');
                busy.current = false;
                onWin?.(missed);
                return;
            }
            setRound(next);
            sequence.current = grow(sequence.current);
            setLength(sequence.current.length);
            show(next);
            return;
        }
        busy.current = true;
        setStage('wrong');
        sfx('miss');
        setShown(POINTING);
        const misses = missed + 1;
        setMissed(misses);
        await wait(1300);
        if (!alive.current || ticket !== session.current) return;
        if (misses >= GRIMACE_MISSES) {
            setStage(null);
            setPhase('lost');
            sfx('lose');
            busy.current = false;
            return;
        }
        show(round);
    }, [stage, typed, round, missed, show, onWin]);

    const reset = useCallback(() => {
        session.current++;
        busy.current = false;
        window.clearTimeout(flash.current);
        setStage(null);
        setPhase('idle');
    }, []);

    return {
        phase, stage, length, typed, lit, missed, press, start, reset,
        face: phase === 'play' ? shown : antic,
        place: home, vanishing: false, puffs: [],
        // Le reste du contrat du cache-cache, sans objet ici.
        round, caught: round, tell: 'tail', objects: [], left: 0, time: 0, best: 0, shaking: [], misses: missed, pick: () => {},
    };
}
