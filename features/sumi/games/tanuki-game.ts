import { KINDS, HIDEOUTS, type Hideout, type HideoutKind } from '@/features/sumi/ink-hideouts';
import { PASSAGE, STEPS, TORII_TOP } from '@/features/torii/ink-torii';

/**
 * Cache-cache du tanuki (page 404). Il pose une feuille sur sa tête et, dans une bouffée d'encre, se change en un
 * des objets du passage. Le joueur doit trouver l'objet qui triche. 8 prises avant la fin du sablier, et il rend
 * la page. Plus on avance, plus il y a de leurres et plus l'indice est discret.
 */

export const GOAL = 8;
export const DURATION = 45_000;
/** Un mauvais objet coûte quelques secondes. */
export const PENALTY = 3_000;

/** Ce qui trahit le tanuki, du plus visible au plus discret. */
export type Tell = 'tail' | 'leaf' | 'blink' | 'tip';

/** Manche n (0 à 7) : nombre d'objets et indice. */
export const ROUNDS: { count: number; tell: Tell }[] = [
    { count: 3, tell: 'tail' },
    { count: 3, tell: 'tail' },
    { count: 4, tell: 'leaf' },
    { count: 4, tell: 'leaf' },
    { count: 5, tell: 'blink' },
    { count: 5, tell: 'blink' },
    { count: 6, tell: 'tip' },
    { count: 6, tell: 'tip' },
];

export type Placed = {
    id: number;
    kind: HideoutKind;
    variant: number;
    hideout: Hideout;
    x: number;
    y: number;
    scale: number;
    /** C'est lui. */
    tanuki: boolean;
    /** Feuille de momiji tombée dessus (leurre des manches « feuille »). */
    momiji: boolean;
    /** Graine de ses petits détails (feuille, queue, clignement décalé). */
    seed: number;
};

/** Cachettes possibles : des deux côtés des marches et sur les marches, dans le cadrage étroit (téléphone). */
const CROP = 228;
const CANDIDATES = STEPS.slice(1, 12).flatMap((step, index) => {
    const sides = index < 3 ? [-0.62, -0.25, 0.22, 0.6] : [-1.15, -0.7, -0.2, 0.25, 0.75, 1.15];
    return sides.map(side => ({ x: step.x + side * step.half, y: step.y + 2, scale: 0.62 + 1.1 * step.depth }));
}).filter(spot => Math.abs(spot.x - PASSAGE.x) < CROP && spot.y > TORII_TOP + 220);

const overlaps = (a: Placed, b: { x: number; y: number; half: number; height: number }) => {
    const ax = a.hideout.half * a.scale * 1.3;
    const ah = a.hideout.height * a.scale * 1.3;
    return Math.abs(a.x - b.x) < (ax + b.half) * 1.05 && a.y - ah < b.y + 6 && b.y - b.height < a.y + 6;
};

export function makeRound(round: number, random: () => number = Math.random): Placed[] {
    const { count, tell } = ROUNDS[Math.min(round, ROUNDS.length - 1)];
    const placed: Placed[] = [];
    const pool = [...CANDIDATES].sort(() => random() - 0.5);
    // Assez de formes différentes pour qu'on regarde vraiment chaque objet.
    const kinds = Array.from({ length: count }, (_, index) => KINDS[(index + Math.floor(random() * KINDS.length)) % KINDS.length]);
    const tanukiAt = Math.floor(random() * count);
    for (const spot of pool) {
        if (placed.length === count) break;
        const kind = kinds[placed.length];
        const variant = random() < 0.5 ? 0 : 1;
        const hideout = HIDEOUTS[kind][variant];
        // Les objets bas (bouilloire, rocher) un peu plus gros, sinon ils se perdent au loin.
        const scale = spot.scale * (hideout.height < 60 ? 1.25 : 1);
        // Écartement calculé à la taille du téléphone (objets agrandis), valable aussi sur ordinateur.
        const box = { x: spot.x, y: spot.y, half: hideout.half * scale * 1.3, height: hideout.height * scale * 1.3 };
        if (placed.some(other => overlaps(other, box))) continue;
        const index = placed.length;
        placed.push({
            id: round * 10 + index, kind, variant, hideout, x: spot.x, y: spot.y, scale,
            tanuki: index === tanukiAt,
            momiji: tell === 'leaf' && index !== tanukiAt && random() < 0.7,
            seed: Math.floor(random() * 1e6),
        });
    }
    // Pas assez de place (très rare) : le tanuki reste au moins parmi ceux posés.
    if (!placed.some(item => item.tanuki)) placed[placed.length - 1].tanuki = true;
    // Du fond vers l'avant : les plus proches passent devant.
    return placed.sort((a, b) => a.y - b.y);
}

export const tellOf = (round: number) => ROUNDS[Math.min(round, ROUNDS.length - 1)].tell;

const BEST = 'tanuki-cache-cache-best';
/** Meilleur temps (ms) pour les 8 prises, gardé dans ce navigateur. */
export const readBest = () => {
    try { return Number(localStorage.getItem(BEST)) || 0; } catch { return 0; }
};
export const saveBest = (time: number) => {
    const best = readBest();
    if (best && best <= time) return best;
    try { localStorage.setItem(BEST, String(time)); } catch { /* navigation privée */ }
    return time;
};
