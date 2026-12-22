import { test } from 'node:test';
import assert from 'node:assert/strict';
import { steer, collision, lay, WORLD_W, WORLD_H, flightSpeed } from '../features/dragon/game/simulation.ts';

test('le dragon prend le virage court en traversant la limite ±π', () => {
    const motion = steer(Math.PI - .1, 0, false, -Math.PI + .1, 75);
    assert.ok(Math.abs(motion.spin - .5) < 1e-10);
    assert.ok(motion.heading > Math.PI - .1);
    assert.equal(motion.gripping, false);
});

test('Pip conserve sa prise dans un virage et la relâche progressivement', () => {
    assert.equal(steer(0, 0, false, 1, 150).gripping, true);
    assert.equal(steer(0, 0, true, .4, 150).gripping, true);
    assert.equal(steer(0, 0, false, .4, 150).gripping, false);
    assert.equal(steer(0, 3, true, null, 150).gripping, false);
});

test('la vitesse dépend des perles et de l’esprit doré', () => {
    assert.equal(flightSpeed(0), 205);
    assert.equal(flightSpeed(10, true), 205 * 1.12 * 1.2);
});

test('le cou est protégé, la queue et les bords déclenchent un choc', () => {
    const xs = new Float32Array(101), ys = new Float32Array(101);
    const head = { x: 200, y: 200 };
    const check = peaks => collision(head, 1, peaks, xs, ys);
    xs[3] = ys[3] = 200;
    assert.equal(check([]), null);
    const peak = { cx: 250, cy: 200, cr: 20 };
    assert.equal(check([peak]), 'close-call');
    xs[65] = ys[65] = 200;
    assert.equal(check([peak]), 'tail');
    assert.equal(check([{ ...peak, cx: 237 }]), 'crash');
    head.x = 19;
    assert.equal(check([]), 'crash');
});

test('une même source aléatoire produit les mêmes crêtes et laisse le centre libre', () => {
    const peaks = lay(() => .5);
    assert.deepEqual(peaks, lay(() => .5));
    assert.ok(peaks.length > 10);
    assert.ok(peaks.every(p => Math.hypot(p.cx - WORLD_W / 2, p.cy - WORLD_H / 2) > p.cr));
});
