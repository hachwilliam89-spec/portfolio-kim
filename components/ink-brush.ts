/**
 * Coups de pinceau à l'encre, générés en tracés SVG.
 * Déterministe : une graine donne toujours les mêmes tracés (rendu serveur = rendu client).
 * Coordonnées du dessin d'origine ; angles en degrés, 0 = vers la droite, 90 = vers le bas.
 */

export type Point = readonly [number, number];
type Random = () => number;

/** Générateur pseudo-aléatoire à graine (mulberry32). */
export function seeded(seed: number): Random {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const rad = (degrees: number) => degrees * Math.PI / 180;
/** Un nombre de dixièmes, écrit au plus court : 15 → "1.5", -4 → "-.4", 30 → "3". */
const tenths = (value: number) => {
    const size = Math.abs(value);
    const whole = Math.floor(size / 10);
    const rest = size % 10;
    return (value < 0 ? '-' : '') + (whole || !rest ? whole : '') + (rest ? `.${rest}` : '');
};

/**
 * Contour fermé, au dixième d'unité : le premier point en absolu, les suivants en déplacements relatifs.
 * Chaque point est arrondi avant le calcul de l'écart, donc sans erreur cumulée ; le tracé pèse deux fois
 * moins dans la page.
 */
export const polygon = (points: Point[]) => {
    let path = '';
    let previous: [number, number] | null = null;
    for (const [x, y] of points) {
        const current: [number, number] = [Math.round(x * 10), Math.round(y * 10)];
        if (previous) {
            const a = tenths(current[0] - previous[0]);
            const b = tenths(current[1] - previous[1]);
            path += `${path.endsWith('l') || a.startsWith('-') ? '' : ' '}${a}${b.startsWith('-') ? '' : ' '}${b}`;
        } else {
            const b = tenths(current[1]);
            path += `M${tenths(current[0])}${b.startsWith('-') ? '' : ' '}${b}l`;
        }
        previous = current;
    }
    return `${path}z`;
};
const between = (random: Random, low: number, high: number) => low + random() * (high - low);

/** Un trait d'encre : la partie dense (bords, appuis) et la partie plus claire (centre usé). */
export type Stroke = { dense: string; light: string };

/**
 * Entre-nœud de bambou peint d'un seul geste, de bas en haut, avec un pinceau à demi sec.
 * Les poils du bord gardent l'encre (bords nets) ; ceux du centre s'épuisent par endroits et
 * laissent passer le papier en stries : le « blanc volant » (kasure), plus marqué vers la fin du geste.
 */
export function dryStroke(random: Random, from: Point, to: Point, width: number, dryness = 1): Stroke {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const ux = (to[0] - from[0]) / length;
    const uy = (to[1] - from[1]) / length;
    const bristles = Math.max(7, Math.round(width / 1.25));
    // Le pinceau s'écrase au départ, puis s'évase un peu avant de se lever.
    const half = (t: number) => width / 2 * (1 + 0.16 * Math.exp(-t * 12) + 0.08 * Math.exp(-(1 - t) * 16));
    const at = (t: number, across: number): Point => {
        const offset = across * 2 * half(t);
        return [from[0] + ux * t * length - uy * offset, from[1] + uy * t * length + ux * offset];
    };
    const dense: string[] = [];
    const light: string[] = [];
    for (let index = 0; index < bristles; index++) {
        const a = index / bristles - 0.5;
        const b = (index + 1.18) / bristles - 0.5;
        const edge = Math.abs((index + 0.5) / bristles - 0.5) * 2;
        // Trous d'encre : aucun sur les bords, plus nombreux et plus longs au centre et en fin de geste.
        const gaps: [number, number][] = [];
        const count = edge > 0.82 ? (random() < 0.35 * dryness ? 1 : 0) : Math.floor(random() * (1.5 + 4.5 * (1 - edge) * dryness));
        for (let gap = 0; gap < count; gap++) {
            // Le pinceau s'épuise en montant : les trous se groupent vers la fin du geste.
            const start = edge > 0.82 ? between(random, 0.82, 0.95) : 0.12 + Math.pow(random(), 0.55) * 0.84;
            gaps.push([start, Math.min(1, start + (0.05 + random() * 0.3) * (1 - edge * 0.6) * dryness)]);
        }
        gaps.sort((first, second) => first[0] - second[0]);
        let cursor = 0;
        const runs: [number, number][] = [];
        for (const [start, end] of gaps) {
            if (start > cursor + 0.015) runs.push([cursor, start]);
            cursor = Math.max(cursor, end);
        }
        if (cursor < 0.985) runs.push([cursor, 1]);
        for (const [start, end] of runs) {
            const middle = (start + end) / 2;
            const shape = polygon([at(start, a), at(middle, a), at(end, a), at(end, b), at(middle, b), at(start, b)]);
            (edge > 0.62 ? dense : light).push(shape);
        }
    }
    return { dense: dense.join(''), light: light.join('') };
}

/** Nœud : touche sombre un peu plus large que la tige, en léger sourire, effilée aux deux bouts. */
export function knot(random: Random, center: Point, angle: number, width: number) {
    const span = width * between(random, 0.68, 0.8);
    const thick = width * between(random, 0.2, 0.28);
    const sag = width * between(random, 0.08, 0.16);
    const across = rad(angle + 90);
    const along = rad(angle);
    const point = (s: number, offset: number): Point => {
        const x = s * span;
        const y = sag * s * s + offset;
        return [center[0] + Math.cos(across) * x + Math.cos(along) * y, center[1] + Math.sin(across) * x + Math.sin(along) * y];
    };
    const top: Point[] = [];
    const bottom: Point[] = [];
    for (let step = 0; step <= 10; step++) {
        const s = -1 + step / 5;
        const body = Math.pow(1 - s * s, 0.7);
        top.push(point(s, -thick * body));
        bottom.unshift(point(s, thick * 0.45 * body));
    }
    return polygon([...top, ...bottom]);
}

/** Largeur d'un geste « appuyé-levé » : touche arrondie à l'attache, ventre au premier tiers, longue pointe. */
const pressLift = (t: number) => t < 0.34
    ? 0.24 + 0.76 * Math.sin(Math.PI / 2 * Math.pow(t / 0.34, 0.7))
    : Math.pow(1 - (t - 0.34) / 0.66, 1.08);

/**
 * Feuille de bambou : un seul geste appuyé-levé, légèrement courbé (bend en fraction de la longueur).
 * Les deux bords ondulent un peu différemment ; le pinceau fendu laisse un filet clair près de
 * l'attache (`vein`) et, en s'épuisant, des stries claires vers la pointe (`streaks`).
 */
export function leaf(random: Random, base: Point, angle: number, length: number, width: number, bend: number) {
    const direction = rad(angle);
    const tip: Point = [base[0] + Math.cos(direction) * length, base[1] + Math.sin(direction) * length];
    const control: Point = [
        (base[0] + tip[0]) / 2 - Math.sin(direction) * bend * length,
        (base[1] + tip[1]) / 2 + Math.cos(direction) * bend * length,
    ];
    const centre = (t: number): Point => [
        (1 - t) * (1 - t) * base[0] + 2 * (1 - t) * t * control[0] + t * t * tip[0],
        (1 - t) * (1 - t) * base[1] + 2 * (1 - t) * t * control[1] + t * t * tip[1],
    ];
    const normal = (t: number): Point => {
        const dx = 2 * (1 - t) * (control[0] - base[0]) + 2 * t * (tip[0] - control[0]);
        const dy = 2 * (1 - t) * (control[1] - base[1]) + 2 * t * (tip[1] - control[1]);
        const size = Math.hypot(dx, dy) || 1;
        return [-dy / size, dx / size];
    };
    // Un bord plus plein que l'autre, et une ondulation propre à chaque bord.
    const fuller = between(random, 1.02, 1.14);
    const phase = [random() * 6, random() * 6];
    const ripple = [between(random, 0.03, 0.08), between(random, 0.03, 0.08)];
    const halfWidth = (t: number, side: 0 | 1) => width / 2 * pressLift(t) * (side === 0 ? fuller : 2 - fuller)
        * (1 + ripple[side] * Math.sin(t * 11 + phase[side]));
    const left: Point[] = [];
    const right: Point[] = [];
    for (let step = 0; step <= 16; step++) {
        const t = step / 16;
        const [cx, cy] = centre(t);
        const [nx, ny] = normal(t);
        left.push([cx + nx * halfWidth(t, 0), cy + ny * halfWidth(t, 0)]);
        if (step < 16) right.unshift([cx - nx * halfWidth(t, 1), cy - ny * halfWidth(t, 1)]);
    }
    const band = (from: number, to: number, offset: number, thickness: number) => {
        const outward: Point[] = [];
        const inward: Point[] = [];
        for (let step = 0; step <= 8; step++) {
            const t = from + (to - from) * step / 8;
            const [cx, cy] = centre(t);
            const [nx, ny] = normal(t);
            const middle = offset * halfWidth(t, offset > 0 ? 0 : 1);
            const size = thickness * width * Math.sin(Math.PI * step / 8);
            outward.push([cx + nx * (middle + size), cy + ny * (middle + size)]);
            inward.unshift([cx + nx * (middle - size), cy + ny * (middle - size)]);
        }
        return polygon([...outward, ...inward]);
    };
    const vein = band(0.04, between(random, 0.4, 0.58), 0, 0.05);
    const streaks = [
        band(between(random, 0.5, 0.62), between(random, 0.86, 0.97), between(random, 0.15, 0.45), 0.035),
        band(between(random, 0.58, 0.7), between(random, 0.84, 0.95), -between(random, 0.1, 0.4), 0.03),
    ].slice(0, random() < 0.45 ? 1 : 2).join('');
    return { shape: polygon([...left, ...right]), vein, streaks, middle: centre(0.5) };
}

/** Rameau : trait fin et effilé, légèrement courbé, qui part d'un nœud. */
export function twig(from: Point, angle: number, length: number, width: number, bend: number) {
    const direction = rad(angle);
    const tip: Point = [from[0] + Math.cos(direction) * length, from[1] + Math.sin(direction) * length];
    const control: Point = [
        (from[0] + tip[0]) / 2 - Math.sin(direction) * bend * length,
        (from[1] + tip[1]) / 2 + Math.cos(direction) * bend * length,
    ];
    const left: Point[] = [];
    const right: Point[] = [];
    for (let step = 0; step <= 8; step++) {
        const t = step / 8;
        const x = (1 - t) * (1 - t) * from[0] + 2 * (1 - t) * t * control[0] + t * t * tip[0];
        const y = (1 - t) * (1 - t) * from[1] + 2 * (1 - t) * t * control[1] + t * t * tip[1];
        const halfWidth = width / 2 * (1 - t * 0.75);
        left.push([x - Math.sin(direction) * halfWidth, y + Math.cos(direction) * halfWidth]);
        right.unshift([x + Math.sin(direction) * halfWidth, y - Math.cos(direction) * halfWidth]);
    }
    const along = (t: number): Point => [
        (1 - t) * (1 - t) * from[0] + 2 * (1 - t) * t * control[0] + t * t * tip[0],
        (1 - t) * (1 - t) * from[1] + 2 * (1 - t) * t * control[1] + t * t * tip[1],
    ];
    return { shape: polygon([...left, ...right]), tip, along, angle };
}

export type Stalk = { strokes: Stroke[]; knots: string[]; joints: { at: Point; angle: number; width: number }[] };

/**
 * Tige de bambou : une suite d'entre-nœuds au pinceau sec, séparés par un petit blanc où se pose le nœud.
 * angle : direction de pousse (−90 = vertical vers le haut) ; drift : inclinaison ajoutée à chaque nœud.
 */
export function stalk(random: Random, base: Point, lengths: number[], width: number, angle: number, drift: number, taper = 0.25, dryness = 1): Stalk {
    const strokes: Stroke[] = [];
    const knots: string[] = [];
    const joints: Stalk['joints'] = [];
    let current = base;
    lengths.forEach((length, index) => {
        const direction = angle + drift * index + between(random, -1.2, 1.2);
        const segmentWidth = width * (1 - taper * index / lengths.length);
        const ux = Math.cos(rad(direction));
        const uy = Math.sin(rad(direction));
        const gap = segmentWidth * 0.2;
        const end: Point = [current[0] + ux * length, current[1] + uy * length];
        strokes.push(dryStroke(random, [current[0] + ux * gap, current[1] + uy * gap], [end[0] - ux * gap, end[1] - uy * gap], segmentWidth, dryness));
        knots.push(knot(random, end, direction, segmentWidth));
        joints.push({ at: end, angle: direction, width: segmentWidth });
        current = end;
    });
    return { strokes, knots, joints };
}

/** Une soie d'un geste courbe : son tracé et la charge d'encre qu'elle dépose (0 → 1). */
export type Bristle = { d: string; tone: number };

type ArcBrush = {
    /** Largeur d'une soie. */
    bristle: number;
    /** Manque d'encre le long du geste (0 → 1) : il ouvre des trous dans les soies. */
    dryness: (s: number) => number;
    /** Écartement des soies aux deux bouts du geste (0 : aucun). */
    splay?: number;
    /** Longues stries de papier dans le corps du geste, chacune sur une soie intérieure. */
    streaks?: number;
    /** Où naissent ces stries le long du geste (le pinceau s'épuise plutôt vers la fin). */
    streakZone?: [number, number];
    /** Recouvrement entre soies voisines : le corps du geste reste plein, sans liseré entre les soies. */
    overlap?: number;
    /** Encre perdue du début à la fin du geste (0 : aucune). */
    fade?: number;
    steps?: number;
};

/**
 * Geste au pinceau sec qui suit un arc de cercle autour de `center`, de l'angle `from` à l'angle `to`.
 * s va de 0 à 1 dans le sens du geste ; `outer(s)` : rayon du bord extérieur, `width(s)` : largeur du geste.
 * Les soies se rangent depuis le bord extérieur : là où le geste s'amincit, seules les premières touchent
 * le papier ; aux deux bouts elles s'écartent et s'effilochent. Chaque trait de soie est effilé à ses bouts.
 */
export function dryArc(random: Random, center: Point, from: number, to: number, outer: (s: number) => number,
    width: (s: number) => number, brush: ArcBrush): Bristle[] {
    const { bristle, dryness, splay = 0, streaks = 0, streakZone = [0.22, 0.6], overlap = 0, fade = 0, steps = 60 } = brush;
    let widest = 0;
    for (let step = 0; step <= steps; step++) widest = Math.max(widest, width(step / steps));
    const count = Math.max(1, Math.ceil(widest / bristle));
    // Bouts du geste : 0 dans le corps, 1 à l'extrémité.
    const tip = (s: number) => Math.pow(Math.max(0, 1 - Math.min(s, 1 - s) / 0.16), 2);
    const point = (s: number, offset: number): Point => {
        const angle = rad(from + (to - from) * s);
        const radius = outer(s) - offset;
        return [center[0] + Math.cos(angle) * radius, center[1] + Math.sin(angle) * radius];
    };
    // Les longues stries passent par des soies intérieures, jamais par le bord.
    const streaked = new Set<number>();
    for (let attempt = 0; streaked.size < Math.min(streaks, count - 3) && attempt < 40; attempt++) {
        streaked.add(1 + Math.floor(random() * (count - 3)));
    }
    const strokes: Bristle[] = [];
    for (let index = 0; index < count; index++) {
        const edge = Math.abs((index + 0.5) / count - 0.5) * 2;
        const gaps: [number, number][] = [];
        const tries = 2 + Math.round(4 * (1 - edge));
        for (let attempt = 0; attempt < tries; attempt++) {
            const s = random();
            // Le bord extérieur garde son encre : il dessine la forme.
            if (random() < dryness(s) * (index === 0 ? 0.3 : 1)) {
                const length = (0.015 + random() * 0.07) * (0.5 + dryness(s));
                gaps.push([s - length / 2, s + length / 2]);
            }
        }
        if (streaked.has(index)) {
            const start = between(random, streakZone[0], streakZone[1]);
            gaps.push([start, start + between(random, 0.12, 0.28)]);
        }
        const inGap = (s: number) => gaps.some(([start, end]) => s > start && s < end);
        const tone = between(random, 0.8, 1);
        let run: number[] = [];
        const flush = () => {
            if (run.length >= 3) {
                const outerSide: Point[] = [];
                const innerSide: Point[] = [];
                run.forEach((s, position) => {
                    const offset = index * bristle * (1 + splay * tip(s));
                    const thickness = Math.min(bristle * (1 - 0.45 * tip(s)), width(s) - index * bristle);
                    const pinch = position === 0 || position === run.length - 1 ? 0.5 : 0;
                    const spill = pinch ? 0 : overlap;
                    outerSide.push(point(s, offset + thickness * pinch - spill));
                    innerSide.unshift(point(s, offset + thickness * (1 - pinch) + spill));
                });
                strokes.push({ d: polygon([...outerSide, ...innerSide]), tone: tone * (1 - fade * run[run.length >> 1]) });
            }
            run = [];
        };
        for (let step = 0; step <= steps; step++) {
            const s = step / steps;
            if (width(s) - index * bristle > 0.25 && !inGap(s)) run.push(s);
            else flush();
        }
        flush();
    }
    return strokes;
}
