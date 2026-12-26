import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, STEP, FEEL, LIVES, IDLE_INPUT, nextGoal } from '../features/night/game/simulation.ts';
import { GROUND, FOREST } from '../features/night/game/level.ts';
import { TIGER, angry } from '../features/night/game/tiger.ts';

/** Joue `seconds` avec une touche tenue ; `tap` n'est envoyé qu'au premier pas. */
function play(world, seconds, held = {}, tap = {}) {
    const events = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) events.push(...step(world, { ...IDLE_INPUT, ...held, ...(i === 0 ? tap : {}) }));
    return events;
}
const alone = () => {
    const world = createWorld();
    world.blots.forEach(blot => { blot.hp = 0; });
    return world;
};
const at = (world, x, y = GROUND) => Object.assign(world.player, { x, y, vx: 0, vy: 0, grounded: y === GROUND });
const peak = (world, seconds, held, tap) => {
    let top = world.player.y;
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
        step(world, { ...IDLE_INPUT, ...held, ...(i === 0 ? tap : {}) });
        top = Math.min(top, world.player.y);
    }
    return GROUND - top;
};

test('tenir le saut monte plus haut que l’effleurer, assez pour atteindre les bambous', () => {
    const high = peak(alone(), 0.8, { jumpHeld: true }, { jump: true });
    const low = peak(alone(), 0.8, {}, { jump: true });
    assert.ok(high > 125 && high < 150, `saut tenu : ${high}`);
    assert.ok(low < high / 2, `saut court : ${low}`);
});

test('Pip saute encore juste après le rebord, plus après la tolérance', () => {
    for (const [late, expected] of [[FEEL.coyote / 2, true], [FEEL.coyote * 2, false]]) {
        const world = alone();
        at(world, 1180 + 18);
        world.crane.x = world.level.crane.to;
        world.player.vx = FEEL.run;
        while (world.player.grounded) step(world, { ...IDLE_INPUT, x: 1 });
        play(world, late, { x: 1 });
        const events = play(world, STEP, { x: 1, jumpHeld: true }, { jump: true });
        assert.equal(events.some(e => e.type === 'jump'), expected);
    }
});

test('un saut demandé juste avant de toucher le sol part à l’atterrissage', () => {
    const world = alone();
    at(world, 300, GROUND - 12);
    const events = play(world, 0.3, { jumpHeld: true }, { jump: true });
    assert.deepEqual(events.slice(0, 2).map(e => e.type), ['land', 'jump']);
});

test('une seule roulade en l’air, rendue à l’atterrissage', () => {
    const world = alone();
    at(world, 200, GROUND - 400);
    assert.equal(play(world, FEEL.rollTime + FEEL.rollRest + 0.02, {}, { roll: true }).filter(e => e.type === 'roll').length, 1);
    world.player.y = GROUND - 400;
    assert.equal(play(world, 0.05, {}, { roll: true }).some(e => e.type === 'roll'), false);
    play(world, 1.5);
    assert.equal(play(world, 0.05, {}, { roll: true }).some(e => e.type === 'roll'), true);
});

test('trois coups effacent une tache, un coup ne compte qu’une fois', () => {
    const world = createWorld();
    const blot = world.blots[0];
    at(world, blot.x - 60);
    play(world, FEEL.strikeRest + 0.1, {}, { strike: true });
    assert.equal(blot.hp, 2);
    for (let i = 0; i < 2; i++) {
        at(world, blot.x - 60);
        world.player.shield = 1;
        play(world, FEEL.strikeRest + 0.1, {}, { strike: true });
    }
    assert.equal(blot.hp, 0);
});

test('le coup vers le bas fait rebondir Pip sans le blesser', () => {
    const world = createWorld();
    at(world, world.blots[0].x, GROUND - 75);
    world.player.vy = 200;
    play(world, 0.1, { y: 1 }, { strike: true });
    assert.ok(world.player.vy < -400);
    assert.equal(world.player.lives, LIVES);
});

test('la tache prévient avant de charger ; la roulade la traverse', () => {
    const world = createWorld();
    const blot = world.blots[0];
    at(world, blot.x - 200);
    play(world, 0.35);
    assert.equal(blot.mood, 'windup');
    play(world, 0.4);
    assert.equal(blot.mood, 'windup');
    play(world, 0.2);
    assert.equal(blot.mood, 'lunge');
    at(world, blot.x - 40);
    world.player.facing = 1;
    play(world, FEEL.rollTime - 0.02, {}, { roll: true });
    assert.equal(world.player.lives, LIVES);
});

test('un choc coûte une vie, puis protège un instant', () => {
    const world = createWorld();
    at(world, world.blots[0].x);
    play(world, 0.5);
    assert.equal(world.player.lives, LIVES - 1);
});

test('la chute ramène au bord ; sans vie, Pip repart du dernier repos en gardant ses acquis', () => {
    const world = alone();
    world.pearls[0] = true;
    world.crane.x = world.level.crane.to;
    world.checkpoint = { x: FOREST.batman.x, y: GROUND };
    for (let life = LIVES - 1; life > 0; life--) {
        at(world, 1330, FOREST.abyss + 5);
        step(world, IDLE_INPUT);
        assert.equal(world.player.lives, life);
        assert.equal(world.player.y, GROUND);
    }
    at(world, 1330, FOREST.abyss + 5);
    step(world, IDLE_INPUT);
    assert.equal(world.player.lives, LIVES);
    assert.equal(world.player.x, FOREST.batman.x);
    assert.equal(world.pearls[0], true);
});

test('la grue porte Pip par-dessus le ravin, puis revient le chercher', () => {
    const world = alone();
    at(world, world.crane.x, FOREST.crane.y);
    play(world, 3.4);
    assert.ok(Math.abs(world.player.x - FOREST.crane.to) < 1);
    at(world, 1000);
    play(world, 3);
    assert.equal(world.crane.x, FOREST.crane.from);
});

test('le torii reste scellé tant qu’une tache vit', () => {
    const world = createWorld();
    world.blots.forEach((blot, i) => { blot.hp = i === 0 ? 1 : 0; });
    at(world, FOREST.gate.x - 60);
    play(world, 1, { x: 1 });
    assert.ok(world.player.x < FOREST.gate.x);
    at(world, world.blots[0].x - 60);
    assert.ok(play(world, 0.1, {}, { strike: true }).some(e => e.type === 'open'));
    at(world, FOREST.gate.x - 60);
    play(world, 0.5, { x: 1 });
    assert.ok(world.player.x > FOREST.gate.x);
});

test('le papillon mène aux taches et aux perles, puis au torii', () => {
    const world = alone();
    assert.deepEqual(nextGoal(world), FOREST.pearls[0]);
    world.pearls.fill(true);
    assert.equal(nextGoal(world).x, FOREST.gate.x);
});

const hungry = () => {
    const world = alone();
    Object.assign(world.player, { lives: 1, snacks: 1 });
    return world;
};

test('manger un bambou rend une vie, à la dernière bouchée seulement', () => {
    const world = hungry();
    play(world, FEEL.eatTime - 0.1, {}, { eat: true });
    assert.deepEqual([world.player.lives, world.player.snacks], [1, 1]);
    play(world, 0.15);
    assert.deepEqual([world.player.lives, world.player.snacks], [2, 0]);
});

test('bouger ou prendre un coup interrompt le repas sans perdre le bambou', () => {
    const world = hungry();
    play(world, 0.5, {}, { eat: true });
    play(world, 1, { x: 1 });
    assert.deepEqual([world.player.lives, world.player.snacks, world.player.eating], [1, 1, 0]);
    const bitten = createWorld();
    Object.assign(bitten.player, { lives: 2, snacks: 1, x: bitten.blots[0].x - 110 });
    play(bitten, 1, {}, { eat: true });
    assert.deepEqual([bitten.player.lives, bitten.player.snacks], [1, 1]);
});

test('Pip ne mange pas s’il va bien ; une tache effacée laisse une pousse', () => {
    const world = alone();
    world.player.snacks = 1;
    play(world, 1.5, {}, { eat: true });
    assert.equal(world.player.snacks, 1);
    const fight = createWorld();
    fight.blots[0].hp = 1;
    at(fight, fight.blots[0].x - 60);
    play(fight, 0.1, {}, { strike: true });
    play(fight, 0.5, { x: 1 });
    assert.equal(fight.player.snacks, 1);
});

test('Pip grimpe au bambou, s’arrête en haut et s’élance vers la passerelle', () => {
    const world = alone();
    const pole = FOREST.poles[0];
    at(world, pole.x - 10);
    play(world, 0.3);
    assert.equal(world.player.climbing, false);
    play(world, 2, { y: -1 });
    assert.equal(world.player.climbing, true);
    assert.equal(world.player.y, pole.top + 1);
    play(world, 0.5);
    assert.equal(world.player.climbing, true);
    play(world, 0.3, { x: -1, jumpHeld: true }, { jump: true });
    assert.equal(world.player.climbing, false);
    play(world, 0.8);
    assert.equal(world.player.y, 262);
});

/** Pip dans l'arène, face au tigre éveillé, dans l'humeur demandée. */
const duel = (mood, foe = 3500, x = 3300) => {
    const world = alone();
    world.open = true;
    Object.assign(world.tiger, { mood, x: foe, time: 0 });
    at(world, x);
    return world;
};
const moods = (world, seconds) => {
    const seen = [];
    for (let i = 0; i < seconds / STEP; i++) {
        step(world, { ...IDLE_INPUT });
        world.player.lives = LIVES;
        if (seen.at(-1) !== world.tiger.mood) seen.push(world.tiger.mood);
    }
    return seen;
};

test('le tigre dort jusqu’à l’entrée de Pip, puis le torii se referme', () => {
    const world = alone();
    world.open = true;
    at(world, FOREST.gate.x);
    play(world, 1);
    assert.equal(world.tiger.mood, 'asleep');
    assert.ok(play(world, 1, { x: 1 }).some(e => e.type === 'wake'));
    play(world, 1.5, { x: -1 });
    assert.ok(world.player.x > FOREST.arena.from);
});

test('chaque attaque du tigre est annoncée et suivie d’un répit', () => {
    const seen = moods(duel('prowl'), 14);
    for (const [omen, attack, opening] of [['crouch', 'leap', 'land'], ['brace', 'charge', 'skid'], ['inhale', 'roar', 'land']]) {
        const i = seen.indexOf(attack);
        assert.ok(i > 0, `${attack} : ${seen}`);
        assert.deepEqual([seen[i - 1], seen[i + 1]], [omen, opening]);
    }
});

test('rester sur place sous le bond blesse, s’écarter ou rouler à travers la charge non', () => {
    const hit = duel('crouch');
    play(hit, 1.6);
    assert.equal(hit.player.lives, LIVES - 1);
    const away = duel('crouch');
    play(away, TIGER.windup + 0.05);
    play(away, 0.8, { x: -1 });
    assert.equal(away.player.lives, LIVES);
    const through = duel('charge', 3500, 3280);
    play(through, 0.12, { x: 1 });
    play(through, 0.5, { x: 1 }, { roll: true });
    assert.equal(through.player.lives, LIVES);
    assert.ok(through.player.x > through.tiger.x);
});

test('l’onde du rugissement se saute', () => {
    for (const [jump, lives] of [[false, LIVES - 1], [true, LIVES]]) {
        const world = duel('asleep', 3800, 3100);
        world.waves.push({ x: 3230, dir: -1 });
        play(world, 0.08);
        play(world, 0.6, { jumpHeld: jump }, { jump });
        assert.equal(world.player.lives, lives);
    }
});

test('au repos, le tigre se laisse frapper sans blesser ; endormi, il ne craint rien', () => {
    const world = duel('land', 3400, 3330);
    play(world, 0.1, {}, { strike: true });
    assert.equal(world.tiger.hp, TIGER.hp - 1);
    play(world, 0.5, { x: 1 });
    assert.equal(world.player.lives, LIVES);
    const asleep = duel('asleep', 3130, 3080);
    play(asleep, 0.1, {}, { strike: true });
    assert.equal(asleep.tiger.hp, TIGER.hp);
});

test('à mi-vie, le tigre s’emporte et laisse un bambou ; vaincu, il s’apaise', () => {
    const world = duel('land', 3400, 3330);
    world.tiger.hp = TIGER.hp / 2 + 1;
    const shoots = world.shoots.length;
    assert.ok(play(world, 0.1, {}, { strike: true }).some(e => e.type === 'rage'));
    assert.ok(angry(world.tiger));
    assert.equal(world.shoots.length, shoots + 1);
    const last = duel('land', 3400, 3330);
    last.tiger.hp = 1;
    assert.ok(play(last, 0.1, {}, { strike: true }).some(e => e.type === 'beaten'));
    assert.equal(last.won, false);
    assert.ok(play(last, TIGER.beaten + 0.2).some(e => e.type === 'won'));
});

test('perdre contre le tigre ramène devant le torii ouvert, le combat à refaire', () => {
    const world = duel('crouch');
    world.tiger.hp = 4;
    world.player.lives = 1;
    assert.ok(play(world, 1.6).some(e => e.type === 'faint'));
    assert.deepEqual([world.tiger.mood, world.tiger.hp, world.open], ['asleep', TIGER.hp, true]);
    assert.ok(world.player.x < FOREST.gate.x && world.player.x > FOREST.batman.x);
    assert.equal(world.player.lives, LIVES);
});
