/**
 * Le tigre, premier gardien : l'encre l'a mis en colère, le pinceau la lui enlève. Règles pures, sans dessin.
 * Chaque attaque s'annonce par une pose, puis laisse un temps sans défense. L'ordre est fixe : on gagne en l'apprenant.
 */
import { GROUND } from './level.ts';
import type { Box, GameEvent, World } from './simulation';

export const TIGER = {
    hp: 32, w: 140, h: 72,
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
export type Tiger = { kind: 'tiger'; x: number; y: number; vx: number; vy: number; facing: 1 | -1; hp: number; mood: TigerMood; time: number; turn: number; roars: number; waves: Wave[]; flash: number };
/** Onde de choc d'un rugissement : elle court au ras du sol. */
export type Wave = { x: number; dir: 1 | -1 };

type Attack = 'crouch' | 'brace' | 'inhale';
const DETOUR: Attack[] = ['inhale','crouch','inhale','brace'];
const CALM: Attack[] = ['crouch', 'brace', 'crouch', 'inhale'];
const ANGRY: Attack[] = ['crouch', 'crouch', 'brace', 'inhale', 'brace'];

export const createTiger = (x: number): Tiger => ({ kind: 'tiger', x, y: GROUND, vx: 0, vy: 0, facing: -1, hp: TIGER.hp, mood: 'asleep', time: 0, turn: 0, roars: 0, waves: [], flash: 0 });
export const tigerBox = (t: Tiger): Box => ({ x: t.x - TIGER.w / 2, y: t.y - TIGER.h, w: TIGER.w, h: TIGER.h });
export const waveBox = (w: Wave): Box => ({ x: w.x - 16, y: GROUND - 38, w: 32, h: 38 });

/** Seuls le bond, la charge et l'onde blessent. */
export function tigerHazards(t: Tiger) {
    const hazards = t.waves.map(wave => ({ x: wave.x, box: waveBox(wave) }));
    if (t.mood === 'leap' || t.mood === 'charge') hazards.push({ x: t.x, box: tigerBox(t) });
    return hazards;
}

export function moveTiger(world: World, t: Tiger, angry: boolean, dt: number, events: GameEvent[]) {
    const { player: p } = world;
    const { from, to } = world.level.arena;
    const enter = (mood: TigerMood) => { t.mood = mood; t.time = 0; };
    const face = () => { t.facing = p.x < t.x ? -1 : 1; };
    const windup = TIGER.windup * (angry ? TIGER.hurry : 1);
    t.time += dt;
    const low = from + TIGER.w / 2, high = to - TIGER.w / 2;

    switch (t.mood) {
        case 'wake':
            if (t.time > TIGER.wake) enter('prowl');
            break;
        case 'prowl': {
            face();
            // Il garde ses distances : ni collé à Pip, ni hors de portée.
            const gap = Math.abs(p.x - t.x);
            t.vx = gap > 230 ? t.facing * TIGER.prowlSpeed : gap < 150 ? -t.facing * TIGER.prowlSpeed : 0;
            if (t.time > TIGER.prowl) {
                const order = world.level.detour ? DETOUR : angry ? ANGRY : CALM;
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
                t.roars = 0;
                enter('roar');
            }
            break;
        case 'roar':
            if (t.roars < (world.level.detour || angry ? 2 : 1) && t.time >= t.roars * TIGER.waveGap) {
                t.roars++;
                for (const dir of [-1, 1] as const) t.waves.push({ x: t.x + dir * 60, dir });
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
            break;
    }
    t.x = Math.min(high, Math.max(low, t.x + t.vx * dt));
    for (const wave of t.waves) wave.x += wave.dir * TIGER.waveSpeed * (world.level.detour ? .83 : 1) * dt;
    t.waves = t.waves.filter(({ x }) => x > from && x < to);
}

const gravity = () => 8 * TIGER.leapHeight / TIGER.leapTime ** 2;
