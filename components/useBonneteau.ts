'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { HIDEOUTS } from './ink-hideouts';
import { STEPS, PASSAGE } from './ink-torii';
import { useAntics, type Phase, type Place, type Puff, type TanukiGame } from './useTanukiGame';
import { sfx } from '@/lib/sound';

/**
 * Bonneteau des bouilloires (deuxième défi de Sumi) : clin d'œil à son passé de bouilloire de temple.
 * Trois bouilloires de fonte sur une marche ; il saute dans l'une, elles se mélangent, on soulève celle où il
 * se cache. Trois trouvailles avant trois ratés pour gagner. Les échanges accélèrent à chaque manche.
 * Le hook parle le même langage que le cache-cache (phase, place, mimiques, bouffées) pour réutiliser le décor.
 */

export const WINS = 3;
export const MISSES = 3;
const ROUNDS = [
    { swaps: 4, ms: 560 },
    { swaps: 5, ms: 480 },
    { swaps: 6, ms: 420 },
    { swaps: 7, ms: 370 },
    { swaps: 9, ms: 320 },
];

/** La marche des bouilloires et leurs trois places, dans le repère du décor (1440 × 900). */
const STEP = STEPS[3];
export const KETTLE_SCALE = 1.45;
export const SLOTS = [-0.64, 0, 0.64].map(side => ({ x: PASSAGE.x + side * STEP.half, y: STEP.y + 2 }));
const KETTLE = HIDEOUTS.kettle[0];
/** Assis à sa place (bouilloire soulevée), ou perché sur le couvercle avant de sauter dedans. */
const SITTING = 172 * (0.14 + 0.86 * STEP.depth);
const onGround = (slot: number): Place => ({ x: SLOTS[slot].x, y: SLOTS[slot].y, height: SITTING });
const onLid = (slot: number): Place => ({ x: SLOTS[slot].x, y: SLOTS[slot].y - KETTLE.height * KETTLE_SCALE * 0.78, height: SITTING });

export type Stage = 'shuffle' | 'guess' | 'reveal' | null;
/** Un mélange : l'ordre de départ (bouilloire par place), les échanges de places, leur durée. */
export type Shuffle = { run: number; from: number[]; swaps: [number, number][]; ms: number };

export type Bonneteau = TanukiGame & {
    stage: Stage;
    /** Bouilloire posée à chaque place. */
    order: number[];
    shuffle: Shuffle | null;
    lifted: number[];
    wins: number;
    missed: number;
    choose: (kettle: number) => void;
    inside: number;
};

const wait = (value: number) => new Promise<void>(resolve => window.setTimeout(resolve, value));

export function useBonneteau(home: Place, onWin?: (misses: number) => void): Bonneteau {
    const [phase, setPhase] = useState<Phase>('idle');
    const [stage, setStage] = useState<Stage>(null);
    const [face, setPose] = useAntics(phase, false);
    const [place, setPlace] = useState(home);
    const [vanishing, setVanishing] = useState(false);
    const [puffs, setPuffs] = useState<Puff[]>([]);
    const [order, setOrder] = useState([0, 1, 2]);
    const [shuffle, setShuffle] = useState<Shuffle | null>(null);
    const [lifted, setLifted] = useState<number[]>([]);
    const [wins, setWins] = useState(0);
    const [missed, setMissed] = useState(0);
    const hidden = useRef(1);
    // Copie lisible au rendu (outils de développement, tests) de la bouilloire où il se cache.
    const [inside, setInside] = useState(1);
    const orderRef = useRef([0, 1, 2]);
    const busy = useRef(false);
    // Un retour au menu invalide les séquences encore en attente.
    const session = useRef(0);
    const alive = useRef(true);
    const run = useRef(0);

    useEffect(() => {
        alive.current = true;
        return () => { alive.current = false; };
    }, []);

    const puff = useCallback((at: Place) => {
        const id = ++run.current;
        setPuffs(list => [...list.slice(-5), { x: at.x, y: at.y - at.height * 0.45, size: at.height / 172, run: id }]);
        window.setTimeout(() => alive.current && setPuffs(list => list.filter(item => item.run !== id)), 1250);
    }, []);

    /** Il grimpe sur sa bouilloire, pose la feuille, saute dedans ; puis les bouilloires se mélangent. */
    const hideAndShuffle = useCallback(async (round: number) => {
        const ticket = session.current;
        const slot = orderRef.current.indexOf(hidden.current);
        setLifted([]);
        setPlace(onLid(slot));
        setVanishing(false);
        setPose({ phase: 'leaf', index: 0 });
        setPhase('leaf');
        setStage(null);
        await wait(900);
        if (!alive.current || ticket !== session.current) return;
        setVanishing(true);
        puff(onLid(slot));
        await wait(420);
        if (!alive.current || ticket !== session.current) return;
        const { swaps: count, ms: speed } = ROUNDS[Math.min(round, ROUNDS.length - 1)];
        const swaps: [number, number][] = [];
        const next = [...orderRef.current];
        // Sumi bouge dès le départ. Aucun aller-retour immédiat.
        const pairs: [number, number][] = [[0, 1], [1, 2], [0, 2]];
        for (let index = 0; index < count; index++) {
            const choices = pairs.filter(pair => index ? pair !== swaps[index - 1] : pair.includes(slot));
            const pair = choices[Math.floor(Math.random() * choices.length)];
            const [a, b] = pair;
            swaps.push(pair);
            [next[a], next[b]] = [next[b], next[a]];
        }
        setShuffle({ run: run.current, from: orderRef.current, swaps, ms: speed });
        orderRef.current = next;
        setOrder(next);
        setPhase('hunt');
        setStage('shuffle');
        // Les bouilloires tintent à chaque échange.
        swaps.forEach((_, index) => window.setTimeout(() => alive.current && sfx('clink'), index * speed + speed * 0.4));
        await wait(count * speed + 150);
        if (!alive.current || ticket !== session.current) return;
        setShuffle(null);
        setStage('guess');
        busy.current = false;
    }, [puff, setPose]);

    const start = useCallback(() => {
        if (busy.current || (phase !== 'idle' && phase !== 'won' && phase !== 'lost')) return;
        busy.current = true;
        setWins(0);
        setMissed(0);
        hidden.current = Math.floor(Math.random() * 3);
        setInside(hidden.current);
        hideAndShuffle(0);
    }, [phase, hideAndShuffle]);

    const choose = useCallback(async (kettle: number) => {
        const ticket = session.current;
        if (stage !== 'guess' || busy.current) return;
        busy.current = true;
        setStage('reveal');
        setLifted([kettle]);
        sfx('clink');
        const slot = orderRef.current.indexOf(hidden.current);
        const right = kettle === hidden.current;
        let score = { wins, missed };
        if (right) {
            setPlace(onGround(slot));
            setVanishing(false);
            setPhase('caught');
            score = { wins: wins + 1, missed };
            sfx('found');
            setWins(score.wins);
        } else {
            await wait(550);
            if (!alive.current || ticket !== session.current) return;
            setLifted([kettle, hidden.current]);
            setPlace(onGround(slot));
            setVanishing(false);
            setPhase('peek');
            score = { wins, missed: missed + 1 };
            sfx('miss');
            setMissed(score.missed);
        }
        await wait(1300);
        if (!alive.current || ticket !== session.current) return;
        if (score.wins >= WINS || score.missed >= MISSES) {
            setStage(null);
            setPhase(score.wins >= WINS ? 'won' : 'lost');
            if (score.wins >= WINS) onWin?.(score.missed);
            else sfx('lose');
            busy.current = false;
            return;
        }
        hideAndShuffle(score.wins + score.missed);
    }, [stage, wins, missed, hideAndShuffle, onWin]);

    const reset = useCallback(() => {
        session.current++;
        busy.current = false;
        setShuffle(null);
        setPuffs([]);
        setLifted([]);
        setStage(null);
        setPlace(home);
        setVanishing(false);
        setPhase('idle');
    }, [home]);

    return {
        phase, stage, face, place, vanishing, puffs, order, shuffle, lifted, wins, missed, start, choose, reset, inside,
        // Le reste du contrat du cache-cache, sans objet ici.
        round: wins + missed, caught: wins, tell: 'tail', objects: [], left: 0, time: 0, best: 0, shaking: [], misses: missed, pick: () => {},
    };
}
