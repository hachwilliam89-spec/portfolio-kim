'use client';

import { useSyncExternalStore } from 'react';

/**
 * Ce que Sumi, le gardien des pages perdues (le tanuki de la 404), retient du visiteur, dans ce navigateur :
 * les défis gagnés (un sceau chacun, avec le meilleur score), les fragments de sa légende déjà découverts,
 * et son carnet de dettes (les pages rendues). Les récompenses de l'accueil se lisent ici.
 */

export type Defi = 'cache' | 'bonneteau' | 'grimaces' | 'pas' | 'dragon';
export const DEFIS: Defi[] = ['cache', 'bonneteau', 'grimaces', 'pas', 'dragon'];
/**
 * Les quatre défis du tanuki lui-même : les gagner tous scelle son amitié (fragment 7, visite nocturne près de Pip).
 * Le Dragon céleste, ajouté ensuite, n'est pas exigé : un visiteur qui avait les quatre sceaux les garde.
 */
export const FRIENDSHIP: Defi[] = ['cache', 'bonneteau', 'grimaces', 'pas'];
/** Le caractère gravé sur le sceau de chaque défi : cacher, bouilloire, visage, pas, dragon. */
export const SEAL_KANJI: Record<Defi, string> = { cache: '隠', bonneteau: '釜', grimaces: '顔', pas: '歩', dragon: '龍' };

export type LedgerEntry = { path: string; at: number; defi: Defi; score: number };
export type SumiProgress = {
    /** Meilleur score par défi gagné : temps en ms (cache-cache, un deux trois, dragon), erreurs (bonneteau, grimaces). */
    seals: Partial<Record<Defi, number>>;
    /** Fragments de la légende découverts (0 à 7). */
    fragments: number[];
    /** Les dernières pages rendues, la plus récente d'abord. */
    ledger: LedgerEntry[];
};

/** Toujours lisibles : le début de la légende, sur le rouleau d'accueil. */
export const OPENING = [0, 1];
export const FRAGMENTS = 8;

const KEY = 'sumi-progress';
const EVENT = 'sumi:progress';
const EMPTY: SumiProgress = { seals: {}, fragments: OPENING, ledger: [] };

let cache: { raw: string | null; value: SumiProgress } = { raw: null, value: EMPTY };

export function readSumi(): SumiProgress {
    let raw: string | null = null;
    try { raw = localStorage.getItem(KEY); } catch { /* navigation privée */ }
    if (raw === cache.raw) return cache.value;
    let value = EMPTY;
    try {
        const parsed = raw ? JSON.parse(raw) as Partial<SumiProgress> : null;
        if (parsed) value = { seals: parsed.seals ?? {}, fragments: [...new Set([...OPENING, ...(parsed.fragments ?? [])])].sort(), ledger: parsed.ledger ?? [] };
    } catch { /* carnet illisible : on repart d'une page blanche */ }
    cache = { raw, value };
    return value;
}

/**
 * Un défi gagné : le sceau (et le meilleur score), une ligne au carnet, et les fragments qu'il dévoile.
 * Première victoire : comment Sumi rend les pages (3, 4, 8). Cache-cache : ses métamorphoses (5).
 * Bonneteau : son passé de bouilloire (6). Grimaces et « un, deux, trois » : le début de la légende seulement.
 * Tous les sceaux : son amitié avec Pip (7), et Sumi vient dormir près de Pip la nuit, sur l'accueil.
 * Renvoie les fragments nouvellement découverts.
 */
export function recordVictory(defi: Defi, score: number, path: string) {
    const before = readSumi();
    const best = before.seals[defi];
    // Plus petit, c'est mieux, pour tous les défis.
    const better = best === undefined || score < best;
    const seals = { ...before.seals, [defi]: better ? score : best };
    const unlock = [2, 3, 7, ...(defi === 'cache' ? [4] : defi === 'bonneteau' ? [5] : [])];
    if (FRIENDSHIP.every(name => seals[name] !== undefined)) unlock.push(6);
    const fresh = unlock.filter(index => !before.fragments.includes(index));
    const next: SumiProgress = {
        seals,
        fragments: [...new Set([...before.fragments, ...unlock])].sort(),
        ledger: [{ path, at: Date.now(), defi, score }, ...before.ledger].slice(0, 6),
    };
    try {
        localStorage.setItem(KEY, JSON.stringify(next));
        window.dispatchEvent(new Event(EVENT));
    } catch { /* sans stockage, la victoire compte pour cette visite seulement */ }
    return { progress: next, fresh, firstSeal: best === undefined, record: better && best !== undefined };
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
