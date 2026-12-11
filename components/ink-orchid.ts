/**
 * Orchidée à l'encre, le quatrième des « nobles » de la peinture au lavis (avec le prunier, le bambou et le pin) :
 * deux longues feuilles tirées d'un seul geste au pinceau à demi sec, qui se croisent (« l'œil du phénix »),
 * enflent au milieu, s'amincissent là où la feuille tourne, puis s'effilent ; une tige fine et pâle ; quelques
 * fleurs lavande pâle en touches de lavis, avec le cœur posé en trois points d'encre.
 * Déterministe (une graine), calculé une fois dans le navigateur. Repère : 240 × 320, la touffe naît en bas.
 */
import { dryStroke, polygon, seeded, type Point } from './ink-brush';
import { between, curve, rad, type Path, type Random } from './ink-plum';

export const ORCHID_VIEW: [number, number, number, number] = [0, 0, 240, 320];
/** Avec la pierre : le repère descend pour la loger sous la touffe. */
export const ORCHID_ROCK_VIEW: [number, number, number, number] = [0, 0, 240, 352];

/**
 * Trait de pinceau le long d'une courbe, poil par poil : bords chargés d'encre, centre qui s'épuise vers la fin
 * du geste et laisse passer le papier (même logique que les entre-nœuds du bambou).
 */
function brushAlong(random: Random, path: Path, half: (t: number) => number, dryness: number) {
    const bristles = 9;
    const dense: string[] = [];
    const light: string[] = [];
    const point = (i: number, across: number): Point => {
        const t = path.s[i] / path.length;
        const offset = across * 2 * half(t);
        return [path.pts[i][0] + path.nx[i] * offset, path.pts[i][1] + path.ny[i] * offset];
    };
    for (let b = 0; b < bristles; b++) {
        const a = b / bristles - 0.5;
        const c = (b + 1.15) / bristles - 0.5;
        const edge = Math.abs((b + 0.5) / bristles - 0.5) * 2;
        const gaps: [number, number][] = [];
        const count = edge > 0.8 ? (random() < 0.25 * dryness ? 1 : 0) : Math.floor(random() * (1 + 3.5 * (1 - edge) * dryness));
        for (let g = 0; g < count; g++) {
            const start = 0.25 + Math.pow(random(), 0.6) * 0.7;
            gaps.push([start, Math.min(1, start + (0.04 + random() * 0.18) * dryness)]);
        }
        gaps.sort((x, y) => x[0] - y[0]);
        const runs: [number, number][] = [];
        let cursor = 0;
        for (const [start, end] of gaps) {
            if (start > cursor + 0.02) runs.push([cursor, start]);
            cursor = Math.max(cursor, end);
        }
        if (cursor < 0.98) runs.push([cursor, 1]);
        for (const [start, end] of runs) {
            const from = Math.round(start * (path.pts.length - 1));
            const to = Math.round(end * (path.pts.length - 1));
            if (to - from < 1) continue;
            const outward: Point[] = [];
            const inward: Point[] = [];
            for (let i = from; i <= to; i++) {
                outward.push(point(i, a));
                inward.unshift(point(i, c));
            }
            (edge > 0.6 ? dense : light).push(polygon([...outward, ...inward]));
        }
    }
    return { dense: dense.join(''), light: light.join('') };
}

/**
 * Largeur d'une feuille d'orchidée : fine à la base, ventre plein (le « ventre de mante »), étranglement là où
 * la feuille se retourne, léger regain, puis pointe effilée.
 */
const bladeWidth = (width: number, twistAt: number) => (t: number) => {
    const body = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.04)), 0.75) * (1 - 0.35 * t);
    const twist = 1 - 0.82 * Math.exp(-Math.pow((t - twistAt) / 0.05, 2));
    const root = 0.35 + 0.65 * Math.min(1, t / 0.12);
    return width / 2 * Math.max(0.04, body * twist * root);
};

/** Pétale en amande, plus plein d'un côté, légèrement courbé. */
function petal(random: Random, base: Point, angle: number, length: number, width: number, bend: number) {
    const direction = rad(angle);
    const side = rad(angle + 90);
    const tip: Point = [base[0] + Math.cos(direction) * length, base[1] + Math.sin(direction) * length];
    const bow = bend * length;
    const fuller = between(random, 1, 1.25);
    const left: Point[] = [];
    const right: Point[] = [];
    const rim: Point[] = [];
    const rimInner: Point[] = [];
    for (let step = 0; step <= 12; step++) {
        const t = step / 12;
        const cx = base[0] + (tip[0] - base[0]) * t + Math.cos(side) * bow * Math.sin(Math.PI * t);
        const cy = base[1] + (tip[1] - base[1]) * t + Math.sin(side) * bow * Math.sin(Math.PI * t);
        const w = width / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9)), 0.8);
        left.push([cx + Math.cos(side) * w * fuller, cy + Math.sin(side) * w * fuller]);
        right.unshift([cx - Math.cos(side) * w * (2 - fuller), cy - Math.sin(side) * w * (2 - fuller)]);
        // Liseré : le pinceau chargé de mauve a laissé un bord plus soutenu d'un seul côté.
        rim.push([cx + Math.cos(side) * w * fuller, cy + Math.sin(side) * w * fuller]);
        rimInner.unshift([cx + Math.cos(side) * w * fuller * 0.72, cy + Math.sin(side) * w * fuller * 0.72]);
    }
    return { shape: polygon([...left, ...right]), rim: polygon([...rim.slice(2, 11), ...rimInner.slice(2, 11)]) };
}

/** Petite touche d'encre (points du cœur, attache des fleurs). */
function dab(random: Random, at: Point, angle: number, length: number, width: number) {
    const direction = rad(angle);
    const side = rad(angle + 90);
    const points: Point[] = [];
    for (let step = 0; step <= 10; step++) {
        const t = step / 10;
        const along = (t - 0.3) * length;
        const w = width / 2 * Math.sin(Math.PI * t) * (1.15 - 0.4 * t) * (0.9 + random() * 0.2);
        points.push([at[0] + Math.cos(direction) * along + Math.cos(side) * w, at[1] + Math.sin(direction) * along + Math.sin(side) * w]);
    }
    for (let step = 10; step >= 0; step--) {
        const t = step / 10;
        const along = (t - 0.3) * length;
        const w = width / 2 * Math.sin(Math.PI * t) * (1.15 - 0.4 * t);
        points.push([at[0] + Math.cos(direction) * along - Math.cos(side) * w, at[1] + Math.sin(direction) * along - Math.sin(side) * w]);
    }
    return polygon(points);
}

export function paintOrchid() {
    const random = seeded(20261226);
    // Deux feuilles qui se croisent ; la grande monte, s'arque vers la droite et retombe.
    const longLeaf = curve([[64, 316], [68, 252], [86, 172], [120, 104], [168, 64], [210, 58], [234, 78]], 2);
    const shortLeaf = curve([[74, 316], [74, 262], [62, 206], [38, 164], [10, 146]], 2);
    const leaves = [
        brushAlong(random, longLeaf, bladeWidth(13, 0.6), 0.75),
        brushAlong(random, shortLeaf, bladeWidth(10.5, 0.55), 0.9),
    ];
    // Gaines à la base : trois petites touches sombres.
    const sheaths = [
        dab(random, [64, 312], -100, 16, 4.2), dab(random, [74, 314], -78, 13, 3.6), dab(random, [69, 316], -92, 9, 3),
    ].join('');

    // Tige pâle et fine, légèrement penchée.
    const stemPath = curve([[80, 312], [92, 250], [112, 186], [132, 124], [146, 72]], 2);
    const stem = brushAlong(random, stemPath, t => 1.1 * (1 - 0.45 * t), 0.4);

    const at = (along: number): Point => stemPath.pts[Math.round(along * (stemPath.pts.length - 1))];
    const petals: string[] = [];
    const rims: string[] = [];
    const hearts: string[] = [];
    const nodes: string[] = [];
    const blush: string[] = [];
    // Chaque fleur à part (le bouton compris), pour pouvoir n'en montrer qu'une sur mobile.
    const blooms: { petals: string; rims: string; blush: string; hearts: string }[] = [];
    // Fleurs étagées le long de la tige ; la plus haute encore en bouton.
    const flowers = [
        { along: 0.52, side: 1, size: 1.55 },
        { along: 0.78, side: -1, size: 1.35 },
    ];
    for (const flower of flowers) {
        const mark = [petals.length, rims.length, blush.length, hearts.length];
        const base = at(flower.along);
        const centre: Point = [base[0] + flower.side * 8 * flower.size, base[1] - 3 * flower.size];
        nodes.push(dab(random, base, flower.side > 0 ? -20 : -160, 9 * flower.size, 2));
        // Sépale dorsal, deux sépales latéraux ouverts, deux pétales plus courts et le labelle ; la fleur
        // penche du côté où elle sort de la tige.
        const tilt = flower.side * 14;
        const shapes: [number, number, number][] = [
            [-92 + tilt, 19, 8], [160 + tilt, 18, 7.6], [20 + tilt, 18, 7.6],
            [-132 + tilt, 11, 7.4], [-48 + tilt, 11, 7.4], [94 + tilt, 7, 8],
        ];
        for (const [angle, length, width] of shapes) {
            const turn = angle + between(random, -10, 10);
            const reach = length * flower.size * between(random, 0.88, 1.12);
            const p = petal(random, centre, turn, reach, width * flower.size, between(random, -0.14, 0.14));
            petals.push(p.shape);
            rims.push(p.rim);
            // Le lavis s'est accumulé à la naissance du pétale.
            blush.push(petal(random, centre, turn, reach * 0.42, width * flower.size * 0.7, 0).shape);
        }
        // Le cœur : trois points d'encre, comme le caractère « cœur ».
        hearts.push(
            dab(random, [centre[0] - 3.6 * flower.size, centre[1] + 1.4 * flower.size], 60, 4.6 * flower.size, 2.2 * flower.size),
            dab(random, [centre[0] + 0.3 * flower.size, centre[1] - 1.8 * flower.size], 95, 3.8 * flower.size, 2 * flower.size),
            dab(random, [centre[0] + 3.8 * flower.size, centre[1] + 0.8 * flower.size], 120, 4.4 * flower.size, 2.2 * flower.size),
        );
        blooms.push({
            petals: petals.slice(mark[0]).join(''), rims: rims.slice(mark[1]).join(''),
            blush: blush.slice(mark[2]).join(''), hearts: hearts.slice(mark[3]).join(''),
        });
    }
    // Bouton au bout de la tige.
    const tip = stemPath.pts[stemPath.pts.length - 1];
    const bud = petal(random, tip, -68, 17, 8.5, 0.1);
    petals.push(bud.shape);
    rims.push(bud.rim);
    blooms.push({ petals: bud.shape, rims: bud.rim, blush: '', hearts: '' });
    nodes.push(dab(random, tip, -110, 7, 2));

    return {
        leavesDense: leaves.map(l => l.dense).join(''),
        leavesLight: leaves.map(l => l.light).join(''),
        sheaths,
        stemDense: stem.dense,
        stemLight: stem.light,
        petals: petals.join(''),
        rims: rims.join(''),
        hearts: hearts.join(''),
        nodes: nodes.join(''),
        blush: blush.join(''),
        blooms,
    };
}

/**
 * Pierre de lettré d'où sort la touffe : contour bosselé au pinceau sec (appuyé sur le dessus, à peine posé
 * dessous), lavis gris à l'intérieur, quelques rides (« cun ») et des points de mousse sur le sommet.
 */
export function paintRock() {
    const random = seeded(20261227);
    const top: Point[] = [[18, 340], [24, 322], [38, 312], [52, 314], [62, 304], [80, 302], [96, 308], [112, 306], [126, 318], [134, 334], [138, 346]];
    const outline: Point[] = [...top, [120, 349], [80, 350], [40, 349]];
    const strokes = top.slice(0, -1).map((point, index) => {
        const next = top[index + 1];
        return dryStroke(random, point, next, between(random, 1.8, 2.6), 1.4);
    });
    // Rides : petits traits secs, inclinés, dans le corps de la pierre.
    const wrinkles = [
        dryStroke(random, [44, 326], [52, 338], 1.3, 1.8), dryStroke(random, [88, 318], [93, 332], 1.4, 1.8),
        dryStroke(random, [110, 324], [117, 338], 1.2, 1.9),
    ];
    const moss: string[] = [];
    for (const [x, y] of [[34, 314], [48, 312], [58, 306], [98, 307], [110, 304], [124, 314]] as Point[]) {
        for (let dot = 0; dot < 2; dot++) {
            const cx = x + between(random, -3, 3);
            const cy = y + between(random, -2.5, 1);
            const r = between(random, 1.1, 1.9);
            moss.push(polygon(Array.from({ length: 8 }, (_, k): Point => {
                const a = k / 8 * Math.PI * 2;
                return [cx + Math.cos(a) * r * between(random, 0.8, 1.2), cy + Math.sin(a) * r * 0.8 * between(random, 0.8, 1.2)];
            })));
        }
    }
    return {
        wash: polygon(outline),
        dense: [...strokes, ...wrinkles].map(st => st.dense).join(''),
        light: [...strokes, ...wrinkles].map(st => st.light).join(''),
        moss: moss.join(''),
    };
}
