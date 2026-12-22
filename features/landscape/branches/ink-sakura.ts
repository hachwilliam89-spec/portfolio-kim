/**
 * Branche de cerisier (sakura) peinte à l'encre, au-dessus d'« À propos », dans l'esprit des lavis à
 * l'aquarelle : une branche noire noueuse au pinceau sec, des rameaux fins et droits aux coudes nets, des
 * fleurs au lavis mouillé (bord pâle, rouge qui s'accumule vers le cœur, liseré là où l'eau a séché), des
 * étamines noires en rayons, des boutons rouges dans leur calice noir et quelques pétales envolés. Déterministe (une graine), calculé une fois dans le navigateur. Repère : 480 × 236 (dès y = -26), la branche
 * entre par le bord gauche.
 */
import { polygon, seeded, type Point } from '@/lib/ink/ink-brush';
import { between, blot, curve, indexAt, noise, offsetAt, rad, sweep, twig, type Path, type Random } from './ink-plum';

export const SAKURA_VIEW: [number, number, number, number] = [0, -26, 480, 236];

/**
 * Pétale de cerisier : ovale, effilé vers le cœur, échancré au bout. Renvoie la forme et un liseré au
 * pinceau fin sur le bord extérieur, interrompu par endroits (comme sur le prunier).
 */
function petal(random: Random, centre: Point, angle: number, length: number, width: number, tilt: number, look: number) {
    const n = 30;
    const r = noise(random, n);
    const notch = length * between(random, 0.06, 0.12);
    const local: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2;
        let x = length * 0.56 + Math.cos(a) * length * 0.46 * (1 + r(i) * 0.1);
        let y = Math.sin(a) * width / 2 * (1 + r(i + 7) * 0.1);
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

/** Les couches d'une fleur : lavis pâle, rose moyen, cœur rouge mouillé, liseré, encre, boutons. */
type Bloom = { pale: string; overlap: string; mid: string; core: string; rims: string; ink: string; buds: string };
const empty = (): Record<keyof Bloom, string[]> => ({ pale: [], overlap: [], mid: [], core: [], rims: [], ink: [], buds: [] });
const join = (layers: Record<keyof Bloom, string[]>): Bloom => ({
    pale: layers.pale.join(''), overlap: layers.overlap.join(''), mid: layers.mid.join(''), core: layers.core.join(''), rims: layers.rims.join(''),
    ink: layers.ink.join(''), buds: layers.buds.join(''),
});

/**
 * Fleur ouverte : cinq larges pétales qui se chevauchent. Le pinceau mouillé pose un rose pâle ; le rouge
 * descend vers le cœur et s'y accumule, plus fort d'un côté ; de longues étamines noires partent en rayons.
 */
function blossom(random: Random, layers: Record<keyof Bloom, string[]>, centre: Point, size: number, look: number, tilt: number) {
    const turn = random() * 72;
    const shade = rad(between(random, 0, 360));
    for (let p = 0; p < 5; p++) {
        const angle = rad(turn + p * 72 + between(random, -9, 9));
        const length = size * between(random, 0.54, 0.62), width = size * between(random, 0.5, 0.58);
        const one = petal(random, centre, angle, length, width, tilt, look);
        // Un pétale sur deux dans une autre couche : là où deux pétales se recouvrent, le lavis fonce.
        (p % 2 ? layers.overlap : layers.pale).push(one.shape);
        layers.rims.push(one.rim);
        const near = 0.5 + 0.5 * Math.cos(angle - shade);
        layers.mid.push(petal(random, centre, angle + between(random, -0.12, 0.12), length * (0.55 + near * 0.3), width * (0.5 + near * 0.3), tilt, look).shape);
        if (near > 0.35) layers.core.push(petal(random, centre, angle, length * (0.3 + near * 0.25), width * (0.3 + near * 0.2), tilt, look).shape);
    }
    layers.core.push(blot(random, centre, size * 0.12, 1.1, random() * 3));
    layers.ink.push(blot(random, centre, size * 0.05, 1.3, random() * 3));
    // Étamines : une gerbe de traits noirs, plus fournie d'un côté.
    const count = Math.round(between(random, 11, 16));
    const toward = between(random, 0, 360);
    for (let k = 0; k < count; k++) {
        const fan = k < count * 0.6;
        const a = rad(fan ? toward + between(random, -70, 70) : between(random, 0, 360));
        const length = size * between(random, 0.3, fan ? 0.58 : 0.4);
        const tip: Point = [centre[0] + Math.cos(a) * length, centre[1] + Math.sin(a) * length * tilt];
        layers.ink.push(hair(centre, tip, between(random, 0.16, 0.26)));
        if (random() < 0.45) layers.ink.push(blot(random, tip, between(random, 0.3, 0.5)));
    }
}

/** Bouton : une perle rouge serrée dans un calice noir, au bout d'un court pédoncule. */
function bud(random: Random, layers: Record<keyof Bloom, string[]>, at: Point, size: number, heading: number) {
    const a = rad(heading);
    const centre: Point = [at[0] + Math.cos(a) * size * 0.9, at[1] + Math.sin(a) * size * 0.9];
    layers.buds.push(blot(random, centre, size * 0.62, 1.1, a));
    layers.ink.push(blot(random, [at[0] + Math.cos(a) * size * 0.35, at[1] + Math.sin(a) * size * 0.35], size * 0.36, 1.5, a));
    for (let k = -1; k <= 1; k++) {
        const s = a + k * 0.9;
        layers.ink.push(hair([at[0] + Math.cos(a) * size * 0.3, at[1] + Math.sin(a) * size * 0.3],
            [at[0] + Math.cos(a) * size * 0.3 + Math.cos(s) * size * 0.55, at[1] + Math.sin(a) * size * 0.3 + Math.sin(s) * size * 0.55], size * 0.12));
    }
}

export type SakuraCluster = { origin: Point; twigs: string } & Bloom;

export function paintSakura() {
    const random = seeded(20261230);
    // La branche : entre par le bord gauche, au-dessus du titre, et descend en diagonale douce vers la droite.
    const branch = curve([[-24, 20], [24, 30], [70, 46], [116, 52], [160, 70], [204, 82], [250, 90], [296, 104], [336, 110]]);
    const bendWidth = noise(random);
    const bw = (i: number) => (21 - 17 * Math.pow(branch.s[i] / branch.length, 0.85)) * (1 + bendWidth(branch.s[i] / 18) * 0.22);

    const ribbon = (path: Path, width: (i: number) => number, shrink: number, wiggle: number) => {
        const n = noise(random), m = noise(random);
        const left = path.pts.map((_, i) => offsetAt(path, i, -width(i) / 2 * shrink + n(path.s[i] / 8) * wiggle));
        const right = path.pts.map((_, i) => offsetAt(path, i, width(i) / 2 * shrink + m(path.s[i] / 8) * wiggle));
        return polygon([...left, ...right.reverse()]);
    };
    const wash = ribbon(branch, bw, 1.05, 2.4);

    const dense: string[] = [], light: string[] = [];
    // Gestes secs et cassés : le dessous chargé, le dessus haché ; le papier passe entre eux.
    let at = -10;
    while (at < branch.length) {
        const length = between(random, 40, 95);
        dense.push(sweep(random, branch, bw, at, at + length, 1, between(random, 0.65, 1) * 12, between(random, 0.6, 0.95), 0.3));
        at += length + between(random, -6, 14);
    }
    at = between(random, 0, 20);
    while (at < branch.length) {
        const length = between(random, 26, 70);
        dense.push(sweep(random, branch, bw, at, at + length, -1, between(random, 0.5, 1) * 8, between(random, 0.85, 1.2), 0.3));
        at += length + between(random, 8, 34);
    }
    for (let k = 0; k < 6; k++) {
        const start = between(random, 0, branch.length * 0.75);
        light.push(sweep(random, branch, bw, start, start + between(random, 30, 80), between(random, -0.5, 0.5), between(random, 1.4, 3.2), 1.4, 0.5));
    }
    // Nœuds et aspérités : de petites pointes d'encre sur les bords, comme l'écorce noueuse.
    const knots: string[] = [];
    for (let along = 8; along < branch.length * 0.85; along += between(random, 10, 22)) {
        const i = indexAt(branch, along);
        const side = random() < 0.5 ? -1 : 1;
        const base = offsetAt(branch, i, side * bw(i) / 2 * between(random, 0.7, 1));
        const out = Math.atan2(branch.ny[i] * side, branch.nx[i] * side) + between(random, -0.7, 0.7);
        if (random() < 0.45) knots.push(blot(random, base, between(random, 0.9, 2), 1.6, out));
    }

    const clusters: SakuraCluster[] = [];
    const spots: Point[] = [];
    /** Cœurs des fleurs ouvertes seulement (le papillon s'y pose ; les boutons sont trop petits). */
    const blooms: Point[] = [];
    /** Un rameau fin et droit, aux coudes nets, qui porte des fleurs serrées et des boutons. */
    const sprig = (along: number, side: number, angle: number, segments: [number, number][], flowers: [k: number, size: number, offset: number][], buds: [k: number, size: number, heading: number][]) => {
        const i = indexAt(branch, along);
        const origin = offsetAt(branch, i, side * bw(i) / 2 * 0.75);
        const layers = empty();
        const shape = twig(random, origin, angle, segments, Math.max(1.2, bw(i) * 0.22), 0.5);
        const twigs = [shape.shape];
        shape.corners.slice(1, -1).forEach(corner => knots.push(blot(random, corner, between(random, 0.8, 1.4), 1.5, rad(angle))));
        for (const [k, size, offset] of flowers) {
            const corner = shape.corners[Math.min(k, shape.corners.length - 1)];
            const a = rad(angle + offset);
            const centre: Point = [corner[0] + Math.cos(a) * size * 0.18, corner[1] + Math.sin(a) * size * 0.18];
            blossom(random, layers, centre, size, rad(between(random, -25, 25)), between(random, 0.7, 0.95));
            spots.push(centre);
            blooms.push(centre);
        }
        for (const [k, size, heading] of buds) {
            const corner = shape.corners[Math.min(k, shape.corners.length - 1)];
            const stalk = twig(random, corner, heading, [[size * 1.4, between(random, -12, 12)]], 0.7, 0.45);
            twigs.push(stalk.shape);
            bud(random, layers, stalk.tip, size, heading);
            spots.push(stalk.tip);
        }
        clusters.push({ origin, twigs: twigs.join(''), ...join(layers) });
    };
    // Fleurs serrées au milieu, quelques-unes vers la pointe, et un long rameau nu qui file avec ses boutons.
    sprig(150, -1, -64, [[12, 0], [10, 18]], [[1, 42, -30], [2, 35, 40]], [[2, 4, -110]]);
    sprig(188, 1, 70, [[10, 0], [8, -20]], [[1, 45, 60], [2, 32, -40]], [[2, 3.6, 120]]);
    sprig(246, 1, 40, [[14, 0], [12, 16], [10, -10]], [[1, 38, 70], [3, 28, 20]], [[2, 3.4, 100], [3, 3.2, 40]]);
    sprig(214, -1, -30, [[30, 0], [26, 12], [30, -8], [34, 6], [28, -10]], [[2, 30, -70]], [[3, 3.6, -80], [4, 3.4, -20], [5, 4, 10], [5, 3.2, -60]]);
    sprig(branch.length - 4, 1, 22, [[20, 0], [18, 14], [16, -18]], [[1, 30, 80]], [[2, 3.4, 60], [3, 3.6, -10], [3, 3, 50]]);
    sprig(96, 1, 82, [[10, 0], [9, 22]], [], [[1, 3.8, 120], [2, 3.4, 70]]);

    // Pétales envolés et éclaboussures rouges, qui dérivent vers la droite.
    const fallen: string[] = [], flecks: string[] = [];
    ([[364, 152, 30], [418, 172, -40], [300, 176, 110], [452, 136, 70]] as const).forEach(([x, y, a]) => {
        fallen.push(petal(random, [x, y], rad(a), 8, 6.5, between(random, 0.55, 0.9), rad(between(random, -40, 40))).shape);
    });
    for (let k = 0; k < 9; k++) {
        flecks.push(blot(random, [between(random, 60, 470), between(random, -18, 190)], between(random, 0.6, 1.8), between(random, 1, 1.8), random() * 3));
    }

    return { wash, dense: dense.join(''), light: light.join(''), knots: knots.join(''), clusters, fallen, flecks, spots, blooms };
}
