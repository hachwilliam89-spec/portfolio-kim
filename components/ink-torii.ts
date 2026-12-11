import { dryStroke, polygon, seeded, type Point } from './ink-brush';

/**
 * Décor de la page 404 : un passage. Un escalier de pierre au pinceau monte du bas de la page, se resserre en
 * s'éloignant et s'arrête sous un torii en lavis vermillon, les pieds dans la brume ; derrière, des crêtes de
 * montagnes se répètent en pâlissant jusqu'en haut, sans jamais finir.
 * viewBox 1440 × 900 ; le passage est décalé à droite (x 1000), le papier libre à gauche porte le texte.
 */

const random = seeded(4040404);
const n = (value: number) => (Math.round(value * 10) / 10).toString();

/** Haut de l'escalier : assez bas pour que le toit du torii et l'astre restent sous la barre de navigation. */
export const PASSAGE = { x: 1000, top: 530 };

/** Marches, de la plus proche (0) à la plus lointaine : la perspective les serre et les rétrécit en montant. */
const STEP_COUNT = 17;
const SHRINK = 0.85;
export const STEPS = Array.from({ length: STEP_COUNT }, (_, index) => {
    const depth = Math.pow(SHRINK, index);
    // L'escalier ondule à peine : il suit le terrain, il n'est pas tiré à la règle.
    const x = PASSAGE.x + 26 * Math.sin(index * 0.42) * depth;
    return { x, y: PASSAGE.top + (912 - PASSAGE.top) * depth, half: 26 + 300 * depth, depth };
});

/**
 * Nez de chaque marche : l'arête de la pierre, un trait fin au pinceau sec dont l'appui varie, interrompu là où
 * le pinceau a sauté (et entre deux dalles) ; plus fin au loin.
 */
export const STAIR_TREADS = STEPS.map(step => {
    const strokes: string[] = [];
    let run: Point[] = [];
    let below: Point[] = [];
    const flush = () => {
        if (run.length > 2) strokes.push(polygon([...run, ...below.reverse()]));
        run = [];
        below = [];
    };
    const count = Math.round(10 + 40 * step.depth);
    let width = 1;
    for (let k = 0; k <= count; k++) {
        const x = step.x - step.half + 2 * step.half * k / count;
        if (k > 0 && k < count && random() < 0.08) {
            flush();
            continue;
        }
        width = Math.min(1.6, Math.max(0.35, width + (random() - 0.5) * 0.7));
        const y = step.y + (random() - 0.5) * 0.8 * step.depth;
        run.push([x, y - 0.4]);
        below.push([x, y + width * (1 + 3.4 * step.depth)]);
    }
    flush();
    return { d: strokes.join(''), depth: step.depth };
});

/**
 * Contremarche : la face de pierre sous chaque nez, en lavis au bord irrégulier, plus dense en haut (l'ombre du
 * nez) ; quelques joints entre les pierres sur les marches proches.
 */
export const STAIR_RISERS = STEPS.slice(1).map((step, index) => {
    const below = STEPS[index];
    const drop = (below.y - step.y) * 0.66;
    const edge = (from: Point, to: Point, count: number, amount: number) => Array.from({ length: count + 1 }, (_, k): Point => [
        from[0] + (to[0] - from[0]) * k / count + (random() - 0.5) * amount,
        from[1] + (to[1] - from[1]) * k / count + (random() - 0.5) * amount,
    ]);
    const shade = 2.2 * step.depth;
    const face = polygon([
        ...edge([step.x - step.half, step.y], [step.x + step.half, step.y], 12, shade),
        ...edge([step.x + step.half * 1.02, step.y + drop], [step.x - step.half * 1.02, step.y + drop], 12, shade * 2),
    ]);
    const lip = polygon([
        ...edge([step.x - step.half, step.y], [step.x + step.half, step.y], 10, shade),
        ...edge([step.x + step.half, step.y + drop * 0.35], [step.x - step.half, step.y + drop * 0.35], 10, shade * 2.5),
    ]);
    const joints = step.depth > 0.25 ? Array.from({ length: 2 + Math.floor(random() * 2) }, () => {
        const x = step.x + (random() - 0.5) * 1.6 * step.half;
        const stroke = dryStroke(random, [x, step.y + 2], [x + (random() - 0.5) * 3, step.y + drop * (0.7 + random() * 0.3)], 1 + 2.4 * step.depth, 1.4);
        return stroke.dense + stroke.light;
    }).join('') : '';
    return { d: face, lip, joints, depth: step.depth };
});

/** Bords de l'escalier : deux traits secs qui filent vers le torii, interrompus par endroits. */
export const STAIR_SIDES = [-1, 1].map(side => {
    const strokes: string[] = [];
    for (let index = 0; index < STEP_COUNT - 1; index++) {
        if (random() < 0.18) continue;
        const a = STEPS[index];
        const b = STEPS[index + 1];
        const stroke = dryStroke(random, [a.x + side * a.half * 1.03, a.y + 2], [b.x + side * b.half * 1.03, b.y + 2], 1.4 + 4 * a.depth, 1.2);
        strokes.push(stroke.dense + stroke.light);
    }
    return strokes.join('');
});

/** Quelques pierres et touffes d'herbe au bord des marches proches. */
export const STAIR_TUFTS = (() => {
    const tufts: string[] = [];
    for (const index of [0, 1, 2, 3, 5, 7]) {
        const step = STEPS[index];
        for (const side of [-1, 1]) {
            if (random() < 0.35) continue;
            const x = step.x + side * (step.half + 6 + random() * 18 * step.depth);
            for (let blade = 0; blade < 3; blade++) {
                const lean = (random() - 0.5) * 0.9 + side * 0.25;
                const height = (10 + random() * 16) * (0.4 + step.depth);
                const base = x + (blade - 1) * 3 * step.depth;
                tufts.push(polygon([[base - 1.2, step.y], [base + Math.sin(lean) * height, step.y - Math.cos(lean) * height], [base + 1.2, step.y]]));
            }
        }
    }
    return tufts.join('');
})();

/**
 * Torii, d'après les références de Kim (style et composition seulement) : grand, il domine le haut des marches.
 * Deux piliers vermillon à peine effilés, chaussés de noir (nemaki) ; la traverse (nuki) qui dépasse des
 * piliers ; le petit montant central (gakuzuka) avec sa plaque sombre ; le linteau vermillon (shimaki) et, au-dessus,
 * le toit noir (kasagi) aux bouts relevés, dont on voit l'épaisseur. Lavis vermillon, bords mangés par le papier.
 */
const T = { x: PASSAGE.x, foot: PASSAGE.top + 6, span: 78, height: 214 };
export const TORII_TOP = T.foot - T.height - 44;
const beam = (left: number, right: number, y: number, thick: number, lift: number, sag = 0) => {
    const top: Point[] = [];
    const bottom: Point[] = [];
    for (let step = 0; step <= 32; step++) {
        const s = step / 32;
        const x = left + (right - left) * s;
        const curl = lift * Math.pow(Math.abs(s - 0.5) * 2, 3) - sag * (1 - Math.pow((s - 0.5) * 2, 2));
        top.push([x, y - curl + (random() - 0.5) * 0.9]);
        bottom.unshift([x, y + thick - curl * 0.75 + (random() - 0.5) * 0.9]);
    }
    return { d: polygon([...top, ...bottom]), top, bottom: [...bottom].reverse() };
};
const pillar = (x: number) => polygon([
    [x - 11, T.foot], [x - 9.8, T.foot - T.height * 0.5], [x - 8.6, T.foot - T.height],
    [x + 8.6, T.foot - T.height], [x + 9.8, T.foot - T.height * 0.5], [x + 11, T.foot],
]);
/** Le pinceau vermillon a laissé des stries plus chargées le long des piliers. */
const pillarStreaks = (x: number) => dryStroke(random, [x - 3, T.foot - 16], [x - 2, T.foot - T.height + 4], 15, 1.7).dense;
const nemaki = (x: number) => polygon([[x - 12.5, T.foot + 1], [x - 11.6, T.foot - 15], [x + 11.6, T.foot - 15], [x + 12.5, T.foot + 1]]);
const nukiY = T.foot - T.height + 46;
const nuki = beam(T.x - T.span - 46, T.x + T.span + 46, nukiY, 11, 0);
const shimaki = beam(T.x - T.span - 34, T.x + T.span + 34, T.foot - T.height - 6, 14, 6);
const kasagi = beam(T.x - T.span - 70, T.x + T.span + 70, T.foot - T.height - 30, 20, 26, 3);
const plaque = polygon([[T.x - 9, T.foot - T.height + 9], [T.x + 9, T.foot - T.height + 9], [T.x + 9, nukiY - 1], [T.x - 9, nukiY - 1]]);
const strut = polygon([[T.x - 5, T.foot - T.height + 6], [T.x + 5, T.foot - T.height + 6], [T.x + 5, nukiY], [T.x - 5, nukiY]]);
export const TORII = {
    body: [pillar(T.x - T.span), pillar(T.x + T.span), shimaki.d, nuki.d, strut].join(''),
    streaks: pillarStreaks(T.x - T.span) + pillarStreaks(T.x + T.span)
        + dryStroke(random, [T.x - T.span - 40, nukiY + 4], [T.x + T.span + 40, nukiY + 5], 7, 1.5).dense
        + dryStroke(random, [T.x - T.span - 28, T.foot - T.height + 1], [T.x + T.span + 28, T.foot - T.height + 2], 9, 1.5).dense,
    // Toit noir : le corps en lavis d'encre, une arête plus dense sur le dessus, le dessous plus clair (l'épaisseur).
    roof: kasagi.d,
    roofEdge: polygon([...kasagi.top.map(([x, y]) => [x, y - 1.5] as Point), ...[...kasagi.top].reverse().map(([x, y]) => [x, y + 5.5] as Point)]),
    roofUnder: polygon([...kasagi.bottom.map(([x, y]) => [x, y - 6] as Point), ...[...kasagi.bottom].reverse().map(([x, y]) => [x, y] as Point)]),
    roofDry: dryStroke(random, [T.x - T.span - 60, T.foot - T.height - 22], [T.x + T.span + 60, T.foot - T.height - 22], 8, 1.4).light,
    dark: [plaque, nemaki(T.x - T.span), nemaki(T.x + T.span)].join(''),
    // Ombre lavée au pied des piliers, là où ils entrent dans la brume.
    feet: [T.x - T.span, T.x + T.span].map(x => `M${n(x - 22)} ${n(T.foot)}Q${n(x)} ${n(T.foot - 7)} ${n(x + 22)} ${n(T.foot)}Q${n(x)} ${n(T.foot + 4)} ${n(x - 22)} ${n(T.foot)}Z`).join(''),
    /** Centre de l'astre, derrière le toit (le soleil le jour, la lune la nuit). */
    sky: [T.x + 8, T.foot - T.height - 18] as Point,
};

/**
 * Crêtes sans fin : du premier plan (à hauteur du pied du torii) jusqu'en haut de la page, chaque crête est plus
 * basse en relief, plus serrée et plus pâle ; les plus lointaines ne sont plus qu'un souffle de lavis.
 * Lignes de crête en courbes (sommets arrondis par le lavis), bousculées à petite échelle comme un bord mouillé.
 */
const smooth = (points: Point[]) => {
    let d = `M${n(points[0][0])} ${n(points[0][1])}`;
    for (let index = 1; index < points.length - 1; index++) {
        const [x, y] = points[index];
        const [nx, ny] = points[index + 1];
        d += `Q${n(x)} ${n(y)} ${n((x + nx) / 2)} ${n((y + ny) / 2)}`;
    }
    const last = points[points.length - 1];
    return `${d}L${n(last[0])} ${n(last[1])}`;
};
export const RIDGES = Array.from({ length: 7 }, (_, index) => {
    const far = index / 6;
    const base = 593 - index * 56;
    const amplitude = 110 - far * 78;
    const peaks: Point[] = [[-80, base - amplitude * 0.2]];
    let x = -80;
    while (x < 1520) {
        x += 60 + random() * 140;
        const rise = random();
        peaks.push([x, base - amplitude * (0.3 + 0.7 * rise * rise)]);
        x += 30 + random() * 70;
        peaks.push([x, base - amplitude * (0.12 + random() * 0.25)]);
    }
    // Le passage reste ouvert : les crêtes du premier plan s'abaissent derrière le torii.
    const opened = peaks.map(([px, py]): Point => {
        const gap = Math.exp(-Math.pow((px - PASSAGE.x) / 170, 2)) * (index < 3 ? 0.6 : 0.2);
        return [px, py + (base - py) * gap];
    });
    // Petites bosses du bord humide entre les points.
    const detailed: Point[] = [];
    opened.forEach((point, k) => {
        detailed.push(point);
        const next = opened[k + 1];
        if (next) detailed.push([(point[0] + next[0]) / 2 + (random() - 0.5) * 10, (point[1] + next[1]) / 2 + (random() - 0.5) * 6 * (1 - far * 0.5)]);
    });
    const crest = smooth(detailed);
    const under = smooth([...detailed].reverse().map(([px, py]) => [px, py + 3 + 7 * (1 - far)] as Point)).replace(/^M/, 'L');
    return {
        outline: `${crest}V${n(base + 240)}H-80Z`,
        edge: `${crest}${under}Z`,
        opacity: 0.85 - far * 0.65,
        depth: 1 - far,
        base,
    };
}).reverse();

/** Bancs de brume couleur papier : ils séparent les crêtes et noient le pied du torii. */
export const MISTS: [x: number, y: number, rx: number, ry: number, opacity: number][] = [
    [1000, 540, 230, 26, 0.95], [700, 548, 260, 22, 0.7], [1310, 536, 200, 20, 0.7],
    [560, 478, 340, 18, 0.55], [1200, 438, 300, 16, 0.55], [820, 370, 380, 14, 0.5], [300, 310, 320, 14, 0.45],
];

/**
 * Talus de part et d'autre de l'escalier : un lavis pâle qui part du bord des marches et se perd dans le papier,
 * pour que l'escalier repose sur la montagne au lieu de flotter.
 */
export const STAIR_BANKS = [-1, 1].map(side => {
    const edge = STEPS.map(step => [step.x + side * step.half * 1.04, step.y] as Point);
    const outer = [...STEPS].reverse().map(step => [step.x + side * (step.half * 1.04 + 40 + 230 * step.depth) + (random() - 0.5) * 20 * step.depth, step.y + 6 * step.depth] as Point);
    return polygon([...edge, ...outer]);
});

/**
 * Pétales vermillon portés par le vent (clin d'œil aux érables des références) : chacun part d'un point au-dessus
 * du passage et dérive vers la gauche en tombant ; la page les rejoue en boucle, décalés.
 */
export const PETALS = Array.from({ length: 9 }, () => {
    const x = 880 + random() * 520;
    const y = 200 + random() * 260;
    const size = 3 + random() * 3;
    const tilt = random() * Math.PI;
    const point = (angle: number, radius: number): Point => [x + Math.cos(angle + tilt) * radius, y + Math.sin(angle + tilt) * radius * 0.55];
    return {
        d: polygon(Array.from({ length: 10 }, (_, k) => point(k / 10 * Math.PI * 2, size * (k % 5 === 0 ? 1.25 : 0.9 + random() * 0.2)))),
        dx: -(260 + random() * 360),
        dy: 220 + random() * 260,
        duration: 9 + random() * 7,
        delay: -random() * 14,
    };
});

/**
 * Érables momiji le long de l'escalier, d'après les références de Kim : un tronc et des branches à l'encre, au
 * pinceau sec, et des feuillages en lavis vermillon (taches qui se chevauchent) piqués de petites feuilles
 * étoilées plus sombres. Un grand érable à droite, au premier plan, penché au-dessus des marches ; deux plus
 * petits plus haut, à gauche puis à droite.
 */
type Tree = { trunk: string; leaves: { d: string; tone: number }[]; stars: string };
const momijiLeaf = (center: Point, size: number, angle: number) => {
    const points: Point[] = [];
    for (let k = 0; k < 10; k++) {
        const a = angle + k / 10 * Math.PI * 2;
        const r = k % 2 === 0 ? size : size * 0.42;
        points.push([center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r]);
    }
    return polygon(points);
};
const blob = (center: Point, radius: number) => {
    const points: Point[] = [];
    const phase = random() * 6;
    for (let k = 0; k < 14; k++) {
        const a = k / 14 * Math.PI * 2;
        const r = radius * (0.82 + 0.18 * Math.sin(a * 3 + phase) + (random() - 0.5) * 0.12);
        points.push([center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r * 0.78]);
    }
    return polygon(points);
};
function momiji(base: Point, height: number, lean: number): Tree {
    const strokes: string[] = [];
    const tips: { at: Point; size: number }[] = [];
    const stroke = (from: Point, angle: number, length: number, width: number): Point => {
        const rad = angle * Math.PI / 180;
        const to: Point = [from[0] + Math.cos(rad) * length, from[1] + Math.sin(rad) * length];
        const brush = dryStroke(random, from, to, width, 1.1);
        strokes.push(brush.dense, brush.light);
        return to;
    };
    const branch = (from: Point, angle: number, length: number, width: number, depth: number) => {
        // Une branche d'érable se coude : deux gestes, le second un peu dévié.
        const bend = (random() - 0.5) * 24;
        const middle = stroke(from, angle, length * 0.55, width);
        const to = stroke(middle, angle + bend, length * 0.5, width * 0.8);
        if (depth === 0) {
            tips.push({ at: to, size: length * 0.75 });
            tips.push({ at: middle, size: length * 0.5 });
            return;
        }
        const forks = 2 + Math.floor(random() * 2);
        for (let k = 0; k < forks; k++) {
            const spread = (k - (forks - 1) / 2) * (30 + random() * 18);
            branch(to, angle + bend + spread, length * (0.6 + random() * 0.16), width * 0.6, depth - 1);
        }
    };
    // Tronc : trois gestes qui s'incurvent, plus épais au pied ; les maîtresses branches partent des deux derniers coudes.
    let at = base;
    let angle = -90 + lean;
    const width = height * 0.075;
    for (let k = 0; k < 3; k++) {
        at = stroke(at, angle, height * 0.15, width * (1 - k * 0.18));
        if (k > 0) branch(at, angle + (k === 1 ? -48 : 44) * Math.sign(lean || 1), height * 0.22, width * 0.5, 2);
        angle += lean * 0.35;
    }
    branch(at, angle, height * 0.26, width * 0.55, 2);
    const leaves: Tree['leaves'] = [];
    const stars: string[] = [];
    for (const tip of tips) {
        const count = 12 + Math.floor(random() * 6);
        for (let k = 0; k < count; k++) {
            const reach = tip.size * 0.9;
            const spot: Point = [tip.at[0] + (random() - 0.5) * reach * 2, tip.at[1] + (random() - 0.65) * reach * 1.3];
            leaves.push({ d: blob(spot, tip.size * (0.2 + random() * 0.24)), tone: 0.22 + random() * 0.4 });
        }
        for (let k = 0; k < 6; k++) {
            const spot: Point = [tip.at[0] + (random() - 0.5) * tip.size * 2.2, tip.at[1] + (random() - 0.5) * tip.size * 1.5];
            stars.push(momijiLeaf(spot, tip.size * (0.05 + random() * 0.04), random() * Math.PI));
        }
    }
    return { trunk: strokes.join(''), leaves, stars: stars.join('') };
}
export const MOMIJI: Tree[] = [
    momiji([STEPS[1].x + STEPS[1].half + 130, STEPS[1].y + 8], 520, -16),
    momiji([STEPS[7].x - STEPS[7].half - 60, STEPS[7].y + 2], 200, 14),
    momiji([STEPS[12].x - STEPS[12].half - 90, STEPS[12].y + 1], 96, 10),
];
