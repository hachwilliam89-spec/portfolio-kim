/**
 * Batman, gardien secret. Règles pures, sans dessin. Il charge dans son carton, bombarde de fromage depuis son ordinateur
 * et se fond dans l'ombre. Il reste un chat : il se cogne, il goûte, il bâille, et c'est là qu'on le touche.
 */
import { GROUND } from './level.ts';
import type { Box, GameEvent, World } from './simulation';

export const BATMAN = {
    hp: 36, w: 76, h: 92,
    wake: 2.3, stalk: 0.75, stalkSpeed: 110,
    windup: 0.65, hurry: 0.8,
    slide: 640, bump: 1.25,
    lobs: 4, lobGap: 0.34, flight: 0.95, gravity: 1700, snack: 1.5,
    /** L'ombre suit Pip, se fige un instant, puis Batman en jaillit. */
    shade: 1.1, shadeSpeed: 330, lock: 0.38, burst: 0.62, burstHeight: 130, yawn: 1.35,
    patience: 4,
    beaten: 3,
};
export type CatMood = 'asleep' | 'wake' | 'stalk' | 'duck' | 'slide' | 'bump' | 'type' | 'lob' | 'snack' | 'wink' | 'shade' | 'burst' | 'yawn' | 'beaten';
export type Cheese = { x: number; y: number; vx: number; vy: number; goal: number };
export type Cat = {
    kind: 'batman'; x: number; y: number; vx: number; vy: number; facing: 1 | -1; hp: number; mood: CatMood; time: number; turn: number; flash: number;
    count: number; hits: number; cheese: Cheese[];
};

type Trick = 'duck' | 'type' | 'wink';
const CALM: Trick[] = ['duck', 'type', 'wink'];
const ANGRY: Trick[] = ['wink', 'duck', 'type', 'duck'];

export const createCat = (x: number): Cat =>
    ({ kind: 'batman', x, y: GROUND, vx: 0, vy: 0, facing: -1, hp: BATMAN.hp, mood: 'asleep', time: 0, turn: 0, flash: 0, count: 0, hits: 0, cheese: [] });

export const catBox = (b: Cat): Box => ({ x: b.x - BATMAN.w / 2, y: b.y - BATMAN.h, w: BATMAN.w, h: BATMAN.h });
export const cheeseBox = ({ x, y }: Cheese): Box => ({ x: x - 15, y: y - 13, w: 30, h: 26 });
export const dozing = (b: Cat) => b.mood === 'bump' || b.mood === 'snack' || b.mood === 'yawn';

export function catHazards(b: Cat) {
    const hazards = b.cheese.map(piece => ({ x: piece.x, box: cheeseBox(piece) }));
    if (b.mood === 'slide' || (b.mood === 'burst' && b.y < GROUND)) hazards.push({ x: b.x, box: catBox(b) });
    return hazards;
}

export function moveCat(world: World, b: Cat, angry: boolean, dt: number, events: GameEvent[]) {
    const { player: p } = world;
    const { from, to } = world.level.arena;
    const low = from + BATMAN.w / 2 + 8, high = to - BATMAN.w / 2 - 8;
    const windup = BATMAN.windup * (angry ? BATMAN.hurry : 1);
    const enter = (mood: CatMood) => { b.mood = mood; b.time = 0; b.hits = 0; b.vx = 0; };
    const face = () => { b.facing = p.x < b.x ? -1 : 1; };
    b.time += dt;

    switch (b.mood) {
        case 'wake':
            if (b.time > BATMAN.wake) enter('stalk');
            break;
        case 'stalk': {
            face();
            const gap = Math.abs(p.x - b.x);
            b.vx = gap > 300 ? b.facing * BATMAN.stalkSpeed : gap < 190 ? -b.facing * BATMAN.stalkSpeed : 0;
            if (b.time > BATMAN.stalk) {
                const order = angry ? ANGRY : CALM;
                enter(order[b.turn++ % order.length]);
                b.count = 0;
                events.push({ type: 'growl', x: b.x, y: b.y });
            }
            break;
        }
        case 'duck':
            if (b.time < windup * 0.6) face();
            if (b.time > windup) enter('slide');
            break;
        case 'slide':
            b.vx = b.facing * BATMAN.slide;
            if (b.facing < 0 ? b.x > low : b.x < high) break;
            b.count++;
            events.push({ type: 'pound', x: b.x, y: b.y });
            enter(angry && b.count < 2 ? 'duck' : 'bump');
            break;
        case 'type':
            face();
            if (b.time > windup * 1.2) enter('lob');
            break;
        case 'lob': {
            face();
            const total = BATMAN.lobs + (angry ? 2 : 0);
            if (b.count < total && b.time >= b.count * BATMAN.lobGap) lob(world, b, events);
            if (b.time > total * BATMAN.lobGap + 0.35) enter('snack');
            break;
        }
        case 'wink':
            if (b.time > windup * 0.8) {
                enter('shade');
                events.push({ type: 'sink', x: b.x, y: b.y });
            }
            break;
        case 'shade': {
            const gap = p.x - b.x;
            b.vx = b.time < BATMAN.shade && Math.abs(gap) > 5 ? Math.sign(gap) * BATMAN.shadeSpeed : 0;
            if (b.time > BATMAN.shade + BATMAN.lock) {
                enter('burst');
                b.count++;
                b.vy = -leapGravity * BATMAN.burst / 2;
                events.push({ type: 'spring', x: b.x, y: b.y });
            }
            break;
        }
        case 'burst':
            b.vy += leapGravity * dt;
            b.y += b.vy * dt;
            if (b.y < GROUND) break;
            Object.assign(b, { y: GROUND, vy: 0 });
            enter(angry && b.count < 2 ? 'wink' : 'yawn');
            break;
        case 'bump':
        case 'snack':
        case 'yawn':
            if (b.time > BATMAN[b.mood]) enter('stalk');
            break;
        case 'beaten':
            b.y = Math.min(GROUND, b.y + 500 * dt);
            break;
    }
    b.x = Math.min(high, Math.max(low, b.x + b.vx * dt));
    for (const piece of b.cheese) {
        piece.vy += BATMAN.gravity * dt;
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        if (piece.y >= GROUND - 8) events.push({ type: 'drip', x: piece.x, y: GROUND });
    }
    b.cheese = b.cheese.filter(piece => piece.y < GROUND - 8);
}

const leapGravity = 8 * BATMAN.burstHeight / BATMAN.burst ** 2;

/** Un morceau en cloche : le premier vise Pip, les suivants l'encadrent. */
function lob(world: World, b: Cat, events: GameEvent[]) {
    const { from, to } = world.level.arena;
    const spread = [0, 95, -95, 0, 150, -150][b.count % 6];
    const goal = Math.min(to - 30, Math.max(from + 30, world.player.x + spread));
    const y = GROUND - 95, T = BATMAN.flight;
    b.cheese.push({ x: b.x, y, vx: (goal - b.x) / T, vy: (GROUND - 8 - y) / T - BATMAN.gravity * T / 2, goal });
    b.count++;
    events.push({ type: 'throw', x: b.x, y });
}

/** Ce que rencontre le pinceau : rien dans l'ombre, le carton pendant la charge, le chat sinon. */
export function strikeCat(b: Cat, hits: (box: Box) => boolean): 'wound' | 'block' | null {
    if (b.mood === 'shade' || !hits(catBox(b))) return null;
    return b.mood === 'duck' || b.mood === 'slide' ? 'block' : 'wound';
}

/** Touché une fois hors d'une ouverture, ou assez pendant, il s'éclipse à l'autre bout. */
export function vanish(world: World, b: Cat, events: GameEvent[]) {
    if (++b.hits < (dozing(b) ? BATMAN.patience : 1)) return;
    const { from, to } = world.level.arena;
    events.push({ type: 'sink', x: b.x, y: b.y });
    b.x = world.player.x < (from + to) / 2 ? to - 150 : from + 150;
    Object.assign(b, { y: GROUND, vx: 0, vy: 0, mood: 'stalk', time: 0, count: 0, hits: 0 });
    events.push({ type: 'sink', x: b.x, y: b.y });
}
