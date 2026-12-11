/**
 * Prunier en fleurs peint à l'encre, d'après l'esprit des estampes au lavis : une grosse branche noire posée
 * en quelques gestes de pinceau sec qui entre par le coin, un lavis gris-mauve à l'intérieur, des rameaux fins
 * et anguleux, et des fleurs roses en petites touches de lavis.
 * Déterministe (une graine), calculé une fois dans le navigateur. Repère : 360 × 640, la branche entre par le
 * bas et ressort par le bord droit.
 */
import { polygon, seeded, type Point } from './ink-brush';

type Random = () => number;
type Path = { pts: Point[]; nx: number[]; ny: number[]; s: number[]; length: number };

const rad = (degrees: number) => degrees * Math.PI / 180;
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const between = (random: Random, low: number, high: number) => low + random() * (high - low);

/** Bruit lisse à une dimension (valeurs aléatoires interpolées), entre -1 et 1. */
function noise(random: Random, size = 96) {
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
function curve(points: Point[], step = 3): Path {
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

const offsetAt = (path: Path, i: number, by: number): Point => [path.pts[i][0] + path.nx[i] * by, path.pts[i][1] + path.ny[i] * by];
const indexAt = (path: Path, along: number) => {
    let i = 0;
    while (i < path.s.length - 1 && path.s[i] < along) i++;
    return i;
};

/**
 * Un geste de pinceau qui suit la branche, entre deux abscisses, à une distance donnée de l'axe (`at`,
 * en demi-largeurs signées). Le pinceau appuie au départ, s'épuise en fin de geste : ses poils se séparent
 * et laissent des stries de papier (le blanc volant).
 */
function sweep(random: Random, path: Path, width: (i: number) => number, from: number, to: number, at: number,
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
function blot(random: Random, centre: Point, radius: number, stretch = 1, angle = 0) {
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
function twig(random: Random, start: Point, angle: number, segments: [length: number, turn: number][], from: number, to: number) {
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

/** Fleur de prunier en lavis : cinq pétales ronds qui se fondent, bord plus soutenu, cœur rouge. */
function blossom(random: Random, centre: Point, size: number, facing: number, open: number) {
    const turn = random() * 72;
    const squash = 1 - open * 0.45;
    const rotate = (x: number, y: number): Point => {
        const a = rad(facing);
        y *= squash;
        return [centre[0] + x * Math.cos(a) - y * Math.sin(a), centre[1] + x * Math.sin(a) + y * Math.cos(a)];
    };
    const petals: string[] = [];
    for (let p = 0; p < 5; p++) {
        if (open > 0.5 && random() < 0.25) continue;
        const a = rad(turn + p * 72 + between(random, -10, 10));
        const cx = Math.cos(a) * size * 0.5, cy = Math.sin(a) * size * 0.5;
        const r = size * between(random, 0.42, 0.52);
        petals.push(polygon(Array.from({ length: 12 }, (_, step) => {
            const b = step / 12 * Math.PI * 2;
            const rr = r * (0.88 + random() * 0.18);
            return rotate(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr);
        })));
    }
    const heart = blot(random, rotate(0, 0), size * 0.11);
    const stamens = Array.from({ length: 5 }, (_, i) => {
        const a = rad(turn + i * 72 + 36);
        const [x, y] = rotate(Math.cos(a) * size * 0.36, Math.sin(a) * size * 0.36);
        return polygon([[x - .6, y - .6], [x + .6, y - .6], [x + .6, y + .6], [x - .6, y + .6]]);
    }).join('');
    return { petals: petals.join(''), heart: heart + stamens };
}

export function paintPlum() {
    const random = seeded(20261218);
    // Le tronc : entre par le bas à gauche, se coude deux fois et ressort par le bord droit.
    const trunk = curve([[30, 700], [52, 640], [88, 586], [128, 546], [150, 512], [168, 470], [200, 430], [236, 402], [256, 360],
        [268, 316], [292, 278], [326, 246], [372, 222]]);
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
    const twigs: string[] = [];
    const nodes: string[] = [];
    const flowerSpots: { at: Point; size: number; facing: number; open: number }[] = [];
    const budSpots: Point[] = [];
    const sprout = (path: Path, along: number, side: number, angle: number, segments: [number, number][], from: number, bloom: number) => {
        const i = indexAt(path, along);
        const width = path === trunk ? tw(i) : path === limb ? lw(i) : sw(i);
        const start = offsetAt(path, i, side * width / 2 * 0.8);
        const result = twig(random, start, angle, segments, from, 0.5);
        twigs.push(result.shape);
        result.corners.slice(1).forEach((corner, k) => {
            if (random() < 0.7) nodes.push(blot(random, corner, between(random, 1, 2), 1.5, rad(angle)));
            if (k < result.corners.length - 2 && random() < bloom * 0.55) {
                flowerSpots.push({ at: [corner[0] + between(random, -4, 4), corner[1] + between(random, -6, 2)], size: between(random, 8, 13),
                    facing: between(random, -40, 40), open: random() < 0.3 ? 0.7 : between(random, 0, 0.3) });
            } else if (random() < 0.6) budSpots.push(corner);
        });
        if (random() < bloom) flowerSpots.push({ at: result.tip, size: between(random, 8, 12), facing: angle, open: 0.6 });
        else budSpots.push(result.tip);
        return result;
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
    [reach.corners[2], reach.corners[3], high.corners[2]].forEach((corner, k) => {
        const result = twig(random, corner, [250, 175, 280][k], [[14, 0], [12, 14], [10, -12]], 1.6, 0.4);
        twigs.push(result.shape);
        flowerSpots.push({ at: result.corners[2], size: between(random, 7, 10), facing: 20, open: 0.2 });
        budSpots.push(result.tip);
    });
    // Des brins très fins, presque nus, avec leurs boutons.
    sprout(trunk, 330, 1, 20, [[22, 0], [26, -10], [24, 8], [20, -12]], 1.4, 0.25);
    sprout(trunk, 200, 1, 40, [[18, 0], [24, 12], [20, -10]], 1.3, 0.3);
    sprout(limb, 30, -1, 300, [[16, 0], [20, 14], [16, -8], [14, 12]], 1.4, 0.35);
    sprout(trunk, 40, -1, 175, [[22, 0], [18, -14], [20, 10]], 1.6, 0.4);
    // Un long fouet nu qui s'échappe, comme un trait de calligraphie.
    twigs.push(twig(random, offsetAt(limb, indexAt(limb, 130), 4), 22, [[40, 0], [46, -6], [40, -8]], 1.8, 0.3).shape);

    const flowers = flowerSpots.map(spot => blossom(random, spot.at, spot.size, spot.facing, spot.open));
    const buds = budSpots.map(spot => blot(random, [spot[0] + between(random, -3, 3), spot[1] + between(random, -3, 3)], between(random, 1.6, 2.8), 1.2, random() * 3));
    // Pétales tombés et éclaboussures d'encre.
    const fallen = Array.from({ length: 7 }, () => blot(random, [between(random, 20, 200), between(random, 120, 560)], between(random, 1.8, 3.2), 1.3, random() * 3));
    const specks = Array.from({ length: 22 }, () => {
        const i = indexAt(trunk, between(random, 0, trunk.length));
        const by = (random() < 0.5 ? -1 : 1) * tw(i) / 2 * between(random, 1.1, 1.9);
        return blot(random, offsetAt(trunk, i, by), between(random, 0.5, 1.6));
    });

    return {
        wash: wash.join(''),
        mottle,
        dense: dense.join('') + blots.join(''),
        light: light.join(''),
        twigs: twigs.join('') + nodes.join('') + specks.join(''),
        petals: flowers.map(flower => flower.petals).join(''),
        hearts: flowers.map(flower => flower.heart).join(''),
        buds: buds.join('') + fallen.join(''),
    };
}
