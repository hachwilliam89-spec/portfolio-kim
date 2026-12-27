import { WORLD_W, WORLD_H, smooth, type Mountain, type Random } from './simulation.ts';

type Point = { x: number; y: number };

/** Un courant : un couloir droit où l'air emporte le dragon, avec des reprises et des accalmies. */
export type Wind = Point & { angle: number; length: number; width: number; phase: number };
export const WIND_SPEED = 118;
const WIND_PERIOD = 6400;

/** Force du moment, entre 0 et 1 : l'accalmie dure assez pour traverser. */
export const gust = (wind: Wind, clock: number) => smooth(.5 + .95 * Math.sin((clock / WIND_PERIOD + wind.phase) * Math.PI * 2));

/** Trois courants qui traversent le pays, loin du centre où le dragon naît. */
export function layWinds(random: Random): Wind[] {
    return [[.2, .3], [.8, .34], [.5, .8]].map(([x, y], i) => ({
        x: WORLD_W * x + (random() - .5) * 160,
        y: WORLD_H * y + (random() - .5) * 120,
        angle: (i === 2 ? 0 : Math.PI / 2) + (random() - .5) * .7 + (random() < .5 ? Math.PI : 0),
        length: 620 + random() * 160, width: 170 + random() * 40, phase: i / 3 + random() * .1,
    }));
}

/** La dérive en un point, en unités par seconde. Elle s'éteint en douceur sur les bords du couloir. */
export function drift(winds: readonly Wind[], at: Point, clock: number): Point {
    const out = { x: 0, y: 0 };
    for (const wind of winds) {
        const cos = Math.cos(wind.angle), sin = Math.sin(wind.angle);
        const dx = at.x - wind.x, dy = at.y - wind.y;
        const along = Math.abs(dx * cos + dy * sin) / (wind.length / 2);
        const across = Math.abs(dy * cos - dx * sin) / (wind.width / 2);
        if (along >= 1 || across >= 1) continue;
        const force = WIND_SPEED * gust(wind, clock) * smooth((1 - along) * 4) * smooth((1 - across) * 2.5);
        out.x += cos * force;
        out.y += sin * force;
    }
    return out;
}

/** La foudre : un cercle prévient, puis l'éclair tombe. */
export type Bolt = Point & { born: number; struck: boolean };
export const BOLT_WARNING = 1350;
export const BOLT_GLOW = 520;
export const BOLT_RADIUS = 68;
const BOLT_EVERY = 4600;
export const nextBolt = (clock: number, pace: number, random: Random) => clock + (BOLT_EVERY + random() * 900) / pace;

/** Elle vise l'endroit où le dragon sera s'il garde son cap : tourner suffit pour l'éviter. */
export function aimBolt(head: Point, heading: number, speed: number, clock: number, random: Random): Bolt {
    const reach = speed * BOLT_WARNING / 1000 * (.75 + random() * .35);
    const spread = (random() - .5) * 90;
    return {
        x: Math.max(60, Math.min(WORLD_W - 60, head.x + Math.cos(heading) * reach - Math.sin(heading) * spread)),
        y: Math.max(60, Math.min(WORLD_H - 60, head.y + Math.sin(heading) * reach + Math.cos(heading) * spread)),
        born: clock, struck: false,
    };
}
export const inBolt = (bolt: Bolt, head: Point) => Math.hypot(bolt.x - head.x, bolt.y - head.y) < BOLT_RADIUS;

/** Pour le pilote automatique, une foudre annoncée se contourne comme une crête. */
export const boltPeak = ({ x, y }: Bolt): Pick<Mountain, 'cx' | 'cy' | 'cr'> => ({ cx: x, cy: y, cr: BOLT_RADIUS });
