/**
 * Ce que Sumi, le gardien des pages perdues (le tanuki de la 404), retient du visiteur, dans ce navigateur :
 * les défis gagnés (un sceau chacun, avec le meilleur score), les fragments de sa légende déjà découverts,
 * et son carnet de dettes (les pages rendues). Les récompenses de l'accueil se lisent ici.
 */

/** Le dragon reste indépendant des quatre sceaux d’amitié déjà acquis. */
export const CHALLENGES = {
    cache:     { seal: '隠', score: 'time',   friendship: true,  fragments: [4] },
    bonneteau: { seal: '釜', score: 'errors', friendship: true,  fragments: [5] },
    grimaces:  { seal: '顔', score: 'errors', friendship: true,  fragments: [] },
    pas:       { seal: '歩', score: 'time',   friendship: true,  fragments: [] },
    dragon:    { seal: '龍', score: 'time',   friendship: false, fragments: [] },
} as const;

export type Defi = keyof typeof CHALLENGES;
export const DEFIS = Object.keys(CHALLENGES) as Defi[];
const FRIENDSHIP = DEFIS.filter(name => CHALLENGES[name].friendship);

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

export const EMPTY: SumiProgress = { seals: {}, fragments: OPENING, ledger: [] };

export function isFriend(progress: Pick<SumiProgress, 'seals'>) {
    return FRIENDSHIP.every(name => progress.seals[name] !== undefined);
}

export function applyVictory(before: SumiProgress, entry: LedgerEntry) {
    const { defi, score } = entry;
    const best = before.seals[defi];
    // Les temps et les nombres d’erreurs se minimisent, même quand le meilleur score vaut zéro.
    const record = best !== undefined && score < best;
    const seals = { ...before.seals, [defi]: Math.min(score, best ?? score) };
    const unlock: number[] = [2, 3, 7, ...CHALLENGES[defi].fragments];
    if (isFriend({ seals })) unlock.push(6);
    const fresh = unlock.filter(index => !before.fragments.includes(index));
    const progress: SumiProgress = {
        seals,
        fragments: [...before.fragments, ...fresh].sort((a, b) => a - b),
        ledger: [entry, ...before.ledger].slice(0, 6),
    };
    return { progress, fresh, firstSeal: best === undefined, record };
}

function validScore(score: unknown): score is number {
    return typeof score === 'number' && Number.isFinite(score) && score >= 0;
}

function validEntry(value: unknown): value is LedgerEntry {
    if (!value || typeof value !== 'object') return false;
    const item = value as Partial<LedgerEntry>;
    return typeof item.path === 'string' && validScore(item.at) && validScore(item.score)
        && item.defi !== undefined && DEFIS.includes(item.defi);
}

/** Une entrée illisible ne doit pas faire perdre les autres sceaux. */
export function parseProgress(raw: string | null): SumiProgress {
    if (!raw) return EMPTY;
    try {
        const saved = JSON.parse(raw) as Partial<SumiProgress>;
        const seals: SumiProgress['seals'] = {};
        for (const name of DEFIS) {
            const score = saved.seals?.[name];
            if (validScore(score)) seals[name] = score;
        }
        const fragments = Array.isArray(saved.fragments)
            ? saved.fragments.filter(index => Number.isInteger(index) && index >= 0 && index < FRAGMENTS)
            : [];
        return {
            seals,
            fragments: [...new Set([...OPENING, ...fragments])].sort((a, b) => a - b),
            ledger: Array.isArray(saved.ledger) ? saved.ledger.filter(validEntry).slice(0, 6) : [],
        };
    } catch {
        return EMPTY;
    }
}
