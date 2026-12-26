import { FOREST, CLEARING, SUMMIT, LEVELS, GROUND, type Level } from './level.ts';
import { createWorld, type World } from './simulation.ts';
import type { Mode } from './mode.ts';
import type { Charm } from './arts.ts';

export const trials = ['story', 'rush', 'flawless', 'plus'] as const;
export type Trial = typeof trials[number];
export type Ghost = [number, number, number][];
export type RecordTime = { seconds: number; wounds: number; ghost: Ghost };
export type Journal = Record<string, RecordTime>;

function crossing(base: Level, gaps: number[], heights: number[], tricky: boolean): Level {
    const [a,b,c,d] = gaps;
    const floor = (x: number, end: number) => ({ x, w: end - x, y: GROUND, h: 760 });
    const steps = heights.map((y, i) => ({
        x: (i < 3 ? a : c) + 60 + (i % 3) * 195, y, w: 108, h: 15, oneWay: true, trick: tricky && i % 2 === 0,
    }));
    return {
        ...base,
        solids: [floor(-200,a), floor(b,c), floor(d,base.width+200), ...steps,
            ...base.solids.filter(s => s.oneWay && s.x > base.arena.from)],
        poles: [{ x: b + 70, top: 244 }], shoots: [320, b + 40, d + 45],
        blots: [a-110,b+255,d+225].map(x => ({ x, from: x - 89, to: x + 89 })),
        pearls: [1,3,5].map(i => ({ x: steps[i].x + 54, y: steps[i].y - 68 })),
        crane: { from: c + 60, to: d - 60, y: 580, w: 106 },
        batman: { x: b+90 }, winds: tricky ? [{ x: a, w: b-a, force: 56 }] : [],
    };
}

// Trois chemins de traverse. Les souvenirs de ces variantes restent distincts des neuf perles.
export const ROUTES = [...LEVELS,
    crossing(FOREST, [720,1330,1800,2410], [512,406,470,510,407,316], false),
    crossing(CLEARING, [820,1440,1990,2600], [490,395,308,525,410,498], true),
    crossing(SUMMIT, [690,1310,2050,2660], [505,390,287,493,383,325], true),
];
export const NAMES = {
    fr: ['Forêt des murmures','Village des lanternes','Cimes célestes','Le carton de Papi','Sanctuaire oublié','Lac des songes','Abîme de l’encre'],
    en: ['Whispering Forest','Lantern Village','Celestial Peaks','Grandpa’s Box','Forgotten Shrine','Dream Lake','Ink Abyss'],
};
export function expedition(route: number, mode: Mode, trial: Trial, charms: Charm[]) {
    const world = createWorld(ROUTES[route], mode);
    world.art.charms = [...charms];
    world.art.hops = charms.includes('wing') ? 1 : 0;
    if (trial === 'rush') {
        world.open = true;
        world.blots = [];
        world.checkpoint = { x: world.level.gate.x - 90, y: GROUND };
        Object.assign(world.player, world.checkpoint, { snacks: 1, safe: { ...world.checkpoint } });
    }
    if (trial === 'plus') {
        world.foe.turn = 1;
        world.blots.forEach(b => b.hp++);
    }
    return world;
}
export function sample(world: World, ghost: Ghost) {
    if (ghost.length >= 6000 || world.time < ghost.length * 0.1) return;
    ghost.push([Math.round(world.player.x), Math.round(world.player.y), world.player.facing]);
}
export function parseJournal(raw: string | null): Journal {
    const records: Journal = {};
    let obj;
    try { obj = JSON.parse(raw ?? '{}'); } catch { return records; }
    for (const [key, r] of Object.entries(obj ?? {}) as [string, RecordTime][]) {
        if (!/^[0-6]-(story|rush|flawless|plus)-(easy|normal|hard)$/.test(key) || !r || !Number.isFinite(r.seconds) || r.seconds <= 0 ||
            !Number.isInteger(r.wounds) || r.wounds < 0 || !Array.isArray(r.ghost)) continue;
        records[key] = { seconds: r.seconds, wounds: r.wounds, ghost: r.ghost.slice(0,6000).filter(row =>
            Array.isArray(row) && row.length === 3 && row.every(n => Number.isFinite(n) && Math.abs(n) < 5000) && Math.abs(row[2]) === 1) };
    }
    return records;
}

/** Le repos de chaque région donne sur son détour. Marcher vers l’entrée du détour ramène au repos. */
export function passage(route: number, world: World, trial: Trial) {
    if (trial !== 'story' || route === 3 || world.foe.mood !== 'asleep') return null;
    const back = route >= 4;
    return { x: back ? world.level.host.x + 98 : world.level.batman.x + 85, to: back ? route-4 : route+4 };
}
