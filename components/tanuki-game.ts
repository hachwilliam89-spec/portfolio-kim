import { KINDS, HIDEOUTS, type Hideout, type HideoutKind } from './ink-hideouts';
import { PASSAGE, STEPS, TORII_TOP } from './ink-torii';

/**
 * Cache-cache du tanuki (page 404). Il pose une feuille sur sa tête et, dans une bouffée d'encre, se change en un
 * des objets du passage. Le joueur doit trouver l'objet qui triche. 8 prises avant la fin du sablier, et il rend
 * la page. Plus on avance, plus il y a de leurres et plus l'indice est discret.
 */

export const GOAL = 8;
export const DURATION = 45_000;
export const HINTS = 2;
export type Mode = 'timed' | 'relaxed';
/** Un mauvais objet coûte quelques secondes. */
export const PENALTY = 3_000;

/** Le tanuki cumule deux signes que ses leurres imitent séparément. */
export type Tell = 'tail' | 'leaf' | 'blink' | 'breath';
type Pair = readonly [Tell, Tell];
const SIGNALS: Tell[] = ['tail', 'leaf', 'blink', 'breath'];

export const ROUNDS: { count: number; pair: Pair }[] = [
    { count: 3, pair: ['tail', 'blink'] },
    { count: 4, pair: ['leaf', 'tail'] },
    { count: 4, pair: ['leaf', 'blink'] },
    { count: 5, pair: ['blink', 'breath'] },
    { count: 5, pair: ['tail', 'breath'] },
    { count: 6, pair: ['leaf', 'breath'] },
    { count: 6, pair: ['tail', 'blink'] },
    { count: 6, pair: ['blink', 'breath'] },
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
    signals: readonly Tell[];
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
    const ax = Math.max(a.hideout.half * a.scale * 1.3 + 8, 26);
    const ah = a.hideout.height * a.scale * 1.3 + 8;
    return Math.abs(a.x - b.x) < (ax + b.half) * 1.05 && a.y - ah < b.y + 6 && b.y - b.height < a.y + 6;
};

function shuffled<T>(items: readonly T[], random: () => number) {
    const order = [...items];
    for (let index = order.length - 1; index > 0; index--) {
        const next = Math.floor(random() * (index + 1));
        [order[index], order[next]] = [order[next], order[index]];
    }
    return order;
}

export function makeRound(round: number, random: () => number = Math.random, previous?: Placed): Placed[] {
    const { count, pair } = ROUNDS[Math.min(round, ROUNDS.length - 1)];
    // Au dernier tour, il imite une série d'objets de la même famille.
    const finale = round === GOAL - 1;
    let placed: Placed[] = [];
    // Réessaie si une grande statue empêche les derniers objets de rentrer dans le cadre.
    for (let attempt = 0; attempt < 32 && placed.length < count; attempt++) {
        const next: Placed[] = [];
        const kinds = [...shuffled(KINDS, random), ...shuffled(KINDS, random)];
        for (const spot of shuffled(CANDIDATES, random)) {
            const index = next.length;
            if (index === count) break;
            const kind = finale ? 'rock' : kinds[index];
            const variant = random() < 0.5 ? 0 : 1;
            const hideout = HIDEOUTS[kind][variant];
            const scale = spot.scale * (hideout.height < 60 ? 1.25 : 1);
            // Inclut la marge de touche sur mobile, au-delà de la silhouette peinte.
            const half = Math.max(hideout.half * scale * 1.3 + 8, 26);
            const height = hideout.height * scale * 1.3 + 8;
            if (next.some(other => overlaps(other, { x: spot.x, y: spot.y, half, height }))) continue;
            next.push({ id: round * 10 + index, kind, variant, hideout, ...spot, scale, tanuki: false,
                signals: [], seed: Math.floor(random() * 1e6) });
        }
        if (next.length > placed.length) placed = next;
    }
    if (!placed.length) return placed;

    // Ne se cache pas deux manches de suite au même endroit ni sous exactement la même forme.
    const moved = previous ? placed.filter(item => Math.hypot(item.x - previous.x, item.y - previous.y) > 40) : placed;
    const distant = moved.length ? moved : placed;
    const distinct = previous ? distant.filter(item => item.kind !== previous.kind) : distant;
    const pool = distinct.length ? distinct : distant;
    const target = pool[Math.floor(random() * pool.length)];
    target.tanuki = true;
    target.signals = pair;
    const distractions = SIGNALS.filter(signal => !pair.includes(signal));
    shuffled(placed.filter(item => item !== target), random).forEach((item, index) => {
        const matching = pair[index % 2];
        item.signals = round >= 3 && (index < 2 || round >= 6)
            ? shuffled([matching, distractions[index % 2]], random)
            : [matching];
    });
    return placed.sort((a, b) => a.y - b.y);
}

export const tellsOf = (round: number) => ROUNDS[Math.min(round, ROUNDS.length - 1)].pair;

const BEST = 'tanuki-cache-cache-best-v2';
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
