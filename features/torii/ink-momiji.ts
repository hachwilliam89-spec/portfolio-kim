/**
 * Érable momiji à l'encre, peint comme le pin et le prunier : un tronc noueux posé en gestes de pinceau sec
 * (dessous chargé, dessus plus sec et interrompu) sur un lavis gris, des branches maîtresses qui s'incurvent,
 * des rameaux fins et anguleux, et des nuages de feuilles en trois tons : un lavis vermillon pâle qui a coulé
 * dans le papier derrière, des feuilles palmées vermillon au milieu, quelques feuilles sombres devant.
 * Repère : celui de la page 404 (ink-torii.ts) ; le pied est donné, l'arbre pousse vers le haut.
 */
import { polygon, seeded, type Point } from '@/lib/ink/ink-brush';
import { between, blot, curve, indexAt, noise, offsetAt, rad, sweep, twig, type Path, type Random } from '@/features/landscape/branches/ink-plum';

/** Feuille d'érable : sept lobes pointus en éventail sur un pétiole court. */
function leaf(random: Random, centre: Point, size: number, angle: number) {
    const points: Point[] = [];
    const lobes = 7;
    for (let k = 0; k <= lobes * 2; k++) {
        // Les lobes couvrent un peu plus d'un demi-tour ; les deux du bas sont plus courts.
        const a = angle - rad(125) + rad(250) * k / (lobes * 2);
        const lobe = Math.floor(k / 2);
        const reach = k % 2 === 1
            ? size * (lobe === 0 || lobe === lobes - 1 ? 0.62 : lobe === 3 ? 1.05 : 0.9) * between(random, 0.9, 1.1)
            : size * 0.38;
        points.push([centre[0] + Math.cos(a) * reach, centre[1] + Math.sin(a) * reach]);
    }
    // Pétiole : un petit trait vers l'arrière.
    const back = angle + Math.PI;
    points.push([centre[0] + Math.cos(back) * size * 0.55, centre[1] + Math.sin(back) * size * 0.55]);
    return polygon(points);
}

/** Masse du feuillage : une tache de lavis bosselée, plus large que haute. */
function cloud(random: Random, centre: Point, radius: number) {
    const edge = noise(random, 24);
    return polygon(Array.from({ length: 26 }, (_, i) => {
        const a = i / 26 * Math.PI * 2;
        const r = radius * (0.8 + edge(i * 1.3) * 0.22);
        return [centre[0] + Math.cos(a) * r * 1.25, centre[1] + Math.sin(a) * r * 0.72] as Point;
    }));
}

export type MomijiCloud = { at: Point; wash: string[]; light: string; mid: string; dark: string };

/**
 * Un érable. `lean` : inclinaison du tronc (degrés, négatif vers la gauche) ; `reach` : de quel côté partent
 * surtout les branches (−1 gauche, 1 droite) ; `seed` : chaque arbre a sa forme.
 */
export function paintMomiji(seed: number, base: Point, height: number, lean: number, reach: number) {
    const random = seeded(seed);
    const along = (t: number, sway: number): Point => [
        base[0] + Math.sin(rad(lean)) * height * t + Math.sin(t * 5.2 + seed % 7) * sway * height,
        base[1] - Math.cos(rad(lean)) * height * t,
    ];
    // Tronc : monte en se tordant un peu, jusqu'aux deux tiers de l'arbre.
    const trunk = curve([0, 0.12, 0.26, 0.4, 0.52, 0.62].map((t, k) => along(t, k === 0 ? 0 : 0.035)));
    const trunkNoise = noise(random);
    const thick = height * 0.085;
    const tw = (i: number) => thick * (1 - 0.6 * trunk.s[i] / trunk.length) * (1 + trunkNoise(trunk.s[i] / 30) * 0.12);
    const limbs: { path: Path; width: (i: number) => number }[] = [{ path: trunk, width: tw }];
    const limb = (from: number, angle: number, length: number, curl: number, width: number) => {
        const i = indexAt(trunk, trunk.length * from);
        const start = trunk.pts[i];
        const points: Point[] = [start];
        let heading = angle;
        for (let k = 1; k <= 4; k++) {
            heading += curl + between(random, -8, 8);
            const last = points[points.length - 1];
            points.push([last[0] + Math.cos(rad(heading)) * length / 4, last[1] + Math.sin(rad(heading)) * length / 4]);
        }
        const path = curve(points);
        limbs.push({ path, width: k => width * (1 - 0.75 * path.s[k] / path.length) });
        return path;
    };
    // Branches maîtresses : surtout du côté `reach`, qui s'étalent puis remontent ; une ou deux de l'autre côté.
    const out = reach > 0 ? 0 : 180;
    const sideways = (degrees: number) => out + (reach > 0 ? degrees : -degrees);
    const branches = [
        limb(0.55, sideways(-38), height * 0.5, reach > 0 ? -6 : 6, thick * 0.55),
        limb(0.78, sideways(-62), height * 0.42, reach > 0 ? -5 : 5, thick * 0.45),
        limb(0.98, -90 + lean * 0.6 + between(random, -8, 8), height * 0.36, between(random, -6, 6), thick * 0.4),
        limb(0.7, sideways(-150), height * 0.32, reach > 0 ? 7 : -7, thick * 0.38),
        limb(0.4, sideways(-12), height * 0.34, reach > 0 ? -4 : 4, thick * 0.35),
    ];

    const wash: string[] = [];
    const dense: string[] = [];
    const light: string[] = [];
    limbs.forEach(({ path, width }, k) => {
        const n = noise(random), m = noise(random);
        wash.push(polygon([...path.pts.map((_, i) => offsetAt(path, i, -width(i) / 2 + n(path.s[i] / 10) * 1.5)),
            ...path.pts.map((_, i) => offsetAt(path, i, width(i) / 2 + m(path.s[i] / 10) * 1.5)).reverse()]));
        const scale = k === 0 ? 1 : 0.55;
        const under = k === 0 ? thick * 0.62 : thick * 0.3;
        let at = between(random, -8, 0);
        while (at < path.length) {
            const length = between(random, 60, 140) * scale;
            dense.push(sweep(random, path, width, at, at + length, 1, between(random, 0.6, 1) * under, between(random, 0.5, 0.9), 0.3));
            at += length - between(random, 6, 20) * scale;
        }
        at = between(random, 8, 30) * scale;
        while (at < path.length) {
            const length = between(random, 40, 100) * scale;
            dense.push(sweep(random, path, width, at, at + length, -1, between(random, 0.45, 1) * under * 0.6, between(random, 0.8, 1.2), 0.3));
            at += length + between(random, 4, 30) * scale;
        }
    });
    // Écorce : stries sèches dans le lavis du tronc, et des nœuds sombres.
    for (let k = 0; k < 7; k++) {
        const start = between(random, 0, trunk.length * 0.8);
        light.push(sweep(random, trunk, tw, start, start + between(random, 30, 90), between(random, -0.6, 0.6), between(random, 1.2, 3.2), 1.3, 0.5));
    }
    const knots: string[] = [];
    for (let k = 0; k < 5; k++) {
        const i = indexAt(trunk, between(random, 10, trunk.length * 0.85));
        knots.push(blot(random, offsetAt(trunk, i, (random() < 0.5 ? -1 : 1) * tw(i) * 0.42), between(random, 1.4, 2.8), 1.7,
            Math.atan2(trunk.ny[i], trunk.nx[i]) + Math.PI / 2));
    }
    // Racines : deux gestes courts qui s'écartent au pied.
    for (const side of [-1, 1]) {
        dense.push(twig(random, [base[0] + side * thick * 0.3, base[1] - 2], side > 0 ? 8 : 172, [[thick * 0.9, 0], [thick * 0.6, side * 10]], thick * 0.5, 1).shape);
    }

    // Rameaux au bout et le long des branches ; chacun porte un nuage de feuilles.
    const twigs: string[] = [];
    const ends: { at: Point; size: number }[] = [];
    const size = height * 0.11;
    branches.forEach((path, k) => {
        const tip = path.pts[path.pts.length - 1];
        const heading = Math.atan2(tip[1] - path.pts[path.pts.length - 4][1], tip[0] - path.pts[path.pts.length - 4][0]) * 180 / Math.PI;
        for (let f = 0; f < 3; f++) {
            const result = twig(random, tip, heading + (f - 1) * 34 + between(random, -10, 10),
                [[size * 0.5, 0], [size * 0.45, between(random, -18, 18)], [size * 0.35, between(random, -18, 18)]], thick * 0.12, 0.5);
            twigs.push(result.shape);
            ends.push({ at: result.tip, size: size * between(random, 0.8, 1.15) });
        }
        // Un nuage le long de la branche aussi, à mi-chemin.
        const i = indexAt(path, path.length * between(random, 0.45, 0.65));
        const side = k % 2 ? -1 : 1;
        const result = twig(random, path.pts[i], Math.atan2(path.ny[i], path.nx[i]) * 180 / Math.PI + (side < 0 ? 180 : 0) - 30,
            [[size * 0.45, 0], [size * 0.35, 14]], thick * 0.1, 0.5);
        twigs.push(result.shape);
        ends.push({ at: result.tip, size: size * 0.8 });
    });

    // Chaque bout de rameau : un nuage de feuilles en trois tons, comme les coussins du pin.
    const clouds: MomijiCloud[] = ends.map(({ at, size: r }) => {
        const centre: Point = [at[0] + between(random, -0.2, 0.2) * r, at[1] - r * 0.2];
        const scatter = (count: number, spread: number, leafSize: [number, number]) => Array.from({ length: count }, () => {
            const a = random() * Math.PI * 2;
            const d = Math.sqrt(random()) * spread;
            return leaf(random, [centre[0] + Math.cos(a) * d * 1.3, centre[1] + Math.sin(a) * d * 0.75], between(random, ...leafSize),
                rad(between(random, -150, -30)));
        }).join('');
        return {
            at: centre,
            // Lavis mouillé : plusieurs taches qui se chevauchent, comme une goutte posée puis tirée.
            wash: Array.from({ length: 4 }, (_, k) => cloud(random,
                [centre[0] + between(random, -0.5, 0.5) * r, centre[1] + between(random, -0.35, 0.3) * r],
                r * (k === 0 ? 1 : between(random, 0.45, 0.75)))),
            light: scatter(Math.round(r * 0.45), r * 1.0, [r * 0.14, r * 0.3]),
            mid: scatter(Math.round(r * 0.55), r * 0.8, [r * 0.12, r * 0.26]),
            dark: scatter(Math.round(r * 0.18), r * 0.6, [r * 0.1, r * 0.18]),
        };
    });

    return {
        wash: wash.join(''),
        dense: dense.join('') + knots.join(''),
        light: light.join(''),
        twigs: twigs.join(''),
        clouds,
    };
}
