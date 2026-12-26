import { seeded } from '@/lib/ink/ink-brush';
import { CLOUDS, PAGODA_WINDOWS, PEAKS } from './peaks-atlas';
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

/** La mer de nuages : la matière du papier, les trouées d'eau, puis les volutes peintes. */
function paintSea(p: CanvasRenderingContext2D, light: Light, lakes: readonly Lake[], paintings: Paintings | null, random: Random) {
    p.fillStyle = light.mist;
    p.fillRect(0, 0, WORLD_W, WORLD_H);
    for (let i = 0; i < 9; i++) wash(p, random() * WORLD_W, random() * WORLD_H, 300 + random() * 300, 130 + random() * 120, light.deep, .3);
    for (const { x, y, rx, ry } of lakes) {
        wash(p, x, y, rx * 1.5, ry * 1.6, light.deep, .95);
        wash(p, x, y + ry * .1, rx, ry, light.deep, .9);
    }
    if (!paintings) return;
    const { sheet, mist } = paintings;
    // La matière se raccorde d'abord sur sa propre toile : posée carreau par carreau, elle marquerait ses joints.
    const grain = easel(WORLD_W / 2, WORLD_H / 2);
    grain.scale(.5, .5);
    const tile = { w: WORLD_W / 2, h: WORLD_H / 3 };
    for (let col = 0; col < 2; col++) for (let row = 0; row < 3; row++) {
        // Une colonne sur deux est retournée : les bords se rejoignent.
        grain.save();
        grain.translate(col ? WORLD_W : 0, row * tile.h);
        grain.scale(col ? -1 : 1, 1);
        grain.drawImage(mist, 0, 0, tile.w + 4, tile.h + 4);
        grain.restore();
    }
    p.save();
    p.globalCompositeOperation = 'soft-light';
    p.drawImage(grain.canvas, 0, 0, WORLD_W, WORLD_H);
    p.restore();
    const clouds = CLOUDS.map(frame => glazed(sheet, frame, light.cloud, .72));
    for (let i = 0; i < 26; i++) {
        const art = clouds[i % 3 ? 0 : 1];
        const w = 380 + random() * 460, h = w * art.height / art.width;
        const x = random() * WORLD_W, y = random() * WORLD_H;
        const over = lakes.some(lake => Math.hypot(lake.x - x, (lake.y - y) * 2) < lake.rx * .9);
        p.save();
        p.globalAlpha = (over ? .22 : .5) + random() * .3;
        p.translate(x, y);
        p.scale(random() < .5 ? -1 : 1, 1);
        p.drawImage(art, -w / 2, -h / 2, w, h);
        p.restore();
    }
}

/** La peinture déborde un peu du disque des chocs : un frôlement sur l'encre ne blesse pas. */
const COVER = 1.12;
type Painted = { m: Mountain; name: keyof typeof PEAKS; flip: number };

/** Le même tirage sert de jour et de nuit : seule la lumière change entre les deux peintures. */
function choose(peaks: readonly Mountain[], sky: Sky): Painted[] {
    const inner = peaks.filter(m => m.x > 260 && m.x < WORLD_W - 260 && m.y > 300 && m.y < WORLD_H - 160);
    const holy = sky.shrine ? inner.reduce<Mountain | null>((best, m) => !best || m.r > best.r ? m : best, null) : null;
    return peaks.map(m => {
        const random = seeded(m.seed);
        // Un petit dessin trop agrandi devient flou : les grands massifs gardent les grandes peintures.
        const sharp = sky.peaks.filter(name => m.cr * COVER / PEAKS[name][6] < 1.4);
        const names = sharp.length ? sharp : ['cliff'] as const;
        return { m, name: m === holy ? 'pagoda' : names[Math.floor(random() * names.length)], flip: random() < .5 && m !== holy ? -1 : 1 };
    });
}

/** La roche peinte couvre le disque des chocs : on heurte ce que l'on voit. */
function placement({ m, name, flip }: Painted) {
    const [, , w, h, cx, cy, radius] = PEAKS[name];
    const k = m.cr * (name === 'pagoda' ? 1.3 : COVER) / radius;
    return { x: m.cx, y: m.cy, k, flip, w, h, cx, cy };
}

/** Le lavis de secours, si la planche peinte n'a pas pu se charger : la crête reste lisible. */
function paintPlainPeak(p: CanvasRenderingContext2D, m: Mountain, light: Light) {
    const top = m.y - m.r * m.h;
    const fill = p.createLinearGradient(0, top, 0, m.y);
    fill.addColorStop(0, light.glaze);
    fill.addColorStop(1, `${light.glaze}00`);
    p.fillStyle = fill;
    p.beginPath();
    p.moveTo(m.x - m.r, m.y);
    p.quadraticCurveTo(m.x - m.r * .3, m.y - m.r * .4, m.x + m.lean * m.r, top);
    p.quadraticCurveTo(m.x + m.r * .5, m.y - m.r * .5, m.x + m.r, m.y);
    p.fill();
}

export type Lamp = { x: number; y: number };

/** Le pays entier, peint une fois par lumière. `lamps` reçoit les fenêtres à éclairer la nuit. */
export function paintLand(peaks: Mountain[], sky: Sky, light: Light, lakes: readonly Lake[], paintings: Paintings | null, scale: number, lamps?: Lamp[]) {
    const p = easel(WORLD_W * scale, WORLD_H * scale);
    p.scale(scale, scale);
    paintSea(p, light, lakes, paintings, seeded(11));
    const arts = new Map<string, HTMLCanvasElement>();
    for (const painted of choose(peaks, sky)) {
        const { m, name } = painted;
        if (!paintings) {
            paintPlainPeak(p, m, light);
            continue;
        }
        if (!arts.has(name)) arts.set(name, glazed(paintings.sheet, PEAKS[name], light.glaze, name === 'pagoda' ? light.strength * .6 : light.strength));
        const { x, y, k, flip, w, h, cx, cy } = placement(painted);
        // Son ombre dans la brume, la roche, puis un voile qui remonte sur son pied.
        wash(p, x + m.cr * .3, y + m.cr * .75, m.cr * 1.7, m.cr * .55, light.deep, .5);
        p.save();
        p.translate(x, y);
        p.scale(flip * k, k);
        p.drawImage(arts.get(name)!, -cx, -cy, w, h);
        p.restore();
        wash(p, x, y + m.cr * 1.1, m.cr * 2.1, m.cr * .5, light.mist, .8);
        wash(p, x - flip * m.cr * .4, y + m.cr * 1.05, m.cr * 1.3, m.cr * .26, light.cloud, .3);
        if (name === 'pagoda') lamps?.push(...PAGODA_WINDOWS.map(([wx, wy]) => ({ x: x + (wx - cx) * k, y: y + (wy - cy) * k })));
    }
    return p.canvas;
}

/** Les nuages qui passent au-dessus du dragon : les mêmes volutes, plus proches de l'œil. */
export function paintClouds(paintings: Paintings | null, light: Light) {
    return paintings ? CLOUDS.map(frame => glazed(paintings.sheet, frame, light.cloud, .8)) : [];
}
