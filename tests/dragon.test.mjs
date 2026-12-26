import { test } from 'node:test';
import assert from 'node:assert/strict';
import { steer, collision, lay, WORLD_W, WORLD_H, flightSpeed } from '../features/dragon/game/simulation.ts';
import { seeded } from '../lib/ink/ink-brush.ts';
import { createFlight, EXIT_MS } from '../features/dragon/game/flight.ts';
import { autopilot } from '../features/dragon/game/pilot.ts';
import { BOLT_RADIUS, BOLT_WARNING, drift } from '../features/dragon/game/hazards.ts';
import { bestIn, EMPTY_LOG, FLIGHT_RULES, isOpen, logVictory, parseLog } from '../features/dragon/game/rules.ts';
import { flightControls } from '../features/dragon/game/controls.ts';
import { createLens, lookWithin } from '../features/dragon/game/perspective.ts';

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

/** Une partie dans un ciel choisi, avec le journal de ses événements. */
function fly(peaks = [], options = {}) {
    const events = [];
    const flight = createFlight({ goal: 12, lives: 3, peaks, random: seeded(7), emit: event => events.push(event), ...options });
    const run = (ms, target = null) => {
        for (let t = 0; t < ms; t += 16) flight.step(16, typeof target === 'function' ? target() : target);
    };
    /** Passe la renaissance et la protection du départ, sans bouger du centre. */
    const settle = () => {
        flight.begin();
        flight.clock = flight.shieldUntil;
        flight.step(16, null);
        flight.step(16, null);
        flight.pearls = [];
    };
    return { flight, events, run, settle };
}
/** Une crête posée juste devant la tête, assez large pour être traversée en une demi-seconde. */
const ridge = ({ head, heading }, distance = 0) => ({
    cx: head.x + Math.cos(heading) * distance, cy: head.y + Math.sin(heading) * distance, cr: 50,
});

test('derrière le menu, la promenade ne coûte aucun souffle et ne compte aucune perle', () => {
    const peaks = lay(seeded(3));
    const { flight, events, run } = fly(peaks);
    run(20_000, 0);
    assert.deepEqual(events, []);
    assert.equal(flight.eaten, 0);
    assert.equal(flight.lives, 3);
    assert.equal(flight.pearls.length, 3);
    run(5000, () => autopilot(flight, peaks));
    flight.begin();
    assert.equal(flight.playTime, 0);
    assert.equal(flight.sheltered(), true);
});

test('quand l’or s’éteint au-dessus d’une crête, le dragon a le temps d’en sortir', () => {
    const peaks = [];
    const { flight, events, run, settle } = fly(peaks);
    settle();
    flight.spiritUntil = flight.clock + 100;
    peaks.push(ridge(flight, 40));
    run(EXIT_MS);
    assert.equal(flight.state, 'flying');
    assert.equal(flight.lives, 3);
    assert.equal(flight.sheltered(), false);
    // Une fois dégagé, la même crête redevient dangereuse.
    peaks[0] = ridge(flight, 80);
    run(600);
    assert.equal(events.at(-1), 'crash');
    assert.equal(flight.lives, 2);
});

test('rester dans la montagne après l’or finit par coûter un souffle', () => {
    const peaks = [];
    const { flight, events, run, settle } = fly(peaks);
    settle();
    flight.spiritUntil = flight.clock + 50;
    peaks.push({ ...ridge(flight), cr: 900 });
    run(EXIT_MS - 100);
    assert.equal(events.includes('crash'), false);
    run(300);
    assert.equal(events.filter(event => event === 'crash').length, 1);
});

test('trois chocs dispersent le dragon pour de bon, sans compter le temps des renaissances', () => {
    const { flight, events, run } = fly(lay(seeded(5)));
    flight.begin();
    run(60_000, 0);
    assert.equal(flight.state, 'lost');
    assert.equal(flight.lives, 0);
    assert.deepEqual(events.filter(event => ['reform', 'lost'].includes(event)), ['reform', 'reform', 'lost']);
    assert.ok(flight.playTime < flight.clock - 2 * 1500);
});

test('la douzième perle gagne la partie et arrête le chrono', () => {
    const { flight, events, run, settle } = fly();
    settle();
    flight.eaten = 11;
    flight.pearls = [{ ...flight.head, born: 0, gold: false, bob: 0 }];
    run(16);
    assert.deepEqual(events.slice(-2), ['pearl', 'won']);
    const time = flight.playTime;
    run(4000);
    assert.equal(flight.playTime, time);
    assert.equal(flight.state, 'won');
    assert.equal(events.at(-1), 'won');
});

test('le pilote automatique vise la perle et contourne une crête', () => {
    const sky = { head: { x: 500, y: 500 }, heading: 0, pearls: [{ x: 900, y: 500, gold: false }], spirit: () => false };
    assert.ok(Math.abs(autopilot(sky, [])) < 1e-9);
    const peak = [{ cx: 620, cy: 500, cr: 40 }];
    assert.ok(Math.abs(autopilot(sky, peak)) > .3);
    assert.ok(Math.abs(autopilot({ ...sky, spirit: () => true }, peak)) < 1e-9);
});

/** Le strict nécessaire du navigateur pour les commandes : une fenêtre, une surface et une manette. */
function cockpit() {
    const surface = Object.assign(new EventTarget(), { setPointerCapture() {} });
    globalThis.window = new EventTarget();
    let pauses = 0;
    const controls = flightControls(surface, () => { pauses++; });
    const send = (target, type, init) => target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), init));
    return {
        controls, pauses: () => pauses,
        key: (type, code, init) => send(window, type, { code, ...init }),
        point: (type, init) => send(surface, type, { isPrimary: true, ...init }),
        heading: () => controls.heading({ x: 0, y: 0 }),
    };
}

test('une touche relâchée avec Alt ou Cmd ne reste pas enfoncée', () => {
    const { controls, key, heading } = cockpit();
    controls.arm(true);
    key('keydown', 'ArrowLeft');
    assert.equal(heading(), Math.PI);
    key('keyup', 'ArrowLeft', { altKey: true });
    assert.equal(heading(), null);
    key('keydown', 'KeyW');
    assert.equal(heading(), -Math.PI / 2);
    key('keydown', 'Meta', { metaKey: true });
    assert.equal(heading(), null);
    controls.destroy();
});

test('le menu ouvert, le dragon n’écoute ni la souris ni le clavier', () => {
    const { controls, key, point, heading } = cockpit();
    key('keydown', 'ArrowDown');
    point('pointermove', { pointerType: 'mouse', clientX: 90, clientY: 0 });
    assert.equal(heading(), null);
    controls.arm(true);
    point('pointermove', { pointerType: 'mouse', clientX: 90, clientY: 0 });
    assert.equal(heading(), 0);
    controls.arm(false);
    assert.equal(heading(), null);
    controls.destroy();
});

test('le pouce garde son cap quand il glisse loin de son point de départ', () => {
    const { controls, point, heading } = cockpit();
    controls.arm(true);
    point('pointerdown', { pointerType: 'touch', pointerId: 4, clientX: 100, clientY: 100 });
    point('pointermove', { pointerType: 'touch', pointerId: 4, clientX: 400, clientY: 100 });
    assert.equal(heading(), 0);
    // La manette a suivi : revenir un peu en arrière suffit à faire demi-tour.
    point('pointermove', { pointerType: 'touch', pointerId: 4, clientX: 300, clientY: 100 });
    assert.equal(heading(), Math.PI);
    point('pointerup', { pointerId: 4 });
    assert.equal(heading(), null);
    controls.destroy();
});

test('la manette guide le dragon et Start doit être relâché avant de mettre en pause', () => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
    const pad = { mapping: 'standard', axes: [0, 1], buttons };
    Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [pad] }, configurable: true });
    const { controls, pauses, heading } = cockpit();
    buttons[9].pressed = true;
    controls.arm(true);
    assert.equal(heading(), Math.PI / 2);
    assert.equal(pauses(), 0);
    buttons[9].pressed = false;
    heading();
    buttons[9].pressed = true;
    heading();
    heading();
    assert.equal(pauses(), 1);
    buttons[14].pressed = true;
    assert.equal(heading(), Math.PI);
    controls.destroy();
    delete globalThis.navigator;
});

test('le vent emporte le dragon sans tourner sa tête, et l’esprit doré ne le sent pas', () => {
    const { flight, settle } = fly([], { danger: 'wind' });
    settle();
    const { x, y } = flight.head;
    flight.winds = [{ x, y, angle: flight.heading + Math.PI / 2, length: 600, width: 200, phase: .25 - flight.clock / 6400 }];
    const heading = flight.heading;
    const aside = () => -(flight.head.x - x) * Math.sin(heading) + (flight.head.y - y) * Math.cos(heading);
    for (let t = 0; t < 320; t += 16) flight.step(16, null);
    assert.ok(aside() > 20, `dérive ${aside()}`);
    assert.ok(Math.abs(flight.heading - heading) < 1e-9);
    const drifted = aside();
    flight.spiritUntil = flight.clock + 5000;
    for (let t = 0; t < 320; t += 16) flight.step(16, null);
    assert.ok(Math.abs(aside() - drifted) < 1e-6);
});

test('hors du couloir et pendant l’accalmie, l’air est immobile', () => {
    const wind = { x: 0, y: 0, angle: 0, length: 400, width: 100, phase: 0 };
    assert.deepEqual(drift([wind], { x: 0, y: 51 }, 1600), { x: 0, y: 0 });
    assert.ok(drift([wind], { x: 0, y: 0 }, 1600).x > 100);
    assert.equal(drift([wind], { x: 0, y: 0 }, 4800).x, 0);
});

test('la foudre prévient, puis coûte un souffle à qui reste dans son cercle', () => {
    const { flight, events, settle } = fly([], { danger: 'storm' });
    settle();
    const strikeAt = distance => {
        flight.bolts = [{ x: flight.head.x + distance, y: flight.head.y, born: flight.clock - BOLT_WARNING + 20, struck: false }];
        events.length = 0;
        flight.step(10, null);
        assert.deepEqual(events, [], 'rien avant la fin de l’avertissement');
        flight.step(16, null);
    };
    strikeAt(BOLT_RADIUS + 30);
    assert.deepEqual(events, ['bolt']);
    assert.equal(flight.lives, 3);
    strikeAt(0);
    assert.deepEqual(events, ['bolt', 'crash']);
    assert.equal(flight.lives, 2);
    flight.step(16, null);
    assert.equal(flight.lives, 2, 'un même éclair ne frappe qu’une fois');
});

test('la foudre vise devant le dragon : garder son cap le blesse, tourner l’évite', () => {
    const outcome = target => {
        const { flight, run, settle } = fly([], { danger: 'storm', random: () => .5 });
        settle();
        // Il tourne en rond, loin des perles, jusqu'au premier avertissement.
        for (let t = 0; t < 12_000 && !flight.bolts.length; t += 16) {
            Object.assign(flight.head, { x: 600, y: 900 });
            flight.step(16, null);
        }
        assert.equal(flight.bolts.length, 1);
        const heading = flight.heading;
        run(BOLT_WARNING + 40, target === null ? null : heading + target);
        return flight.lives;
    };
    assert.equal(outcome(null), 2);
    assert.equal(outcome(Math.PI / 2), 3);
});

test('chaque ciel s’ouvre quand le précédent est gagné, et un ancien sceau ouvre le deuxième', () => {
    assert.equal(isOpen(EMPTY_LOG, 'moon', false), true);
    assert.equal(isOpen(EMPTY_LOG, 'wind', false), false);
    assert.equal(isOpen(EMPTY_LOG, 'wind', true), true);
    assert.equal(isOpen(EMPTY_LOG, 'storm', true), false);
    const log = logVictory({ ...EMPTY_LOG, sky: 'wind', mode: 'easy' }, 60_000);
    assert.equal(isOpen(log, 'storm', false), true);
    assert.equal(bestIn(logVictory(log, 70_000), 'wind'), 60_000);
    assert.equal(bestIn(log, 'moon'), undefined);
});

test('un carnet de vol abîmé garde ses temps lisibles et ne rouvre pas un ciel fermé', () => {
    for (const raw of [null, '', '{', '4', '[]', '{"best":7}']) assert.equal(parseLog(raw, false).sky, 'moon');
    const log = parseLog(JSON.stringify({ sky: 'storm', mode: 'turbo', best: { moon: { normal: 40_000, hard: 'vite' }, abime: { easy: 1 } } }), false);
    assert.deepEqual(log, { sky: 'moon', mode: 'normal', best: { moon: { normal: 40_000 } } });
    assert.equal(parseLog(JSON.stringify({ sky: 'wind', mode: 'hard', best: log.best }), false).sky, 'wind');
});

test('la difficulté change la vitesse du vol, pas les règles', () => {
    const reach = pace => {
        const { flight, run, settle } = fly([], { pace });
        settle();
        const { x, y } = flight.head;
        run(480);
        return Math.hypot(flight.head.x - x, flight.head.y - y);
    };
    assert.ok(Math.abs(reach(FLIGHT_RULES.hard.pace) / reach(1) - FLIGHT_RULES.hard.pace) < .01);
    assert.ok(FLIGHT_RULES.easy.pace < 1 && FLIGHT_RULES.easy.lives > FLIGHT_RULES.normal.lives);
});

test('la perspective : le point visé reste au centre, le lointain rapetisse, et la vue se lit dans les deux sens', () => {
    const lens = createLens({ x: 1100, y: 750 }, 1200, 800);
    assert.deepEqual(lens.see(1100, 750), { x: 600, y: 400, depth: 1 });
    assert.ok(lens.see(1100, 500).depth < 1 && lens.see(1100, 1000).depth > 1);
    for (const [x, y] of [[0, 0], [600, 400], [1200, 800], [90, 700]]) {
        const ground = lens.find(x, y);
        const back = lens.see(ground.x, ground.y);
        assert.ok(Math.hypot(back.x - x, back.y - y) < 1e-6);
    }
});

test('la perspective : un cap choisi à l’écran est bien celui que l’on voit prendre', () => {
    const lens = createLens({ x: 1100, y: 750 }, 1200, 800);
    const at = { x: 1100, y: 640 };
    const from = lens.see(at.x, at.y);
    for (let aim = -3; aim <= 3; aim += .5) {
        const world = lens.heading(aim, at);
        const to = lens.see(at.x + Math.cos(world), at.y + Math.sin(world));
        const seen = Math.atan2(to.y - from.y, to.x - from.x);
        assert.ok(Math.abs(Math.atan2(Math.sin(seen - aim), Math.cos(seen - aim))) < .02);
    }
});

test('la caméra ne montre jamais plus que la marge au-delà du haut et du bas du pays', () => {
    const world = { w: 2200, h: 1500 };
    for (const y of [-500, 0, 750, 1500, 3000]) {
        const look = lookWithin({ x: 1100, y }, 1200, 800, world, 60);
        const lens = createLens(look, 1200, 800);
        assert.ok(lens.find(0, 0).y >= -60.001 && lens.find(0, 800).y <= 1560.001);
    }
});
