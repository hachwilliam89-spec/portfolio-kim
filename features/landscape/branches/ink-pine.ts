/**
 * Branche de pin à l'encre, peinte comme le prunier : une grosse branche noueuse posée en gestes de pinceau
 * sec, un lavis vert-gris à l'intérieur, des rameaux anguleux, et des coussins d'aiguilles en éventail,
 * superposés en trois tons (lavis olive pâle derrière, vert sombre au milieu, encre devant).
 * Repère : 440 × 280 (de y = −40 à 240), la branche entre par le bord droit et descend vers la gauche.
 */
import { polygon, seeded, type Point } from '@/lib/ink/ink-brush';
import { between, blot, curve, indexAt, noise, offsetAt, rad, sweep, twig, type Path, type Random } from './ink-plum';

/** Éventail d'aiguilles : de fines touches effilées qui rayonnent d'un point. */
function fan(random: Random, centre: Point, facing: number, spread: number, count: number, radius: number, width: number) {
    // Les coussins de pin s'étalent en plateaux : l'éventail est écrasé en hauteur.
    const flat = (p: Point): Point => [p[0], centre[1] + (p[1] - centre[1]) * 0.66];
    return Array.from({ length: count }, (_, index) => {
        const angle = rad(facing - spread / 2 + spread * (index + random() * 0.8) / count);
        const reach = radius * (0.55 + random() * 0.5);
        const start = radius * between(random, 0.05, 0.2);
        const base: Point = [centre[0] + Math.cos(angle) * start, centre[1] + Math.sin(angle) * start];
        // Les aiguilles s'arquent un peu, comme tirées d'un geste du poignet.
        const bend = rad(between(random, -6, 6));
        const tip: Point = [centre[0] + Math.cos(angle + bend) * reach, centre[1] + Math.sin(angle + bend) * reach];
        const middle: Point = [(base[0] + tip[0]) / 2 + Math.cos(angle + Math.PI / 2) * reach * bend * 0.4,
            (base[1] + tip[1]) / 2 + Math.sin(angle + Math.PI / 2) * reach * bend * 0.4];
        const w = width * (0.7 + random() * 0.6);
        const side = angle + Math.PI / 2;
        return polygon(([[base[0] + Math.cos(side) * w, base[1] + Math.sin(side) * w],
            [middle[0] + Math.cos(side) * w * 0.6, middle[1] + Math.sin(side) * w * 0.6], tip,
            [middle[0] - Math.cos(side) * w * 0.6, middle[1] - Math.sin(side) * w * 0.6],
            [base[0] - Math.cos(side) * w, base[1] - Math.sin(side) * w]] as Point[]).map(flat));
    }).join('');
}

/** Tache de lavis en demi-lune, sous l'éventail : la masse du feuillage avant le détail des aiguilles. */
function cushion(random: Random, centre: Point, facing: number, spread: number, radius: number) {
    const edge = noise(random, 24);
    const steps = 22;
    const points: Point[] = [centre];
    for (let i = 0; i <= steps; i++) {
        const angle = rad(facing - spread / 2 + spread * i / steps);
        const r = radius * (0.78 + edge(i * 1.4) * 0.16);
        points.push([centre[0] + Math.cos(angle) * r, centre[1] + Math.sin(angle) * r * 0.66]);
    }
    return polygon(points);
}

export type PinePad = { at: Point; wash: string; light: string; mid: string; dark: string };

export function paintPine() {
    const random = seeded(20261220);
    // La branche maîtresse : entre par la droite, se tord deux fois, s'affine vers la gauche.
    const main = curve([[470, 26], [430, 34], [398, 52], [366, 60], [336, 56], [306, 70], [276, 90], [246, 96], [214, 108], [186, 124],
        [156, 132], [128, 140], [104, 152]]);
    const mainNoise = noise(random);
    const mw = (i: number) => (30 - 22 * main.s[i] / main.length) * (1 + mainNoise(main.s[i] / 30) * 0.12);
    const limbs: { path: Path; width: (i: number) => number }[] = [{ path: main, width: mw }];
    const branch = (points: Point[], from: number, to: number) => {
        const path = curve(points);
        limbs.push({ path, width: i => from - (from - to) * path.s[i] / path.length });
        return path;
    };
    const down = branch([[372, 60], [358, 84], [338, 104], [312, 116], [290, 118]], 10, 3);
    const up = branch([[278, 88], [262, 66], [236, 54], [206, 48], [180, 50]], 9, 3);
    const low = branch([[200, 116], [190, 140], [172, 156], [150, 162]], 6, 2.4);

    const wash: string[] = [];
    const dense: string[] = [];
    const light: string[] = [];
    limbs.forEach(({ path, width }, k) => {
        const n = noise(random), m = noise(random);
        wash.push(polygon([...path.pts.map((_, i) => offsetAt(path, i, -width(i) / 2 + n(path.s[i] / 10) * 1.5)),
            ...path.pts.map((_, i) => offsetAt(path, i, width(i) / 2 + m(path.s[i] / 10) * 1.5)).reverse()]));
        const scale = k === 0 ? 1 : 0.5;
        const skip = k === 0 ? 0 : 6;
        // Dessous chargé d'encre, dessus plus sec et interrompu, comme pour le prunier.
        let at = skip + between(random, -8, 0);
        while (at < path.length) {
            const length = between(random, 60, 140) * scale;
            dense.push(sweep(random, path, width, at, at + length, 1, between(random, 0.6, 1) * (k === 0 ? 15 : 4.5), between(random, 0.5, 0.9), 0.3));
            at += length - between(random, 6, 20) * scale;
        }
        at = skip + between(random, 8, 30) * scale;
        while (at < path.length) {
            const length = between(random, 40, 100) * scale;
            dense.push(sweep(random, path, width, at, at + length, -1, between(random, 0.45, 1) * (k === 0 ? 9 : 3), between(random, 0.8, 1.2), 0.3));
            at += length + between(random, 4, 30) * scale;
        }
    });
    // Écorce : des stries sèches et des écailles sombres le long de la branche maîtresse.
    for (let k = 0; k < 8; k++) {
        const start = between(random, 0, main.length * 0.75);
        light.push(sweep(random, main, mw, start, start + between(random, 30, 90), between(random, -0.6, 0.6), between(random, 1.2, 3.4), 1.3, 0.5));
    }
    const scales: string[] = [];
    for (let k = 0; k < 9; k++) {
        const i = indexAt(main, between(random, 10, main.length * 0.7));
        scales.push(blot(random, offsetAt(main, i, between(random, -0.4, 0.4) * mw(i)), between(random, 1.4, 2.6), 1.8,
            Math.atan2(main.ny[i], main.nx[i]) + Math.PI / 2));
    }

    // Rameaux qui portent les coussins d'aiguilles.
    const twigs: string[] = [];
    const nodes: string[] = [];
    const from = (path: Path, along: number, side: number, width: (i: number) => number) => {
        const i = indexAt(path, along);
        return offsetAt(path, i, side * width(i) / 2 * 0.7);
    };
    const shoot = (start: Point, angle: number, segments: [number, number][], thick: number) => {
        const result = twig(random, start, angle, segments, thick, 0.8);
        twigs.push(result.shape);
        result.corners.slice(1, -1).forEach(corner => { if (random() < 0.6) nodes.push(blot(random, corner, between(random, 0.9, 1.6), 1.4)); });
        return result.tip;
    };
    const [, downPath, upPath, lowPath] = limbs;
    const ends: [Point, number, number][] = [
        // [centre du coussin, orientation (−90 = vers le haut), rayon]
        [shoot(from(main, 40, -1, mw), 250, [[12, 0], [10, 14]], 2.6), -95, 30],
        [shoot(from(main, 120, -1, mw), 235, [[14, 0], [12, -12], [8, 10]], 2.4), -100, 34],
        [up.pts[up.pts.length - 1], -110, 34],
        [shoot(from(upPath.path, 60, -1, upPath.width), 260, [[10, 0], [8, 12]], 1.8), -85, 26],
        [main.pts[main.pts.length - 1], -130, 32],
        [shoot(from(main, 220, -1, mw), 245, [[12, 0], [10, 16]], 2), -95, 26],
        [down.pts[down.pts.length - 1], -80, 30],
        [shoot(from(downPath.path, 30, 1, downPath.width), 110, [[10, 0], [10, -14]], 1.8), 95, 20],
        [low.pts[low.pts.length - 1], -120, 24],
        [shoot(from(lowPath.path, 20, 1, lowPath.width), 120, [[8, 0], [8, 12]], 1.4), 100, 18],
        [shoot(from(main, 300, 1, mw), 80, [[10, 0], [9, -12]], 1.6), 90, 20],
        [shoot(from(main, 70, 1, mw), 100, [[10, 0], [8, 10]], 1.8), 95, 18],
    ];
    // Chaque bout de rameau porte un nuage de deux ou trois éventails qui se chevauchent.
    const tufts: [Point, number, number][] = ends.flatMap(([at, facing, size]): [Point, number, number][] => {
        const radius = size * 1.6;
        const lift = facing > 0 ? 1 : -1;
        const around: [Point, number, number][] = [[at, facing, radius]];
        const count = facing > 0 ? 1 : 2;
        for (let k = 0; k < count; k++) {
            const side = k === 0 ? -1 : 1;
            around.unshift([[at[0] + side * radius * between(random, 0.5, 0.7), at[1] + lift * radius * between(random, 0.05, 0.2)],
                facing + side * between(random, 10, 25), radius * between(random, 0.65, 0.8)]);
        }
        return around;
    });
    const pads: PinePad[] = tufts.map(([at, facing, radius]) => {
        const spread = facing > 0 ? 150 : between(random, 165, 200);
        return {
            at,
            wash: cushion(random, [at[0], at[1] + (facing > 0 ? -2 : 2)], facing, spread + 10, radius * 1.05),
            light: fan(random, [at[0] + between(random, -3, 3), at[1] + between(random, -2, 1)], facing, spread, Math.round(radius * 1.9), radius * 1.05, 0.5),
            mid: fan(random, at, facing, spread * 0.9, Math.round(radius * 1.5), radius * 0.9, 0.45),
            dark: fan(random, at, facing + between(random, -10, 10), spread * 0.7, Math.round(radius * 0.7), radius * 0.62, 0.4),
        };
    });

    return {
        wash: wash.join(''),
        dense: dense.join('') + scales.join(''),
        light: light.join(''),
        twigs: twigs.join('') + nodes.join(''),
        pads,
    };
}
