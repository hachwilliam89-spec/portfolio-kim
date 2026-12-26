/** Les perles de lune trouvées, d'une partie à l'autre. Règles pures : la lecture et l'écriture sont dans storage.ts. */
export const PEARL_CHAPTERS = ['tiger', 'sumi', 'dragon'] as const;
export const PEARLS_EACH = 3;
export const ALL_PEARLS = PEARL_CHAPTERS.length * PEARLS_EACH;

// Les pages annexes restent indépendantes du verrou des neuf perles.
export const PAGES = [...PEARL_CHAPTERS, 'album', 'shrine', 'lake', 'abyss'] as const;
type Page = (typeof PAGES)[number];
export type PearlChapter = (typeof PEARL_CHAPTERS)[number];
/** Rangs des perles trouvées, par chapitre. */
export type NightProgress = Record<Page, number[]>;
export const EMPTY: NightProgress = { tiger: [], sumi: [], dragon: [], album: [], shrine: [], lake: [], abyss: [] };

const isRank = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < PEARLS_EACH;

/** Une sauvegarde abîmée ou modifiée à la main ne garde que ce qui est valable. */
export function parseProgress(raw: string | null): NightProgress {
    let saved: unknown = null;
    try { saved = JSON.parse(raw ?? 'null'); } catch { /* illisible : on repart de rien */ }
    if (typeof saved !== 'object' || saved === null) return EMPTY;
    const read = (chapter: Page) => {
        const ranks = (saved as Record<string, unknown>)[chapter];
        return Array.isArray(ranks) ? [...new Set(ranks.filter(isRank))].sort() : [];
    };
    return { tiger: read('tiger'), sumi: read('sumi'), dragon: read('dragon'),
        album: read('album'), shrine: read('shrine'), lake: read('lake'), abyss: read('abyss') };
}

/** Les perles du chapitre secret ne comptent pas : il est déjà ouvert. */
export function withPearl(progress: NightProgress, chapter: string, rank: number): NightProgress {
    const known = PAGES.find(name => name === chapter);
    if (!known || !isRank(rank) || progress[known].includes(rank)) return progress;
    return { ...progress, [known]: [...progress[known], rank].sort() };
}

export const pearlCount = (progress: NightProgress) => PEARL_CHAPTERS.reduce((sum, chapter) => sum + progress[chapter].length, 0);
export const secretOpen = (progress: NightProgress) => pearlCount(progress) === ALL_PEARLS;

/** Où reprendre l'histoire : le premier chapitre pas encore gagné. Tout est gagné, ou le secret encore fermé : on repart du début. */
export function nextChapter(wins: number[], progress: NightProgress) {
    const chapters = secretOpen(progress) ? [0, 1, 2, 3] : [0, 1, 2];
    return chapters.find(chapter => !wins.includes(chapter)) ?? 0;
}
