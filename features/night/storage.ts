'use client';

import { useSyncExternalStore } from 'react';
import { EMPTY, parseProgress, withPearl, type NightProgress } from './progress.ts';

const KEY = 'night-pearls';
const EVENT = 'night:pearls';
let cache: { raw: string | null; value: NightProgress } = { raw: null, value: EMPTY };
/** Sans accès au stockage, les perles restent au moins acquises jusqu'à la fermeture de la page. */
let pending: NightProgress | null = null;

function read(): NightProgress {
    if (pending) return pending;
    try {
        const raw = localStorage.getItem(KEY);
        if (raw !== cache.raw) cache = { raw, value: parseProgress(raw) };
    } catch { /* on garde le dernier instantané */ }
    return cache.value;
}

export function savePearl(chapter: string, rank: number) {
    const before = read(), value = withPearl(before, chapter, rank);
    if (value === before) return;
    try {
        const raw = JSON.stringify(value);
        localStorage.setItem(KEY, raw);
        cache = { raw, value };
        pending = null;
    } catch {
        pending = value;
    }
    window.dispatchEvent(new Event(EVENT));
}

const subscribe = (onChange: () => void) => {
    window.addEventListener(EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
        window.removeEventListener(EVENT, onChange);
        window.removeEventListener('storage', onChange);
    };
};

export const useNightProgress = () => useSyncExternalStore(subscribe, read, () => EMPTY);
