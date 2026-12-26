import { test } from 'node:test';
import assert from 'node:assert/strict';
import { changeMode, createWorld, step, STEP, FEEL, IDLE_INPUT, nextGoal, TRICK, GUST } from '../features/night/game/simulation.ts';

const { lives: LIVES } = RULES.normal;
import { GROUND, FOREST, CLEARING, SUMMIT, HIDEOUT, LEVELS } from '../features/night/game/level.ts';
import { MODES, parseMode, RULES } from '../features/night/game/mode.ts';
import { BATMAN } from '../features/night/game/cat.ts';
import { ALL_PEARLS, EMPTY, nextChapter, parseProgress, pearlCount, secretOpen, withPearl } from '../features/night/progress.ts';
import { neighbour } from '../components/game-menu/navigation.ts';
import { controller } from '../features/night/game/controller.ts';
import { DRAGON } from '../features/night/game/dragon.ts';
import { SUMI } from '../features/night/game/trickster.ts';
import { TIGER } from '../features/night/game/tiger.ts';
import { angry } from '../features/night/game/foe.ts';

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
    Object.assign(world.foe, { mood, x: foe, time: 0 });
    at(world, x);
    return world;
};
const moods = (world, seconds) => {
    const seen = [];
    for (let i = 0; i < seconds / STEP; i++) {
        step(world, { ...IDLE_INPUT });
        world.player.lives = LIVES;
        if (seen.at(-1) !== world.foe.mood) seen.push(world.foe.mood);
    }
    return seen;
};

test('le tigre dort jusqu’à l’entrée de Pip, puis le torii se referme', () => {
    const world = alone();
    world.open = true;
    at(world, FOREST.gate.x);
    play(world, 1);
    assert.equal(world.foe.mood, 'asleep');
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
    assert.ok(through.player.x > through.foe.x);
});

test('l’onde du rugissement se saute', () => {
    for (const [jump, lives] of [[false, LIVES - 1], [true, LIVES]]) {
        const world = duel('asleep', 3800, 3100);
        world.foe.waves.push({ x: 3230, dir: -1 });
        play(world, 0.08);
        play(world, 0.6, { jumpHeld: jump }, { jump });
        assert.equal(world.player.lives, lives);
    }
});

test('au repos, le tigre se laisse frapper sans blesser ; endormi, il ne craint rien', () => {
    const world = duel('land', 3400, 3330);
    play(world, 0.1, {}, { strike: true });
    assert.equal(world.foe.hp, TIGER.hp - 1);
    play(world, 0.5, { x: 1 });
    assert.equal(world.player.lives, LIVES);
    const asleep = duel('asleep', 3130, 3080);
    play(asleep, 0.1, {}, { strike: true });
    assert.equal(asleep.foe.hp, TIGER.hp);
});

test('à mi-vie, le tigre s’emporte et laisse un bambou ; vaincu, il s’apaise', () => {
    const world = duel('land', 3400, 3330);
    world.foe.hp = TIGER.hp / 2 + 1;
    const shoots = world.shoots.length;
    assert.ok(play(world, 0.1, {}, { strike: true }).some(e => e.type === 'rage'));
    assert.ok(angry(world.foe));
    assert.equal(world.shoots.length, shoots + 1);
    const last = duel('land', 3400, 3330);
    last.foe.hp = 1;
    assert.ok(play(last, 0.1, {}, { strike: true }).some(e => e.type === 'beaten'));
    assert.equal(last.won, false);
    assert.ok(play(last, TIGER.beaten + 0.2).some(e => e.type === 'won'));
});

test('perdre contre un gardien ramène devant le torii ouvert, et ses blessures restent', () => {
    const world = duel('crouch');
    world.foe.hp = 4;
    world.player.lives = 1;
    assert.ok(play(world, 1.6).some(e => e.type === 'faint'));
    assert.deepEqual([world.foe.mood, world.foe.hp, world.open], ['asleep', 4, true]);
    assert.ok(world.player.x < FOREST.gate.x && world.player.x > FOREST.batman.x);
    assert.equal(world.player.lives, LIVES);
});

test('chaque chapitre est cohérent : gardien, appuis sous les ennemis et arène derrière le torii', () => {
    for (const level of LEVELS) {
        const grounded = x => level.solids.some(s => !s.oneWay && s.y === GROUND && x > s.x && x < s.x + s.w);
        assert.equal(createWorld(level).foe.kind, level.boss);
        for (const { from, to } of level.blots) assert.ok(grounded(from) && grounded(to));
        for (const x of [level.start.x, level.host.x, level.batman.x, level.gate.x, level.arena.from, level.arena.to, ...level.shoots]) assert.ok(grounded(x), `${level.boss} ${x}`);
        assert.ok(level.gate.x < level.arena.from && level.arena.to < level.lair.x && level.lair.x < level.width);
        assert.equal(level.pearls.length, 3);
    }
});

test('une fausse passerelle porte Pip un instant, disparaît, puis revient', () => {
    const world = createWorld(CLEARING);
    const rank = CLEARING.solids.findIndex(s => s.trick), trick = CLEARING.solids[rank];
    at(world, trick.x + trick.w / 2, trick.y);
    play(world, TRICK.hold - 0.1);
    assert.equal(world.player.y, trick.y);
    assert.ok(play(world, 0.3).some(e => e.type === 'poof'));
    assert.ok(world.player.y > trick.y);
    play(world, TRICK.gone);
    assert.equal(world.tricks[rank], 0);
});

/** Pip dans l'arène de Sumi, dans l'humeur demandée. */
const prank = (mood, foe = 3700, x = 3500) => {
    const world = createWorld(CLEARING);
    world.blots.forEach(blot => { blot.hp = 0; });
    world.open = true;
    Object.assign(world.foe, { mood, x: foe, time: 0 });
    at(world, x);
    return world;
};

test('chaque farce de Sumi finit par une ouverture', () => {
    const world = prank('stroll'), seen = [];
    for (let i = 0; i < 26 / STEP; i++) {
        step(world, { ...IDLE_INPUT });
        world.player.lives = LIVES;
        if (seen.at(-1) !== world.foe.mood) seen.push(world.foe.mood);
    }
    for (const chain of [['pick', 'throw', 'laugh'], ['hide', 'hop', 'dizzy'], ['spell', 'doubles', 'laugh']]) assert.ok(seen.join().includes(chain.join()), `${chain} dans ${seen}`);
});

test('le chapeau pare les coups, le rire non', () => {
    const hat = prank('hide', 3560, 3500);
    assert.ok(play(hat, 0.1, {}, { strike: true }).some(e => e.type === 'clink'));
    assert.equal(hat.foe.hp, SUMI.hp);
    const open = prank('laugh', 3560, 3500);
    play(open, 0.1, {}, { strike: true });
    assert.equal(open.foe.hp, SUMI.hp - 1);
});

test('une feuille blesse, mais le pinceau la fauche en vol', () => {
    for (const [strike, lives] of [[false, LIVES - 1], [true, LIVES]]) {
        const world = prank('laugh', 4000, 3500);
        world.foe.leaves.push({ x: 3590, y: GROUND - 40, vx: -SUMI.leafSpeed, vy: 0 });
        play(world, 0.5, {}, { strike });
        assert.equal(world.player.lives, lives);
    }
});

test('frapper un double l’évapore sans toucher Sumi ; trouver le vrai l’étourdit', () => {
    const world = prank('spell');
    while (world.foe.mood !== 'doubles') step(world, { ...IDLE_INPUT });
    assert.equal(world.foe.doubles.filter(d => d.real).length, 1);
    const fake = world.foe.doubles.find(d => !d.real), real = world.foe.doubles.find(d => d.real);
    at(world, fake.x - 60);
    world.player.facing = 1;
    play(world, 0.1, {}, { strike: true });
    assert.deepEqual([fake.gone, world.foe.hp, world.foe.mood], [true, SUMI.hp, 'doubles']);
    play(world, FEEL.strikeRest);
    at(world, real.x - 60);
    world.player.facing = 1;
    play(world, 0.1, {}, { strike: true });
    assert.deepEqual([world.foe.hp, world.foe.mood], [SUMI.hp - 1, 'dizzy']);
});

test('Sumi touché s’éclipse à l’autre bout de l’arène : on ne le coince pas dans un angle', () => {
    const world = prank('pick', 4100, 4040);
    play(world, 0.1, {}, { strike: true });
    assert.equal(world.foe.hp, SUMI.hp - 1);
    assert.ok(Math.abs(world.foe.x - world.player.x) > 400);
    const laughing = prank('laugh', 3560, 3500);
    let hits = 0;
    for (let i = 0; i < SUMI.patience; i++) {
        at(laughing, 3500);
        hits += play(laughing, FEEL.strikeRest + 0.02 + FEEL.freeze, {}, { strike: true }).filter(e => e.type === 'claw').length;
    }
    assert.equal(hits, SUMI.patience);
    assert.equal(laughing.foe.mood, 'stroll');
});

/** Pip dans l'arène du dragon, dans l'humeur demandée. */
const storm = (mood, foe = {}, x = 3600) => {
    const world = createWorld(SUMMIT);
    world.blots.forEach(blot => { blot.hp = 0; });
    world.open = true;
    Object.assign(world.foe, { mood, x: 3790, y: 285, time: 0, ...foe });
    at(world, x);
    return world;
};

test('le vent pousse Pip en l’air pendant une rafale, jamais au sol ni pendant l’accalmie', () => {
    const drift = (time, y) => {
        const world = createWorld(SUMMIT);
        world.time = time;
        at(world, 1000, y);
        const { x } = world.player;
        play(world, 0.2);
        return world.player.x - x;
    };
    assert.ok(drift(0, 300) > 10);
    assert.equal(drift(GUST.blow + 0.1, 300), 0);
    const grounded = createWorld(SUMMIT);
    at(grounded, 910, 530);
    play(grounded, 0.05);
    const { x } = grounded.player;
    play(grounded, 0.5);
    assert.equal(grounded.player.x, x);
});

test('le dragon plonge, rase le sol et fait pleuvoir, puis redescend à portée', () => {
    const world = storm('glide'), seen = [];
    let lowest = Infinity;
    for (let i = 0; i < 22 / STEP; i++) {
        step(world, { ...IDLE_INPUT });
        world.player.lives = LIVES;
        const { foe } = world;
        if (seen.at(-1) !== foe.mood) seen.push(foe.mood);
        if (foe.mood === 'pant' && foe.time > 0.9) lowest = Math.min(lowest, GROUND - foe.y);
    }
    for (const chain of [['loom', 'dive', 'stuck'], ['aim', 'swoop', 'glide'], ['gather', 'rain', 'pant']]) assert.ok(seen.join().includes(chain.join()), `${chain} dans ${seen}`);
    assert.ok(lowest < 80, `tête à ${lowest} du sol`);
});

test('le plongeon et la goutte d’encre s’évitent en s’écartant', () => {
    for (const [move, lives] of [[0, LIVES - 1], [-1, LIVES]]) {
        const dive = storm('loom', { x: 3600, time: DRAGON.windup + 0.25 });
        play(dive, 0.9, { x: move });
        assert.equal(dive.player.lives, lives);
        const rain = storm('pant', { drops: [{ x: 3600, y: 150, wait: DRAGON.mark }] });
        play(rain, 1.2, { x: move });
        assert.equal(rain.player.lives, lives);
    }
});

test('au repos le dragon encaisse quelques coups, puis reprend son vol', () => {
    const world = storm('stuck', { x: 3670, y: GROUND - 28 });
    let hits = 0;
    for (let i = 0; i < DRAGON.patience; i++) {
        at(world, 3600);
        hits += play(world, FEEL.strikeRest + FEEL.freeze + 0.02, {}, { strike: true }).filter(e => e.type === 'claw').length;
    }
    assert.ok(hits >= 3, `${hits} coups`);
    play(world, DRAGON.stuck);
    assert.notEqual(world.foe.mood, 'stuck');
});

test('les neuf perles, et elles seules, ouvrent le chapitre secret', () => {
    let progress = EMPTY;
    for (const chapter of ['tiger', 'sumi', 'dragon']) for (const rank of [0, 1, 2]) {
        assert.equal(secretOpen(progress), false);
        progress = withPearl(withPearl(progress, chapter, rank), chapter, rank);
    }
    assert.equal(pearlCount(progress), ALL_PEARLS);
    assert.ok(secretOpen(progress));
    assert.equal(withPearl(EMPTY, 'batman', 0), EMPTY);
    assert.deepEqual(parseProgress(JSON.stringify(progress)), progress);
    for (const raw of [null, '', '{', '7', '[]', '{"tiger":[9,-1,"0",null],"sumi":4}']) assert.equal(pearlCount(parseProgress(raw)), 0, String(raw));
    assert.equal(pearlCount(parseProgress('{"tiger":[1,1,1,1]}')), 1);
});

/** Pip dans l'arène de Batman, dans l'humeur demandée. */
const lair = (mood, foe = {}, x = 3100) => {
    const world = createWorld(HIDEOUT);
    world.blots.forEach(blot => { blot.hp = 0; });
    world.open = true;
    Object.assign(world.foe, { mood, x: 3400, time: 0, ...foe });
    at(world, x);
    return world;
};

test('chaque tour de Batman finit par une faiblesse de chat', () => {
    const world = lair('stalk'), seen = [];
    for (let i = 0; i < 24 / STEP; i++) {
        step(world, { ...IDLE_INPUT });
        world.player.lives = LIVES;
        if (seen.at(-1) !== world.foe.mood) seen.push(world.foe.mood);
    }
    for (const chain of [['duck', 'slide', 'bump'], ['type', 'lob', 'snack'], ['wink', 'shade', 'burst', 'yawn']]) assert.ok(seen.join().includes(chain.join()), `${chain} dans ${seen}`);
});

test('le carton pare les coups et se franchit d’une roulade ; l’ombre s’esquive en s’écartant', () => {
    const box = lair('duck', { x: 3160 });
    assert.ok(play(box, 0.1, {}, { strike: true }).some(e => e.type === 'clink'));
    assert.equal(box.foe.hp, BATMAN.hp);
    const slide = lair('slide', { x: 3330 });
    play(slide, 0.08, { x: 1 });
    play(slide, 0.5, { x: 1 }, { roll: true });
    assert.equal(slide.player.lives, LIVES);
    for (const [move, lives] of [[0, LIVES - 1], [-1, LIVES]]) {
        const shade = lair('shade', { x: 3100, time: BATMAN.shade });
        play(shade, 1, { x: move });
        assert.equal(shade.player.lives, lives);
    }
});

test('frappé hors de ses faiblesses, Batman s’éclipse ; vaincu, il rend la perle', () => {
    const world = lair('stalk', { x: 3160 });
    play(world, 0.1, {}, { strike: true });
    assert.equal(world.foe.hp, BATMAN.hp - 1);
    assert.ok(Math.abs(world.foe.x - world.player.x) > 300);
    const last = lair('yawn', { x: 3160, hp: 1 });
    assert.ok(play(last, 0.1, {}, { strike: true }).some(e => e.type === 'beaten'));
    assert.ok(play(last, BATMAN.beaten + 0.2).some(e => e.type === 'won'));
});

test('Sumi rit assez longtemps pour être rejoint d’un bout à l’autre de l’arène', () => {
    const world = createWorld(CLEARING), { from, to } = CLEARING.arena;
    world.blots.forEach(blot => { blot.hp = 0; });
    world.open = true;
    at(world, from + 60);
    Object.assign(world.foe, { mood: 'laugh', x: to - 150, time: 0 });
    // Un temps de réaction, puis la course.
    play(world, 0.3);
    play(world, SUMI.laugh - 0.4, { x: 1 });
    assert.equal(world.foe.mood, 'laugh');
    assert.ok(Math.abs(world.foe.x - world.player.x) < 110, `encore ${world.foe.x - world.player.x}`);
});

test('la difficulté règle les souffles et le rythme du gardien, jamais sa guérison', () => {
    const laughing = mode => {
        const world = createWorld(CLEARING, mode);
        world.open = true;
        at(world, CLEARING.arena.from + 200);
        Object.assign(world.foe, { mood: 'laugh', x: CLEARING.arena.to - 150, time: 0, hp: 4 });
        return world;
    };
    const rhythm = MODES.map(mode => {
        const world = laughing(mode);
        play(world, 1);
        return world.foe.time;
    });
    assert.ok(rhythm[0] < rhythm[1] && rhythm[1] < rhythm[2], String(rhythm));
    for (const mode of MODES) {
        const world = laughing(mode);
        assert.equal(world.player.lives, RULES[mode].lives);
        world.player.lives = 1;
        world.foe.leaves = [{ x: world.player.x, y: world.player.y - 30, vx: 0, vy: 0 }];
        assert.ok(play(world, 0.1).some(e => e.type === 'faint'));
        assert.equal(world.foe.hp, 4);
        assert.equal(world.player.lives, RULES[mode].lives);
    }
});

test('changer de difficulté en pause garde la partie et n’évanouit jamais Pip', () => {
    const world = createWorld(CLEARING, 'easy');
    world.player.lives = 4;
    changeMode(world, 'normal');
    assert.equal(world.player.lives, 2);
    changeMode(world, 'easy');
    assert.equal(world.player.lives, 4);
    world.player.lives = 1;
    changeMode(world, 'hard');
    assert.equal(world.player.lives, 1);
    for (const raw of [null, '', 'expert']) assert.equal(parseMode(raw), 'normal');
    assert.equal(parseMode('easy'), 'easy');
});

test('un coup anticipé conserve la direction même si le joueur relâche la touche', () => {
    const world = alone();
    play(world, FEEL.strikeRest - 0.07, {}, { strike: true });
    play(world, STEP, { y: -1 }, { strike: true });
    const strikes = play(world, 0.5).filter(e => e.type === 'strike');
    assert.equal(strikes.length, 1);
    assert.equal(world.player.aim, 'up');
});

test('deux touches préparent un trait doré qui porte plus loin et frappe deux fois plus fort', () => {
    const world = duel('land', 3400);
    for (let i = 0; i < 2; i++) {
        at(world, 3300);
        play(world, FEEL.strikeRest + FEEL.freeze + 0.01, {}, { strike: true });
    }
    at(world, 3200);
    play(world, STEP, {}, { strike: true });
    assert.equal(world.foe.hp, TIGER.hp - 4);
    assert.equal(world.player.charge, 0);
});

test('seule une roulade au dernier instant arme la riposte', () => {
    for (const [gap, expected] of [[120, 2], [320, 0]]) {
        const world = duel('charge', 3300 + gap);
        world.foe.facing = -1;
        play(world, 0.3, {}, { roll: true });
        assert.equal(world.player.charge, expected);
        assert.equal(world.player.lives, LIVES);
    }
});

test('un coup plongeant dissipe une onde du tigre et rend la roulade aérienne', () => {
    const world = duel('land', 3800);
    at(world, 3300, GROUND - 68);
    world.player.airRoll = false;
    world.foe.waves.push({ x: 3300, dir: -1 });
    play(world, STEP, { y: 1 }, { strike: true });
    assert.equal(world.foe.waves.length, 0);
    assert.equal(world.player.airRoll, true);
    assert.equal(world.player.vy, -FEEL.pogo);
    assert.equal(world.player.charge, 2);
});

test('la parade haute du dragon ne dissipe que la pluie déjà en vol', () => {
    const world = storm('glide');
    world.foe.drops = [0, 0.4].map(wait => ({ x: 3600, y: GROUND - 122, wait }));
    play(world, STEP, { y: -1 }, { strike: true });
    assert.equal(world.foe.drops.length, 1);
    assert.ok(world.foe.drops[0].wait > 0);
    assert.equal(world.player.charge, 2);
});

test('maintenir le pinceau enchaîne les coups et relâcher arrête la série', () => {
    const world = alone();
    const events = play(world, FEEL.strikeRest * 2.5, { strikeHeld: true });
    assert.equal(events.filter(e => e.type === 'strike').length, 3);
    assert.equal(play(world, 1).some(e => e.type === 'strike'), false);
});

test('un coup doré sur le dernier souffle du gardien termine le duel une seule fois', () => {
    const world = duel('land', 3400);
    world.foe.hp = 1;
    world.player.charge = 2;
    const events = play(world, 4, { strikeHeld: true });
    assert.equal(world.foe.hp, 0);
    assert.equal(events.filter(e => e.type === 'won').length, 1);
});

import { ROUTES, expedition, nearbyPassage, passage, parseJournal, sample } from '../features/night/game/journey.ts';

test('les trois portails mènent à un détour praticable puis ramènent dans la bonne région', () => {
    assert.equal(ROUTES.length, 7);
    for (let i=0; i<3; i++) {
        const world = expedition(i, 'normal', 'story', []);
        const gate = passage(i, world, 'story');
        const detour = expedition(gate.to, 'normal', 'story', []);
        assert.equal(passage(gate.to, detour, 'story').to, i);
        assert.equal(passage(i, world, 'rush'), null);
        for (const blot of detour.blots) assert.ok(detour.level.solids.some(
            s => s.y === GROUND && s.x < blot.from && s.x + s.w > blot.to));
    }
});

test('la plateforme peinte permet de sauter au-dessus du ravin puis disparaît', () => {
    const world = alone();
    at(world, 1360, GROUND - 95);
    play(world, 0.18, {}, { paint: true });
    assert.ok(world.player.grounded);
    assert.ok(world.art.bridge);
    assert.ok(play(world, 0.1, { jumpHeld: true }, { jump: true }).some(e => e.type === 'jump'));
    play(world, 2.5);
    assert.equal(world.art.bridge, null);
});

test('l’aile accorde exactement un saut supplémentaire avant l’atterrissage', () => {
    for (const wing of [true,false]) {
        const world = expedition(0,'normal','story',wing ? ['wing'] : []);
        play(world, 0.25, { jumpHeld: true }, { jump: true });
        const jump = () => play(world, 0.15, { jumpHeld: true }, { jump: true }).some(e => e.type === 'flutter');
        assert.equal(jump(), wing);
        assert.equal(jump(), false);
    }
});

test('un double saut demandé pendant l’arrêt sur image part dès la reprise, une seule fois', () => {
    const world = alone();
    at(world, 300, 400);
    play(world, 0.05);
    world.freeze = FEEL.freeze;
    const events = play(world, 0.2, { jumpHeld: true }, { jump: true });
    assert.equal(events.filter(e => e.type === 'flutter').length, 1);
    assert.equal(world.art.hops, 0);
});

test('le sceau coûte trois encres, frappe une fois et laisse le gardien en colère', () => {
    const world = duel('land',3450);
    world.foe.hp = TIGER.hp / 2 + 2;
    world.art.ink = 3;
    const events = play(world,0.3,{y:-1},{paint:true});
    assert.equal(world.foe.hp,TIGER.hp / 2 - 2);
    assert.equal(world.art.ink,0);
    assert.equal(events.filter(e=>e.type === 'rage').length,1);
});

test('un croissant peut effacer la dernière tache et dénouer le torii', () => {
    const world = createWorld();
    world.blots.forEach((b,i) => { b.hp = i === 0 ? 2 : 0; });
    world.art.ink = 1;
    at(world,world.blots[0].x-190);
    play(world,.45,{},{paint:true});
    assert.ok(world.open);
    assert.equal(world.blots[0].hp,0);
});

test('en ruée, chaque gardien attend derrière un torii ouvert', () => {
    for (let i=0;i<4;i++) {
        const world = expedition(i,'normal','rush',[]);
        assert.equal(world.blots.length,0);
        assert.ok(world.open);
        assert.ok(play(world,1.3,{x:1}).some(e=>e.type === 'wake'));
    }
});

test('une marque de colère prévient avant de frapper puis disparaît à la victoire', () => {
    const world = duel('land',3480);
    world.foe.hp = 2;
    world.omenTime = STEP;
    play(world,.1);
    assert.ok(world.marks.length > 0);
    assert.equal(world.player.lives,LIVES);
    world.foe.mood = 'beaten';
    play(world,.1);
    assert.equal(world.marks.length,0);
});

test('un record conserve une trace bornée et ignore les coordonnées invalides', () => {
    const ghost = [];
    sample(alone(),ghost);
    const key = '2-story-hard';
    const record = {seconds: 12, wounds: 0, ghost: [...ghost, [0,0,9],null]};
    const parsed = parseJournal(JSON.stringify({ [key]:record, invalid:record }));
    assert.deepEqual(Object.keys(parsed),[key]);
    assert.deepEqual(parsed[key].ghost, ghost);
    assert.deepEqual(parseJournal('{'),{});
});

import { frame } from '../features/night/game/panorama.ts';

test('le toit et la terrasse des deux pagodes restent cadrés ensemble sur tout le trajet', () => {
    for (const [route,center] of [[1,.19],[4,.83]]) {
        for (const [w,h] of [[390,844],[768,1024],[1280,800],[1440,900],[844,390]]) {
            for (const progress of [0,.5,1]) {
                const { x,y,dw,dh } = frame(route,w,h,1672,941,progress,false);
                assert.ok(x <= 0 && x+dw >= w-0.01);
                assert.ok(x+(center-.07)*dw > 0 && x+(center+.07)*dw < w, [route,w,progress].join(' '));
                assert.ok(y+.03*dh >= 0 && y+.59*dh < h);
                assert.ok(Math.abs(dw/dh-1672/941)<1e-6);
            }
        }
    }
});

test('les cerisiers ont des racines sur la rive et leur raccourci porte Pip', () => {
    for (const level of ROUTES) {
        const world = createWorld(level);
        const tree = world.tree;
        assert.ok(level.solids.some(s => s.y === GROUND && s.x < tree.x && tree.x < s.x+s.w));
        world.blots = [];
        at(world, tree.x);
        world.art.ink = 1;
        const events = play(world, STEP, { y:1 }, { paint:true });
        assert.ok(tree.bloomed);
        assert.equal(events.filter(e => e.type === 'bloom').length,1);
        assert.equal(world.art.ink,0);
        for (const step of tree.steps) {
            assert.ok(!level.solids.some(s => s.oneWay && s.x < step.x+step.w &&
                s.x+s.w > step.x && Math.abs(s.y-step.y) < 40));
        }
        const s = tree.steps[0];
        at(world, s.x+20, s.y-10);
        play(world, .15);
        assert.equal(world.player.y, s.y);
        assert.ok(world.player.grounded);
    }
});

test('un croissant à distance ne rend pas sa propre encre', () => {
    const world = duel('land',3510);
    world.art.ink = 1;
    play(world,.4,{}, {paint:true});
    assert.equal(world.art.ink,0);
    assert.equal(world.foe.hp,TIGER.hp-2);
    assert.equal(world.art.hits,0);
});

import { STORY } from '../features/night/story.ts';
import { PAGES } from '../features/night/progress.ts';
import { flight, species } from '../features/night/game/bestiary.ts';

test('chaque région a son dialogue, son épilogue et trois souvenirs dans chaque langue', () => {
    for (const scenes of Object.values(STORY)) {
        assert.equal(scenes.length, ROUTES.length);
        for (const key of ['host','reply','rest','wake','again','rage','beaten','faint','won','text','guide']) {
            assert.equal(new Set(scenes.map(s => s[key])).size, ROUTES.length);
        }
        assert.equal(new Set(scenes.flatMap(s => s.echoes)).size, ROUTES.length*3);
        for (const scene of scenes) {
            assert.notEqual(scene.again, scene.wake);
            assert.ok(scene.text.includes('\n'));
            for (const line of [scene.wake, scene.again, scene.rage, scene.beaten, scene.faint]) {
                assert.ok(line.length <= 52, line);
            }
        }
        assert.match(scenes[3].wake, /Java/);
        assert.match(scenes[3].text, /C#/);
    }
});

test('les pages annexes survivent à la sauvegarde et ne déverrouillent jamais le carton', () => {
    let found = parseProgress('{"tiger":[1],"lake":[9,-2]}');
    assert.deepEqual(found.lake, []);
    for (const page of PAGES.slice(3)) {
        for (let rank=0; rank<3; rank++) found = withPearl(found,page,rank);
    }
    assert.equal(pearlCount(found),1);
    assert.equal(secretOpen(found),false);
    assert.deepEqual(parseProgress(JSON.stringify(found)),found);
});

test('les présages suivent les trajectoires des six familles et restent sur leur rive', () => {
    const seen = new Set();
    for (const level of ROUTES) {
        const world = createWorld(level);
        for (const b of world.blots) {
            seen.add(b.kind);
            const { duration } = species[b.kind];
            Object.assign(b,{mood:'lunge', time:0, vx:0});
            b.origin = b.x;
            world.player.shield = 20;
            for (let i=0;i<Math.ceil(duration/STEP);i++) {
                step(world,IDLE_INPUT);
                const pos = flight(b,Math.min(1,(i+1)*STEP/duration));
                assert.ok(Math.abs(pos.x-b.x)<.001 && Math.abs(pos.y-b.y)<.001);
                assert.ok(level.solids.some(s => s.y === GROUND && s.x < b.x && b.x < s.x+s.w));
            }
            assert.ok(Math.abs(b.y-GROUND)<.001);
            if (b.kind === 'mouse') assert.ok(Math.abs(b.x-b.origin)<.001);
        }
    }
    assert.equal(seen.size,6);
});

test('un contre au départ du coup charge l’or, une frappe tardive reste normale', () => {
    for (const early of [false,true]) {
        const w = createWorld();
        const b = w.blots[0];
        at(w,b.x-80);
        b.mood = 'lunge';
        if (!early) w.player.strike = .04;
        const events = step(w,{...IDLE_INPUT,strike:early});
        assert.equal(w.player.charge,early ? 2 : 1);
        assert.equal(events.some(e => e.type === 'clink'),early);
    }
});

test('une roulade anticipée passe à la fin de la récupération sans se répéter', () => {
    const w = alone();
    w.player.rollRest = .07;
    const events = play(w,.8,{}, {roll:true});
    assert.equal(events.filter(e => e.type === 'roll').length,1);
});

import { award, initialWardrobe, readWardrobe } from '../lib/threads.ts';

test('les soies demandent les sept victoires distinctes et les neuf perles, dans les deux ordres', () => {
    const six = award(initialWardrobe,[0,1,1,2,3,4,5,7,-1],true);
    assert.equal(six.earned,false);
    assert.equal(award(six,[6],true).earned,true);
    const seven = award(six,[6],false);
    assert.equal(seven.earned,false);
    const both = award(seven,[],true);
    assert.equal(both.earned,true);
    assert.equal(award(both,[],false),both);
});

test('les tenues du site sont facultatives et indépendantes de celles du jeu', () => {
    assert.equal(readWardrobe('oops'),initialWardrobe);
    assert.equal(readWardrobe('{"pip":{"display":"wear"}}').pip.display,'off');
    const chosen = readWardrobe('{"earned":true,"pip":{"game":false,"display":"wear"},"cat":{"display":"pin"}}');
    assert.deepEqual(chosen.pip,{game:false,mask:'side',display:'wear'});
    assert.deepEqual(chosen.cat,{game:true,mask:'side',display:'pin'});
    assert.deepEqual(readWardrobe(JSON.stringify(chosen)),chosen);
});

import { maskFit } from '../lib/masks.ts';

test('le masque de chaque compagnon se règle séparément, sans changer le verrou', () => {
    const choices = readWardrobe('{"pip":{"mask":"off"},"cat":{"mask":"side","display":"wear"}}');
    assert.equal(choices.pip.mask,'off');
    assert.equal(choices.cat.mask,'side');
    assert.equal(choices.cat.display,'off');
    assert.deepEqual(readWardrobe(JSON.stringify(choices)),choices);
    assert.equal(readWardrobe('{"pip":{"mask":0}}').pip.mask,'side');
});

test('les masques suivent les yeux et se relèvent pour les mimiques et les lunettes', () => {
    assert.equal(maskFit('pip','kim',0,'off'),null);
    const face = maskFit('pip','kim-depart',6,'face');
    assert.equal(face.x,55);
    assert.ok(maskFit('pip','kim-depart',6,'side').y < face.y);
    assert.ok(maskFit('pip','kim-travail',6,'face',[66,94,112,92]).angle > 20);
    assert.ok(maskFit('cat','laugh',0,'face').angle > 20);
    assert.equal(maskFit('cat','nap',1,'face').y,90);
    for (let frame=0;frame<12;frame++) {
        const running = maskFit('pip','kim-foulee',frame,'face');
        assert.ok(running.y >= 40 && running.y < 51);
    }
});

test('les masques se portent à la tempe par défaut et laissent les yeux libres', () => {
    for (const name of ['pip','cat']) {
        assert.equal(initialWardrobe[name].mask,'side');
        assert.equal(readWardrobe('{}')[name].mask,'side');
        const pose = name === 'pip' ? 'kim-depart' : 'idle';
        const front = maskFit(name,pose,0,'face');
        const tilted = maskFit(name,pose,0,'side');
        assert.ok(tilted.x > front.x + 30);
        assert.ok(tilted.y < front.y - 23);
        assert.equal(tilted.angle - front.angle,36);
    }
    const stretch = maskFit('cat','stretch',0,'side');
    assert.ok(stretch.x < 80 && stretch.y > 50);
    const landing = maskFit('pip','kim-elan',6,'side');
    assert.ok(landing.y > 45);
    assert.equal(readWardrobe('{"pip":{"mask":"face"}}').pip.mask,'face');
});


test('la porte reste à portée le temps de freiner devant le sanctuaire, au niveau du sol seulement', () => {
    const world = expedition(4, 'normal', 'story', []);
    const gate = passage(4, world, 'story');
    assert.equal(nearbyPassage(4, world, 'story', null), null);
    play(world, .85, { x: 1 });
    const destination = nearbyPassage(4, world, 'story', null);
    assert.equal(destination, 0);
    play(world, .29, { x: 1 });
    play(world, .1);
    assert.ok(world.player.x > gate.x + 70);
    assert.equal(nearbyPassage(4, world, 'story', destination), 0);
    assert.equal(nearbyPassage(4, world, 'story', null), null);
    assert.equal(nearbyPassage(4, world, 'rush', destination), null);
    world.player.x = gate.x + 150;
    assert.equal(nearbyPassage(4, world, 'story', destination), null);
    Object.assign(world.player, { x: gate.x, y: GROUND - 160, grounded: true });
    assert.equal(nearbyPassage(4, world, 'story', destination), null);
});

test('après la défaite, le gardien reconnaît Pip même sans avoir reçu un coup', () => {
    const world = expedition(0, 'normal', 'rush', []);
    world.player.x = FOREST.arena.from + 95;
    const wake = () => step(world, IDLE_INPUT).find(e => e.type === 'wake');
    assert.equal(wake()?.again, false);
    world.player.lives = 1;
    world.player.y = FOREST.abyss + 5;
    world.player.grounded = false;
    assert.ok(step(world, IDLE_INPUT).some(e => e.type === 'faint'));
    world.player.x = FOREST.arena.from + 95;
    assert.equal(wake()?.again, true);
});

test('la sélection du menu suit la liste sur ordinateur et la grille sur téléphone', () => {
    const list = [0, 1, 2, 3].map(i => ({ x: 0, y: i * 50, w: 300, h: 46 }));
    assert.equal(neighbour(list, 0, 'down', true), 1);
    assert.equal(neighbour(list, 3, 'down', true), 0);
    assert.equal(neighbour(list, 0, 'up', true), 3);
    assert.equal(neighbour(list, 3, 'down'), null);
    assert.equal(neighbour(list, 1, 'right', true), null);
    // Un grand bouton, puis deux colonnes.
    const grid = [{ x: 0, y: 0, w: 360, h: 56 }, ...[0, 1, 2, 3].map(i => ({ x: i % 2 * 184, y: 64 + Math.floor(i / 2) * 60, w: 176, h: 54 }))];
    assert.equal(neighbour(grid, 0, 'down', true), 1);
    assert.equal(neighbour(grid, 1, 'right', true), 2);
    assert.equal(neighbour(grid, 2, 'down', true), 4);
    assert.equal(neighbour(grid, 4, 'left', true), 3);
    assert.equal(neighbour(grid, 4, 'down', true), 0);
    assert.equal(neighbour([], 0, 'down', true), null);
});

test('Continuer reprend au premier chapitre pas encore gagné, sans jamais trahir le secret', () => {
    const nine = { ...EMPTY, tiger: [0, 1, 2], sumi: [0, 1, 2], dragon: [0, 1, 2] };
    assert.equal(nextChapter([], EMPTY), 0);
    assert.equal(nextChapter([0, 4], EMPTY), 1);
    assert.equal(nextChapter([0, 1, 2], EMPTY), 0);
    assert.equal(nextChapter([0, 1, 2], nine), 3);
    assert.equal(nextChapter([0, 1, 2, 3], nine), 0);
});

test('le bouton de manette qui valide un choix du menu ne fait ni sauter ni frapper Pip', t => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
    t.mock.getter(globalThis, 'navigator', () => ({ getGamepads: () => [{ mapping: 'standard', axes: [0, 0], buttons }] }));
    const pad = controller(() => {});
    buttons[0].pressed = true;
    pad.resume();
    const first = { ...IDLE_INPUT };
    pad.poll(first, false);
    assert.equal(first.jump, false);
    buttons[0].pressed = false;
    pad.poll({ ...IDLE_INPUT }, false);
    buttons[0].pressed = true;
    const second = { ...IDLE_INPUT };
    pad.poll(second, false);
    assert.equal(second.jump, true);
});

test('un appui sur Start dès la reprise met la partie en pause, sauf si Start vient de la lancer', t => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
    t.mock.getter(globalThis, 'navigator', () => ({ getGamepads: () => [{ mapping: 'standard', axes: [0, 0], buttons }] }));
    let toggles = 0;
    const pad = controller(() => { toggles++; });
    pad.resume();
    buttons[9].pressed = true;
    pad.poll({ ...IDLE_INPUT }, false);
    assert.equal(toggles, 1);
    pad.resume();
    pad.poll({ ...IDLE_INPUT }, false);
    assert.equal(toggles, 1);
});
