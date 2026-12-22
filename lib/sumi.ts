'use client';

import { useSyncExternalStore } from 'react';

import { applyVictory, EMPTY, parseProgress, type Defi, type SumiProgress } from '../features/sumi/progress.ts';
export { CHALLENGES, DEFIS, FRAGMENTS, isFriend, type Defi, type SumiProgress } from '../features/sumi/progress.ts';

const KEY = 'sumi-progress';
const EVENT = 'sumi:progress';
let cache: { raw: string | null; value: SumiProgress } = { raw: null, value: EMPTY };
let pending: SumiProgress | null = null;

export function readSumi(): SumiProgress {
    // Une écriture refusée ne doit pas être écrasée par une ancienne sauvegarde.
    if (pending) return pending;
    try {
        const raw = localStorage.getItem(KEY);
        if (raw !== cache.raw) cache = { raw, value: parseProgress(raw) };
    } catch {
        // Même sans accès au stockage, React doit retrouver le dernier instantané stable.
    }
    return cache.value;
}

export function recordVictory(defi: Defi, score: number, path: string) {
    const result = applyVictory(readSumi(), { defi, score, path, at: Date.now() });
    const value = result.progress;
    try {
        const raw = JSON.stringify(value);
        localStorage.setItem(KEY, raw);
        cache = { raw, value };
        pending = null;
    } catch {
        pending = value;
    }
    window.dispatchEvent(new Event(EVENT));
    return result;
}

const subscribe = (onChange: () => void) => {
    window.addEventListener(EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
        window.removeEventListener(EVENT, onChange);
        window.removeEventListener('storage', onChange);
    };
};

/** La progression, vide au rendu serveur, relue dès qu'un défi est gagné (même dans un autre onglet). */
export function useSumi() {
    return useSyncExternalStore(subscribe, readSumi, () => EMPTY);
}
