import { FOREST, CLEARING, SUMMIT, LEVELS, GROUND, type Level } from './level.ts';
import { createWorld, type World } from './simulation.ts';
import type { Mode } from './mode.ts';
import type { Charm } from './arts.ts';

export const trials = ['story', 'rush', 'flawless', 'plus'] as const;
export type Trial = typeof trials[number];
export type Ghost = [number, number, number][];
export type RecordTime = { seconds: number; wounds: number; ghost: Ghost };
export type Journal = Record<string, RecordTime>;

const floor = (x: number, end: number) => ({ x, w: end - x, y: GROUND, h: 760 });
const ledge = (x: number, y: number, w = 120, trick = false) => ({ x, y, w, h: 15, oneWay: true, trick });
const patrol = (x: number, radius = 89) => ({ x, from: x - radius, to: x + radius });

// Le clocher se gravit depuis la cour. La branche haute ramène au-dessus des marches.
const shrine: Level = {
    ...FOREST, detour: true, species: ['frog','drop','frog'],
    solids: [floor(-200,760), floor(1220,1920), floor(2470,FOREST.width+200),
        ledge(810,508), ledge(1010,406), ledge(1240,310,175), ledge(1010,205),
        ledge(1980,510,110), ledge(2190,410,110), ledge(2380,306),
        ledge(3120,480), ledge(3410,366), ledge(3700,480)],
    poles: [{ x: 1290, top: 265 }], shoots: [410,1320,2570],
    blots: [patrol(615,115),patrol(1670,125),patrol(2720,140)],
    pearls: [{x:1070,y:145},{x:1330,y:250},{x:2440,y:246}],
    crane: { from: 1980, to: 2410, y: 580, w: 106 }, batman: { x: 1400 },
};
// Deux petites îles sûres entre les feuilles éphémères, puis la traversée à dos de grue.
const lake: Level = {
    ...CLEARING, detour: true, species: ['mouse','frog','lantern'],
    solids: [floor(-200,685),floor(1010,1140),floor(1460,2050),floor(2740,CLEARING.width+200),
        ledge(785,516,126,true),ledge(1215,515,140,true),ledge(1030,390,110,true),
        ledge(2170,510,133,true),ledge(2410,435,150,true),ledge(2650,439,105),
        ledge(3420,482,150,true), ledge(3670,420,130), ledge(3910,482,150,true)],
    poles: [], shoots: [355,1070,1900], winds: [],
    blots: [patrol(525,122),patrol(1840,136),patrol(2950,149)],
    pearls: [{x:1085,y:332},{x:2236,y:450},{x:2485,y:375}],
    crane: { from: 2110, to: 2680, y: 575, w: 130 }, batman: { x: 1510 },
};
// L'abîme se traverse en descendant depuis le mât, ou en remontant à contre-courant.
const abyss: Level = {
    ...SUMMIT, detour: true, species: ['shade','kite','shade'],
    solids: [floor(-200,820),floor(1550,2130),floor(2740,SUMMIT.width+200),
        ledge(673,240,150),ledge(892,315),ledge(1110,404,138,true),ledge(1330,500),
        ledge(2200,498,104,true),ledge(2390,402),ledge(2600,296,100,true),
        ledge(3430,486,160),ledge(3950,450,155)],
    poles: [{x:755,top:232},{x:1580,top:360}], shoots: [315,1610,2810],
    blots: [patrol(540,148),patrol(1920,120),patrol(3000,151)],
    pearls: [{x:750,y:182},{x:1179,y:346},{x:2650,y:238}],
    crane: {from:2190,to:2680,y:580,w:106}, batman:{x:1610},
    winds: [{x:2170,w:550,force:-54}],
};
export const ROUTES = [...LEVELS, shrine, lake, abyss];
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

export function nearbyPassage(route: number, world: World, trial: Trial, previous: number | null) {
    const gate = passage(route, world, trial);
    const { player } = world;
    if (!gate || !player.grounded || player.y !== GROUND) return null;
    // Après l’apparition du bouton, laisser 60 px pour freiner (0,2 s à pleine course).
    const reach = previous === gate.to ? 130 : 70;
    return Math.abs(player.x - gate.x) < reach ? gate.to : null;
}
