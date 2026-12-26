/** Ce que tous les gardiens partagent : le réveil, les coups reçus, la colère à mi-vie et l'apaisement. */
import { overlaps } from './boxes.ts';
import { createDragon, DRAGON, dragonBox, dragonHazards, moveDragon, takeOff, type Dragon } from './dragon.ts';
import type { Boss } from './level.ts';
import type { Box, GameEvent, World } from './simulation';
import { createTiger, moveTiger, tigerHazards, tigerBox, TIGER, type Tiger } from './tiger.ts';
import { createSumi, leafBox, moveSumi, slipAway, strikeSumi, sumiHazards, SUMI, type Trickster } from './trickster.ts';

export type Foe = Tiger | Trickster | Dragon;

const CREATE: Partial<Record<Boss, (x: number) => Foe>> = { tiger: createTiger, sumi: createSumi, dragon: createDragon };
export const createFoe = (boss: Boss, x: number): Foe => (CREATE[boss] ?? createTiger)(x);

const SETTINGS = { tiger: TIGER, sumi: SUMI, dragon: DRAGON };
const settings = (foe: Foe) => SETTINGS[foe.kind];
export const foeHealth = (foe: Foe) => foe.hp / settings(foe).hp;
export const angry = (foe: Foe) => foeHealth(foe) <= 0.5;
export const fighting = (foe: Foe) => foe.mood !== 'asleep' && foe.mood !== 'beaten';

export function moveFoe(world: World, dt: number, events: GameEvent[]) {
    const { foe, player: p, level } = world;
    foe.flash = Math.max(0, foe.flash - dt);
    if (foe.mood === 'asleep' && world.open && p.x > level.arena.from + 90) {
        Object.assign(foe, { mood: 'wake', time: 0, facing: p.x < foe.x ? -1 : 1 });
        events.push({ type: 'wake', x: foe.x, y: foe.y });
    }
    if (foe.kind === 'tiger') moveTiger(world, foe, angry(foe), dt, events);
    else if (foe.kind === 'dragon') moveDragon(world, foe, angry(foe), dt, events);
    else moveSumi(world, foe, angry(foe), dt, events);
    if (foe.mood === 'beaten' && foe.time > settings(foe).beaten && !world.won) {
        world.won = true;
        events.push({ type: 'won', x: foe.x, y: foe.y });
    }
}

export function foeHazard(world: World, body: Box) {
    const { foe } = world;
    const hazards = foe.kind === 'tiger' ? tigerHazards(foe) : foe.kind === 'dragon' ? dragonHazards(foe) : sumiHazards(foe);
    return hazards.find(({ box }) => overlaps(body, box));
}

/** Un coup de pinceau ; rend vrai si le pinceau a rencontré le gardien et doit rebondir. */
export function strikeFoe(world: World, reach: Box, events: GameEvent[]): boolean {
    const { foe } = world;
    const hits = (box: Box) => overlaps(reach, box);
    if (!fighting(foe) || foe.mood === 'wake') return false;
    if (foe.kind !== 'sumi') {
        if (!hits(foe.kind === 'tiger' ? tigerBox(foe) : dragonBox(foe))) return false;
        wound(world, events);
        if (foe.kind === 'dragon') takeOff(foe);
        return true;
    }
    const outcome = strikeSumi(world, foe, hits, events);
    if (outcome === 'block') events.push({ type: 'clink', x: foe.x, y: foe.y - 80 });
    if (outcome === 'wound') {
        wound(world, events);
        if (fighting(foe)) slipAway(world, foe, events);
    }
    return outcome !== null;
}

/** Les feuilles se fauchent en vol, sans arrêter le coup. */
export function sweepLeaves(world: World, reach: Box, events: GameEvent[]) {
    const { foe } = world;
    if (foe.kind !== 'sumi') return;
    foe.leaves = foe.leaves.filter(leaf => {
        if (!overlaps(reach, leafBox(leaf))) return true;
        events.push({ type: 'pluck', x: leaf.x, y: leaf.y });
        return false;
    });
}

/** À mi-vie, le gardien s'emporte et une pousse de bambou tombe pour Pip. */
function wound(world: World, events: GameEvent[]) {
    const { foe } = world;
    const calm = !angry(foe);
    foe.hp--;
    foe.flash = 0.12;
    if (foe.hp === 0) {
        if (foe.kind === 'tiger') foe.waves = [];
        else if (foe.kind === 'dragon') foe.drops = [];
        else Object.assign(foe, { leaves: [], doubles: [] });
        Object.assign(foe, { mood: 'beaten', time: 0, vx: 0, vy: 0 });
        events.push({ type: 'beaten', x: foe.x, y: foe.y - 40 });
        return;
    }
    events.push({ type: 'claw', x: foe.x, y: foe.y - 40 });
    if (!calm || !angry(foe)) return;
    const { from, to } = world.level.arena;
    foe.turn = 0;
    world.shoots.push({ x: (from + to) / 2, taken: false });
    events.push({ type: 'rage', x: foe.x, y: foe.y });
}
