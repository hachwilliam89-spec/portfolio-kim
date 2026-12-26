/**
 * Le dragon, troisième gardien : il tient le ciel, Pip le sol. Règles pures, sans dessin. (x, y) est le milieu de sa tête ;
 * son corps suit et ne blesse pas. Il rase le sol, plonge, puis fait pleuvoir l'encre : il redescend toujours reprendre son souffle.
 */
import { GROUND } from './level.ts';
import type { Box, GameEvent, World } from './simulation';

export const DRAGON = {
    hp: 26, w: 92, h: 62,
    wake: 2, glide: 0.95, cruise: 560,
    windup: 0.7, hurry: 0.8,
    swoop: 590, dive: 980, lock: 0.24,
    stuck: 1.3, pant: 1.6, daze: 0.3,
    /** Gouttes : une marque au sol, puis la chute. */
    drops: 5, dropGap: 0.3, mark: 0.7, fall: 1250,
    /** Coups encaissés pendant une ouverture avant de reprendre son vol. */
    patience: 4,
    beaten: 3.6,
};
export type DragonMood = 'asleep' | 'wake' | 'glide' | 'aim' | 'swoop' | 'loom' | 'dive' | 'stuck' | 'gather' | 'rain' | 'pant' | 'beaten';
export type InkDrop = { x: number; y: number; wait: number };
export type Dragon = {
    kind: 'dragon'; x: number; y: number; vx: number; vy: number; facing: 1 | -1; hp: number; mood: DragonMood; time: number; turn: number; flash: number;
    /** Passages, plongeons ou gouttes déjà faits pendant l'attaque en cours, et coups reçus pendant l'ouverture. */
    count: number; hits: number; drops: InkDrop[];
};

type Attack = 'aim' | 'loom' | 'gather';
const DETOUR: Attack[] = ['gather','loom','aim','gather','aim'];
const CALM: Attack[] = ['loom', 'aim', 'gather'];
const ANGRY: Attack[] = ['aim', 'loom', 'gather', 'loom'];
/** Hauteurs de la tête : en vol, au ras du sol. */
export const SKY = 285, LOW = GROUND - 42;

export const createDragon = (x: number): Dragon =>
    ({ kind: 'dragon', x, y: -260, vx: 0, vy: 0, facing: -1, hp: DRAGON.hp, mood: 'asleep', time: 0, turn: 0, flash: 0, count: 0, hits: 0, drops: [] });

export const dragonBox = (d: Dragon): Box => ({ x: d.x - DRAGON.w / 2, y: d.y - DRAGON.h / 2, w: DRAGON.w, h: DRAGON.h });
export const dropBox = (drop: InkDrop): Box => ({ x: drop.x - 14, y: drop.y - 22, w: 28, h: 44 });
export const resting = (d: Dragon) => d.mood === 'stuck' || d.mood === 'pant';

export function dragonHazards(d: Dragon) {
    const hazards = d.drops.filter(drop => drop.wait <= 0).map(drop => ({ x: drop.x, box: dropBox(drop) }));
    if (d.mood === 'swoop' || d.mood === 'dive') hazards.push({ x: d.x, box: dragonBox(d) });
    return hazards;
}

export function moveDragon(world: World, d: Dragon, angry: boolean, dt: number, events: GameEvent[]) {
    const { player: p } = world;
    const { from, to } = world.level.arena;
    const low = from + 60, high = to - 60, middle = (from + to) / 2;
    const windup = DRAGON.windup * (angry ? DRAGON.hurry : 1);
    const enter = (mood: DragonMood) => { d.mood = mood; d.time = 0; d.hits = 0; };
    /** Vol souple vers un point : il ralentit en arrivant. */
    const fly = (x: number, y: number, speed = DRAGON.cruise) => {
        const dx = x - d.x, dy = y - d.y, far = Math.hypot(dx, dy);
        const pace = Math.min(speed, far * 6), ease = 1 - Math.exp(-dt * 9);
        d.vx += ((far > 1 ? dx / far * pace : 0) - d.vx) * ease;
        d.vy += ((far > 1 ? dy / far * pace : 0) - d.vy) * ease;
        return far;
    };
    d.time += dt;

    switch (d.mood) {
        case 'wake':
            fly(middle, SKY);
            if (d.time > DRAGON.wake) enter('glide');
            break;
        case 'glide':
            // Du côté opposé à Pip, pour laisser voir la suite.
            fly(p.x < middle ? high - 60 : low + 60, SKY);
            if (d.time > DRAGON.glide) {
                const order = world.level.detour ? DETOUR : angry ? ANGRY : CALM;
                enter(order[d.turn++ % order.length]);
                d.count = 0;
                events.push({ type: 'growl', x: d.x, y: d.y });
            }
            break;
        case 'aim': {
            const side = d.count === 0 ? (d.x > middle ? high : low) : d.x;
            // Le signe ne commence qu'une fois en place : le temps de lecture est toujours le même.
            if (fly(side, LOW) > 14 && d.time < 1.6) d.time = Math.min(d.time, 0.05);
            else if (d.time > windup) {
                enter('swoop');
                d.vx = (d.x > middle ? -1 : 1) * DRAGON.swoop;
                d.vy = 0;
                d.y = LOW;
            }
            break;
        }
        case 'swoop':
            if (d.vx < 0 ? d.x <= low : d.x >= high) {
                d.count++;
                d.vx = 0;
                enter(d.count < (angry ? 2 : 1) ? 'aim' : 'glide');
            }
            break;
        case 'loom':
            // Il suit Pip d'en haut, puis se fige un instant : c'est le moment de s'écarter.
            if (d.time < windup + 0.25) fly(p.x, SKY - 20, 760);
            else fly(d.x, SKY - 45, 200);
            if (d.time > windup + 0.25 + DRAGON.lock) {
                enter('dive');
                d.vx = 0;
                d.vy = DRAGON.dive;
            }
            break;
        case 'dive':
            if (d.y >= LOW + 14) {
                d.y = LOW + 14;
                d.vy = 0;
                d.count++;
                enter('stuck');
                events.push({ type: 'pound', x: d.x, y: GROUND });
            }
            break;
        case 'stuck': {
            d.vx = d.vy = 0;
            const again = angry && d.count < 2;
            if (d.time > (again ? DRAGON.daze : DRAGON.stuck)) enter(again ? 'loom' : 'glide');
            break;
        }
        case 'gather':
            fly(middle, SKY - 30);
            if (d.time > windup * 1.3) {
                enter('rain');
                d.count = 0;
                events.push({ type: 'roar', x: d.x, y: d.y });
            }
            break;
        case 'rain': {
            fly(middle, SKY - 30 + Math.sin(d.time * 5) * 14);
            const total = DRAGON.drops + (angry ? 3 : 0);
            if (d.count < total && d.time >= d.count * DRAGON.dropGap) {
                // Une goutte sur deux vise Pip ; les autres tombent autour de lui.
                const spread = world.level.detour ? (d.count % 5 - 2) * 112 : d.count % 2 ? ((d.count * 97) % 5 - 2) * 85 + 30 : 0;
                d.drops.push({ x: Math.min(high, Math.max(low, p.x + spread)), y: 150, wait: DRAGON.mark });
                d.count++;
            }
            if (d.time > total * DRAGON.dropGap + 0.7) enter('pant');
            break;
        }
        case 'pant':
            fly(middle, LOW, 640);
            if (d.time > DRAGON.pant) enter('glide');
            break;
        case 'beaten':
            // Il se pose un instant, lavé de son encre, puis remonte vers la lune.
            if (d.time < 1.5) fly(d.x, LOW, 300);
            else fly(middle + 220, -420, 620);
            break;
    }
    if (d.mood !== 'asleep') {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
    }
    if (Math.abs(d.vx) > 40) d.facing = d.vx > 0 ? 1 : -1;
    for (const drop of d.drops) {
        if (drop.wait > 0) drop.wait -= dt;
        else drop.y += DRAGON.fall * dt;
        if (drop.y >= GROUND - 10) events.push({ type: 'drip', x: drop.x, y: GROUND });
    }
    d.drops = d.drops.filter(drop => drop.y < GROUND - 10);
}

/** Frappé assez pendant une ouverture, il reprend son vol. */
export function takeOff(d: Dragon) {
    if (!resting(d) || ++d.hits < DRAGON.patience) return;
    Object.assign(d, { mood: 'glide', time: 0, hits: 0 });
}
