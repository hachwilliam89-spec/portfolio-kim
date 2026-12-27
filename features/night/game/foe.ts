/** Ce que tous les gardiens partagent : le réveil, les coups reçus, la colère à mi-vie et l'apaisement. */
import { overlaps } from './boxes.ts';
import { BATMAN, catHazards, cheeseBox, createCat, moveCat, strikeCat, vanish, type Cat } from './cat.ts';
import { createDragon, DRAGON, dropBox, dragonBox, dragonHazards, moveDragon, takeOff, type Dragon } from './dragon.ts';
import type { Boss } from './level.ts';
import { RULES } from './mode.ts';
import type { Box, GameEvent, World } from './simulation';
import { createTiger, moveTiger, tigerHazards, tigerBox, TIGER, waveBox, type Tiger } from './tiger.ts';
import { createSumi, leafBox, moveSumi, slipAway, strikeSumi, sumiHazards, SUMI, type Trickster } from './trickster.ts';

export type Foe = Tiger | Trickster | Dragon | Cat;

const CREATE: Record<Boss, (x: number) => Foe> = { tiger: createTiger, sumi: createSumi, dragon: createDragon, batman: createCat };
export const createFoe = (boss: Boss, x: number): Foe => CREATE[boss](x);

const SETTINGS = { tiger: TIGER, sumi: SUMI, dragon: DRAGON, batman: BATMAN };
const settings = (foe: Foe) => SETTINGS[foe.kind];
export const foeHealth = (foe: Foe) => foe.hp / settings(foe).hp;
export const angry = (foe: Foe) => foeHealth(foe) <= 0.5;
export const fighting = (foe: Foe) => foe.mood !== 'asleep' && foe.mood !== 'beaten';

export function moveFoe(world: World, elapsed: number, events: GameEvent[]) {
    const dt = elapsed * RULES[world.mode].pace;
    const { foe, player: p, level } = world;
    foe.flash = Math.max(0, foe.flash - dt);
    // Les signatures laissent finir la récupération, puis retardent la préparation suivante.
    if (world.marks.length && (foe.mood === 'prowl' || foe.mood === 'stroll' || foe.mood === 'glide' || foe.mood === 'stalk')) foe.time = 0;
    if (foe.mood === 'asleep' && world.open && p.x > level.arena.from + 90) {
        Object.assign(foe, { mood: 'wake', time: 0, facing: p.x < foe.x ? -1 : 1 });
        world.duels++;
        events.push({ type: 'wake', x: foe.x, y: foe.y, again: world.duels > 1 });
    }
    switch (foe.kind) {
        case 'tiger': moveTiger(world, foe, angry(foe), dt, events); break;
        case 'sumi': moveSumi(world, foe, angry(foe), dt, events); break;
        case 'dragon': moveDragon(world, foe, angry(foe), dt, events); break;
        case 'batman': moveCat(world, foe, angry(foe), dt, events); break;
    }
    if (foe.mood === 'beaten' && foe.time > settings(foe).beaten && !world.won) {
        world.won = true;
        events.push({ type: 'won', x: foe.x, y: foe.y });
    }
}

function hazardsOf(foe: Foe) {
    switch (foe.kind) {
        case 'tiger': return tigerHazards(foe);
        case 'sumi': return sumiHazards(foe);
        case 'dragon': return dragonHazards(foe);
        case 'batman': return catHazards(foe);
    }
}

export function foeHazard(world: World, body: Box) {
    return hazardsOf(world.foe).find(({ box }) => overlaps(body, box));
}

/** Un coup de pinceau ; rend vrai si le pinceau a rencontré le gardien et doit rebondir. */
export function strikeFoe(world: World, reach: Box, events: GameEvent[], damage = world.player.gold ? 2 : 1): boolean {
    const { foe } = world;
    const hits = (box: Box) => overlaps(reach, box);
    if (!fighting(foe) || foe.mood === 'wake') return false;
    if (foe.kind === 'tiger' || foe.kind === 'dragon') {
        if (!hits(foe.kind === 'tiger' ? tigerBox(foe) : dragonBox(foe))) return false;
        wound(world, events, damage);
        if (foe.kind === 'dragon') takeOff(foe);
        return true;
    }
    const outcome = foe.kind === 'sumi' ? strikeSumi(world, foe, hits, events) : strikeCat(foe, hits);
    if (outcome === 'block') events.push({ type: 'clink', x: foe.x, y: foe.y - 80 });
    if (outcome === 'wound') {
        wound(world, events, damage);
        if (!fighting(foe)) return true;
        if (foe.kind === 'sumi') slipAway(world, foe, events);
        else vanish(world, foe, events);
    }
    return outcome !== null;
}

/** Les ondes et la pluie demandent une parade orientée. */
export function sweepShots(world: World, reach: Box, events: GameEvent[]) {
    const { foe } = world;
    let parried = false;
    const flies = <Shot extends { x: number; y: number }>(boxOf: (shot: Shot) => Box) => (shot: Shot) => {
        if (!overlaps(reach, boxOf(shot))) return true;
        parried = true;
        events.push({ type: 'pluck', x: shot.x, y: shot.y });
        return false;
    };
    if (foe.kind === 'sumi') foe.leaves = foe.leaves.filter(flies(leafBox));
    if (foe.kind === 'batman') foe.cheese = foe.cheese.filter(flies(cheeseBox));
    if (foe.kind === 'tiger' && world.player.aim === 'down') {
        foe.waves = foe.waves.filter(wave => {
            const box = waveBox(wave);
            if (!overlaps(reach, box)) return true;
            parried = true;
            events.push({ type: 'pluck', x: wave.x, y: box.y });
            return false;
        });
    }
    if (foe.kind === 'dragon' && world.player.aim === 'up') {
        const keep = flies(dropBox);
        foe.drops = foe.drops.filter(drop => drop.wait > 0 || keep(drop));
    }
    return parried;
}

/** À mi-vie, le gardien s'emporte et une pousse de bambou tombe pour Pip. */
function wound(world: World, events: GameEvent[], damage: number) {
    const { foe } = world;
    const calm = !angry(foe);
    foe.hp = Math.max(0, foe.hp - damage);
    foe.flash = 0.12;
    if (foe.hp === 0) {
        if (foe.kind === 'tiger') foe.waves = [];
        else if (foe.kind === 'dragon') foe.drops = [];
        else if (foe.kind === 'batman') foe.cheese = [];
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
