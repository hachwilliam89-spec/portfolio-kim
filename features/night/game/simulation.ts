import { flight, species, type Species } from './bestiary.ts';
import { grove } from './orchard.ts';
import { omenHit, omens, type Omen } from './omens.ts';
import { newArt, paint, moveArt, reward, type Art } from './arts.ts';
import { FOREST, GROUND, type Level, type Solid } from './level.ts';
import { overlaps, type Box } from './boxes.ts';
import { RULES, type Mode } from './mode.ts';
import { createFoe, fighting, foeHazard, moveFoe, strikeFoe, sweepShots, type Foe } from './foe.ts';

/**
 * Règles du jeu, sans navigateur ni dessin : `step` avance le monde d'un pas fixe et rend ce qui s'est passé.
 * Les tolérances (rebord, saut anticipé, saut court) font la sensation du jeu : les régler ici.
 */
export const STEP = 1 / 120;
export const SNACKS = 3;
export const BODY = { w: 38, h: 64 };

export const FEEL = {
    run: 300, groundPush: 3000, airPush: 2100,
    gravity: 2300, fallMax: 860, jump: 800,
    /** Part de l'élan gardée quand on relâche le saut en montant. */
    shortJump: 0.42,
    /** On peut encore sauter juste après le rebord, et appuyer juste avant de toucher le sol. */
    coyote: 0.09, buffer: 0.13,
    /** La roulade traverse les ennemis sans dommage ; en l'air, Pip ne tombe presque plus. */
    roll: 545, rollTime: 0.34, rollRest: 0.3, rollFall: 0.3,
    /** Manger un bambou : Pip reste immobile, et un choc lui fait tout lâcher. */
    eatTime: 1.05,
    climb: 205,
    strikeTime: 0.2, strikeRest: 0.27, strikeBuffer: 0.12, perfect: 0.105, goldReach: 1.4,
    /** Rebond du coup donné vers le bas. */
    pogo: 690,
    hurtTime: 0.28, shield: 1.3,
    /** Arrêt sur image à l'impact. */
    freeze: 0.055,
};

const BLOT = { w: 54, h: 46, sight: 250, stun: 0.24 };

export type Input = {
    /** Direction, de -1 à 1 ; `y` négatif vers le haut. */
    x: number;
    y: number;
    jumpHeld: boolean;
    /** Vrais une seule fois, au moment de l'appui. */
    jump: boolean;
    roll: boolean;
    paint?: boolean;
    strikeHeld?: boolean;
    strike: boolean;
    eat: boolean;
};
export const IDLE_INPUT: Input = { x: 0, y: 0, jumpHeld: false, jump: false, roll: false, strike: false, eat: false };

export type Aim = 'side' | 'up' | 'down';
export type Player = {
    /** Milieu des pieds. */
    x: number; y: number; vx: number; vy: number; facing: 1 | -1;
    grounded: boolean; onCrane: boolean; climbing: boolean;
    /** Il a lâché la commande et glisse encore. */
    braking: boolean;
    coyote: number; buffer: number; rising: boolean;
    roll: number; rollBuffer: number; rollRest: number; airRoll: boolean;
    strike: number; strikeRest: number; aim: Aim; struck: number[];
    pending: number; pendingY: number;
    charge: number; backhand: boolean; gold: boolean; dodged: boolean;
    hurt: number; shield: number; lives: number;
    /** Bambous en poche, et temps passé à manger (0 : il ne mange pas). */
    snacks: number; eating: number;
    safe: { x: number; y: number };
};
export type Mood = 'stroll' | 'windup' | 'lunge' | 'rest' | 'stun';
export type Blot = { kind: Species; origin: number; x: number; y: number; vx: number; facing: 1 | -1; hp: number; mood: Mood; time: number; from: number; to: number };
export type Crane = { x: number; y: number; dx: number; goal: number; facing: 1 | -1; wait: number };
export type Shoot = { x: number; taken: boolean };
export type GameEvent =
    | { type: 'jump' | 'land' | 'roll' | 'strike' | 'hurt' | 'fall' | 'faint' | 'rest' | 'open' | 'won' | 'board' | 'pick' | 'eat' | 'healed'
        | 'growl' | 'pound' | 'roar' | 'claw' | 'rage' | 'beaten'
        | 'bloom' | 'paint' | 'seal' | 'flutter' | 'ready' | 'gold' | 'clink' | 'poof' | 'throw' | 'pluck' | 'drip' | 'sink' | 'spring'; x: number; y: number }
    | { type: 'wake'; x: number; y: number; again: boolean }
    | { type: 'hit' | 'splash' | 'alert' | 'pearl'; x: number; y: number; index: number };
export type World = {
    level: Level; mode: Mode; time: number; freeze: number;
    player: Player; blots: Blot[]; crane: Crane; pearls: boolean[]; shoots: Shoot[];
    checkpoint: { x: number; y: number }; rested: boolean; open: boolean; won: boolean; faints: number; duels: number;
    tree: ReturnType<typeof grove>; marks: Omen[]; omenTurn: number; omenTime: number; art: Art; foe: Foe;
    /** Passerelles piégées par Sumi, au même rang que `level.solids` : temps depuis que Pip y a posé le pied (0 : intacte). */
    tricks: number[];
};

export function createWorld(level: Level = FOREST, mode: Mode = 'normal'): World {
    return {
        level, mode, time: 0, freeze: 0,
        player: {
            ...level.start, vx: 0, vy: 0, facing: 1, grounded: true, onCrane: false, climbing: false, braking: false,
            coyote: 0, buffer: 0, rising: false, roll: 0, rollBuffer: 0, rollRest: 0, airRoll: true,
            pending: 0, pendingY: 0, charge: 0, backhand: false, gold: false, dodged: false,
            strike: 0, strikeRest: 0, aim: 'side', struck: [], hurt: 0, shield: 0, lives: RULES[mode].lives, snacks: 0, eating: 0, safe: { ...level.start },
        },
        blots: level.blots.map(({ x, from, to }, i) => {
            const kind = level.species[i];
            return { kind, origin: x, x, y: GROUND - species[kind].altitude, vx: 0, facing: -1, hp: species[kind].hp, mood: 'stroll', time: 0, from, to };
        }),
        crane: { x: level.crane.from, y: level.crane.y, dx: 0, goal: level.crane.from, facing: 1, wait: 0 },
        pearls: level.pearls.map(() => false),
        shoots: level.shoots.map(x => ({ x, taken: false })),
        checkpoint: { ...level.start }, rested: false, open: false, won: false, faints: 0, duels: 0,
        tree: grove(level), marks: [], omenTurn: 0, omenTime: 2, art: newArt(), foe: createFoe(level.boss, level.arena.foe), tricks: level.solids.map(() => 0),
    };
}

/** Change la difficulté en pleine partie : les souffles déjà perdus le restent, sans jamais évanouir Pip. */
export function changeMode(world: World, mode: Mode) {
    const { player: p } = world;
    p.lives = Math.max(1, p.lives + RULES[mode].lives - RULES[world.mode].lives);
    world.mode = mode;
}

const toward = (value: number, goal: number, by: number) => value < goal ? Math.min(goal, value + by) : Math.max(goal, value - by);
const cool = (value: number, dt: number) => Math.max(0, value - dt);

export type { Box };
const playerBox = (p: Player): Box => ({ x: p.x - BODY.w / 2, y: p.y - BODY.h, w: BODY.w, h: BODY.h });
export const blotBox = (b: Blot): Box => ({ x: b.x - BLOT.w / 2, y: b.y - BLOT.h, w: BLOT.w, h: BLOT.h });

/** Zone balayée par le pinceau, généreuse : rater un coup qui semble toucher est plus frustrant que l'inverse. */
export function strikeBox(p: Pick<Player, 'x' | 'y' | 'facing' | 'aim'> & { gold?: boolean }): Box {
    const scale = p.gold ? FEEL.goldReach : 1;
    if (p.aim === 'up') return { x: p.x - 48 * scale, y: p.y - BODY.h - 72 * scale, w: 96 * scale, h: 16 + 72 * scale };
    if (p.aim === 'down') return { x: p.x - 44 * scale, y: p.y - 22, w: 88 * scale, h: 80 * scale };
    const reach = 104 * scale;
    return { x: p.facing > 0 ? p.x : p.x - reach, y: p.y - 78, w: reach, h: 84 };
}

export function step(world: World, input: Input, dt = STEP): GameEvent[] {
    const events: GameEvent[] = [];
    const p = world.player;
    // Un appui pendant l'arrêt sur image reste en mémoire.
    if (input.roll) p.rollBuffer = .10;
    if (input.jump) p.buffer = FEEL.buffer;
    if (input.strike) {
        p.pending = FEEL.strikeBuffer;
        p.pendingY = input.y;
    }
    if (world.freeze > 0) {
        world.freeze = cool(world.freeze, dt);
        return events;
    }
    world.time += dt;
    moveCrane(world, dt);
    moveTricks(world, dt, events);
    paint(world, input, dt, events);
    movePlayer(world, input, dt, events);
    world.blots.forEach((blot, index) => { if (blot.hp > 0) moveBlot(world, blot, index, dt, events); });
    moveFoe(world, dt, events);
    moveArt(world, dt, events);
    const brushStart = events.length;
    strikeBlots(world, events);
    strikeGuardian(world, events);
    omens(world, events, dt);
    touch(world, events);
    reward(world, events, brushStart);
    return events;
}

/** Elle va au bout de sa traversée ; sans passager, elle rejoint Pip : sur sa rive, ou sous le bambou du milieu. */
function moveCrane({ crane, player, level }: World, dt: number) {
    const { from, to, w } = level.crane;
    crane.wait = cool(crane.wait, dt);
    if (!player.onCrane) {
        const overAbyss = player.x > from - w && player.x < to + w;
        if (!overAbyss) crane.goal = player.x < from ? from : to;
        else if (player.grounded) crane.goal = Math.min(to, Math.max(from, player.x));
    }
    const before = crane.x;
    if (crane.wait === 0) crane.x = toward(crane.x, crane.goal, (player.onCrane ? 175 : 260) * dt);
    crane.dx = crane.x - before;
    if (crane.dx !== 0) crane.facing = crane.dx > 0 ? 1 : -1;
}

/** Une passerelle piégée tremble sous Pip, disparaît dans un nuage de feuilles, puis revient. */
export const TRICK = { hold: 0.6, gone: 1.7 };
export const isGone = (trick: number) => trick > TRICK.hold;
function moveTricks({ tricks, level }: World, dt: number, events: GameEvent[]) {
    tricks.forEach((trick, i) => {
        if (trick === 0) return;
        const next = trick + dt;
        const { x, y, w } = level.solids[i];
        if (!isGone(trick) && isGone(next)) events.push({ type: 'poof', x: x + w / 2, y });
        tricks[i] = next > TRICK.hold + TRICK.gone ? 0 : next;
    });
}

/** Les rafales alternent avec des accalmies ; toutes les zones d'un niveau soufflent ensemble. */
export const GUST = { blow: 2.1, calm: 1.5 };
export const blowing = (time: number) => time % (GUST.blow + GUST.calm) < GUST.blow;
function windAt({ level, time, player: p }: World) {
    if (p.grounded || !blowing(time)) return 0;
    return level.winds?.find(({ x, w }) => p.x > x && p.x < x + w)?.force ?? 0;
}

function movePlayer(world: World, input: Input, dt: number, events: GameEvent[]) {
    const p = world.player;
    for (const timer of ['roll', 'rollBuffer', 'rollRest', 'strike', 'strikeRest', 'hurt', 'shield', 'pending', 'buffer', 'coyote'] as const) p[timer] = cool(p[timer], dt);
    const mark = (type: 'jump' | 'land' | 'roll' | 'strike' | 'board') => events.push({ type, x: p.x, y: p.y });
    const free = p.hurt === 0;
    if (nibble(p, RULES[world.mode].lives, input, dt, events)) input = IDLE_INPUT;

    if (free && p.roll === 0) {
        const push = p.grounded ? FEEL.groundPush : FEEL.airPush;
        p.vx = toward(p.vx, input.x * FEEL.run, push * dt * (input.x === 0 && p.grounded ? 0.55 : 1));
        p.braking = input.x === 0 && p.grounded && Math.abs(p.vx) > 30;
        // Pendant un coup, Pip garde sa direction : reculer ne retourne pas le pinceau.
        if (Math.abs(input.x) > 0.2 && p.strike === 0) p.facing = input.x > 0 ? 1 : -1;
    }
    if (free && p.rollBuffer > 0 && p.rollRest === 0 && (p.grounded || p.airRoll)) {
        if (Math.abs(input.x) > 0.2) p.facing = input.x > 0 ? 1 : -1;
        p.rollBuffer = 0;
        p.dodged = false;
        p.roll = FEEL.rollTime;
        p.rollRest = FEEL.rollTime + FEEL.rollRest;
        p.airRoll = false;
        p.vy = 0;
        p.rising = false;
        mark('roll');
    }
    if (p.roll > 0) {
        p.vx = p.facing * FEEL.roll * (p.strike && p.aim === 'side' ? 1.24 : 1);
        p.vy += FEEL.gravity * FEEL.rollFall * dt;
    } else {
        p.vx = Math.abs(p.vx) > FEEL.run && free ? Math.sign(p.vx) * FEEL.run : p.vx;
        if (p.rising && !input.jumpHeld && p.vy < 0) {
            p.vy *= FEEL.shortJump;
            p.rising = false;
        }
        p.vy = Math.min(FEEL.fallMax, p.vy + FEEL.gravity * dt);
    }
    if (free && p.roll === 0 && p.buffer > 0 && (p.grounded || p.climbing || p.coyote > 0)) {
        p.vy = -FEEL.jump;
        p.buffer = p.coyote = 0;
        p.grounded = false;
        p.rising = true;
        // Depuis un bambou, il s'élance du côté demandé.
        if (p.climbing) p.vx = input.x * FEEL.run;
        p.climbing = false;
        mark('jump');
    }
    if (free && p.buffer > 0 && !p.roll && !p.grounded && !p.climbing && p.vy > -640 && !world.art.diving) {
        const wall = world.level.solids.find(s => !s.oneWay && p.y > s.y && p.y < s.y + s.h &&
            Math.abs(p.x - (p.x < s.x ? s.x : s.x + s.w)) <= BODY.w / 2 + 2);
        // L'arrêt sur image suspend la mémoire de l'appui : un saut demandé à l'impact compte encore comme neuf.
        const fresh = p.buffer >= FEEL.buffer - dt;
        // Un saut anticipé près du sol reste réservé à l’atterrissage.
        const nearFloor = p.vy > 0 && world.level.solids.some(s => s.y >= p.y && s.y - p.y < 55 && p.x >= s.x && p.x <= s.x + s.w);
        if (wall || (!nearFloor && world.art.hops > 0 && fresh)) {
            if (wall) p.vx = p.x < wall.x ? -FEEL.run : FEEL.run;
            else world.art.hops--;
            p.vy = -730;
            p.buffer = 0;
            p.rising = true;
            events.push({ type: 'flutter', x: p.x, y: p.y });
        }
    }
    if (free && p.eating === 0 && (p.pending > 0 || input.strikeHeld) && p.strikeRest === 0) {
        p.aim = aimOf(p, p.pending > 0 ? p.pendingY : input.y);
        p.pending = 0;
        p.backhand = p.charge === 1;
        p.gold = p.charge === 2;
        if (p.gold) {
            p.charge = 0;
            events.push({ type: 'gold', x: p.x, y: p.y - 34 });
        }
        if (p.roll > 0 && p.aim === 'side') {
            p.vx *= 1.24;
        }
        p.strike = FEEL.strikeTime;
        p.strikeRest = FEEL.strikeRest;
        p.struck = [];
        if (world.art.charms.includes('leaf') && p.gold && !world.art.arc) {
            world.art.arc = { x: p.x + 82 * p.facing, y: p.y - 40, dir: p.facing, life: 0.46, kind: 'echo' };
        }
        mark('strike');
    }

    if (climb(world, input, free, dt)) return;
    const wasGrounded = p.grounded, wasOnCrane = p.onCrane, speed = p.vy;
    if (p.onCrane) p.x += world.crane.dx;
    slide(world, (p.vx + windAt(world)) * dt);
    const crane = { x: world.crane.x - world.level.crane.w / 2, y: world.crane.y, w: world.level.crane.w, h: 20, oneWay: true };
    const platforms = world.level.solids.filter((_, i) => !isGone(world.tricks[i]));
    if (world.tree.bloomed) platforms.push(...world.tree.steps);
    if (world.art.bridge) platforms.push(world.art.bridge);
    platforms.push(crane);
    const support = fall(p, platforms, p.vy * dt);
    if (support?.trick) {
        const rank = world.level.solids.indexOf(support);
        world.tricks[rank] ||= dt;
    }
    p.grounded = support !== null;
    p.onCrane = support === crane;
    if (support) {
        p.airRoll = true;
        p.rising = false;
        if (!wasGrounded && speed > 160) mark('land');
        if (p.onCrane && !wasOnCrane) {
            const { from, to } = world.level.crane;
            world.crane.wait = 0.35;
            world.crane.goal = world.crane.x > (from + to) / 2 + 100 ? from : to;
            mark('board');
        }
        // Dernier appui sûr : assez loin du bord pour ne pas retomber aussitôt.
        const margin = 60;
        if (!support.oneWay && p.x > support.x + margin && p.x < support.x + support.w - margin) p.safe = { x: p.x, y: p.y };
    } else if (wasGrounded && p.vy >= 0) p.coyote = FEEL.coyote;
}

/** Pip mange tant qu'il ne fait rien d'autre ; le bambou n'est consommé qu'à la dernière bouchée. */
function nibble(p: Player, lives: number, input: Input, dt: number, events: GameEvent[]) {
    const still = p.grounded && p.hurt === 0 && p.roll === 0 && p.strike === 0;
    if (p.eating === 0) {
        if (!input.eat || !still || p.snacks === 0 || p.lives >= lives) return false;
        events.push({ type: 'eat', x: p.x, y: p.y });
    } else if (!still || input.x !== 0 || p.buffer > 0 || input.roll || input.strike) {
        p.eating = 0;
        return false;
    }
    p.eating += dt;
    if (p.eating >= FEEL.eatTime) {
        p.eating = 0;
        p.snacks--;
        p.lives++;
        events.push({ type: 'healed', x: p.x, y: p.y });
    }
    return true;
}

/** Haut ou bas près d'un bambou : Pip s'y agrippe. Le saut, la roulade, un choc ou le sol le font lâcher. */
function climb(world: World, input: Input, free: boolean, dt: number) {
    const p = world.player;
    const pole = world.level.poles.find(({ x, top }) => Math.abs(p.x - x) < 34 && p.y > top && p.y <= GROUND);
    if (!pole || !free || p.roll > 0 || p.vy < -FEEL.climb * 2) {
        p.climbing = false;
        return false;
    }
    if (!p.climbing && (input.y > -0.5 || p.strike > 0)) return false;
    p.climbing = true;
    p.facing = p.x <= pole.x ? 1 : -1;
    p.x = pole.x - p.facing * 20;
    p.vx = p.vy = 0;
    p.y = Math.max(pole.top + 1, p.y + input.y * FEEL.climb * dt);
    p.grounded = p.onCrane = false;
    p.airRoll = true;
    if (p.y < GROUND) return true;
    p.y = GROUND;
    p.climbing = false;
    p.grounded = true;
    return true;
}

function aimOf(p: Player, y: number): Aim {
    if (y < -0.5) return 'up';
    return y > 0.5 && !p.grounded ? 'down' : 'side';
}

/** Déplacement horizontal, arrêté par les murs et les bords du monde. */
function slide(world: World, distance: number) {
    const p = world.player;
    const half = BODY.w / 2;
    p.x += distance;
    for (const s of world.level.solids) {
        if (s.oneWay || !overlaps(playerBox(p), s) || p.y <= s.y + 1) continue;
        p.x = p.x < s.x + s.w / 2 ? s.x - half : s.x + s.w + half;
        p.vx = 0;
    }
    // Le torii scellé arrête Pip ; pendant le combat, il se renoue derrière lui.
    const { arena, gate } = world.level;
    const start = fighting(world.foe) ? arena.from + half : half + 10;
    const end = world.open ? arena.to - half : gate.x - 46;
    p.x = Math.min(end, Math.max(start, p.x));
}

/** Déplacement vertical ; rend l'appui sur lequel Pip se pose. */
function fall(p: Player, solids: Solid[], distance: number): Solid | null {
    const before = p.y;
    p.y += distance;
    for (const s of solids) {
        if (p.x + BODY.w / 2 <= s.x || p.x - BODY.w / 2 >= s.x + s.w) continue;
        if (distance >= 0 && before <= s.y + 0.5 && p.y >= s.y) {
            p.y = s.y;
            p.vy = 0;
            return s;
        }
        if (!s.oneWay && distance < 0 && before - BODY.h >= s.y + s.h && p.y - BODY.h < s.y + s.h) {
            p.y = s.y + s.h + BODY.h;
            p.vy = 0;
        }
    }
    return null;
}

/** La tache flâne, se tasse avant de bondir (le signal), charge droit devant, puis reste un instant sans défense. */
function moveBlot(world: World, blot: Blot, index: number, dt: number, events: GameEvent[]) {
    const p = world.player;
    const profile = species[blot.kind];
    const enter = (mood: Mood) => { blot.mood = mood; blot.time = 0; };
    blot.time += dt;
    switch (blot.mood) {
        case 'stroll': {
            if (blot.x <= blot.from) blot.facing = 1;
            if (blot.x >= blot.to) blot.facing = -1;
            blot.vx = blot.facing * profile.speed;
            blot.y = toward(blot.y, GROUND - profile.altitude, 290 * dt);
            const dx = p.x - blot.x;
            if (blot.time > 0.3 && Math.abs(dx) < (blot.kind === 'shade' ? 78 : BLOT.sight) &&
                Math.abs(p.y - blot.y) < 90 + profile.altitude && p.x > blot.from - 80 && p.x < blot.to + 80) {
                blot.facing = dx > 0 ? 1 : -1;
                blot.origin = blot.x;
                blot.vx = 0;
                enter('windup');
                events.push({ type: 'alert', x: blot.x, y: blot.y, index });
            }
            break;
        }
        case 'windup':
            blot.vx = 0;
            blot.y = toward(blot.y, GROUND - profile.altitude, 380 * dt);
            if (blot.time >= profile.warn) enter('lunge');
            break;
        case 'lunge': {
            const t = Math.min(1, blot.time / profile.duration);
            Object.assign(blot, flight(blot, t));
            if (t === 1) enter('rest');
            break;
        }
        case 'rest':
            if (blot.time > profile.rest) enter('stroll');
            break;
        case 'stun':
            blot.y = toward(blot.y, GROUND, 800 * dt);
            blot.vx = toward(blot.vx, 0, 1300 * dt);
            if (blot.time > BLOT.stun) enter('stroll');
            break;
    }
    // Elle ne quitte jamais son coin : ni chute dans le ravin, ni meute.
    blot.x = Math.min(blot.to + 10, Math.max(blot.from - 10, blot.x + blot.vx * dt));
}

/** Deux contacts distincts ou une parade chargent le prochain trait. */
function charge(p: Player, events: GameEvent[], perfect = false) {
    if (p.charge === 2 || (!perfect && (p.gold || p.struck.length > 0))) return;
    p.charge = perfect ? 2 : p.charge + 1;
    if (p.charge === 2) events.push({ type: 'ready', x: p.x, y: p.y - 48 });
}

function strikeBlots(world: World, events: GameEvent[]) {
    const p = world.player;
    const reach = strikeBox(p);
    world.blots.forEach((blot, index) => {
        if (!p.strike || blot.hp <= 0 || p.struck.includes(index) || !overlaps(reach, blotBox(blot))) return;
        const counter = blot.mood === 'lunge' && p.strike >= FEEL.strikeTime - FEEL.perfect && !p.gold;
        charge(p, events, counter);
        if (counter) events.push({ type: 'clink', x: blot.x, y: blot.y - 24 });
        p.struck.push(index);
        blot.hp = Math.max(0, blot.hp - (p.gold ? 2 : 1));
        blot.mood = 'stun';
        blot.time = 0;
        const side = p.aim === 'side' ? p.facing : (blot.x >= p.x ? 1 : -1);
        blot.vx = side * (p.aim === 'side' ? 330 : 110);
        blot.facing = side > 0 ? -1 : 1;
        world.freeze = FEEL.freeze;
        recoil(p);
        if (blot.hp === 0) world.shoots.push({ x: blot.x, taken: false });
        events.push({ type: blot.hp > 0 ? 'hit' : 'splash', x: blot.x, y: blot.y - 24, index });
    });
    if (!world.open && (p.strike || events.some(e => e.type === 'splash')) && world.blots.every(blot => blot.hp <= 0)) {
        world.open = true;
        events.push({ type: 'open', x: world.level.gate.x, y: GROUND });
    }
}

/** Rebond d'un coup vers le bas, léger recul d'un coup de côté. */
function recoil(p: Player) {
    if (p.aim === 'down') {
        p.rollRest = 0;
        p.vy = -FEEL.pogo;
        p.airRoll = true;
        p.rising = false;
    } else if (p.aim === 'side' && p.roll === 0) p.vx = -p.facing * 150;
}

/** Rang du gardien dans `struck`, où les taches occupent 0 et plus. */
const FOE_INDEX = -1;
function strikeGuardian(world: World, events: GameEvent[]) {
    const { player: p } = world;
    if (p.strike === 0) return;
    const reach = strikeBox(p);
    if (sweepShots(world, reach, events)) {
        charge(p, events, true);
        if (p.aim === 'down') recoil(p);
    }
    const hp = world.foe.hp;
    const power = Number(p.gold) + 1 + Number(p.lives === 1 && world.art.charms.includes('claw'));
    if (p.struck.includes(FOE_INDEX) || !strikeFoe(world, reach, events, power)) return;
    if (world.foe.hp < hp) charge(p, events);
    p.struck.push(FOE_INDEX);
    world.freeze = FEEL.freeze;
    recoil(p);
}

/** Ce qui blesse Pip à cet instant : une tache éveillée ou une attaque du gardien. */
const danger = (world: World, body: Box): { x: number } | undefined =>
    world.blots.find(b => b.hp > 0 && b.mood !== 'stun' && overlaps(body, blotBox(b))) ?? foeHazard(world, body) ?? omenHit(world, body);

/** Tout ce que Pip touche : ennemis, perles, ravin, Batman, torii. */
function touch(world: World, events: GameEvent[]) {
    const { player: p, level } = world;
    const body = playerBox(p);
    if (!p.dodged && p.roll >= FEEL.rollTime - FEEL.perfect && p.shield === 0) {
        const incoming = world.blots.some(b => b.hp > 0 && b.mood === 'lunge' && overlaps(body, blotBox(b)));
        if (incoming || foeHazard(world, body) || omenHit(world, body)) {
            p.dodged = true;
            charge(p, events, true);
        }
    }
    if (p.shield === 0 && p.roll === 0) {
        const foe = danger(world, body);
        if (foe) {
            p.vx = (p.x >= foe.x ? 1 : -1) * 330;
            p.vy = -380;
            p.grounded = p.onCrane = p.climbing = false;
            p.strike = 0;
            world.freeze = FEEL.freeze * 1.6;
            wound(world, 'hurt', events);
        }
    }
    level.pearls.forEach((pearl, index) => {
        if (world.pearls[index] || Math.hypot(pearl.x - p.x, pearl.y - (p.y - 32)) > 46) return;
        world.pearls[index] = true;
        events.push({ type: 'pearl', ...pearl, index });
    });
    for (const shoot of world.shoots) {
        if (shoot.taken || p.snacks >= SNACKS || !p.grounded || p.y < GROUND || Math.abs(shoot.x - p.x) > 34) continue;
        shoot.taken = true;
        p.snacks++;
        events.push({ type: 'pick', x: shoot.x, y: GROUND });
    }
    if (p.y > level.abyss) {
        Object.assign(p, p.safe, { vx: 0, vy: 0, roll: 0, onCrane: false, climbing: false });
        wound(world, 'fall', events);
    }
    if (Math.abs(p.x - level.batman.x) < 60 && p.grounded && !world.rested) {
        world.rested = true;
        world.checkpoint = { x: level.batman.x, y: GROUND };
        p.lives = RULES[world.mode].lives;
        events.push({ type: 'rest', x: p.x, y: p.y });
    }
}

/** Sans vie, Pip se réveille au dernier repos ; les taches effacées et les perles restent acquises. */
function wound(world: World, type: 'hurt' | 'fall', events: GameEvent[]) {
    const p = world.player;
    p.rollBuffer = p.pending = p.charge = p.strike = 0;
    p.lives--;
    p.eating = 0;
    p.hurt = FEEL.hurtTime;
    p.shield = FEEL.shield;
    events.push({ type, x: p.x, y: p.y });
    if (p.lives > 0) return;
    world.faints++;
    if (fighting(world.foe)) calmArena(world);
    Object.assign(p, world.checkpoint, { vx: 0, vy: 0, roll: 0, lives: RULES[world.mode].lives, safe: { ...world.checkpoint } });
    events.push({ type: 'faint', x: p.x, y: p.y });
}

/** Défaite contre un gardien : il se rendort, et Pip repart devant le torii avec une pousse à cueillir. Il garde ses blessures : insister finit par payer. */
function calmArena(world: World) {
    const { gate, arena } = world.level;
    const { hp } = world.foe;
    world.foe = createFoe(world.level.boss, arena.foe);
    world.marks = [];
    world.foe.hp = hp;
    world.checkpoint = { x: gate.x - 180, y: GROUND };
    world.shoots = world.shoots.filter(({ x }) => x < arena.from);
    for (const shoot of world.shoots) if (shoot.x > gate.x - 120) shoot.taken = false;
}

/** Ce que le papillon montre : la tache ou la perle la plus proche qui reste, le torii, puis le gardien. */
export function nextGoal(world: World) {
    const p = world.player;
    if (p.x > world.level.arena.from) return { x: world.foe.x, y: world.foe.y - 150 };
    const pearls = world.level.pearls.filter((_, i) => !world.pearls[i]);
    const blots = world.blots.filter(b => b.hp > 0).map(b => ({ x: b.x, y: b.y - 90 }));
    // Une perle oubliée loin derrière ne doit pas faire rebrousser chemin.
    const near = [...pearls, ...blots].filter(goal => goal.x > p.x - 260)
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    return near ?? blots[0] ?? { x: world.level.gate.x, y: GROUND - 150 };
}
