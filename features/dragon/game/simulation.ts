export type Random = () => number;

export const WORLD_W = 2200;
export const WORLD_H = 1500;
const BASE_SPEED = 205;
export const TURN = 3.4;
export type Mountain = { x: number; y: number; r: number; h: number; lean: number; cx: number; cy: number; cr: number; seed: number };

export const smooth = (t: number) => {
    const n = Math.min(1, Math.max(0, t));
    return n * n * (3 - 2 * n);
};
export const angleTo = (from: number, to: number) => {
    let d = to - from;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d;
};

// Les crêtes sont générées une seule fois, pour le dessin et la simulation.

export function lay(random: Random): Mountain[] {
    const peaks: Mountain[] = [];
    const add = (x: number, y: number, r: number) => {
        const h = 0.85 + random() * 0.7;
        const lean = (random() - 0.5) * 0.5;
        // La masse visible monte au-dessus du pied : on la heurte là où on la voit.
        peaks.push({ x, y, r, h, lean, cx: x + lean * r * 0.35, cy: y - r * h * 0.36, cr: r * 0.6, seed: Math.floor(random() * 1e6) });
    };
    // Les chaînes du pourtour ferment le pays.
    for (let x = -40; x < WORLD_W + 80; x += 95 + random() * 60) {
        add(x, 70 + random() * 40, 95 + random() * 55);
        add(x + 40, WORLD_H + 10 + random() * 30, 110 + random() * 60);
    }
    for (let y = 120; y < WORLD_H; y += 100 + random() * 60) {
        add(10 + random() * 40, y, 95 + random() * 55);
        add(WORLD_W - 10 - random() * 40, y, 95 + random() * 55);
    }
    // Les massifs de l'intérieur, jamais au centre (le dragon y naît) ni collés les uns aux autres.
    let tries = 0;
    const inner: Mountain[] = [];
    while (inner.length < 20 && tries++ < 900) {
        const r = 55 + random() ** 1.6 * 115;
        const x = 200 + random() * (WORLD_W - 400);
        const y = 240 + random() * (WORLD_H - 400);
        if (Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) < 260) continue;
        if (inner.some(m => Math.hypot(m.x - x, m.y - y) < (m.r + r) * 0.95 + 110)) continue;
        add(x, y, r);
        inner.push(peaks[peaks.length - 1]);
        // Un contrefort, parfois : les massifs se lisent en chaînes.
        if (random() < 0.45) {
            const a = random() * Math.PI * 2;
            add(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.45 + 10, r * (0.45 + random() * 0.25));
        }
    }
    return peaks.sort((a, b) => a.y - b.y);
}

export function steer(heading: number, spin: number, gripping: boolean, target: number | null, dt: number) {
    const desired = target === null ? 0 : Math.max(-TURN, Math.min(TURN, angleTo(heading, target) * 5));
    spin += (desired - spin) * Math.min(1, dt / 150);
    // Deux seuils pour éviter les changements de pose à chaque correction de cap.
    gripping = Math.abs(spin) > TURN * (gripping ? .53 : .71);
    return { spin, gripping, heading: heading + spin * dt / 1000 };
}

export function flightSpeed(eaten: number, spirit = false) {
    return BASE_SPEED * (1 + 0.012 * Math.min(eaten, 28)) * (spirit ? 1.2 : 1);
}

/** Les collisions graves priment sur un frôlement. Les extrémités de la colonne sont exclues. */
export function collision(
    head: { x: number; y: number }, scale: number, peaks: readonly Pick<Mountain, 'cx' | 'cy' | 'cr'>[],
    spineX: Float32Array, spineY: Float32Array,
) {
    const hit = 9 * (1 + scale);
    let close = false;
    for (const peak of peaks) {
        const d = Math.hypot(peak.cx - head.x, peak.cy - head.y) - peak.cr;
        if (d < hit) return 'crash';
        if (d < hit + 26) close = true;
    }
    if (head.x < 20 || head.y < 20 || head.x > WORLD_W - 20 || head.y > WORLD_H - 20) return 'crash';
    const thick = 15 * scale * 1.15 + 5;
    const segments = spineX.length - 1;
    for (let i = Math.round(segments * 0.22); i < segments - 6; i++) {
        if (Math.hypot(spineX[i] - head.x, spineY[i] - head.y) < thick) return 'tail';
    }
    return close ? 'close-call' : null;
}

export const STAR_MS = 6500;
export const GOLDEN_MS = 9000;
export type Pearl = { x: number; y: number; born: number; gold: boolean; bob: number; star?: number };

/** Le dessin et le test de collecte doivent suivre le même flottement. */
export function pearlY(pearl: Pearl, clock: number) {
    return pearl.y + Math.sin(clock / 500 + pearl.bob) * 4;
}
