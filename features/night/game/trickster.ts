/**
 * Sumi, deuxième gardien : un farceur, pas un méchant. Règles pures, sans dessin.
 * Il jette des feuilles, saute caché sous son chapeau, ou se dédouble. Il rit toujours trop de ses farces : c'est là qu'on le touche.
 */
import { GROUND } from './level.ts';
import type { Box, GameEvent, World } from './simulation';

export const SUMI = {
    hp: 16, w: 72, h: 104,
    wake: 1.8, stroll: 0.7, strollSpeed: 80,
    windup: 0.75, hurry: 0.85,
    leaves: 3, leafGap: 0.45, leafSpeed: 290,
    hops: 3, hopTime: 0.56, hopHeight: 135, hopSpeed: 350, hopRest: 0.45,
    /** Le vrai ne porte pas de feuille sur le chapeau ; passé ce délai, il se montre. */
    doubles: 6.5, tease: 2.4,
    /** Le rire laisse le temps de le rejoindre depuis l'autre bout ; étourdi, il est déjà près de Pip. */
    laugh: 2.5, dizzy: 2,
    /** Coups encaissés pendant une ouverture avant de s'éclipser ; en dehors, un seul suffit. */
    patience: 3,
    beaten: 2.8,
};
export type SumiMood = 'asleep' | 'wake' | 'stroll' | 'pick' | 'throw' | 'laugh' | 'hide' | 'hop' | 'dizzy' | 'spell' | 'doubles' | 'beaten';
export type Leaf = { x: number; y: number; vx: number; vy: number };
export type Double = { x: number; real: boolean; gone: boolean };
export type Trickster = {
    kind: 'sumi'; x: number; y: number; vx: number; vy: number; facing: 1 | -1; hp: number; mood: SumiMood; time: number; turn: number; flash: number;
    /** Feuilles jetées ou bonds faits pendant la farce en cours. */
    count: number; hits: number; leaves: Leaf[]; doubles: Double[];
};

type Prank = 'pick' | 'hide' | 'spell';
const DETOUR: Prank[] = ['spell','pick','hide','spell'];
const CALM: Prank[] = ['pick', 'hide', 'spell'];
const ANGRY: Prank[] = ['hide', 'pick', 'spell', 'pick'];

export const createSumi = (x: number): Trickster =>
    ({ kind: 'sumi', x, y: GROUND, vx: 0, vy: 0, facing: -1, hp: SUMI.hp, mood: 'asleep', time: 0, turn: 0, flash: 0, count: 0, hits: 0, leaves: [], doubles: [] });

const bodyAt = (x: number, y: number): Box => ({ x: x - SUMI.w / 2, y: y - SUMI.h, w: SUMI.w, h: SUMI.h });
export const leafBox = ({ x, y }: Leaf): Box => ({ x: x - 13, y: y - 13, w: 26, h: 26 });
const gravity = 8 * SUMI.hopHeight / SUMI.hopTime ** 2;

/** Seuls les feuilles et le chapeau qui retombe blessent. */
export function sumiHazards(s: Trickster) {
    const hazards = s.leaves.map(leaf => ({ x: leaf.x, box: leafBox(leaf) }));
    if (s.mood === 'hop' && s.y < GROUND) hazards.push({ x: s.x, box: bodyAt(s.x, s.y) });
    return hazards;
}

export function moveSumi(world: World, s: Trickster, angry: boolean, dt: number, events: GameEvent[]) {
    const { player: p } = world;
    const { from, to } = world.level.arena;
    const low = from + SUMI.w / 2, high = to - SUMI.w / 2;
    const windup = SUMI.windup * (angry ? SUMI.hurry : 1);
    const enter = (mood: SumiMood) => { s.mood = mood; s.time = 0; s.count = 0; s.hits = 0; s.vx = 0; };
    const face = () => { s.facing = p.x < s.x ? -1 : 1; };
    s.time += dt;

    switch (s.mood) {
        case 'stroll': {
            face();
            const gap = Math.abs(p.x - s.x);
            s.vx = gap > 320 ? s.facing * SUMI.strollSpeed : gap < 200 ? -s.facing * SUMI.strollSpeed : 0;
            if (s.time > SUMI.stroll) {
                const order = world.level.detour ? DETOUR : angry ? ANGRY : CALM;
                enter(order[s.turn++ % order.length]);
                events.push({ type: 'growl', x: s.x, y: s.y });
            }
            break;
        }
        case 'wake':
            if (s.time > SUMI.wake) enter('stroll');
            break;
        case 'pick':
            face();
            if (s.time > windup) enter('throw');
            break;
        case 'throw': {
            face();
            const total = SUMI.leaves + (angry ? 1 : 0);
            if (s.count < total && s.time >= s.count * SUMI.leafGap) {
                s.count++;
                toss(world, s, s.x, events);
            }
            if (s.time > total * SUMI.leafGap + 0.15) enter('laugh');
            break;
        }
        case 'hide':
            face();
            if (s.time > windup) {
                enter('hop');
                spring(world, s);
            }
            break;
        case 'hop':
            if (s.y < GROUND || s.vy < 0) {
                s.vy += gravity * dt;
                s.y += s.vy * dt;
                if (s.y < GROUND) break;
                Object.assign(s, { y: GROUND, vx: 0, vy: 0, time: 0 });
                s.count++;
                events.push({ type: 'pound', x: s.x, y: s.y });
            } else if (s.count >= SUMI.hops + (angry ? 1 : 0)) enter('dizzy');
            else if (s.time > SUMI.hopRest) spring(world, s);
            break;
        case 'spell':
            if (s.time > windup * 1.2) {
                enter('doubles');
                split(world, s);
                events.push({ type: 'poof', x: s.x, y: s.y - 50 });
            }
            break;
        case 'doubles':
            // Chacun à son tour, les Sumi restants jettent une feuille : attendre n'est pas sans risque.
            if (s.time > (s.count + 1) * SUMI.tease) {
                const left = s.doubles.filter(d => !d.gone);
                toss(world, s, left[s.count++ % left.length].x, events);
            }
            if (s.time > SUMI.doubles) {
                s.doubles = [];
                enter('laugh');
                events.push({ type: 'poof', x: s.x, y: s.y - 50 });
            }
            break;
        case 'laugh':
        case 'dizzy':
            if (s.time > SUMI[s.mood]) enter('stroll');
            break;
        case 'beaten':
            s.y = Math.min(GROUND, s.y + 500 * dt);
            break;
    }
    s.x = Math.min(high, Math.max(low, s.x + s.vx * dt));
    for (const leaf of s.leaves) {
        leaf.x += leaf.vx * dt;
        leaf.y += leaf.vy * dt;
    }
    s.leaves = s.leaves.filter(({ x, y }) => x > from && x < to && y < GROUND - 4);
}

/** Une feuille file droit vers la place de Pip au moment du jet. */
function toss(world: World, s: Trickster, x: number, events: GameEvent[]) {
    const { player: p } = world;
    const y = GROUND - 78, dx = p.x - x, dy = Math.min(40, p.y - 30 - y), far = Math.hypot(dx, dy) || 1;
    s.leaves.push({ x, y, vx: dx / far * SUMI.leafSpeed, vy: dy / far * SUMI.leafSpeed });
    events.push({ type: 'throw', x, y });
}

function spring(world: World, s: Trickster) {
    s.vx = Math.max(-SUMI.hopSpeed, Math.min(SUMI.hopSpeed, (world.player.x - s.x) / SUMI.hopTime));
    s.vy = -gravity * SUMI.hopTime / 2;
}

/** Les reflets de Sumi se partagent l'arène ; l'heure du tour décide où se cache le vrai. */
function split(world: World, s: Trickster) {
    const { from, to } = world.level.arena;
    const places = world.level.detour ? [.12,.37,.63,.88] : [.18,.5,.82];
    const chosen = Math.floor(world.time * 97) % places.length;
    s.doubles = places.map((at, i) => ({ x: from + (to - from) * at, real: i === chosen, gone: false }));
    s.x = s.doubles[chosen].x;
}

/** Ce que le pinceau rencontre. `wound` : touché ; `block` : le chapeau pare ; `decoy` : un faux Sumi s'évapore. */
export function strikeSumi(world: World, s: Trickster, hits: (box: Box) => boolean, events: GameEvent[]): 'wound' | 'block' | 'decoy' | null {
    if (s.mood === 'doubles') {
        const found = s.doubles.find(d => !d.gone && hits(bodyAt(d.x, GROUND)));
        if (!found) return null;
        events.push({ type: 'poof', x: found.x, y: GROUND - 50 });
        if (!found.real) {
            found.gone = true;
            return 'decoy';
        }
        Object.assign(s, { doubles: [], mood: 'dizzy', time: 0, count: 0, hits: 0 });
        return 'wound';
    }
    if (!hits(bodyAt(s.x, s.y))) return null;
    return s.mood === 'hide' || s.mood === 'hop' ? 'block' : 'wound';
}

/** Touché, il finit par disparaître dans un nuage de feuilles et reparaît loin de Pip : impossible de le coincer dans un angle. */
export function slipAway(world: World, s: Trickster, events: GameEvent[]) {
    const open = s.mood === 'laugh' || s.mood === 'dizzy';
    if (++s.hits < (open ? SUMI.patience : 1)) return;
    const { from, to } = world.level.arena;
    events.push({ type: 'poof', x: s.x, y: s.y - 50 });
    s.x = world.player.x < (from + to) / 2 ? to - 150 : from + 150;
    Object.assign(s, { y: GROUND, vx: 0, vy: 0, mood: 'stroll', time: 0, count: 0, hits: 0 });
    events.push({ type: 'poof', x: s.x, y: s.y - 50 });
}
