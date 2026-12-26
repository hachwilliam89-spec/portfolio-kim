import { seeded } from '@/lib/ink/ink-brush';
import { CLOUDS, PEAKS } from './peaks-atlas';
import { WORLD_W, WORLD_H, type Mountain, type Random } from './simulation';
import type { Sky } from './skies';

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixInk = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const css = ([r, g, b]: readonly number[], alpha = 1) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${alpha})`;

type Light = Sky['day'];
type Frame = readonly [number, number, number, number, ...number[]];
export type Paintings = { sheet: HTMLImageElement; mist: HTMLImageElement };

/** Les montagnes, les nuages et la brume peints, découpés dans « La nuit du pinceau » (scripts/dragon-paysages.py). */
export async function loadPaintings(): Promise<Paintings> {
    const [sheet, mist] = await Promise.all(['paysages', 'brume'].map(async name => {
        const image = new Image();
        image.src = `/dragon/${name}.webp`;
        await image.decode();
        return image;
    }));
    return { sheet, mist };
}

function easel(w: number, h: number) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w);
    canvas.height = Math.ceil(h);
    return canvas.getContext('2d')!;
}

/** Un morceau de la planche, passé au lavis du ciel. */
function glazed(sheet: HTMLImageElement, [x, y, w, h]: Frame, color: string, strength: number) {
    const p = easel(w, h);
    p.drawImage(sheet, x, y, w, h, 0, 0, w, h);
    p.globalCompositeOperation = 'source-atop';
    p.globalAlpha = strength;
    p.fillStyle = color;
    p.fillRect(0, 0, w, h);
    return p.canvas;
}

/** Tache ronde et douce, étirée en ellipse. `color` est un hexadécimal à six chiffres. */
export function wash(p: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, alpha: number) {
    p.save();
    p.translate(x, y);
    p.scale(1, ry / rx);
    const g = p.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, color);
    g.addColorStop(.45, `${color}b0`);
    g.addColorStop(1, `${color}00`);
    p.globalAlpha *= alpha;
    p.fillStyle = g;
    p.fillRect(-rx, -rx, rx * 2, rx * 2);
    p.restore();
}

/** Les trouées dans la mer de nuages : de l'eau tout en bas, où la lumière vient jouer. */
export type Lake = { x: number; y: number; rx: number; ry: number };
export function layLakes(peaks: readonly Mountain[], random: Random): Lake[] {
    const lakes: Lake[] = [];
    for (let tries = 0; tries < 300 && lakes.length < 5; tries++) {
        const rx = 170 + random() * 130;
        const lake = { x: 260 + random() * (WORLD_W - 520), y: 260 + random() * (WORLD_H - 480), rx, ry: rx * .46 };
        const crowded = peaks.some(m => Math.hypot(m.x - lake.x, (m.y - lake.y) * 1.6) < m.r * .7 + rx * .6)
            || lakes.some(other => Math.hypot(other.x - lake.x, other.y - lake.y) < 460);
        if (!crowded) lakes.push(lake);
    }
    return lakes;
}

/** Le pays se prolonge au-delà de ses bords : de biais, on voit plus loin que le terrain de vol. */
export const MARGIN = 460;
const SEA_W = WORLD_W + 2 * MARGIN, SEA_H = WORLD_H + 2 * MARGIN;

/** La mer de nuages : la matière du papier, les trouées d'eau, puis les volutes peintes. */
export function paintSea(light: Light, lakes: readonly Lake[], paintings: Paintings | null, scale: number) {
    const random = seeded(11);
    const p = easel(SEA_W * scale, SEA_H * scale);
    p.scale(scale, scale);
    p.translate(MARGIN, MARGIN);
    p.fillStyle = light.mist;
    p.fillRect(-MARGIN, -MARGIN, SEA_W, SEA_H);
    for (let i = 0; i < 14; i++) wash(p, random() * SEA_W - MARGIN, random() * SEA_H - MARGIN, 300 + random() * 300, 130 + random() * 120, light.deep, .3);
    for (const { x, y, rx, ry } of lakes) {
        wash(p, x, y, rx * 1.5, ry * 1.6, light.deep, .95);
        wash(p, x, y + ry * .1, rx, ry, light.deep, .9);
    }
    if (!paintings) return p.canvas;
    const { sheet, mist } = paintings;
    // La matière se raccorde d'abord sur sa propre toile : posée carreau par carreau, elle marquerait ses joints.
    const grain = easel(SEA_W / 2, SEA_H / 2);
    grain.scale(.5, .5);
    const tile = { w: SEA_W / 2, h: SEA_H / 3 };
    for (let col = 0; col < 2; col++) for (let row = 0; row < 3; row++) {
        // Une colonne sur deux est retournée : les bords se rejoignent.
        grain.save();
        grain.translate(col ? SEA_W : 0, row * tile.h);
        grain.scale(col ? -1 : 1, 1);
        grain.drawImage(mist, 0, 0, tile.w + 4, tile.h + 4);
        grain.restore();
    }
    p.save();
    p.globalCompositeOperation = 'soft-light';
    p.drawImage(grain.canvas, -MARGIN, -MARGIN, SEA_W, SEA_H);
    p.restore();
    const clouds = CLOUDS.map(frame => glazed(sheet, frame, light.cloud, .72));
    for (let i = 0; i < 40; i++) {
        const art = clouds[i % 3 ? 0 : 1];
        const w = 380 + random() * 460, h = w * art.height / art.width;
        const x = random() * SEA_W - MARGIN, y = random() * SEA_H - MARGIN;
        const over = lakes.some(lake => Math.hypot(lake.x - x, (lake.y - y) * 2) < lake.rx * .9);
        p.save();
        p.globalAlpha = (over ? .22 : .5) + random() * .3;
        p.translate(x, y);
        p.scale(random() < .5 ? -1 : 1, 1);
        p.drawImage(art, -w / 2, -h / 2, w, h);
        p.restore();
    }
    return p.canvas;
}

/** La peinture déborde un peu du disque des chocs : un frôlement sur l'encre ne blesse pas. */
const COVER = 1.12;
/** Une montagne prête à dessiner : son dessin, son pied dans le plan du vol, son échelle. */
export type Painted = { m: Mountain; name: keyof typeof PEAKS; flip: number; k: number };

/** Les chaînes qui continuent hors du terrain. Elles ne se heurtent pas : le bord du ciel arrête le dragon avant. */
function layBeyond(random: Random): Mountain[] {
    const beyond: Mountain[] = [];
    const add = (x: number, y: number) => {
        const cr = 58 + random() * 50;
        beyond.push({ x, y, r: cr / .6, h: 1, lean: 0, cx: x, cy: y, cr, seed: Math.floor(random() * 1e6) });
    };
    for (let x = -MARGIN; x < WORLD_W + MARGIN; x += 130 + random() * 90) {
        for (const y of [-330, -190, -70]) add(x + random() * 90, y + random() * 60);
        add(x + random() * 80, WORLD_H + 120 + random() * 60);
    }
    for (let y = -40; y < WORLD_H + 100; y += 130 + random() * 70) for (const out of [90, 260]) {
        add(-out - random() * 70, y + random() * 60);
        add(WORLD_W + out + random() * 70, y + random() * 60);
    }
    return beyond;
}

/** Le dessin de chaque montagne, du plus loin au plus près. La roche peinte couvre le disque des chocs : on heurte ce que l'on voit. */
export function choosePeaks(peaks: readonly Mountain[], sky: Sky, random: Random): Painted[] {
    const inner = peaks.filter(m => m.x > 260 && m.x < WORLD_W - 260 && m.y > 300 && m.y < WORLD_H - 160);
    const holy = sky.shrine ? inner.reduce<Mountain | null>((best, m) => !best || m.r > best.r ? m : best, null) : null;
    return [...peaks, ...layBeyond(random)].map(m => {
        const draw = seeded(m.seed);
        // Un petit dessin trop agrandi devient flou : les grands massifs gardent les grandes peintures.
        const sharp = sky.peaks.filter(name => m.cr * COVER / PEAKS[name][6] < 1.4);
        const names = sharp.length ? sharp : ['cliff'] as const;
        const name = m === holy ? 'pagoda' : names[Math.floor(draw() * names.length)];
        return { m, name, flip: draw() < .5 && m !== holy ? -1 : 1, k: m.cr * (m === holy ? 1.3 : COVER) / PEAKS[name][6] };
    }).sort((a, b) => a.m.cy - b.m.cy);
}

/** Les montagnes d'un ciel dans une lumière, et la brume qui mange leur pied, préparées une fois. */
export function paintPeaks(sky: Sky, light: Light, paintings: Paintings | null) {
    const names = [...new Set([...sky.peaks, 'cliff', ...(sky.shrine ? ['pagoda'] : [])])] as (keyof typeof PEAKS)[];
    const arts = new Map(names.map(name => [name, paintings
        ? glazed(paintings.sheet, PEAKS[name], light.glaze, name === 'pagoda' ? light.strength * .6 : light.strength)
        : plainPeak(name, light)]));
    const puff = (color: string, alpha: number) => {
        const p = easel(128, 32);
        wash(p, 64, 16, 64, 16, color, alpha);
        return p.canvas;
    };
    return { arts, shade: puff(light.deep, .5), veil: puff(light.mist, .6), curl: puff(light.cloud, .22) };
}

/** Le lavis de secours, si la planche peinte n'a pas pu se charger : la crête reste lisible. */
function plainPeak(name: keyof typeof PEAKS, light: Light) {
    const [, , w, h] = PEAKS[name];
    const p = easel(w, h);
    const fill = p.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, light.deep);
    fill.addColorStop(1, `${light.deep}00`);
    p.fillStyle = fill;
    p.beginPath();
    p.moveTo(0, h);
    p.quadraticCurveTo(w * .35, h * .6, w * .5, 0);
    p.quadraticCurveTo(w * .7, h * .5, w, h);
    p.fill();
    return p.canvas;
}

/** Les nuages qui passent au-dessus du dragon : les mêmes volutes, plus proches de l'œil. */
export function paintClouds(paintings: Paintings | null, light: Light) {
    return paintings ? CLOUDS.map(frame => glazed(paintings.sheet, frame, light.cloud, .8)) : [];
}
