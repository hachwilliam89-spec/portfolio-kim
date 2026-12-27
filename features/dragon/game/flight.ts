import { constellation } from './constellation.ts';
import type { Sky } from './skies.ts';
import { SPINE } from '../dragon-mesh.ts';
import {
    WORLD_W, WORLD_H, GOLDEN_MS, STAR_MS, collision, flightSpeed, pearlY, smooth, steer,
    type Mountain, type Pearl, type Random,
} from './simulation.ts';
import { aimBolt, BOLT_GLOW, BOLT_WARNING, WIND_SPEED, drift, inBolt, layWinds, nextBolt, type Bolt, type Wind } from './hazards.ts';

/**
 * Une partie du Dragon céleste, sans écran ni clavier : le vol, le corps qui suit la tête, les perles et les chocs.
 * `step` reçoit le temps écoulé et le cap voulu, et signale ce qui arrive par `emit`.
 */
export type DragonEvent = 'pearl' | 'gold' | 'golden-pearl' | 'spirit-end' | 'crash' | 'tail' | 'reform' | 'won' | 'lost' | 'close-call' | 'omen' | 'bolt';

/** Taille du dragon au départ (le dessin fait 864 px de long). */
export const BASE_SCALE = 0.28;
/** Durée de l'esprit doré, et de la renaissance après un choc. */
export const SPIRIT_MS = 6500;
export const REFORM_MS = 1500;
export const SHIELD_MS = 1300;
/** L'or ou la renaissance peut s'éteindre au-dessus d'une crête : le temps d'en sortir, elle ne blesse pas. */
export const EXIT_MS = 1200;
const SCATTER_MS = 1500;
const GOLDEN_EVERY = 4;
export const COMBO_MS = 5000;
export const GRAZE_MS = 7000;
/** Rayon du cercle d'or de la victoire. */
const CROWN = 94;

export const { columns: COLUMNS, segments: SEGMENTS, before: BEFORE } = SPINE;
export const HEAD_SEGMENTS = Math.round(SPINE.head * SEGMENTS);
/** Les tranches du corps sans pattes ni tête ni touffe : là seulement le dragon s'allonge. */
const STRETCHY = (() => {
    const out = new Float32Array(COLUMNS);
    let x: number = SPINE.anchor[0];
    for (let c = 0; c < COLUMNS; c++) {
        const angle = SPINE.source[Math.min(SEGMENTS - 1, Math.max(0, c - BEFORE))];
        out[c] = (x > 285 && x < 495) || (x > 610 && x < 770) ? 1 : 0;
        x += Math.cos(angle) * SPINE.step;
    }
    return out;
})();
/** Ondulation propre du corps (en plus du chemin) : nulle à la tête, ample au milieu, calme à la queue. */
const SWAY = Float32Array.from({ length: SEGMENTS }, (_, i) => {
    const t = i / SEGMENTS;
    return smooth((t - SPINE.head) / 0.15) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.2)));
});
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Options = {
    goal: number; lives: number; peaks: Mountain[]; random: Random; emit: (event: DragonEvent) => void;
    /** Vitesse du vol : c'est elle que règle la difficulté. */
    pace?: number;
    danger?: Sky['danger'];
    /** Mouvement réduit : pas de spirale à la victoire. */
    still?: () => boolean;
};

export type Flight = ReturnType<typeof createFlight>;

export function createFlight({ goal, lives, peaks, random, emit, pace = 1, danger = 'none', still = () => false }: Options) {
    const flight = {
        /** Derrière le menu, le dragon se promène : rien ne compte et rien ne le blesse. */
        stroll: true,
        state: 'reforming' as 'flying' | 'scattered' | 'reforming' | 'won' | 'lost',
        stateAt: -REFORM_MS * .4,
        clock: 0,
        /** Temps de vol compté au score (ms). */
        playTime: 0,
        eaten: 0,
        arcade: false,
        score: 0,
        combo: 0,
        comboUntil: 0,
        grazes: 0,
        grazeUntil: 0,
        boost: 0,
        lives,
        head: { x: WORLD_W / 2, y: WORLD_H / 2 },
        heading: -Math.PI / 2 + 0.3,
        spin: 0,
        gripping: false,
        /** Il roule sur lui-même pour garder les pattes vers le bas de l'écran (-1 ou 1, et l'entre-deux). */
        roll: 1,
        pearls: [] as Pearl[],
        /** Traînée d'encre de l'esprit doré. */
        ink: [] as { x: number; y: number; at: number }[],
        winds: danger === 'wind' ? layWinds(random) : [] as Wind[],
        bolts: [] as Bolt[],
        orbit: { x: 0, y: 0, angle: 0, side: 1 },
        spiritUntil: -1,
        goldenEaten: -Infinity,
        shieldUntil: REFORM_MS + SHIELD_MS,
        /** La colonne du moment : longueurs des tranches, angles, points dans le monde. */
        steps: new Float32Array(COLUMNS),
        angles: new Float32Array(SEGMENTS),
        spineX: new Float32Array(SEGMENTS + 1),
        spineY: new Float32Array(SEGMENTS + 1),
        scale: () => BASE_SCALE * (1 + 0.22 * growth()),
        spirit: () => flight.clock < flight.spiritUntil,
        /** Vrai tant qu'un choc ne coûte pas de souffle, hors esprit doré. */
        sheltered: () => flight.clock < flight.shieldUntil || leaving,
        begin, step,
    };
    const { head, orbit, steps, angles, spineX, spineY } = flight;
    const growth = () => Math.min(1, flight.eaten / goal);
    let goldenDue = GOLDEN_EVERY;
    let near = false;
    let clearOfShield = false;
    let lastClose = -Infinity;
    let starsDue = 2;
    /** Il sort d'une protection sans être encore dégagé des crêtes. */
    let leaving = false;
    let exitUntil = 0;
    let boltDue = Infinity;

    // La trajectoire de la tête (le corps la suit) : points et longueur cumulée.
    let trailX: number[] = [], trailY: number[] = [], trailD: number[] = [];
    let travelled = 0;
    function resetTrail() {
        trailX = [];
        trailY = [];
        trailD = [];
        // Au départ, le corps est déjà déroulé derrière la tête, en ligne droite.
        const back = 1600;
        for (let d = back; d >= 0; d -= 20) {
            trailX.push(head.x - Math.cos(flight.heading) * d);
            trailY.push(head.y - Math.sin(flight.heading) * d);
            trailD.push(back - d);
        }
        travelled = back;
    }
    function pushTrail() {
        const last = trailX.length - 1;
        const step = Math.hypot(head.x - trailX[last], head.y - trailY[last]);
        if (step < 3) return;
        travelled += step;
        trailX.push(head.x);
        trailY.push(head.y);
        trailD.push(travelled);
        if (trailX.length > 1400) {
            trailX = trailX.slice(-900);
            trailY = trailY.slice(-900);
            trailD = trailD.slice(-900);
        }
    }

    function pose() {
        const s = flight.scale();
        const stretch = 1.15 * growth();
        for (let c = 0; c < COLUMNS; c++) steps[c] = SPINE.step * (1 + stretch * STRETCHY[c]);
        // Les points de la trajectoire derrière la tête, à la distance de chaque vertèbre.
        let j = trailX.length - 1;
        const ahead = Math.hypot(head.x - trailX[j], head.y - trailY[j]);
        let distance = 0;
        spineX[0] = head.x;
        spineY[0] = head.y;
        for (let i = 1; i <= SEGMENTS; i++) {
            distance += steps[i - 1 + BEFORE] * s;
            const target = travelled - distance + ahead;
            while (j > 0 && trailD[j] > target) j--;
            if (j === 0 && trailD[0] > target) {
                const ax = trailX[1] - trailX[0], ay = trailY[1] - trailY[0], len = Math.hypot(ax, ay) || 1;
                spineX[i] = trailX[0] - ax / len * (trailD[0] - target);
                spineY[i] = trailY[0] - ay / len * (trailD[0] - target);
            } else {
                const k = Math.min(trailX.length - 1, j + 1);
                const span = trailD[k] - trailD[j] || 1;
                const t = Math.min(1, Math.max(0, (target - trailD[j]) / span));
                spineX[i] = mix(trailX[j], trailX[k], t);
                spineY[i] = mix(trailY[j], trailY[k], t);
            }
        }
        // Angles le long du chemin, plus l'ondulation qui court de la tête vers la queue.
        const amplitude = flight.state === 'won' ? .36 - .24 * smooth((flight.clock - flight.stateAt) / 850) : .36;
        for (let i = 0; i < SEGMENTS; i++) {
            const base = Math.atan2(spineY[i + 1] - spineY[i], spineX[i + 1] - spineX[i]);
            angles[i] = base + amplitude * SWAY[i] * Math.sin(flight.clock / 330 - i * 0.16);
        }
        // Le corps réel (avec l'ondulation), pour les chocs et l'ombre.
        for (let i = 0; i < SEGMENTS; i++) {
            spineX[i + 1] = spineX[i] + Math.cos(angles[i]) * steps[i + BEFORE] * s;
            spineY[i + 1] = spineY[i] + Math.sin(angles[i]) * steps[i + BEFORE] * s;
        }
    }

    function freeSpot(margin: number, avoid?: { x: number; y: number; d: number }) {
        for (let tries = 0; tries < 400; tries++) {
            const x = 180 + random() * (WORLD_W - 360);
            const y = 200 + random() * (WORLD_H - 380);
            if (peaks.some(m => Math.hypot(m.cx - x, m.cy - y) < m.cr + margin)) continue;
            if (flight.pearls.some(p => Math.hypot(p.x - x, p.y - y) < 150)) continue;
            if (avoid && Math.hypot(avoid.x - x, avoid.y - y) < avoid.d) continue;
            return { x, y };
        }
        return { x: WORLD_W / 2, y: WORLD_H / 2 };
    }
    function scatterPearls() {
        while (flight.pearls.filter(p => !p.gold).length < 3) {
            const spot = freeSpot(46, { x: head.x, y: head.y, d: 260 });
            flight.pearls.push({ ...spot, born: flight.clock, gold: false, bob: random() * 6 });
        }
    }

    /** Le menu se ferme : le joueur prend les commandes là où le dragon se promène. */
    function begin(arcade = false) {
        flight.arcade = arcade;
        flight.stroll = false;
        flight.playTime = 0;
        if (danger === 'storm') boltDue = nextBolt(flight.clock + 1200, pace, random);
        flight.shieldUntil = Math.max(flight.shieldUntil, flight.clock + SHIELD_MS);
    }

    function reform() {
        const spot = freeSpot(170);
        head.x = spot.x;
        head.y = spot.y;
        // Il renaît tourné vers le plus grand vide.
        let best = 0, bestRoom = -1;
        for (let k = 0; k < 16; k++) {
            const t = (k / 16) * Math.PI * 2;
            let room = 0;
            for (let d = 40; d < 700; d += 30) {
                const x = spot.x + Math.cos(t) * d, y = spot.y + Math.sin(t) * d;
                if (x < 120 || y < 160 || x > WORLD_W - 120 || y > WORLD_H - 120 || peaks.some(m => Math.hypot(m.cx - x, m.cy - y) < m.cr + 30)) break;
                room = d;
            }
            if (room > bestRoom) {
                bestRoom = room;
                best = t;
            }
        }
        flight.heading = best;
        flight.spin = 0;
        flight.roll = Math.cos(best) > 0 ? -1 : 1;
        resetTrail();
        flight.state = 'reforming';
        flight.stateAt = flight.clock;
        flight.shieldUntil = flight.clock + REFORM_MS + SHIELD_MS;
        emit('reform');
    }

    function clearStreak() {
        near = false;
        flight.grazes = flight.boost = flight.combo = 0;
    }

    function award(points: number) {
        if (!flight.arcade) return;
        flight.combo = Math.min(5, flight.combo + 1);
        flight.comboUntil = flight.clock + COMBO_MS;
        flight.score += points * flight.combo;
    }

    function spirit(duration: number) {
        near = false;
        flight.grazes = flight.boost = 0;
        flight.spiritUntil = flight.clock + duration;
        flight.goldenEaten = flight.clock;
        emit('gold');
    }

    function crown() {
        clearStreak();
        flight.state = 'won';
        flight.stateAt = flight.clock;
        // Le cercle part de la tangente de vol, du côté qui laisse le plus de ciel.
        const { heading } = flight;
        orbit.side = Math.cos(heading) * (WORLD_H / 2 - head.y) - Math.sin(heading) * (WORLD_W / 2 - head.x) > 0 ? 1 : -1;
        orbit.angle = heading - orbit.side * Math.PI / 2;
        orbit.x = head.x - CROWN * Math.cos(orbit.angle);
        orbit.y = head.y - CROWN * Math.sin(orbit.angle);
        flight.spiritUntil = flight.shieldUntil = -1;
        flight.ink = [];
        flight.pearls = [];
        flight.bolts = [];
        emit('won');
    }

    function swallow() {
        let picked = false;
        const reach = 30 * flight.scale() + 16;
        for (const pearl of flight.pearls) {
            if (Math.hypot(pearl.x - head.x, pearlY(pearl, flight.clock) - head.y) > reach) continue;
            pearl.born = -1;
            picked = true;
            if (flight.stroll) continue;
            if (pearl.gold) {
                award(200);
                spirit(SPIRIT_MS);
                continue;
            }
            flight.eaten++;
            award(100);
            emit('pearl');
            if (!flight.arcade && flight.eaten >= goal) return crown();
        }
        for (const p of flight.pearls) {
            if (p.star && flight.clock - p.born > STAR_MS) delete p.star;
        }
        flight.pearls = flight.pearls.filter(p => p.born >= 0 && (!p.gold || flight.clock - p.born < GOLDEN_MS));
        if (picked && flight.eaten >= starsDue && (flight.arcade || flight.eaten <= goal - 2) && !flight.pearls.some(p => p.star)) {
            const pair = constellation(head, flight.heading, flight.clock, peaks, flight.pearls, spineX, spineY);
            if (pair.length) {
                flight.pearls.push(...pair);
                starsDue = flight.eaten + 5;
            }
        }
        scatterPearls();
        if (flight.eaten < goldenDue || flight.pearls.some(p => p.gold)) return;
        goldenDue += GOLDEN_EVERY;
        const spot = freeSpot(60, { x: head.x, y: head.y, d: 300 });
        flight.pearls.push({ ...spot, born: flight.clock, gold: true, bob: 0 });
        emit('golden-pearl');
    }

    /** Avance la tête, dans le ciel ou sur la spirale de la victoire. */
    function advance(dt: number, target: number | null) {
        const { clock, state } = flight;
        if (state === 'won') {
            const elapsed = clock - flight.stateAt;
            const angle = orbit.angle + orbit.side * elapsed * .00248;
            const r = CROWN - 46 * smooth((elapsed - 1350) / 1850);
            head.x = orbit.x + r * Math.cos(angle);
            head.y = orbit.y + r * Math.sin(angle);
            flight.heading = angle + orbit.side * Math.PI / 2;
            return;
        }
        // Pilotage : on vise une direction, le dragon y tourne avec un peu d'inertie.
        Object.assign(flight, steer(flight.heading, flight.spin, flight.gripping, target, dt));
        const speed = (state === 'reforming' ? 0.35 + 0.65 * smooth((clock - flight.stateAt) / REFORM_MS) : 1)
            * pace * flightSpeed(flight.eaten, flight.spirit());
        // Le vent déplace le dragon sans changer son cap. L'esprit doré ne le sent pas.
        const wind = flight.spirit() ? { x: 0, y: 0 } : drift(flight.winds, head, clock);
        const dx = Math.cos(flight.heading), dy = Math.sin(flight.heading);
        const force = Math.hypot(wind.x, wind.y);
        const along = force ? (dx * wind.x + dy * wind.y) / force : 0;
        const push = smooth((along - .75) / .23) * Math.min(1, force / WIND_SPEED);
        flight.boost = flight.stroll || flight.spirit() || state !== 'flying' ? 0
            : mix(flight.boost, push, 1 - Math.exp(-dt / (push > flight.boost ? 165 : 260)));
        const forward = speed * (1 + .2 * flight.boost);
        head.x += (dx * forward + wind.x) * dt / 1000;
        head.y += (dy * forward + wind.y) * dt / 1000;
        if (!flight.stroll && !flight.spirit() && !flight.sheltered()) return;
        // Protégé, il traverse les crêtes, mais rebondit au bord du rouleau.
        if (head.x < 22 || head.x > WORLD_W - 22) flight.heading = Math.PI - flight.heading;
        if (head.y < 22 || head.y > WORLD_H - 22) flight.heading = -flight.heading;
        head.x = Math.max(22, Math.min(WORLD_W - 22, head.x));
        head.y = Math.max(22, Math.min(WORLD_H - 22, head.y));
    }

    function wound(cause: 'crash' | 'tail') {
        leaving = false;
        clearStreak();
        flight.lives--;
        flight.state = 'scattered';
        flight.stateAt = flight.clock;
        emit(cause);
    }

    /** L'orage prévient, frappe, puis choisit le prochain point. */
    function storm() {
        const { clock } = flight;
        flight.bolts = flight.bolts.filter(bolt => clock - bolt.born < BOLT_WARNING + BOLT_GLOW);
        for (const bolt of flight.bolts) {
            if (bolt.struck || clock - bolt.born < BOLT_WARNING) continue;
            bolt.struck = true;
            emit('bolt');
            if (flight.state === 'flying' && !flight.spirit() && !flight.sheltered() && inBolt(bolt, head)) wound('crash');
        }
        if (flight.state !== 'flying' || clock < boltDue) return;
        boltDue = nextBolt(clock, pace, random);
        flight.bolts.push(aimBolt(head, flight.heading, pace * flightSpeed(flight.eaten, flight.spirit()), clock, random));
        emit('omen');
    }

    function strike() {
        if (flight.stroll || flight.state !== 'flying' || flight.clock < flight.shieldUntil || flight.spirit()) {
            near = clearOfShield = false;
            leaving = true;
            exitUntil = flight.clock + EXIT_MS;
            return;
        }
        const contact = collision(head, flight.scale(), peaks, spineX, spineY);
        if (contact === 'crash' || contact === 'tail') {
            if (leaving && flight.clock < exitUntil) return;
            wound(contact);
            return;
        }
        // Sortir indemne du passage valide le frôlement. Sortir d'un bouclier dans la roche ne compte pas.
        leaving = false;
        if (contact === 'close-call') {
            if (clearOfShield) near = true;
            return;
        }
        clearOfShield = true;
        if (!near) return;
        near = false;
        if (flight.clock - lastClose < 650) return;
        lastClose = flight.clock;
        flight.grazes++;
        flight.grazeUntil = flight.clock + GRAZE_MS;
        award(50);
        emit('close-call');
        if (flight.grazes === 3) spirit(SPIRIT_MS / 2);
    }

    function step(dt: number, target: number | null) {
        flight.clock += dt;
        const { clock } = flight;
        if (clock >= flight.comboUntil) flight.combo = 0;
        if (clock >= flight.grazeUntil) flight.grazes = 0;
        flight.ink = flight.ink.filter(dot => clock - dot.at < 2600);
        if (flight.state === 'lost') return;
        if (danger === 'storm' && !flight.stroll && flight.state !== 'won') storm();
        if (flight.state === 'scattered') {
            if (clock - flight.stateAt <= SCATTER_MS) return;
            if (flight.lives > 0) return reform();
            flight.state = 'lost';
            emit('lost');
            return;
        }
        if (flight.state === 'won' && still()) return;
        if (flight.state === 'reforming' && clock - flight.stateAt > REFORM_MS) flight.state = 'flying';
        if (flight.state === 'flying') flight.playTime += dt;
        advance(dt, target);
        const cos = Math.cos(flight.heading);
        const want = cos > 0.3 ? -1 : cos < -0.3 ? 1 : Math.sign(flight.roll) || 1;
        flight.roll += (want - flight.roll) * Math.min(1, dt / 210);
        pushTrail();
        pose();
        if (flight.state === 'won') return;
        if (flight.spirit()) flight.ink.push({ x: spineX[2], y: spineY[2], at: clock });
        const fading = flight.spiritUntil - 1300;
        if (clock - dt < fading && clock >= fading) emit('spirit-end');
        swallow();
        strike();
    }

    resetTrail();
    pose();
    scatterPearls();
    return flight;
}
