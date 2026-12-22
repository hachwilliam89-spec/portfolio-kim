/**
 * Prunier en fleurs peint à l'encre, d'après l'esprit des estampes au lavis : une grosse branche noire posée
 * en quelques gestes de pinceau sec qui entre par le coin, un lavis gris-mauve à l'intérieur, des rameaux fins
 * et anguleux, et des fleurs roses en petites touches de lavis.
 * Déterministe (une graine), calculé une fois dans le navigateur. Repère : 360 × 640, la branche entre par le
 * bas et ressort par le bord droit.
 */
import { polygon, seeded, type Point } from '@/lib/ink/ink-brush';

export type Random = () => number;
export type Path = { pts: Point[]; nx: number[]; ny: number[]; s: number[]; length: number };

export const rad = (degrees: number) => degrees * Math.PI / 180;
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const between = (random: Random, low: number, high: number) => low + random() * (high - low);

/** Bruit lisse à une dimension (valeurs aléatoires interpolées), entre -1 et 1. */
export function noise(random: Random, size = 96) {
    const values = Array.from({ length: size + 1 }, () => random() * 2 - 1);
    values[size] = values[0];
    return (x: number) => {
        const wrapped = ((x % size) + size) % size;
        const index = Math.floor(wrapped);
        const f = wrapped - index;
        const u = (1 - Math.cos(f * Math.PI)) / 2;
        return values[index] * (1 - u) + values[index + 1] * u;
    };
}

/** Courbe lissée (Catmull-Rom) échantillonnée tous les `step`, avec abscisses et normales. */
export function curve(points: Point[], step = 3): Path {
    const pts: Point[] = [];
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
        const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
        for (let k = 0; k < n; k++) {
            const t = k / n, t2 = t * t, t3 = t2 * t;
            const at = (j: 0 | 1) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
            pts.push([at(0), at(1)]);
        }
    }
    pts.push(points[points.length - 1]);
    const s = [0];
    for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const nx: number[] = [], ny: number[] = [];
    pts.forEach((_, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        nx.push(-(b[1] - a[1]) / d);
        ny.push((b[0] - a[0]) / d);
    });
    return { pts, nx, ny, s, length: s[s.length - 1] };
}

export const offsetAt = (path: Path, i: number, by: number): Point => [path.pts[i][0] + path.nx[i] * by, path.pts[i][1] + path.ny[i] * by];
export const indexAt = (path: Path, along: number) => {
    let i = 0;
    while (i < path.s.length - 1 && path.s[i] < along) i++;
    return i;
};

/**
 * Un geste de pinceau qui suit la branche, entre deux abscisses, à une distance donnée de l'axe (`at`,
 * en demi-largeurs signées). Le pinceau appuie au départ, s'épuise en fin de geste : ses poils se séparent
 * et laissent des stries de papier (le blanc volant).
 */
export function sweep(random: Random, path: Path, width: (i: number) => number, from: number, to: number, at: number,
    thickness: number, dryness: number, outward: number) {
    const a = indexAt(path, from), b = indexAt(path, to);
    if (b - a < 2) return '';
    const bristles = Math.max(4, Math.round(thickness / 0.7));
    const wobble = noise(random);
    const pressure = noise(random);
    const shapes: string[] = [];
    const strips = Array.from({ length: bristles }, () => noise(random));
    const edges = (i: number) => {
        const t = (i - a) / (b - a);
        const press = Math.min(1, t / 0.08) * (1 - Math.pow(Math.max(0, t - 0.55) / 0.45, 1.6) * 0.85);
        const th = thickness * clamp(press * (0.8 + 0.3 * pressure(path.s[i] / 14)), 0.08, 1.3);
        const centre = at * width(i) / 2 + wobble(path.s[i] / 18) * 0.8;
        const dir = at < 0 ? -1 : 1;
        return { t, inner: centre - dir * th * (1 - outward), outer: centre + dir * th * outward };
    };
    for (let k = 0; k < bristles; k++) {
        const lo = k / bristles, hi = (k + 1.15) / bristles;
        const edge = Math.abs((k + 0.5) / bristles - 0.5) * 2;
        let run: number[] = [];
        const flush = () => {
            if (run.length > 1) {
                const side = (p: number, f: number) => {
                    const e = edges(p);
                    return offsetAt(path, p, e.inner + (e.outer - e.inner) * f);
                };
                shapes.push(polygon([...run.map(p => side(p, lo)), ...run.slice().reverse().map(p => side(p, hi))]));
            }
            run = [];
        };
        for (let i = a; i <= b; i++) {
            const { t } = edges(i);
            const dry = clamp((t - 0.3) / 0.7) * dryness * (1 - edge * 0.35);
            const keep = strips[k](path.s[i] / 3.2 + k * 9) * 0.5 + 0.5 > dry * 0.95;
            if (keep) run.push(i); else flush();
        }
        flush();
    }
    return shapes.join('');
}

/** Tache d'encre irrégulière : nœud, moignon de rameau coupé, éclat. */
export function blot(random: Random, centre: Point, radius: number, stretch = 1, angle = 0) {
    const n = 18;
    const r = noise(random, 18);
    return polygon(Array.from({ length: n }, (_, i) => {
        const a = i / n * Math.PI * 2;
        const rr = radius * (1 + r(i * 1.3) * 0.32);
        const x = Math.cos(a) * rr * stretch, y = Math.sin(a) * rr;
        return [centre[0] + x * Math.cos(angle) - y * Math.sin(angle), centre[1] + x * Math.sin(angle) + y * Math.cos(angle)] as Point;
    }));
}

/** Rameau fin et anguleux, effilé, posé d'un trait : renvoie sa forme, ses coudes et son bout. */
export function twig(random: Random, start: Point, angle: number, segments: [length: number, turn: number][], from: number, to: number) {
    const corners: Point[] = [start];
    let heading = angle;
    for (const [length, turn] of segments) {
        heading += turn;
        const last = corners[corners.length - 1];
        corners.push([last[0] + Math.cos(rad(heading)) * length, last[1] + Math.sin(rad(heading)) * length]);
    }
    const total = segments.reduce((sum, [length]) => sum + length, 0);
    let travelled = 0;
    const left: Point[] = [], right: Point[] = [];
    corners.forEach((corner, i) => {
        const prev = corners[Math.max(0, i - 1)], next = corners[Math.min(corners.length - 1, i + 1)];
        const d = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
        const w = (from + (to - from) * travelled / total) / 2 * (0.85 + random() * 0.3);
        left.push([corner[0] - (next[1] - prev[1]) / d * w, corner[1] + (next[0] - prev[0]) / d * w]);
        right.push([corner[0] + (next[1] - prev[1]) / d * w, corner[1] - (next[0] - prev[0]) / d * w]);
        if (i < segments.length) travelled += segments[i][0];
    });
    const tip = corners[corners.length - 1];
    return { shape: polygon([...left, tip, ...right.reverse()]), corners, tip };
}

/** Forme ronde un peu irrégulière (pétale, bouton). */
function round(random: Random, centre: Point, rx: number, ry: number, angle: number, points = 14) {
    const r = noise(random, points);
    return polygon(Array.from({ length: points }, (_, i) => {
        const a = i / points * Math.PI * 2;
        const k = 1 + r(i * 1.3) * 0.12;
        const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
        return [centre[0] + x * Math.cos(angle) - y * Math.sin(angle), centre[1] + x * Math.sin(angle) + y * Math.cos(angle)] as Point;
    }));
}

/**
 * Liseré au pinceau fin sur le bord extérieur d'un pétale : un trait qui s'effile aux deux bouts et
 * s'interrompt par endroits ; posé un peu en retrait, il laisse le lavis déborder.
 */
function rim(random: Random, centre: Point, rx: number, ry: number, angle: number) {
    const pieces: string[] = [];
    const span = between(random, 1.6, 2.4);
    let from = -span / 2 + between(random, -0.3, 0.3);
    const end = from + span;
    while (from < end) {
        const to = Math.min(end, from + between(random, 0.7, 1.6));
        const steps = 8;
        const width = between(random, 0.28, 0.5);
        const at = (t: number, by: number): Point => {
            const a = from + (to - from) * t;
            const k = 0.94 + by;
            const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
            return [centre[0] + x * Math.cos(angle) - y * Math.sin(angle), centre[1] + x * Math.sin(angle) + y * Math.cos(angle)];
        };
        const outer: Point[] = [], inner: Point[] = [];
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const w = width * Math.sin(Math.PI * Math.min(1, t * 1.15)) / Math.max(rx, 1);
            outer.push(at(t, w));
            inner.push(at(t, -w));
        }
        pieces.push(polygon([...outer, ...inner.reverse()]));
        from = to + between(random, 0.12, 0.45);
    }
    return pieces.join('');
}

/** Touche d'encre effilée : étamine, sépale, pointe de calice. */
function hair(from: Point, angle: number, length: number, width: number) {
    const a = rad(angle);
    const side = a + Math.PI / 2;
    const tip: Point = [from[0] + Math.cos(a) * length, from[1] + Math.sin(a) * length];
    return polygon([[from[0] + Math.cos(side) * width, from[1] + Math.sin(side) * width], tip,
        [from[0] - Math.cos(side) * width, from[1] - Math.sin(side) * width]]);
}

/**
 * Fleur de prunier comme dans les estampes : cinq pétales ronds au lavis rose pâle, plus soutenus vers le
 * cœur, un cœur à l'encre avec de fines étamines noires terminées par un point. Vue de face (ouverte) ou de
 * trois quarts (en coupe, trois ou quatre pétales, le calice noir dessous).
 */
function blossom(random: Random, centre: Point, size: number, facing: number, side: boolean) {
    const petals: string[] = [];
    const blush: string[] = [];
    const ink: string[] = [];
    const rims: string[] = [];
    const turn = random() * 72;
    const tilt = side ? 0.55 : between(random, 0.8, 1);
    const look = rad(facing);
    const place = (x: number, y: number): Point => {
        y *= tilt;
        return [centre[0] + x * Math.cos(look) - y * Math.sin(look), centre[1] + x * Math.sin(look) + y * Math.cos(look)];
    };
    const count = side ? 4 : 5;
    // Le rose s'accumule d'un côté de la fleur, là où le pinceau s'est posé.
    const shade = rad(between(random, 0, 360));
    for (let p = 0; p < count; p++) {
        const a = side ? rad(-150 + p * 40 + between(random, -8, 8)) : rad(turn + p * 72 + between(random, -9, 9));
        const reach = size * between(random, 0.34, 0.42);
        const r = size * between(random, 0.42, 0.5);
        const middle = place(Math.cos(a) * reach, Math.sin(a) * reach);
        const angle = Math.atan2(middle[1] - centre[1], middle[0] - centre[0]);
        petals.push(round(random, middle, r * 1.08, r * (side ? 0.8 : 0.95), angle));
        rims.push(rim(random, middle, r * 1.08, r * (side ? 0.8 : 0.95), angle));
        // Le rose se dépose plus fort près du cœur.
        const inner = place(Math.cos(a) * reach * 0.5 + Math.cos(shade) * size * 0.14, Math.sin(a) * reach * 0.5 + Math.sin(shade) * size * 0.14);
        blush.push(round(random, inner, r * 0.8, r * 0.66, angle, 10));
    }
    // Cœur et étamines à l'encre.
    const heart = place(0, side ? size * 0.12 : 0);
    ink.push(blot(random, heart, size * 0.06, 1.2, random() * 3));
    // Les étamines se groupent d'un côté, en petit bouquet, comme sous un geste rapide.
    const stamens = Math.round(between(random, 4, 6));
    const toward = side ? facing - 90 : between(random, 0, 360);
    for (let k = 0; k < stamens; k++) {
        const angle = toward + (k - (stamens - 1) / 2) * between(random, 16, 26);
        const length = size * between(random, 0.24, 0.38);
        ink.push(hair(heart, angle, length, 0.3));
        const a = rad(angle);
        ink.push(blot(random, [heart[0] + Math.cos(a) * length, heart[1] + Math.sin(a) * length], between(random, 0.35, 0.6)));
    }
    if (side) {
        // Calice : deux ou trois sépales noirs sous la coupe.
        const base = place(0, size * 0.48);
        ink.push(blot(random, base, size * 0.12, 1.4, look));
        for (let k = 0; k < 3; k++) ink.push(hair(base, facing - 90 + 180 + (k - 1) * 40, size * 0.3, size * 0.07));
    }
    return { petals: petals.join(''), blush: blush.join(''), ink: ink.join(''), rims: rims.join('') };
}

/** Bouton : une goutte de rose bien ronde, posée sur un point d'encre. */
function bud(random: Random, at: Point, size: number) {
    const angle = between(random, 0, Math.PI * 2);
    return {
        petals: round(random, at, size, size * 0.92, angle, 10),
        ink: blot(random, [at[0] + Math.cos(angle) * size * 0.9, at[1] + Math.sin(angle) * size * 0.9], size * 0.42, 1.3, angle),
    };
}

/** Le dessin et les appuis du panda suivent exactement les mêmes coudes. */
export const plumTrunk = () => curve([[30, 700], [52, 640], [88, 586], [128, 546], [150, 512], [168, 470], [200, 430], [236, 402], [256, 360],
        [268, 316], [292, 278], [326, 246], [372, 222]]);

export function paintPlum() {
    const random = seeded(20261218);
    // Le tronc : entre par le bas à gauche, se coude deux fois et ressort par le bord droit.
    const trunk = plumTrunk();
    const trunkWidth = noise(random);
    const tw = (i: number) => (66 - 34 * trunk.s[i] / trunk.length) * (1 + trunkWidth(trunk.s[i] / 40) * 0.14);
    // Une branche secondaire part du premier coude vers la droite et ressort aussi.
    const limb = curve([[150, 510], [196, 520], [238, 540], [280, 538], [320, 560], [372, 566]]);
    const lw = (i: number) => 22 - 12 * limb.s[i] / limb.length;
    // Un rejet qui monte du second coude.
    const shoot = curve([[262, 336], [244, 300], [236, 262], [242, 224], [232, 196]]);
    const sw = (i: number) => 12 - 8 * shoot.s[i] / shoot.length;

    const wash: string[] = [];
    const dense: string[] = [];
    const light: string[] = [];
    const ribbon = (path: Path, width: (i: number) => number, shrink: number, wiggle: number) => {
        const n = noise(random);
        const m = noise(random);
        const left = path.pts.map((_, i) => offsetAt(path, i, -width(i) / 2 * shrink + n(path.s[i] / 10) * wiggle));
        const right = path.pts.map((_, i) => offsetAt(path, i, width(i) / 2 * shrink + m(path.s[i] / 10) * wiggle));
        return polygon([...left, ...right.reverse()]);
    };
    // Lavis : deux passages décalés, pour un ton qui respire.
    wash.push(ribbon(trunk, tw, 1, 2.5), ribbon(limb, lw, 1, 1.5), ribbon(shoot, sw, 1, 1));
    const mottle = ribbon(trunk, tw, 0.78, 6) + ribbon(limb, lw, 0.7, 2);

    // Les gestes : le dessous de la branche, chargé d'encre ; le dessus, plus sec et interrompu.
    const gestures = (path: Path, width: (i: number) => number, under: number, over: number, scale: number, skip = 0) => {
        let at = skip + between(random, -10, 0);
        while (at < path.length) {
            const length = between(random, 70, 170) * scale;
            dense.push(sweep(random, path, width, at, at + length, 1, between(random, 0.6, 1) * under, between(random, 0.5, 0.9), 0.3));
            at += length - between(random, 6, 26) * scale;
        }
        at = skip + between(random, 10, 40) * scale;
        while (at < path.length) {
            const length = between(random, 40, 120) * scale;
            dense.push(sweep(random, path, width, at, at + length, -1, between(random, 0.45, 1) * over, between(random, 0.8, 1.2), 0.3));
            at += length + between(random, 4, 40) * scale;
        }
    };
    gestures(trunk, tw, 24, 13, 1);
    gestures(limb, lw, 8, 5, 0.6, 26);
    gestures(shoot, sw, 4.5, 3, 0.5, 14);
    // Les stries de l'écorce : de longs gestes secs dans le lavis, qui épousent la courbe.
    for (let k = 0; k < 14; k++) {
        const start = between(random, 0, trunk.length * 0.85);
        (k % 3 ? light : dense).push(sweep(random, trunk, tw, start, start + between(random, 50, 170), between(random, -0.75, 0.8),
            k % 3 ? between(random, 2, 6) : between(random, 6, 12), 1.3, 0.5));
    }
    for (let k = 0; k < 3; k++) {
        const start = between(random, 0, limb.length * 0.6);
        light.push(sweep(random, limb, lw, start, start + between(random, 40, 90), between(random, -0.5, 0.5), between(random, 1.4, 3), 1.2, 0.5));
    }

    // Nœuds et moignons : des taches franches sur les bords, aux coudes.
    const knots: [path: Path, along: number, side: number, size: number][] = [
        [trunk, 120, 1, 11], [trunk, 210, -1, 8], [trunk, 300, 1, 9], [trunk, 390, -1, 10], [trunk, 470, 1, 7], [trunk, 60, -1, 7],
        [limb, 70, -1, 5], [limb, 150, 1, 4.5],
    ];
    const blots: string[] = [];
    knots.forEach(([path, along, side, size]) => {
        const i = indexAt(path, along);
        const width = path === trunk ? tw(i) : lw(i);
        const centre = offsetAt(path, i, side * width / 2 * 0.92);
        const angle = Math.atan2(path.ny[i], path.nx[i]);
        blots.push(blot(random, centre, size, 1.6, angle + rad(90)));
        // Quelques éclats autour.
        for (let d = 0; d < 3; d++) {
            const a = angle + between(random, -1.2, 1.2) + (side < 0 ? Math.PI : 0);
            const r = size * between(random, 1.6, 3);
            blots.push(blot(random, [centre[0] + Math.cos(a) * r, centre[1] + Math.sin(a) * r], between(random, 0.7, 1.8)));
        }
    });

    // Rameaux fins : partent des bords, anguleux, avec de petits nœuds sombres.
    // Chaque rameau, avec ses fleurs, forme une gerbe qui bouge seule au vent, autour de son point d'attache.
    const sprigs: { origin: Point; twigs: string[] }[] = [];
    let current = 0;
    const flowerSpots: { at: Point; size: number; facing: number; open: number; sprig: number }[] = [];
    const budSpots: { at: Point; sprig: number }[] = [];
    const sprout = (path: Path, along: number, side: number, angle: number, segments: [number, number][], from: number, bloom: number) => {
        const i = indexAt(path, along);
        const width = path === trunk ? tw(i) : path === limb ? lw(i) : sw(i);
        const start = offsetAt(path, i, side * width / 2 * 0.8);
        const result = twig(random, start, angle, segments, from, 0.5);
        sprigs.push({ origin: start, twigs: [result.shape] });
        current = sprigs.length - 1;
        const sprig = current;
        result.corners.slice(1).forEach((corner, k) => {
            if (random() < 0.7) sprigs[sprig].twigs.push(blot(random, corner, between(random, 1, 2), 1.5, rad(angle)));
            if (k < result.corners.length - 2 && random() < bloom * 0.55) {
                flowerSpots.push({ at: [corner[0] + between(random, -4, 4), corner[1] + between(random, -6, 2)], size: between(random, 8, 13),
                    facing: between(random, -40, 40), open: random() < 0.3 ? 0.7 : between(random, 0, 0.3), sprig });
            } else if (random() < 0.6) budSpots.push({ at: corner, sprig });
        });
        if (random() < bloom) flowerSpots.push({ at: result.tip, size: between(random, 8, 12), facing: angle, open: 0.6, sprig });
        else budSpots.push({ at: result.tip, sprig });
        return { ...result, sprig };
    };
    // Vers la gauche, dans le vide : les grands rameaux qui portent l'essentiel des fleurs.
    const reach = sprout(trunk, 250, -1, 205, [[26, 0], [30, 14], [22, -18], [26, 10], [18, 12]], 3.4, 0.6);
    sprout(trunk, 250, -1, 160, [[20, 0], [18, 18], [14, -10]], 2.4, 0.5);
    const high = sprout(trunk, 170, -1, 228, [[22, 0], [26, -12], [20, 16], [24, -8]], 3, 0.55);
    sprout(trunk, 100, -1, 196, [[24, 0], [22, 16], [20, -12], [16, 14]], 2.8, 0.6);
    sprout(shoot, 70, -1, 250, [[18, 0], [24, -14], [18, 10], [16, -12]], 2.2, 0.6);
    sprout(shoot, 110, 1, 300, [[16, 0], [20, 14], [14, -16]], 1.8, 0.6);
    sprout(trunk, 420, -1, 262, [[20, 0], [22, 12], [16, -16], [14, 10]], 2.4, 0.55);
    // Vers le bas et la droite, sous la branche.
    sprout(limb, 110, 1, 70, [[18, 0], [22, -20], [18, 14]], 2.2, 0.5);
    sprout(limb, 60, 1, 110, [[20, 0], [16, 18], [18, -14]], 2.2, 0.5);
    sprout(trunk, 470, 1, 60, [[18, 0], [20, -16], [14, 12]], 2, 0.4);
    // Brindilles secondaires sur les grands rameaux.
    ([[reach.corners[2], reach.sprig], [reach.corners[3], reach.sprig], [high.corners[2], high.sprig]] as const).forEach(([corner, sprig], k) => {
        const result = twig(random, corner, [250, 175, 280][k], [[14, 0], [12, 14], [10, -12]], 1.6, 0.4);
        sprigs[sprig].twigs.push(result.shape);
        flowerSpots.push({ at: result.corners[2], size: between(random, 7, 10), facing: 20, open: 0.2, sprig });
        budSpots.push({ at: result.tip, sprig });
    });
    // Des brins très fins, presque nus, avec leurs boutons.
    sprout(trunk, 330, 1, 20, [[22, 0], [26, -10], [24, 8], [20, -12]], 1.4, 0.25);
    sprout(trunk, 200, 1, 40, [[18, 0], [24, 12], [20, -10]], 1.3, 0.3);
    sprout(limb, 30, -1, 300, [[16, 0], [20, 14], [16, -8], [14, 12]], 1.4, 0.35);
    sprout(trunk, 40, -1, 175, [[22, 0], [18, -14], [20, 10]], 1.6, 0.4);
    // Un long fouet nu qui s'échappe, comme un trait de calligraphie.
    const whip = offsetAt(limb, indexAt(limb, 130), 4);
    sprigs.push({ origin: whip, twigs: [twig(random, whip, 22, [[40, 0], [46, -6], [40, -8]], 1.8, 0.3).shape] });

    // Les fleurs ont leur propre graine : on peut les retoucher sans changer la branche.
    const petal = seeded(20261219);
    const flowers = flowerSpots.flatMap(spot => {
        const tag = <T extends object>(list: T[]) => list.map(item => ({ ...item, sprig: spot.sprig }));
        const size = spot.size * between(petal, 1.2, 1.6);
        const main = blossom(petal, spot.at, size, spot.facing + between(petal, -30, 30), petal() < 0.35);
        // Grappes : un voisin plus petit ou un bouton serré contre la fleur, parfois.
        const near = petal();
        if (near < 0.35) {
            const a = between(petal, 0, Math.PI * 2);
            return tag([{ ...main, bud: '' }, { ...blossom(petal, [spot.at[0] + Math.cos(a) * size * 0.95, spot.at[1] + Math.sin(a) * size * 0.95], size * 0.7,
                between(petal, -60, 60), true), bud: '' }]);
        }
        if (near < 0.7) {
            const a = between(petal, 0, Math.PI * 2);
            const b = bud(petal, [spot.at[0] + Math.cos(a) * size * 0.85, spot.at[1] + Math.sin(a) * size * 0.85], between(petal, 2.2, 3.2));
            return tag([{ ...main, bud: '' }, { petals: '', blush: '', ink: b.ink, rims: '', bud: b.petals }]);
        }
        return tag([{ ...main, bud: '' }]);
    });
    const buds = budSpots.map(spot => ({ ...bud(petal, [spot.at[0] + between(petal, -2, 2), spot.at[1] + between(petal, -2, 2)], between(petal, 2, 3.8)), sprig: spot.sprig }));
    // Pétales tombés et éclaboussures d'encre.
    // Pétales qui flottent, très pâles.
    const fallen = Array.from({ length: 9 }, () => round(petal, [between(petal, 20, 220), between(petal, 120, 580)], between(petal, 2, 4), between(petal, 1.6, 3), petal() * 3, 10));
    const specks = Array.from({ length: 22 }, () => {
        const i = indexAt(trunk, between(random, 0, trunk.length));
        const by = (random() < 0.5 ? -1 : 1) * tw(i) / 2 * between(random, 1.1, 1.9);
        return blot(random, offsetAt(trunk, i, by), between(random, 0.5, 1.6));
    });

    const gather = (sprig: number) => {
        const own = flowers.filter(flower => flower.sprig === sprig);
        const ownBuds = buds.filter(b => b.sprig === sprig);
        return {
            origin: sprigs[sprig].origin,
            twigs: sprigs[sprig].twigs.join(''),
            petals: own.map(flower => flower.petals).join(''),
            buds: own.map(flower => flower.bud).join('') + ownBuds.map(b => b.petals).join(''),
            blush: own.map(flower => flower.blush).join(''),
            rims: own.map(flower => flower.rims).join(''),
            stamens: own.map(flower => flower.ink).join('') + ownBuds.map(b => b.ink).join(''),
        };
    };

    return {
        spots: flowerSpots.map(spot => spot.at),
        sprigs: sprigs.map((_, index) => gather(index)),
        wash: wash.join(''),
        mottle,
        dense: dense.join('') + blots.join(''),
        light: light.join(''),
        specks: specks.join(''),
        fallen,
    };
}
