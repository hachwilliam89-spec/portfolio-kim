import { useSyncExternalStore } from 'react';
import { readSumi } from '@/features/sumi/storage';
import { EMPTY_LOG, logScore, logVictory, parseLog, type FlightLog } from './rules';

const KEY = 'dragon-flights';
const EVENT = 'dragon:flights';
let cache: { raw: string | null; value: FlightLog } | null = null;
/** Le navigateur refuse d'écrire : le carnet tient jusqu'à la fermeture de la page. */
let pending: FlightLog | null = null;

export function readFlights(): FlightLog {
    if (pending) return pending;
    try {
        const raw = localStorage.getItem(KEY);
        if (!cache || raw !== cache.raw) cache = { raw, value: parseLog(raw, readSumi().seals.dragon !== undefined) };
    } catch { /* stockage fermé : on garde le dernier instantané */ }
    return cache?.value ?? EMPTY_LOG;
}

function write(value: FlightLog) {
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

export const saveFlightChoice = (choice: Partial<Pick<FlightLog, 'sky' | 'mode'>>) => write({ ...readFlights(), ...choice });
/** Inscrit le vol gagné. `flown` : le ciel et la difficulté du départ, que le joueur a pu changer depuis. */
export const recordFlight = (time: number, flown: Pick<FlightLog, 'sky' | 'mode'>) => {
    const { sky, mode } = readFlights();
    write({ ...logVictory({ ...readFlights(), sky: flown.sky, mode: flown.mode }, time), sky, mode });
};

export function recordScore(score: number, flown: Pick<FlightLog, 'sky' | 'mode'>) {
    const log = readFlights();
    const next = logScore(log, flown, score);
    if (log !== next) write(next);
}

const subscribe = (onChange: () => void) => {
    window.addEventListener(EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
        window.removeEventListener(EVENT, onChange);
        window.removeEventListener('storage', onChange);
    };
};
export const useFlights = () => useSyncExternalStore(subscribe, readFlights, () => EMPTY_LOG);
