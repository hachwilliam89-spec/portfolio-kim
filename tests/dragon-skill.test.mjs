import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../lib/ink/ink-brush.ts';
import { createFlight, COMBO_MS, GRAZE_MS, SPIRIT_MS } from '../features/dragon/game/flight.ts';
import { flightSpeed, STAR_MS } from '../features/dragon/game/simulation.ts';
import { EMPTY_LOG, isOpen, logScore, parseLog } from '../features/dragon/game/rules.ts';

function takeoff(arcade = true) {
    const peaks = [], events = [];
    const f = createFlight({ goal: 12, lives: 3, peaks, random: seeded(7), emit: event => events.push(event) });
    f.begin(arcade);
    f.clock = f.shieldUntil;
    f.step(16, null);
    f.pearls = [];
    const eat = (gold = false) => {
        f.pearls.push({ ...f.head, born: f.clock, gold, bob: 0 });
        f.step(16, null);
    };
    const graze = () => {
        peaks.push({ cx: f.head.x + 72, cy: f.head.y, cr: 50 });
        f.step(16, null);
        f.step(16, null);
        peaks.pop();
        f.step(16, null);
    };
    return { f, peaks, events, eat, graze };
}

test('Arcade continue après douze perles, plafonne la vitesse et le bonus puis coupe la série', () => {
    const { f, eat, events } = takeoff();
    for (let i = 0; i < 13; i++) eat();
    assert.equal(f.eaten, 13);
    assert.equal(f.score, 5500);
    assert.equal(f.combo, 5);
    assert.equal(f.state, 'flying');
    assert.equal(events.includes('won'), false);
    assert.equal(flightSpeed(1000), flightSpeed(28));
    f.clock += COMBO_MS;
    eat(true);
    assert.equal(f.combo, 1);
    assert.equal(f.score, 5700);
    assert.equal(f.spiritUntil - f.clock, SPIRIT_MS);
});

test('un passage propre ne compte qu’une fois et le troisième éveille l’or', () => {
    const { f, graze, events } = takeoff();
    for (let i = 0; i < 3; i++) {
        f.clock += 950;
        graze();
    }
    assert.equal(f.score, 300);
    assert.equal(f.grazes, 0);
    assert.equal(f.spiritUntil - f.clock, SPIRIT_MS / 2);
    graze();
    assert.equal(events.filter(e => e === 'close-call').length, 3);
    assert.equal(events.at(-1), 'gold');
});

test('aucun bonus sous protection, après un choc ou si la série a expiré', () => {
    const { f, graze, peaks } = takeoff();
    f.shieldUntil = f.clock + 100;
    graze();
    assert.equal(f.score, 0);
    f.clock += 500;
    f.step(16, null);
    graze();
    assert.equal(f.grazes, 1);
    f.clock += GRAZE_MS;
    f.step(16, null);
    assert.equal(f.grazes, 0);
    graze();
    peaks.push({ cx: f.head.x, cy: f.head.y, cr: 50 });
    f.step(16, null);
    assert.equal(f.grazes, 0);
    assert.equal(f.combo, 0);
    assert.equal(f.score, 100);
    assert.equal(f.lives, 2);
});

test('le courant accélère le dragon dans son axe et l’élan retombe à la sortie', () => {
    for (const turn of [0, Math.PI / 2, Math.PI]) {
        const { f } = takeoff(false);
        const { x, y } = f.head;
        f.winds = [{ x, y, angle: f.heading + turn, length: 900, width: 800, phase: .25 - f.clock / 6400 }];
        for (let i = 0; i < 25; i++) f.step(16, null);
        if (turn) assert.equal(f.boost, 0);
        else {
            assert.ok(f.boost > .88);
            assert.ok(Math.hypot(f.head.x - x, f.head.y - y) > (205 + 118) * .4);
            f.winds = [];
            for (let i = 0; i < 60; i++) f.step(16, null);
            assert.ok(f.boost < .04);
        }
    }
});

test('la constellation se suit au pilotage normal et ne change pas le score du défi', () => {
    const { f, eat } = takeoff(false);
    f.eaten = 1;
    eat();
    const pair = f.pearls.filter(p => p.star);
    assert.equal(pair.length, 2);
    for (const p of pair) {
        for (let i = 0; i < 90 && f.pearls.includes(p); i++) {
            f.step(16, Math.atan2(p.y - f.head.y, p.x - f.head.x));
        }
    }
    assert.equal(f.eaten, 4);
    assert.equal(f.score, 0);
});

test('aucune constellation ne traverse une crête et le fil s’efface sans effacer les perles', () => {
    const { f, eat, peaks } = takeoff();
    f.eaten = 1;
    peaks.push({ cx: f.head.x + 30, cy: f.head.y - 100, cr: 52 });
    eat();
    assert.equal(f.pearls.some(p => p.star), false);
    peaks.pop();
    f.pearls = [];
    eat();
    const stars = f.pearls.filter(p => p.star);
    assert.equal(stars.length, 2);
    f.clock += STAR_MS;
    f.step(16, null);
    assert.ok(stars.every(p => !p.star && f.pearls.includes(p)));
});

test('les records Arcade survivent à la relecture, sans déverrouiller de ciel ni écraser de chrono', () => {
    let log = logScore(EMPTY_LOG, EMPTY_LOG, 400);
    log = logScore(log, log, 300);
    log = logScore(log, { sky: 'moon', mode: 'easy' }, 1200);
    log = logScore(log, { sky: 'wind', mode: 'normal' }, 100);
    assert.equal(isOpen(log, 'wind', false), false);
    assert.deepEqual(log.best, {});
    assert.deepEqual(parseLog(JSON.stringify(log), false).scores, { moon: { normal: 400, easy: 1200 }, wind: { normal: 100 } });
    assert.equal(parseLog('{"scores":{"moon":{"hard":-1,"easy":"x"}}}', false).scores, undefined);
});
