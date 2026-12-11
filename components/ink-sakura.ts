/**
 * Branche de cerisier (sakura) peinte à l'encre, posée à l'horizontale au-dessus d'« À propos ».
 * Fine et légère (la branche du contact est déjà grande et contrastée). Ce qui la distingue du prunier du contact : une branche longue et souple plutôt qu'un tronc coudé, une
 * écorce barrée de lenticelles (petites marques en travers), des fleurs pâles aux pétales échancrés qui
 * pendent en grappes au bout de longs pédoncules, quelques jeunes feuilles bronze et des pétales qui
 * tombent. Déterministe (une graine), calculé une fois dans le navigateur. Repère : 480 × 236 (dès y = -26), la branche
 * entre par le bord gauche.
 */
import { polygon, seeded, type Point } from './ink-brush';
import { between, blot, curve, indexAt, noise, offsetAt, rad, sweep, twig, type Path, type Random } from './ink-plum';

export const SAKURA_VIEW: [number, number, number, number] = [0, -26, 480, 236];

/**
 * Pétale de cerisier : ovale, effilé vers le cœur, échancré au bout. Renvoie la forme et un liseré au
 * pinceau fin sur le bord extérieur, interrompu par endroits (comme sur le prunier).
 */
function petal(random: Random, centre: Point, angle: number, length: number, width: number, tilt: number, look: number) {
    const n = 30;
    const r = noise(random, n);
    const notch = length * between(random, 0.13, 0.2);
    const local: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2;
        let x = length * 0.56 + Math.cos(a) * length * 0.46 * (1 + r(i) * 0.05);
        let y = Math.sin(a) * width / 2 * (1 + r(i + 7) * 0.06);
        // Vers le cœur, le pétale s'amincit en onglet.
        y *= 1 - Math.max(0, -Math.cos(a)) * 0.55;
        // L'échancrure, au bout.
        const tip = Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / 0.5);
        x -= notch * tip * tip;
        local.push([x, y, a]);
    }
    const place = (x: number, y: number): Point => {
        const px = x * Math.cos(angle) - y * Math.sin(angle);
        const py = (x * Math.sin(angle) + y * Math.cos(angle)) * tilt;
        return [centre[0] + px * Math.cos(look) - py * Math.sin(look), centre[1] + px * Math.sin(look) + py * Math.cos(look)];
    };
    const shape = polygon(local.map(([x, y]) => place(x, y)));
    // Liseré : sur le bord extérieur seulement, en deux ou trois gestes.
    const rims: string[] = [];
    const mid = length * 0.5;
    let run: Point[][] = [];
    const flush = () => {
        if (run.length > 2) rims.push(polygon([...run.map(p => p[0]), ...run.map(p => p[1]).reverse()]));
        run = [];
    };
    const gaps = noise(random, 12);
    for (let i = 0; i <= n; i++) {
        const [x, y, a] = local[i % n];
        const outer = Math.cos(a) > -0.15 && gaps(i * 0.9) > -0.35;
        if (!outer) { flush(); continue; }
        const w = between(random, 0.35, 0.6);
        const d = Math.hypot(x - mid, y) || 1;
        run.push([place(x, y), place(x - (x - mid) / d * w, y - y / d * w)]);
    }
    flush();
    return { shape, rim: rims.join('') };
}

/** Touche effilée : étamine, pédoncule fin. */
function hair(from: Point, to: Point, width: number) {
    const d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const nx = -(to[1] - from[1]) / d * width, ny = (to[0] - from[0]) / d * width;
    return polygon([[from[0] + nx, from[1] + ny], to, [from[0] - nx, from[1] - ny]]);
}

type Bloom = { petals: string; blush: string; ink: string; rims: string };

/** Fleur ouverte : cinq pétales pâles qui se chevauchent, rose plus soutenu au cœur, étamines fines. */
function blossom(random: Random, centre: Point, size: number, look: number, tilt: number): Bloom {
    const petals: string[] = [], blush: string[] = [], ink: string[] = [], rims: string[] = [];
    const turn = random() * 72;
    // Le rose se dépose d'un côté du cœur, là où le pinceau s'est posé.
    const shade = rad(between(random, 0, 360));
    for (let p = 0; p < 5; p++) {
        const angle = rad(turn + p * 72 + between(random, -7, 7));
        const one = petal(random, centre, angle, size * between(random, 0.5, 0.56), size * between(random, 0.46, 0.52), tilt, look);
        petals.push(one.shape);
        rims.push(one.rim);
        const near = 0.5 + 0.5 * Math.cos(angle - shade);
        blush.push(petal(random, centre, angle + between(random, -0.1, 0.1), size * (0.2 + near * 0.16), size * (0.16 + near * 0.12), tilt, look).shape);
    }
    ink.push(blot(random, centre, size * 0.05, 1.2, random() * 3));
    const count = Math.round(between(random, 7, 10));
    for (let k = 0; k < count; k++) {
        const a = rad(k / count * 360 + between(random, -14, 14));
        const length = size * between(random, 0.2, 0.32);
        const tip: Point = [centre[0] + Math.cos(a) * length, centre[1] + Math.sin(a) * length * tilt];
        ink.push(hair(centre, tip, 0.22), blot(random, tip, between(random, 0.35, 0.55)));
    }
    return { petals: petals.join(''), blush: blush.join(''), ink: ink.join(''), rims: rims.join('') };
}

/** Fleur vue de profil, qui pend : une coupe de trois pétales et le calice sombre au-dessus. */
function hanging(random: Random, at: Point, size: number, down: number): Bloom {
    const petals: string[] = [], blush: string[] = [], ink: string[] = [], rims: string[] = [];
    for (let p = 0; p < 3; p++) {
        const angle = rad(down + (p - 1) * 36 + between(random, -6, 6));
        const one = petal(random, at, angle, size * 0.52, size * 0.48, 1, 0);
        petals.push(one.shape);
        rims.push(one.rim);
        blush.push(petal(random, at, angle, size * 0.26, size * 0.2, 1, 0).shape);
    }
    // Les étamines dépassent de la coupe.
    for (let k = 0; k < 4; k++) {
        const a = rad(down + (k - 1.5) * 14);
        const length = size * between(random, 0.45, 0.6);
        const tip: Point = [at[0] + Math.cos(a) * length, at[1] + Math.sin(a) * length];
        ink.push(hair(at, tip, 0.2), blot(random, tip, between(random, 0.35, 0.5)));
    }
    ink.push(blot(random, at, size * 0.07, 1.5, rad(down)));
    for (let k = 0; k < 3; k++) {
        const a = rad(down + 180 + (k - 1) * 45);
        ink.push(hair(at, [at[0] + Math.cos(a) * size * 0.16, at[1] + Math.sin(a) * size * 0.16], size * 0.035));
    }
    return { petals: petals.join(''), blush: blush.join(''), ink: ink.join(''), rims: rims.join('') };
}

/** Bouton : une goutte rose serrée, posée dans un petit calice d'encre. */
function bud(random: Random, at: Point, size: number, down: number): Bloom {
    const a = rad(down);
    const centre: Point = [at[0] + Math.cos(a) * size * 0.7, at[1] + Math.sin(a) * size * 0.7];
    const one = petal(random, [at[0] + Math.cos(a) * size * 0.1, at[1] + Math.sin(a) * size * 0.1], a, size * 1.25, size * 0.8, 1, 0);
    return {
        petals: one.shape,
        blush: blot(random, centre, size * 0.32, 1.3, a),
        ink: blot(random, at, size * 0.2, 1.5, a),
        rims: one.rim,
    };
}

/** Jeune feuille : un seul geste de lavis, pointu, avec sa nervure. */
function leaf(random: Random, at: Point, angle: number, length: number) {
    const a = rad(angle);
    const pts: Point[] = [];
    const n = 16;
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        const w = Math.sin(Math.PI * Math.pow(t, 0.8)) * length * 0.2 * (1 + (random() - 0.5) * 0.12);
        pts.push([t * length, -w]);
    }
    for (let i = n; i >= 0; i--) {
        const t = i / n;
        const w = Math.sin(Math.PI * Math.pow(t, 0.8)) * length * 0.17;
        pts.push([t * length, w]);
    }
    const place = ([x, y]: Point): Point => [at[0] + x * Math.cos(a) - y * Math.sin(a), at[1] + x * Math.sin(a) + y * Math.cos(a)];
    const tip = place([length * 0.92, 0]);
    return { wash: polygon(pts.map(place)), vein: hair(place([length * 0.05, 0]), tip, 0.35) };
}

export type SakuraCluster = { origin: Point; twigs: string; petals: string; blush: string; rims: string; ink: string; leaves: string; veins: string };

export function paintSakura() {
    const random = seeded(20261229);
    // La branche : entre par le bord gauche, au-dessus du titre, et descend en diagonale douce vers la droite.
    const branch = curve([[-24, 22], [30, 34], [86, 50], [140, 62], [196, 80], [250, 92], [302, 108], [350, 116], [396, 128], [438, 134]]);
    const bendWidth = noise(random);
    const bw = (i: number) => (17 - 15 * Math.pow(branch.s[i] / branch.length, 0.8)) * (1 + bendWidth(branch.s[i] / 26) * 0.12);
    // Un rameau qui part vers le haut, un autre qui retombe vers le titre.
    const drop = curve([[214, 84], [234, 102], [256, 118], [278, 132]]);
    const dw = (i: number) => 5.5 - 4.4 * drop.s[i] / drop.length;
    const rise = curve([[120, 58], [140, 42], [166, 32], [196, 28], [218, 30]]);
    const rw = (i: number) => 5 - 4 * rise.s[i] / rise.length;

    const ribbon = (path: Path, width: (i: number) => number, shrink: number, wiggle: number) => {
        const n = noise(random), m = noise(random);
        const left = path.pts.map((_, i) => offsetAt(path, i, -width(i) / 2 * shrink + n(path.s[i] / 10) * wiggle));
        const right = path.pts.map((_, i) => offsetAt(path, i, width(i) / 2 * shrink + m(path.s[i] / 10) * wiggle));
        return polygon([...left, ...right.reverse()]);
    };
    const wash = ribbon(branch, bw, 1, 2) + ribbon(drop, dw, 1, 1) + ribbon(rise, rw, 1, 0.6);

    const dense: string[] = [], light: string[] = [];
    const gestures = (path: Path, width: (i: number) => number, under: number, over: number, scale: number) => {
        let at = between(random, -10, 0);
        while (at < path.length) {
            const length = between(random, 80, 170) * scale;
            dense.push(sweep(random, path, width, at, at + length, 1, between(random, 0.6, 1) * under, between(random, 0.5, 0.85), 0.3));
            at += length - between(random, 8, 24) * scale;
        }
        at = between(random, 10, 30) * scale;
        while (at < path.length) {
            const length = between(random, 40, 110) * scale;
            dense.push(sweep(random, path, width, at, at + length, -1, between(random, 0.45, 1) * over, between(random, 0.9, 1.25), 0.3));
            at += length + between(random, 10, 46) * scale;
        }
    };
    gestures(branch, bw, 6.5, 3.4, 0.8);
    gestures(drop, dw, 2.4, 1.4, 0.4);
    gestures(rise, rw, 2.2, 1.3, 0.4);
    for (let k = 0; k < 4; k++) {
        const start = between(random, 0, branch.length * 0.7);
        light.push(sweep(random, branch, bw, start, start + between(random, 50, 120), between(random, -0.4, 0.4), between(random, 1, 2.2), 1.3, 0.5));
    }

    // Lenticelles : les marques de l'écorce du cerisier, de courtes barres en travers de la branche.
    const marks: string[] = [];
    const lenticels = (path: Path, width: (i: number) => number, until: number, gap: [number, number]) => {
        for (let along = 10; along < path.length * until; along += between(random, gap[0], gap[1])) {
            const i = indexAt(path, along);
            const w = width(i);
            const centre = offsetAt(path, i, between(random, -0.28, 0.28) * w);
            const half = w * between(random, 0.1, 0.22);
            const tx = -path.ny[i], ty = path.nx[i];
            const thick = between(random, 0.6, 1.1);
            const lean = between(random, -0.25, 0.25);
            const ax = path.nx[i] + tx * lean, ay = path.ny[i] + ty * lean;
            marks.push(polygon([
                [centre[0] - ax * half, centre[1] - ay * half],
                [centre[0] + tx * thick, centre[1] + ty * thick],
                [centre[0] + ax * half, centre[1] + ay * half],
                [centre[0] - tx * thick * 0.5, centre[1] - ty * thick * 0.5],
            ]));
        }
    };
    lenticels(branch, bw, 0.6, [9, 15]);

    const knots: string[] = [];
    const clusters: SakuraCluster[] = [];
    const spots: Point[] = [];
    /** Une grappe : un point d'attache, de longs pédoncules qui pendent, une fleur au bout de chacun. */
    const cluster = (path: Path, width: (i: number) => number, along: number, side: number, count: number, size: number, leafy: boolean) => {
        const i = indexAt(path, Math.min(along, path.length - 1));
        const origin = offsetAt(path, i, side * width(i) / 2 * 0.75);
        knots.push(blot(random, origin, between(random, 1.8, 2.8), 1.4, rad(90)));
        const twigs: string[] = [], petals: string[] = [], blush: string[] = [], rims: string[] = [], ink: string[] = [], leaves: string[] = [], veins: string[] = [];
        // Un court éperon, d'où partent les pédoncules.
        const spurAngle = side > 0 ? between(random, 65, 115) : between(random, -115, -65);
        const spur = twig(random, origin, spurAngle, [[between(random, 4, 8), 0]], 2.6, 1.4);
        twigs.push(spur.shape);
        if (leafy) {
            ([-1, 1] as const).forEach(dir => {
                const l = leaf(random, spur.tip, spurAngle + dir * between(random, 50, 80), size * between(random, 0.85, 1.15));
                leaves.push(l.wash);
                veins.push(l.vein);
            });
        }
        for (let k = 0; k < count; k++) {
            const spread = (k - (count - 1) / 2) * between(random, 20, 30);
            // Au-dessus de la branche, les fleurs se dressent un peu puis retombent de côté.
            const down = (side > 0 ? 90 : -90 + (k - (count - 1) / 2) * 30) + spread + between(random, -8, 8);
            const reach = size * between(random, 0.7, 1.35);
            const bend = between(random, -16, 16) + (side < 0 ? Math.sign(spread || 1) * 20 : 0);
            const stalk = twig(random, spur.tip, down - bend / 2, [[reach * 0.55, 0], [reach * 0.45, bend]], 1, 0.55);
            twigs.push(stalk.shape);
            const s = size * between(random, 0.85, 1.12);
            const kind = random();
            const end = stalk.tip;
            const heading = down + bend / 2;
            const bloom = k === count - 1 && kind < 0.4 ? bud(random, end, s * 0.26, heading)
                : kind < 0.3 ? hanging(random, end, s, heading)
                : blossom(random, [end[0] + Math.cos(rad(heading)) * s * 0.28, end[1] + Math.sin(rad(heading)) * s * 0.28], s,
                    rad(between(random, -30, 30)), between(random, 0.62, 0.95));
            petals.push(bloom.petals);
            blush.push(bloom.blush);
            rims.push(bloom.rims);
            ink.push(bloom.ink);
            spots.push(end);
        }
        clusters.push({ origin, twigs: twigs.join(''), petals: petals.join(''), blush: blush.join(''), rims: rims.join(''), ink: ink.join(''),
            leaves: leaves.join(''), veins: veins.join('') });
    };
    // Peu de fleurs, regroupées vers la pointe : le papier reste visible entre elles.
    cluster(rise, rw, rise.length, -1, 1, 26, false);
    cluster(branch, bw, 232, 1, 2, 30, true);
    cluster(drop, dw, drop.length, 1, 2, 28, false);
    cluster(branch, bw, 356, -1, 2, 30, false);
    cluster(branch, bw, 402, 1, 3, 32, true);
    cluster(branch, bw, branch.length, 1, 2, 27, false);

    // Quelques pétales détachés qui descendent vers le titre.
    const fallen: string[] = [];
    ([[372, 196, 30], [446, 190, -40], [328, 204, 110]] as const).forEach(([x, y, a]) => {
        fallen.push(petal(random, [x, y], rad(a), 8, 6.5, between(random, 0.55, 0.9), rad(between(random, -40, 40))).shape);
    });

    return {
        wash, dense: dense.join(''), light: light.join(''), marks: marks.join(''), knots: knots.join(''),
        clusters, fallen: fallen.join(''), spots,
    };
}
