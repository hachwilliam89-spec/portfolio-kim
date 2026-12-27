import { MODES, parseMode, type Mode } from '../../night/game/mode.ts';
import { SKY_NAMES, type SkyName } from './skies.ts';

export { MODES, type Mode };

/** Les difficultés du vol. Le chrono avance pareil partout : voler vite rapporte un meilleur temps, au prix du risque. */
export const FLIGHT_RULES: Record<Mode, { lives: number; pace: number }> = {
    easy: { lives: 5, pace: .84 },
    normal: { lives: 3, pace: 1 },
    hard: { lives: 2, pace: 1.18 },
};

type Records = Partial<Record<SkyName, Partial<Record<Mode, number>>>>;
export type FlightLog = {
    mode: Mode;
    sky: SkyName;
    /** Meilleur temps (ms) par ciel et par difficulté. */
    best: Records;
    /** Points par ciel et difficulté. Seul un temps de défi peut ouvrir un ciel. */
    scores?: Records;
};
export const EMPTY_LOG: FlightLog = { mode: 'normal', sky: 'moon', best: {} };

const wonIn = (log: FlightLog, sky: SkyName) => Object.keys(log.best[sky] ?? {}).length > 0;

/** Un ciel s'ouvre quand le précédent est gagné. Un sceau obtenu avant les nouveaux ciels compte pour le premier. */
export function isOpen(log: FlightLog, sky: SkyName, sealed: boolean) {
    const before = SKY_NAMES[SKY_NAMES.indexOf(sky) - 1];
    return before === undefined || wonIn(log, before) || (before === 'moon' && sealed);
}

export function bestIn(log: FlightLog, sky: SkyName) {
    const times = Object.values(log.best[sky] ?? {});
    return times.length ? Math.min(...times) : undefined;
}

export function logVictory(log: FlightLog, time: number): FlightLog {
    const { sky, mode, best } = log;
    return { ...log, best: { ...best, [sky]: { ...best[sky], [mode]: Math.min(time, best[sky]?.[mode] ?? time) } } };
}

export function logScore(log: FlightLog, { sky, mode }: Pick<FlightLog, 'sky' | 'mode'>, score: number): FlightLog {
    const scores = log.scores;
    if (!Number.isSafeInteger(score) || score <= (scores?.[sky]?.[mode] ?? 0)) return log;
    return { ...log, scores: { ...scores, [sky]: { ...scores?.[sky], [mode]: score } } };
}

/** Une sauvegarde abîmée garde ce qui reste lisible. */
export function parseLog(raw: string | null, sealed: boolean): FlightLog {
    let saved: Partial<FlightLog> | null = null;
    try { saved = JSON.parse(raw ?? 'null'); } catch { /* illisible : on repart d'un carnet vide */ }
    if (!saved || typeof saved !== 'object') return EMPTY_LOG;
    let log: FlightLog = { ...EMPTY_LOG, mode: parseMode(saved.mode ?? null), best: {} };
    for (const sky of SKY_NAMES) for (const mode of MODES) {
        const score = saved.scores?.[sky]?.[mode];
        if (typeof score === 'number') log = logScore(log, { sky, mode }, score);
        const time = saved.best?.[sky]?.[mode];
        if (typeof time === 'number' && Number.isFinite(time) && time > 0) log.best[sky] = { ...log.best[sky], [mode]: time };
    }
    const sky = SKY_NAMES.find(name => name === saved.sky);
    return sky && isOpen(log, sky, sealed) ? { ...log, sky } : log;
}
