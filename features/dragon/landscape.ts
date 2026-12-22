import { dryArc, seeded } from '@/components/ink-brush';
import { MOON, SUN } from '@/components/ink-sky';

import { WORLD_W, WORLD_H, smooth, type Mountain, type Random } from './simulation';

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixInk = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const css = ([r, g, b]: readonly number[], alpha = 1) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${alpha})`;

/** Le papier : du jour (washi chaud) au crépuscule (lavis vermillon pâle), puis à la nuit (encre bleutée). */
const PAPER = [
    [0.955, 0.925, 0.868],
    [0.905, 0.800, 0.690],
    [0.420, 0.330, 0.330],
    [0.085, 0.082, 0.098],
];
export function paperAt(n: number) {
    const k = Math.min(PAPER.length - 1.001, Math.max(0, n * (PAPER.length - 1)));
    const i = Math.floor(k);
    return mixInk(PAPER[i], PAPER[i + 1], smooth(k - i));
}

/** Une montagne au lavis : pic de biais, ombre sur un flanc, rides au pinceau sec, points de mousse, brume au pied. */
function paintMountain(p: CanvasRenderingContext2D, m: Mountain, ink: readonly number[], night: boolean) {
    const random = seeded(m.seed);
    const { x, y, r, h, lean } = m;
    const top = { x: x + lean * r, y: y - r * h };
    // Silhouette : épaules irrégulières de part et d'autre du pic.
    const left: [number, number][] = [];
    const right: [number, number][] = [];
    const steps = 7;
    for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const bump = (random() - 0.35) * r * 0.16;
        left.push([mix(top.x, x - r, t) - bump * 0.4, mix(top.y, y, t ** 0.8) - bump]);
        const bump2 = (random() - 0.35) * r * 0.16;
        right.push([mix(top.x, x + r, t) + bump2 * 0.4, mix(top.y, y, t ** 0.8) - bump2]);
    }
    const shape = new Path2D();
    shape.moveTo(x - r, y);
    for (let i = left.length - 1; i >= 0; i--) shape.lineTo(left[i][0], left[i][1]);
    shape.lineTo(top.x, top.y);
    for (const point of right) shape.lineTo(point[0], point[1]);
    shape.lineTo(x + r, y);
    shape.ellipse(x, y, r, r * 0.28, 0, 0, Math.PI);
    shape.closePath();

    p.save();
    // Lavis : dense au sommet, qui se perd dans la brume au pied.
    const wash = p.createLinearGradient(0, top.y, 0, y + r * 0.12);
    wash.addColorStop(0, css(ink, night ? 0.5 : 0.62));
    wash.addColorStop(0.45, css(ink, night ? 0.26 : 0.32));
    wash.addColorStop(0.8, css(ink, 0.07));
    wash.addColorStop(1, css(ink, 0));
    p.fillStyle = wash;
    p.fill(shape);
    // Le flanc à l'ombre (la lumière vient de gauche, en haut).
    p.clip(shape);
    const shade = new Path2D();
    shade.moveTo(top.x, top.y);
    for (const point of right) shade.lineTo(point[0], point[1]);
    shade.lineTo(x + r, y + r * 0.3);
    shade.lineTo(top.x + r * 0.1, y + r * 0.3);
    shade.closePath();
    const dark = p.createLinearGradient(0, top.y, 0, y);
    dark.addColorStop(0, css(ink, night ? 0.28 : 0.38));
    dark.addColorStop(1, css(ink, 0));
    p.fillStyle = dark;
    p.fill(shade);
    p.restore();

    // Rides au pinceau sec, du sommet vers le pied.
    const strength = p.globalAlpha;
    p.save();
    p.strokeStyle = css(ink, night ? 0.5 : 0.62);
    p.lineCap = 'round';
    const ridges = 3 + Math.floor(random() * 3);
    for (let k = 0; k < ridges; k++) {
        const side = k === 0 ? 0.15 : (random() - 0.4) * 1.5;
        let px = top.x + side * r * 0.08, py = top.y + 2;
        const tx = x + side * r * 0.7, ty = y - r * 0.08 - random() * r * 0.2;
        const parts = 6;
        for (let i = 1; i <= parts; i++) {
            const t = i / parts;
            const nx = mix(top.x, tx, t) + (random() - 0.5) * r * 0.09;
            const ny = mix(top.y, ty, t) + (random() - 0.5) * r * 0.05;
            p.lineWidth = Math.max(0.5, (1 - t) * (2.4 + r / 70) * (0.5 + random()));
            p.globalAlpha = strength * (0.35 + random() * 0.65);
            p.beginPath();
            p.moveTo(px, py);
            p.lineTo(nx, ny);
            p.stroke();
            px = nx;
            py = ny;
        }
    }
    // Le contour, interrompu : on ne trace que des morceaux, comme un pinceau qui se lève.
    p.globalAlpha = strength;
    const outline = [...[...left].reverse(), [top.x, top.y] as [number, number], ...right];
    for (let i = 0; i < outline.length - 1; i++) {
        if (random() < 0.3) continue;
        p.lineWidth = 0.8 + random() * 2.2;
        p.strokeStyle = css(ink, (night ? 0.45 : 0.55) * (0.5 + random() * 0.5));
        p.beginPath();
        p.moveTo(outline[i][0], outline[i][1]);
        p.lineTo(outline[i + 1][0], outline[i + 1][1]);
        p.stroke();
    }
    // Points de mousse sur les crêtes.
    p.fillStyle = css(ink, night ? 0.55 : 0.7);
    const dots = 5 + Math.floor(random() * 8);
    for (let i = 0; i < dots; i++) {
        const t = random() * 0.6;
        const side = random() < 0.5 ? left : right;
        const point = side[Math.floor(t * side.length)] ?? [top.x, top.y];
        p.beginPath();
        p.ellipse(point[0] + (random() - 0.5) * 8, point[1] + random() * 6, 1 + random() * 2.2, 0.8 + random() * 1.4, random() * 3, 0, Math.PI * 2);
        p.fill();
    }
    p.restore();
}

/** Le papier du pays : grain, quelques lavis d'eau et de champs, puis les montagnes, dans une encre. */
export function paintLand(peaks: Mountain[], ink: readonly number[], night: boolean, scale: number, random: Random) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(WORLD_W * scale);
    canvas.height = Math.ceil(WORLD_H * scale);
    const p = canvas.getContext('2d')!;
    p.scale(scale, scale);
    // Grandes taches de lavis pâle : vallées, lacs.
    for (let i = 0; i < 16; i++) {
        const x = random() * WORLD_W, y = random() * WORLD_H, r = 120 + random() * 260;
        const g = p.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, css(ink, night ? 0.05 : 0.055));
        g.addColorStop(1, css(ink, 0));
        p.fillStyle = g;
        p.beginPath();
        p.ellipse(x, y, r, r * 0.55, random() * 0.6 - 0.3, 0, Math.PI * 2);
        p.fill();
    }
    // Un fleuve qui serpente, en un trait mouillé.
    p.strokeStyle = css(ink, 0.06);
    p.lineCap = 'round';
    p.lineWidth = 34;
    p.beginPath();
    let rx = 0, ry = WORLD_H * (0.3 + random() * 0.4);
    p.moveTo(rx, ry);
    while (rx < WORLD_W) {
        rx += 180;
        ry += (random() - 0.5) * 220;
        p.quadraticCurveTo(rx - 90, ry + (random() - 0.5) * 200, rx, ry);
    }
    p.stroke();
    p.lineWidth = 70;
    p.strokeStyle = css(ink, 0.025);
    p.stroke();
    // Les contreforts pâles et leur brume restent dans le décor précalculé, hors des collisions.
    for (const m of peaks) {
        p.save();
        p.translate(m.x, m.y);
        const wash = seeded(m.seed + 27);
        for (const side of [-1, 1]) {
            p.globalAlpha = .12 + wash() * .1;
            paintMountain(p, {
                ...m, x: side * m.r * (.49 + .29 * wash()), y: -.22 * m.r,
                r: m.r * (.48 + .3 * wash()), h: .8 + wash() * .45,
                lean: wash() * .7 - .35, seed: m.seed + side,
            }, ink, night);
        }
        p.globalAlpha = 1;
        const veil = p.createLinearGradient(0, -m.r, 0, 0);
        veil.addColorStop(0, css(ink, 0));
        veil.addColorStop(.7, css(ink, .06));
        veil.addColorStop(1, css(ink, 0));
        p.fillStyle = veil;
        p.beginPath();
        p.ellipse(0, -m.r * .4, m.r * 1.6, m.r * .28, -.08, 0, Math.PI * 2);
        p.fill();
        p.restore();
    }
    for (const m of peaks) paintMountain(p, m, ink, night);
    return canvas;
}

/** Une brume : quelques bouffées de lavis, peintes une fois. */
export function paintCloud(w: number, h: number, seed: number) {
    const random = seeded(seed);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const p = canvas.getContext('2d')!;
    for (let i = 0; i < 9; i++) {
        const x = w * (0.2 + random() * 0.6), y = h * (0.3 + random() * 0.4), r = h * (0.25 + random() * 0.3);
        const g = p.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        p.fillStyle = g;
        p.fillRect(0, 0, w, h);
    }
    return canvas;
}

/** Le même papier et les mêmes réserves que dans le ciel du portfolio.
 * On peint une fois les deux calques : l’astre reste fixe, le pinceau suit le sens de la spirale. */
export function victoryArt(moon: boolean) {
    const layer = () => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 384;
        const ctx = canvas.getContext('2d')!;
        ctx.translate(192, 192);
        ctx.scale(2, 2);
        return ctx;
    };
    const sky = layer();
    sky.scale(.61, .61);
    sky.translate(-1180, -230);
    const fill = (path: string, color: string) => {
        sky.fillStyle = color;
        sky.fill(new Path2D(path));
    };
    const disc = sky.createLinearGradient(1150, 156, 1200, 306);
    disc.addColorStop(0, moon ? '#655245' : '#f78b59');
    disc.addColorStop(1, moon ? '#352b2e' : '#aa2c16');
    sky.fillStyle = disc;
    sky.fill(new Path2D(SUN.disc));
    fill(SUN.pools, moon ? '#ffebbd22' : '#8a241055');
    fill(SUN.grains, '#8a241033');
    SUN.grain.forEach((group, i) => fill(group, ['#fff8df75', '#fff8df54', '#fff8df31'][i]));
    if (moon) fill(MOON, '#fff1cb');

    const ring = layer();
    const strokes = dryArc(seeded(20261221), [0, 0], 0, 352,
        t => 61 + 1.6 * Math.sin(t * 11), t => 9 * (1 - .85 * t), {
            bristle: 1.25, dryness: t => .06 + .66 * t * t, streaks: 3, steps: 100,
        });
    for (const [i, stroke] of strokes.entries()) {
        ring.fillStyle = i % 2 ? '#f5bc62be' : '#bd7734ce';
        ring.fill(new Path2D(stroke.d));
    }
    return { sky: sky.canvas, ring: ring.canvas };
}
