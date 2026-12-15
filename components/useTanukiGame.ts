'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DURATION, GOAL, HINTS, PENALTY, makeRound, readBest, saveBest, tellsOf, type Mode, type Placed, type Tell } from './tanuki-game';

/**
 * État du cache-cache de la page 404, partagé entre le décor (TanukiPassage) et le tableau de jeu (TanukiHud).
 * idle : il est assis, on clique pour jouer ; leaf : il pose sa feuille ; hunt : il est caché parmi les objets ;
 * caught : on l'a trouvé, il grimace ; won / lost : fin de partie.
 */
export type Phase = 'idle' | 'leaf' | 'hunt' | 'caught' | 'won' | 'lost';
/** Où se tient le tanuki : son pied, au centre, et sa hauteur (repère du décor 1440 × 900). */
export type Place = { x: number; y: number; height: number };
export type Puff = { x: number; y: number; size: number; run: number };

export type TanukiGame = {
    phase: Phase;
    mode: Mode;
    round: number;
    caught: number;
    tells: readonly Tell[];
    objects: Placed[];
    place: Place;
    face: number;
    vanishing: boolean;
    puffs: Puff[];
    /** Temps restant (ms), rafraîchi pendant la chasse. */
    left: number;
    /** Temps mis pour les 8 prises, et le record de ce navigateur. */
    time: number;
    best: number;
    shaking: number[];
    errors: number;
    score: number;
    streak: number;
    lastPoints: number;
    hintsLeft: number;
    hintedId: number | null;
    newBest: boolean;
    start: (mode?: Mode) => void;
    hint: () => void;
    pick: (item: Placed) => void;
};

/** En mouvement réduit, les temps morts sont raccourcis. */
const ms = (value: number) => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(value, 120) : value;
const wait = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms));

/** home : sa place au repos (une marche), et celle de la fin (sous le torii). */
export function useTanukiGame(home: Place, summit: Place): TanukiGame {
    const [phase, setPhase] = useState<Phase>('idle');
    const [mode, setMode] = useState<Mode>('timed');
    const [round, setRound] = useState(0);
    const [caught, setCaught] = useState(0);
    const [objects, setShown] = useState<Placed[]>([]);
    const shown = useRef<Placed[]>([]);
    const setObjects = useCallback((list: Placed[]) => { shown.current = list; setShown(list); }, []);
    const [place, setPlace] = useState(home);
    const [face, setFace] = useState(0);
    const [vanishing, setVanishing] = useState(false);
    const [puffs, setPuffs] = useState<Puff[]>([]);
    const [left, setLeft] = useState(DURATION);
    const [time, setTime] = useState(0);
    const [best, setBest] = useState(0);
    const [shaking, setShaking] = useState<number[]>([]);
    const [errors, setErrors] = useState(0);
    const [score, setScore] = useState(0);
    const [streak, setStreak] = useState(0);
    const [lastPoints, setLastPoints] = useState(0);
    const [hintsLeft, setHintsLeft] = useState(HINTS);
    const [hintedId, setHintedId] = useState<number | null>(null);
    const [newBest, setNewBest] = useState(false);
    const hints = useRef({ left: HINTS, round: -1 });
    const run = useRef(0);
    const remaining = useRef(DURATION);
    const deadline = useRef(0);
    const busy = useRef(false);
    const alive = useRef(true);

    useEffect(() => {
        alive.current = true;
        return () => { alive.current = false; };
    }, []);

    const puff = useCallback((at: Place) => {
        const id = ++run.current;
        setPuffs(list => [...list.slice(-5), { x: at.x, y: at.y - at.height * 0.45, size: at.height / 172, run: id }]);
        // Une fois diluée dans le papier, la bouffée quitte la page (son filtre ne coûte plus rien).
        window.setTimeout(() => alive.current && setPuffs(list => list.filter(item => item.run !== id)), 1400);
    }, []);
    const grimace = () => setFace(current => (current + 1 + Math.floor(Math.random() * 5)) % 6);
    /** Pip sursaute et le cherche des yeux (même événement que l'oiseau du pin). */
    const lookAt = () => {
        const tanuki = [...document.querySelectorAll('[data-tanuki]')].find(node => node.getBoundingClientRect().width > 0);
        if (tanuki) window.dispatchEvent(new CustomEvent('ink:bird-flight', { detail: { bird: tanuki, duration: 1600 } }));
    };

    /** Il pose la feuille sur sa tête, disparaît dans une bouffée d'encre et devient un des objets. */
    const hide = useCallback(async (from: Place, next: number, previous?: Placed) => {
        setHintedId(null);
        setPhase('leaf');
        await wait(ms(750));
        if (!alive.current) return;
        setVanishing(true);
        puff(from);
        await wait(ms(380));
        if (!alive.current) return;
        setRound(next);
        setObjects(makeRound(next, Math.random, previous));
        setPhase('hunt');
        deadline.current = performance.now() + remaining.current;
        busy.current = false;
    }, [puff, setObjects]);

    const start = useCallback((nextMode = mode) => {
        if (busy.current || phase === 'leaf' || phase === 'hunt' || phase === 'caught') return;
        busy.current = true;
        remaining.current = DURATION;
        setLeft(DURATION);
        setMode(nextMode);
        setCaught(0);
        setErrors(0);
        setScore(0);
        setStreak(0);
        setLastPoints(0);
        setNewBest(false);
        setBest(readBest());
        hints.current = { left: HINTS, round: -1 };
        setHintsLeft(HINTS);
        setShaking([]);
        hide(place, 0);
    }, [phase, place, hide, mode]);

    const lose = useCallback(() => {
        busy.current = true;
        remaining.current = 0;
        setLeft(0);
        const found = shown.current.find(item => item.tanuki);
        if (found) {
            const at = { x: found.x, y: found.y, height: 150 * found.scale };
            puff(at);
            setPlace(at);
        }
        setObjects([]);
        setFace(5);
        setVanishing(false);
        setPhase('lost');
        window.setTimeout(lookAt, 300);
        busy.current = false;
    }, [puff, setObjects]);

    // Le sablier ne coule que pendant la recherche du mode chrono.
    useEffect(() => {
        if (phase !== 'hunt' || mode !== 'timed') return;
        const timer = window.setInterval(() => {
            if (busy.current) return;
            const rest = Math.max(0, deadline.current - performance.now());
            if (rest === 0) lose();
            else setLeft(rest);
        }, 100);
        return () => window.clearInterval(timer);
    }, [phase, mode, lose]);

    const hint = useCallback(() => {
        if (phase !== 'hunt' || busy.current || hints.current.left === 0 || hints.current.round === round) return;
        if (mode === 'timed' && performance.now() >= deadline.current) { lose(); return; }
        const target = shown.current.find(item => item.tanuki);
        if (!target) return;
        hints.current = { left: hints.current.left - 1, round };
        setHintsLeft(hints.current.left);
        setHintedId(target.id);
        setStreak(0);
    }, [phase, round, mode, lose]);

    const pick = useCallback(async (item: Placed) => {
        if (phase !== 'hunt' || busy.current || !shown.current.includes(item) || shaking.includes(item.id)) return;
        if (mode === 'timed' && performance.now() >= deadline.current) { lose(); return; }
        if (!item.tanuki) {
            // Une vraie lanterne : toc ! Elle tremble et le sablier perd quelques secondes.
            setErrors(count => count + 1);
            setStreak(0);
            if (mode === 'timed') {
                deadline.current -= PENALTY;
                const rest = deadline.current - performance.now();
                if (rest <= 0) { lose(); return; }
                setLeft(rest);
            }
            setShaking(list => [...list, item.id]);
            window.setTimeout(() => alive.current && setShaking(list => list.filter(id => id !== item.id)), 500);
            return;
        }
        busy.current = true;
        if (mode === 'timed') remaining.current = Math.max(0, deadline.current - performance.now());
        setLeft(remaining.current);
        const at = { x: item.x, y: item.y, height: 150 * item.scale };
        puff(at);
        setObjects([]);
        setPlace(at);
        grimace();
        setVanishing(false);
        const helped = hints.current.round === round;
        const chain = helped ? 0 : streak + 1;
        const points = helped ? 50 : 100 * Math.min(chain, 4);
        setStreak(chain);
        setLastPoints(points);
        setScore(total => total + points);
        const count = caught + 1;
        setCaught(count);
        setPhase('caught');
        window.setTimeout(lookAt, 120);
        await wait(ms(900));
        if (!alive.current) return;
        if (count < GOAL) {
            hide(at, round + 1, item);
            return;
        }
        // Gagné : il rend la page et remonte rire sous le torii.
        const spent = DURATION - remaining.current;
        setTime(spent);
        if (mode === 'timed' && hints.current.left === HINTS) {
            const previousBest = readBest();
            setNewBest(!previousBest || spent < previousBest);
            setBest(saveBest(spent));
        }
        setVanishing(true);
        puff(at);
        await wait(ms(380));
        if (!alive.current) return;
        setPlace(summit);
        puff(summit);
        setFace(2);
        setVanishing(false);
        setPhase('won');
        window.setTimeout(lookAt, 200);
        busy.current = false;
    }, [phase, caught, round, mode, shaking, streak, hide, lose, puff, summit, setObjects]);

    return { phase, mode, round, caught, tells: tellsOf(round), objects, place, face, vanishing, puffs, left, time, best, shaking, errors, score, streak, lastPoints, hintsLeft, hintedId, newBest, start, hint, pick };
}
