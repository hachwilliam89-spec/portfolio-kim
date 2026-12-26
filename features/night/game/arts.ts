import type { GameEvent, Input, World } from './simulation';
import { canBloom, bloom } from './orchard.ts';
import { GROUND, type Solid } from './level.ts';
import { overlaps } from './boxes.ts';
import { strikeFoe, sweepShots } from './foe.ts';
import { RULES } from './mode.ts';

export const CHARMS = ['wing', 'claw', 'bamboo', 'moon', 'leaf', 'cheese'] as const;
export type Charm = typeof CHARMS[number];
export type Art = ReturnType<typeof newArt>;
export function newArt() {
    return {
        charms: ['wing', 'moon'] as Charm[], hops: 1, ink: 0, hits: 0, wounds: 0,
        bridge: null as (Solid & { life: number }) | null, cooldown: 0, diving: false,
        imprint: null as { x: number; y: number; life: number; kind: 'seal' | 'slam' | 'echo' | 'wave' } | null,
        arc: null as { x: number; y: number; dir: number; life: number; kind: 'wave' | 'slam' | 'seal' | 'echo' } | null,
    };
}

export function paint(world: World, input: Input, dt: number, events: GameEvent[]) {
    const { art, player: p } = world;
    art.cooldown = Math.max(0, art.cooldown - dt);
    if (art.bridge && (art.bridge.life -= dt) <= 0) art.bridge = null;
    if (p.grounded || p.climbing) art.hops = art.charms.includes('wing') ? 1 : 0;
    if (p.hurt || p.eating || p.climbing || p.roll || art.diving || !input.paint) return;
    if (input.y > 0.5 && canBloom(world)) {
        bloom(world, events);
        return;
    }
    if (!p.grounded && input.y > 0.5) {
        art.diving = true;
        p.vy = 850;
        p.rising = false;
        return;
    }
    if (!p.grounded && input.y >= -0.5) {
        if (art.cooldown || p.y > GROUND + 95 || p.y < 120) return;
        art.bridge = { x: p.x - 85 + p.facing * 38, y: p.y + 6, w: 170, h: 12, life: 2.4, oneWay: true };
        art.cooldown = 3.2;
        events.push({ type: 'paint', x: p.x, y: p.y });
        return;
    }
    if (art.arc || art.ink === 0) return;
    const seal = art.ink >= 3 && input.y < -0.5;
    art.ink -= seal ? 3 : 1;
    art.arc = { x: p.x, y: p.y - 42, dir: p.facing, life: seal ? 0.42 : 0.65, kind: seal ? 'seal' : 'wave' };
    if (seal) p.shield = Math.max(p.shield, 0.55);
    events.push({ type: seal ? 'seal' : 'paint', x: p.x, y: p.y - 40 });
}

export function arcBox(arc: NonNullable<Art['arc']>) {
    const w = { wave: 48, slam: 320, seal: 660, echo: 130 }[arc.kind];
    const h = arc.kind === 'seal' ? 380 : 100;
    return { x: arc.x - w / 2, y: arc.y - h / 2, w, h };
}

export function moveArt(world: World, dt: number, events: GameEvent[]) {
    const { art, player: p } = world;
    if (art.imprint && (art.imprint.life -= dt) <= 0) art.imprint = null;
    if (art.diving && (p.hurt || p.roll || p.vy < 0)) art.diving = false;
    if (art.diving && p.grounded) {
        art.diving = false;
        art.arc = { x: p.x, y: p.y - 38, life: 0.26, kind: 'slam', dir: 0 };
        events.push({ type: 'pound', x: p.x, y: p.y });
    }
    const a = art.arc;
    if (!a) return;
    a.life -= dt;
    if (a.life <= 0) { art.arc = null; return; }
    if (a.kind === 'wave') a.x += a.dir * dt * 710;
    if (a.kind === 'echo' && a.life > 0.12) return;
    const reach = arcBox(a);
    const damage = a.kind === 'seal' ? 4 : a.kind === 'wave' && art.charms.includes('moon') ? 2 : 1;
    sweepShots(world, reach, events);
    world.blots.forEach((b, index) => {
        if (b.hp <= 0 || !overlaps(reach, { x: b.x - 27, y: b.y - 46, w: 54, h: 46 })) return;
        b.hp = Math.max(0, b.hp - damage);
        b.mood = 'stun';
        b.vx = b.time = 0;
        if (!b.hp) world.shoots.push({ x: b.x, taken: false });
        events.push({ type: b.hp ? 'hit' : 'splash', x: b.x, y: b.y - 24, index });
        art.arc = null;
    });
    if (strikeFoe(world, reach, events, damage)) art.arc = null;
    if (!art.arc) art.imprint = { ...a, life: .22 };
}

export function reward(world: World, events: GameEvent[], brushStart: number) {
    const { player: p, art } = world;
    if (events.some(e => e.type === 'hurt' || e.type === 'fall')) {
        art.wounds++;
        art.diving = false;
        art.arc = null;
        return;
    }
    // Seul le contact du pinceau recharge l’encre. Un sort ne peut pas se financer lui-même.
    if (!events.some((e,i) => i >= brushStart && (e.type === 'hit' || e.type === 'splash' || e.type === 'claw' || e.type === 'pluck'))) return;
    art.hits++;
    const cheese = art.charms.includes('cheese') && art.hits % 4 === 0;
    art.ink = Math.min(3, art.ink + (cheese ? 3 : 1));
    if (art.charms.includes('bamboo') && art.hits % 6 === 0 && p.lives < RULES[world.mode].lives) {
        p.lives++;
        events.push({ type: 'healed', x: p.x, y: p.y });
    }
}
