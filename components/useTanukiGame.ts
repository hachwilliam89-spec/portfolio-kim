'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DURATION, GOAL, PENALTY, makeRound, saveBest, tellOf, type Placed, type Tell } from './tanuki-game';
import { sfx } from '@/lib/sound';

/**
 * État du cache-cache de la page 404, partagé entre le décor (TanukiPassage) et le tableau de jeu (TanukiHud).
 * idle : il est assis, on clique pour jouer ; leaf : il pose sa feuille ; hunt : il est caché parmi les objets ;
 * caught : on l'a trouvé, il grimace ; peek : il se montre là où on ne l'a pas cherché (bonneteau) ;
 * play : un défi qui choisit lui-même ses images (grimaces, un deux trois) ;
 * won / lost : fin de partie.
 */
export type Phase = 'idle' | 'leaf' | 'hunt' | 'caught' | 'peek' | 'play' | 'won' | 'lost';
/** Où se tient le tanuki : son pied, au centre, et sa hauteur (repère du décor 1440 × 900). */
export type Place = { x: number; y: number; height: number };
export type Puff = { x: number; y: number; size: number; run: number };

export type TanukiGame = {
    phase: Phase;
    round: number;
    caught: number;
    tell: Tell;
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
    misses: number;
    start: () => void;
    pick: (item: Placed) => void;
    /** Retour au repos, sur sa marche (pour choisir un autre défi). */
    reset: () => void;
};

/** En mouvement réduit, les temps morts sont raccourcis. */
const ms = (value: number) => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(value, 120) : value;
const wait = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms));

// Première planche : expressions 0 à 5. Deuxième : surprise, cachette, clin d'œil,
// fou rire, cabriole et révérence. Troisième : chapeau, œil qui épie, rire étouffé,
// rire à deux mains, grimace et salut. Les pauses longues laissent respirer le dessin.
export const antics: Record<Phase, [number, number][]> = {
    idle: [[0, 1700], [5, 420], [12, 240], [13, 370], [7, 540], [13, 310], [8, 820], [0, 2100], [14, 380], [15, 440], [9, 650]],
    // La feuille fait partie du dessin, jusque sur le chapeau. La première transformation dure 750 ms.
    leaf: [[18, 90], [19, 110], [20, 85], [21, 80], [22, 100], [23, 80], [24, 80], [25, 300]],
    hunt: [],
    caught: [[26, 150], [27, 260], [28, 180], [29, 180], [30, 130]],
    // Bonneteau : on a soulevé la mauvaise bouilloire, il sort de la sienne en se moquant.
    peek: [[17, 320], [15, 380], [9, 650]],
    play: [],
    // Le score est celui du visiteur. Vaincu, le tanuki boude, puis finit par saluer.
    won: [[38, 440], [39, 920], [40, 440], [41, 1180], [40, 250], [29, 380], [17, 680], [11, 870], [0, 2450]],
    lost: [[30, 340], [31, 370], [32, 180], [33, 250], [34, 160], [35, 155], [36, 270], [37, 220],
        [36, 240], [37, 340], [35, 180], [34, 160], [33, 320], [32, 280], [15, 560], [8, 2050]],
};

/**
 * Les mimiques du tanuki selon la phase (planches de Kim) : renvoie l'image affichée et de quoi relancer la
 * séquence d'une phase. Partagé par les défis (cache-cache, bonneteau).
 */
export function useAntics(phase: Phase, animateIdle = true) {
    const [pose, setPose] = useState({ phase, index: 0 });
    const sequence = antics[phase];
    const index = pose.phase === phase ? pose.index : 0;
    const face = sequence[index]?.[0] ?? 0;
    useEffect(() => {
        if (phase === 'idle' && !animateIdle) return;
        if (!sequence.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const next = (index + 1) % sequence.length;
        if (!next && phase !== 'idle' && phase !== 'lost') return;
        const timer = window.setTimeout(() => setPose({ phase, index: next }), sequence[index][1]);
        return () => window.clearTimeout(timer);
    }, [phase, sequence, index, animateIdle]);
    return [face, setPose] as const;
}

/** home : sa place au repos (une marche), et celle de la fin (sous le torii). */
/** onWin : appelé une fois la partie gagnée, avec le temps mis (ms). */
export function useTanukiGame(home: Place, summit: Place, onWin?: (time: number) => void): TanukiGame {
    const [phase, setPhase] = useState<Phase>('idle');
    const [round, setRound] = useState(0);
    const [caught, setCaught] = useState(0);
    const [objects, setShown] = useState<Placed[]>([]);
    const shown = useRef<Placed[]>([]);
    const setObjects = useCallback((list: Placed[]) => { shown.current = list; setShown(list); }, []);
    const [place, setPlace] = useState(home);
    const [face, setPose] = useAntics(phase);
    const [vanishing, setVanishing] = useState(false);
    const [puffs, setPuffs] = useState<Puff[]>([]);
    const [left, setLeft] = useState(DURATION);
    const [time, setTime] = useState(0);
    const [best, setBest] = useState(0);
    const [misses, setMisses] = useState(0);
    const [shaking, setShaking] = useState<number[]>([]);
    const run = useRef(0);
    const remaining = useRef(DURATION);
    const deadline = useRef(0);
    const busy = useRef(false);
    // Un retour au menu invalide les séquences encore en attente.
    const session = useRef(0);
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
    /** Pip sursaute et le cherche des yeux (même événement que l'oiseau du pin). */
    const lookAt = () => {
        const tanuki = [...document.querySelectorAll('[data-tanuki]')].find(node => node.getBoundingClientRect().width > 0);
        if (tanuki) window.dispatchEvent(new CustomEvent('ink:bird-flight', { detail: { bird: tanuki, duration: 1600 } }));
    };

    /** Il pose la feuille sur sa tête, disparaît dans une bouffée d'encre et devient un des objets. */
    const hide = useCallback(async (from: Place, next: number) => {
        const ticket = session.current;
        setRound(next);
        setPose({ phase: 'leaf', index: 0 });
        setPhase('leaf');
        await wait(ms(750));
        if (!alive.current || ticket !== session.current) return;
        setVanishing(true);
        puff(from);
        await wait(ms(380));
        if (!alive.current || ticket !== session.current) return;
        setObjects(makeRound(next));
        setPhase('hunt');
        deadline.current = performance.now() + remaining.current;
        busy.current = false;
    }, [puff, setObjects, setPose]);

    const start = useCallback(() => {
        if (busy.current || phase === 'leaf' || phase === 'hunt' || phase === 'caught') return;
        busy.current = true;
        remaining.current = DURATION;
        setLeft(DURATION);
        setCaught(0);
        setMisses(0);
        setShaking([]);
        hide(place, 0);
    }, [phase, place, hide]);

    // Le sablier ne coule que pendant la chasse.
    useEffect(() => {
        if (phase !== 'hunt') return;
        const timer = window.setInterval(() => {
            const rest = Math.max(0, deadline.current - performance.now());
            setLeft(rest);
            if (rest > 0 || busy.current) return;
            // Perdu : il se montre là où il se cachait, narquois, puis remonte s'asseoir sous le torii.
            busy.current = true;
            remaining.current = 0;
            const found = shown.current.find(item => item.tanuki);
            if (found) {
                const at = { x: found.x, y: found.y, height: 150 * found.scale };
                puff(at);
                setPlace(at);
            }
            setObjects([]);
            setVanishing(false);
            setPhase('lost');
            sfx('lose');
            window.setTimeout(lookAt, 300);
            busy.current = false;
        }, 100);
        return () => window.clearInterval(timer);
    }, [phase, puff, setObjects]);

    const pick = useCallback(async (item: Placed) => {
        const ticket = session.current;
        if (phase !== 'hunt' || busy.current) return;
        if (deadline.current <= performance.now() || shaking.includes(item.id)) return;
        if (!item.tanuki) {
            // Une vraie lanterne : toc ! Elle tremble et le sablier perd quelques secondes.
            deadline.current -= PENALTY;
            setMisses(n => n + 1);
            sfx('miss');
            setShaking(list => [...list, item.id]);
            window.setTimeout(() => alive.current && ticket === session.current && setShaking(list => list.filter(id => id !== item.id)), 500);
            return;
        }
        busy.current = true;
        remaining.current = Math.max(0, deadline.current - performance.now());
        setLeft(remaining.current);
        const at = { x: item.x, y: item.y, height: 150 * item.scale };
        puff(at);
        setObjects([]);
        setPlace(at);
        setVanishing(false);
        sfx('found');
        const count = caught + 1;
        setCaught(count);
        setPhase('caught');
        window.setTimeout(lookAt, 120);
        await wait(ms(900));
        if (!alive.current || ticket !== session.current) return;
        if (count < GOAL) {
            hide(at, round + 1);
            return;
        }
        // Gagné : il rend la page et remonte bouder sous le torii.
        const spent = DURATION - remaining.current;
        setTime(spent);
        setVanishing(true);
        puff(at);
        await wait(ms(380));
        if (!alive.current || ticket !== session.current) return;
        setBest(saveBest(spent));
        onWin?.(spent);
        setPlace(summit);
        puff(summit);
        setVanishing(false);
        setPhase('won');
        window.setTimeout(lookAt, 200);
        busy.current = false;
    }, [phase, caught, round, hide, puff, summit, setObjects, shaking, onWin]);

    const reset = useCallback(() => {
        session.current++;
        busy.current = false;
        setShaking([]);
        setPuffs([]);
        setObjects([]);
        setPlace(home);
        setVanishing(false);
        setPhase('idle');
    }, [home, setObjects]);

    return { phase, round, caught, tell: tellOf(round), objects, place, face, vanishing, puffs, left, time, best, shaking, misses, start, pick, reset };
}
