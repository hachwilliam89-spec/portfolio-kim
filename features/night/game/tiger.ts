/**
 * Le tigre, premier gardien : l'encre l'a mis en colère, le pinceau la lui enlève. Règles pures, sans dessin.
 * Chaque attaque s'annonce par une pose, puis laisse un temps sans défense. L'ordre est fixe : on gagne en l'apprenant.
 */
import { GROUND } from './level.ts';
import type { Box, GameEvent, World } from './simulation';

export const TIGER = {
    hp: 12, w: 140, h: 72,
    wake: 1.7, prowl: 0.75, prowlSpeed: 95,
    /** Préparation d'une attaque ; plus courte une fois à mi-vie. */
    windup: 0.62, hurry: 0.8,
    leapTime: 0.7, leapHeight: 150, leapSpeed: 640,
    chargeSpeed: 620, roar: 0.95, rest: 0.95,
    waveSpeed: 370, waveGap: 0.42,
    beaten: 2.6,
};
/** `land` et `skid` sont les ouvertures : le tigre souffle. Seuls le bond, la charge et l'onde blessent. */
export type TigerMood = 'asleep' | 'wake' | 'prowl' | 'crouch' | 'leap' | 'land' | 'brace' | 'charge' | 'skid' | 'inhale' | 'roar' | 'beaten';
export type Tiger = { x: number; y: number; vx: number; vy: number; facing: 1 | -1; hp: number; mood: TigerMood; time: number; turn: number; waves: number; flash: number };
/** Onde de choc d'un rugissement : elle court au ras du sol. */
export type Wave = { x: number; dir: 1 | -1 };

type Attack = 'crouch' | 'brace' | 'inhale';
const CALM: Attack[] = ['crouch', 'brace', 'crouch', 'inhale'];
const ANGRY: Attack[] = ['crouch', 'crouch', 'brace', 'inhale', 'brace'];

export const createTiger = (x: number): Tiger => ({ x, y: GROUND, vx: 0, vy: 0, facing: -1, hp: TIGER.hp, mood: 'asleep', time: 0, turn: 0, waves: 0, flash: 0 });
export const angry = (t: Tiger) => t.hp <= TIGER.hp / 2;
export const fighting = (t: Tiger) => t.mood !== 'asleep' && t.mood !== 'beaten';
export const vulnerable = (t: Tiger) => fighting(t) && t.mood !== 'wake';
export const harmful = (t: Tiger) => t.mood === 'leap' || t.mood === 'charge';
export const tigerBox = (t: Tiger): Box => ({ x: t.x - TIGER.w / 2, y: t.y - TIGER.h, w: TIGER.w, h: TIGER.h });
export const waveBox = (w: Wave): Box => ({ x: w.x - 16, y: GROUND - 38, w: 32, h: 38 });

export function moveTiger(world: World, dt: number, events: GameEvent[]) {
    const { tiger: t, player: p } = world;
    const { from, to } = world.level.arena;
    const enter = (mood: TigerMood) => { t.mood = mood; t.time = 0; };
    const face = () => { t.facing = p.x < t.x ? -1 : 1; };
    const windup = TIGER.windup * (angry(t) ? TIGER.hurry : 1);
    t.time += dt;
    t.flash = Math.max(0, t.flash - dt);
    const low = from + TIGER.w / 2, high = to - TIGER.w / 2;

    switch (t.mood) {
        case 'asleep':
            if (world.open && p.x > from + 90) {
                enter('wake');
                face();
                events.push({ type: 'wake', x: t.x, y: t.y });
            }
            break;
        case 'wake':
            if (t.time > TIGER.wake) enter('prowl');
            break;
        case 'prowl': {
            face();
            // Il garde ses distances : ni collé à Pip, ni hors de portée.
            const gap = Math.abs(p.x - t.x);
            t.vx = gap > 230 ? t.facing * TIGER.prowlSpeed : gap < 150 ? -t.facing * TIGER.prowlSpeed : 0;
            if (t.time > TIGER.prowl) {
                const order = angry(t) ? ANGRY : CALM;
                t.vx = 0;
                enter(order[t.turn++ % order.length]);
                events.push({ type: 'growl', x: t.x, y: t.y });
            }
            break;
        }
        case 'crouch':
            face();
            if (t.time > windup) {
                // Il vise la place de Pip au départ du bond : bouger suffit à l'éviter.
                const g = gravity();
                t.vx = Math.max(-TIGER.leapSpeed, Math.min(TIGER.leapSpeed, (p.x - t.x) / TIGER.leapTime));
                t.vy = -g * TIGER.leapTime / 2;
                enter('leap');
            }
            break;
        case 'leap':
            t.vy += gravity() * dt;
            t.y += t.vy * dt;
            if (t.y >= GROUND && t.vy > 0) {
                t.y = GROUND;
                t.vx = t.vy = 0;
                enter('land');
                events.push({ type: 'pound', x: t.x, y: t.y });
            }
            break;
        case 'brace':
            if (t.time < windup * 0.6) face();
            t.vx = -t.facing * 40;
            if (t.time > windup * 1.1) enter('charge');
            break;
        case 'charge':
            t.vx = t.facing * TIGER.chargeSpeed;
            if (t.facing < 0 ? t.x <= low : t.x >= high) {
                t.vx = 0;
                enter('skid');
                events.push({ type: 'pound', x: t.x, y: t.y });
            }
            break;
        case 'inhale':
            face();
            if (t.time > windup * 1.15) {
                t.waves = 0;
                enter('roar');
            }
            break;
        case 'roar':
            if (t.waves < (angry(t) ? 2 : 1) && t.time >= t.waves * TIGER.waveGap) {
                t.waves++;
                for (const dir of [-1, 1] as const) world.waves.push({ x: t.x + dir * 60, dir });
                events.push({ type: 'roar', x: t.x, y: t.y });
            }
            if (t.time > TIGER.roar) enter('land');
            break;
        case 'land':
        case 'skid':
            if (t.time > TIGER.rest) enter('prowl');
            break;
        case 'beaten':
            t.y = Math.min(GROUND, t.y + 500 * dt);
            if (t.time > TIGER.beaten && !world.won) {
                world.won = true;
                events.push({ type: 'won', x: t.x, y: t.y });
            }
            break;
    }
    t.x = Math.min(high, Math.max(low, t.x + t.vx * dt));
    for (const wave of world.waves) wave.x += wave.dir * TIGER.waveSpeed * dt;
    world.waves = world.waves.filter(({ x }) => x > from && x < to);
}

const gravity = () => 8 * TIGER.leapHeight / TIGER.leapTime ** 2;

/** Un coup de pinceau. À mi-vie, le tigre s'emporte et une pousse de bambou tombe pour Pip. */
export function woundTiger(world: World, events: GameEvent[]) {
    const { tiger: t } = world;
    const calm = !angry(t);
    t.hp--;
    t.flash = 0.12;
    if (t.hp === 0) {
        world.waves = [];
        Object.assign(t, { mood: 'beaten', time: 0, vx: 0, vy: 0 });
        events.push({ type: 'beaten', x: t.x, y: t.y - 40 });
        return;
    }
    events.push({ type: 'claw', x: t.x, y: t.y - 40 });
    if (!calm || !angry(t)) return;
    const { from, to } = world.level.arena;
    t.turn = 0;
    world.shoots.push({ x: (from + to) / 2, taken: false });
    events.push({ type: 'rage', x: t.x, y: t.y });
}
