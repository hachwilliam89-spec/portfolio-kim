'use client';

import { useSyncExternalStore } from 'react';
import { parseMode, type Mode } from './game/mode.ts';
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

const MODE_KEY = 'night-mode';
let chosen: Mode | null = null;

function readMode(): Mode {
    if (chosen) return chosen;
    try { return parseMode(localStorage.getItem(MODE_KEY)); } catch { return 'normal'; }
}

export function saveMode(mode: Mode) {
    chosen = mode;
    try { localStorage.setItem(MODE_KEY, mode); } catch { /* le choix tient jusqu'à la fermeture de la page */ }
    window.dispatchEvent(new Event(EVENT));
}

export const useNightMode = () => useSyncExternalStore<Mode>(subscribe, readMode, () => 'normal');
export const useNightProgress = () => useSyncExternalStore(subscribe, read, () => EMPTY);
