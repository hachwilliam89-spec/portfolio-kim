import { body, SPINE, type DragonBody } from './dragon-mesh';
import { crest, face } from './guardian-ink';
import { dryArc, seeded } from './ink-brush';
import { MOON, SUN } from './ink-sky';

type Random = () => number;

/** Le plongeon du gardien vers la caméra : GuardianDragon l'écoute et indique d'où part l'encre. */
export const DIVE_EVENT = 'sumi:dragon-dive';
export type DiveDetail = { origin?: { x: number; y: number } };

/**
 * « Le Dragon céleste », cinquième défi de Sumi : un jeu d'arcade en Canvas 2D (plus le corps en WebGL).
 *
 * Le dragon du ciel (le même dessin que sur l'accueil et la 404, dragon-mesh.ts) survole un pays de montagnes
 * au lavis, vu de dessus et un peu de biais. Sa colonne vertébrale suit sa propre trajectoire : le corps serpente
 * derrière la tête, la crinière et les moustaches suivent. Il gobe des perles de lune pour grandir ; la perle
 * dorée lui laisse un instant traverser les montagnes (et sa queue) en laissant une traînée d'encre.
 * Les montagnes et sa propre queue sont les obstacles : au choc, il se disperse en gouttelettes d'encre.
 *
 * Trois calques : le sol (papier, montagnes précalculées, ombre, perles, traînée, crête), le corps (WebGL),
 * l'air (tête, gouttelettes, brumes, lumière du jour ou de la nuit).
 */

export type DragonEvent = 'pearl' | 'gold' | 'golden-pearl' | 'spirit-end' | 'crash' | 'tail' | 'reform' | 'won' | 'lost' | 'close-call';
export type DragonHud = { pearls: number; lives: number; spirit: number; time: number; night: number };
export type DragonOptions = {
    /** Le thème du site : la partie part du jour vers la nuit, ou de la nuit vers l'aube. */
    dark: boolean;
    goal: number;
    lives: number;
    onEvent: (event: DragonEvent) => void;
    onHud: (hud: DragonHud) => void;
};
export type DragonGame = {
    /** Démarre (ou redémarre) une partie. */
    start: () => Promise<void>;
    /** Le dragon cesse d'obéir (partie gagnée, menu ouvert). */
    pause: (on: boolean) => void;
    destroy: () => void;
    /** Position à l'écran où le dragon renaît (pour que l'encre s'y retire en premier). */
    spawnPoint: () => { x: number; y: number };
};

const WORLD_W = 2200;
const WORLD_H = 1500;
/** Taille du dragon au départ (le dessin fait 864 px de long) et vitesse (px du monde par seconde). */
const BASE_SCALE = 0.28;
const BASE_SPEED = 205;
const TURN = 3.4;
/** Durée de l'esprit doré, de la vie d'une perle dorée, et de la renaissance après un choc. */
const SPIRIT_MS = 6500;
const GOLDEN_MS = 9000;
const REFORM_MS = 1500;
const SHIELD_MS = 1300;
const DAY_INK: [number, number, number] = [0.16, 0.13, 0.11];
const NIGHT_INK: [number, number, number] = [0.86, 0.79, 0.68];
const GOLD_INK: [number, number, number] = [0.80, 0.55, 0.16];

/** Pip à cheval sur le dragon : ses planches (384 × 416), selon ce qui arrive. */
const PIP_POSES = {
    ride: '/pip-ink/kim-grimace-libre/05.webp',
    grip: '/pip-ink/kim-grimace-libre/01.webp',
    cheer: '/pip-ink/kim-grimace-libre/02.webp',
    gold: '/pip-ink/kim-grimace-libre/00.webp',
    fright: '/pip-ink/kim-grimace-libre/04.webp',
    dizzy: '/pip-ink/kim-grimace-libre/03.webp',
} as const;
type PipPose = keyof typeof PIP_POSES;
/** Sa vertèbre (juste derrière la crinière) et sa taille dans le monde, au départ. */
const PIP_VERTEBRA = 13;
const PIP_HEIGHT = 31;

type Mountain = { x: number; y: number; r: number; h: number; lean: number; cx: number; cy: number; cr: number; seed: number };
type Pearl = { x: number; y: number; born: number; gold: boolean; bob: number };
type Drop = { x: number; y: number; vx: number; vy: number; r: number; life: number; age: number; stain: boolean };
type Cloud = { x: number; y: number; w: number; h: number; drift: number; seed: number };

const smooth = (t: number) => {
    const n = Math.min(1, Math.max(0, t));
    return n * n * (3 - 2 * n);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixInk = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const css = ([r, g, b]: readonly number[], alpha = 1) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${alpha})`;
const angleTo = (from: number, to: number) => {
    let d = to - from;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d;
};

/** Le papier : du jour (washi chaud) au crépuscule (lavis vermillon pâle), puis à la nuit (encre bleutée). */
const PAPER = [
    [0.955, 0.925, 0.868],
    [0.905, 0.800, 0.690],
    [0.420, 0.330, 0.330],
    [0.085, 0.082, 0.098],
];
function paperAt(n: number) {
    const k = Math.min(PAPER.length - 1.001, Math.max(0, n * (PAPER.length - 1)));
    const i = Math.floor(k);
    return mixInk(PAPER[i], PAPER[i + 1], smooth(k - i));
}

// --- Le pays des montagnes (calculé une fois par partie, peint une fois en deux encres) ---

function lay(random: Random): Mountain[] {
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

/** Une montagne au lavis : pic de biais, ombre sur un flanc, rides au pinceau sec, points de mousse, brume au pied. */
function paintMountain(p: CanvasRenderingContext2D, m: Mountain, ink: readonly number[], night: boolean) {
    const random = seeded(m.seed);
    const { x, y, r, h, lean } = m;
    const top = { x: x + lean * r, y: y - r * h };
    // Silhouette : épaules irrégulières de part et d'autre du pic.
    const left: [number, number][] = [];
    const right: [number, number][] = [];
    const steps = 7;
    for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const bump = (random() - 0.35) * r * 0.16;
        left.push([mix(top.x, x - r, t) - bump * 0.4, mix(top.y, y, t ** 0.8) - bump]);
        const bump2 = (random() - 0.35) * r * 0.16;
        right.push([mix(top.x, x + r, t) + bump2 * 0.4, mix(top.y, y, t ** 0.8) - bump2]);
    }
    const shape = new Path2D();
    shape.moveTo(x - r, y);
    for (let i = left.length - 1; i >= 0; i--) shape.lineTo(left[i][0], left[i][1]);
    shape.lineTo(top.x, top.y);
    for (const point of right) shape.lineTo(point[0], point[1]);
    shape.lineTo(x + r, y);
    shape.ellipse(x, y, r, r * 0.28, 0, 0, Math.PI);
    shape.closePath();

    p.save();
    // Lavis : dense au sommet, qui se perd dans la brume au pied.
    const wash = p.createLinearGradient(0, top.y, 0, y + r * 0.12);
    wash.addColorStop(0, css(ink, night ? 0.5 : 0.62));
    wash.addColorStop(0.45, css(ink, night ? 0.26 : 0.32));
    wash.addColorStop(0.8, css(ink, 0.07));
    wash.addColorStop(1, css(ink, 0));
    p.fillStyle = wash;
    p.fill(shape);
    // Le flanc à l'ombre (la lumière vient de gauche, en haut).
    p.clip(shape);
    const shade = new Path2D();
    shade.moveTo(top.x, top.y);
    for (const point of right) shade.lineTo(point[0], point[1]);
    shade.lineTo(x + r, y + r * 0.3);
    shade.lineTo(top.x + r * 0.1, y + r * 0.3);
    shade.closePath();
    const dark = p.createLinearGradient(0, top.y, 0, y);
    dark.addColorStop(0, css(ink, night ? 0.28 : 0.38));
    dark.addColorStop(1, css(ink, 0));
    p.fillStyle = dark;
    p.fill(shade);
    p.restore();

    // Rides au pinceau sec, du sommet vers le pied.
    const strength = p.globalAlpha;
    p.save();
    p.strokeStyle = css(ink, night ? 0.5 : 0.62);
    p.lineCap = 'round';
    const ridges = 3 + Math.floor(random() * 3);
    for (let k = 0; k < ridges; k++) {
        const side = k === 0 ? 0.15 : (random() - 0.4) * 1.5;
        let px = top.x + side * r * 0.08, py = top.y + 2;
        const tx = x + side * r * 0.7, ty = y - r * 0.08 - random() * r * 0.2;
        const parts = 6;
        for (let i = 1; i <= parts; i++) {
            const t = i / parts;
            const nx = mix(top.x, tx, t) + (random() - 0.5) * r * 0.09;
            const ny = mix(top.y, ty, t) + (random() - 0.5) * r * 0.05;
            p.lineWidth = Math.max(0.5, (1 - t) * (2.4 + r / 70) * (0.5 + random()));
            p.globalAlpha = strength * (0.35 + random() * 0.65);
            p.beginPath();
            p.moveTo(px, py);
            p.lineTo(nx, ny);
            p.stroke();
            px = nx;
            py = ny;
        }
    }
    // Le contour, interrompu : on ne trace que des morceaux, comme un pinceau qui se lève.
    p.globalAlpha = strength;
    const outline = [...[...left].reverse(), [top.x, top.y] as [number, number], ...right];
    for (let i = 0; i < outline.length - 1; i++) {
        if (random() < 0.3) continue;
        p.lineWidth = 0.8 + random() * 2.2;
        p.strokeStyle = css(ink, (night ? 0.45 : 0.55) * (0.5 + random() * 0.5));
        p.beginPath();
        p.moveTo(outline[i][0], outline[i][1]);
        p.lineTo(outline[i + 1][0], outline[i + 1][1]);
        p.stroke();
    }
    // Points de mousse sur les crêtes.
    p.fillStyle = css(ink, night ? 0.55 : 0.7);
    const dots = 5 + Math.floor(random() * 8);
    for (let i = 0; i < dots; i++) {
        const t = random() * 0.6;
        const side = random() < 0.5 ? left : right;
        const point = side[Math.floor(t * side.length)] ?? [top.x, top.y];
        p.beginPath();
        p.ellipse(point[0] + (random() - 0.5) * 8, point[1] + random() * 6, 1 + random() * 2.2, 0.8 + random() * 1.4, random() * 3, 0, Math.PI * 2);
        p.fill();
    }
    p.restore();
}

/** Le papier du pays : grain, quelques lavis d'eau et de champs, puis les montagnes, dans une encre. */
function paintLand(peaks: Mountain[], ink: readonly number[], night: boolean, scale: number, random: Random) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(WORLD_W * scale);
    canvas.height = Math.ceil(WORLD_H * scale);
    const p = canvas.getContext('2d')!;
    p.scale(scale, scale);
    // Grandes taches de lavis pâle : vallées, lacs.
    for (let i = 0; i < 16; i++) {
        const x = random() * WORLD_W, y = random() * WORLD_H, r = 120 + random() * 260;
        const g = p.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, css(ink, night ? 0.05 : 0.055));
        g.addColorStop(1, css(ink, 0));
        p.fillStyle = g;
        p.beginPath();
        p.ellipse(x, y, r, r * 0.55, random() * 0.6 - 0.3, 0, Math.PI * 2);
        p.fill();
    }
    // Un fleuve qui serpente, en un trait mouillé.
    p.strokeStyle = css(ink, 0.06);
    p.lineCap = 'round';
    p.lineWidth = 34;
    p.beginPath();
    let rx = 0, ry = WORLD_H * (0.3 + random() * 0.4);
    p.moveTo(rx, ry);
    while (rx < WORLD_W) {
        rx += 180;
        ry += (random() - 0.5) * 220;
        p.quadraticCurveTo(rx - 90, ry + (random() - 0.5) * 200, rx, ry);
    }
    p.stroke();
    p.lineWidth = 70;
    p.strokeStyle = css(ink, 0.025);
    p.stroke();
    // Les contreforts pâles et leur brume restent dans le décor précalculé, hors des collisions.
    for (const m of peaks) {
        p.save();
        p.translate(m.x, m.y);
        const wash = seeded(m.seed + 27);
        for (const side of [-1, 1]) {
            p.globalAlpha = .12 + wash() * .1;
            paintMountain(p, {
                ...m, x: side * m.r * (.49 + .29 * wash()), y: -.22 * m.r,
                r: m.r * (.48 + .3 * wash()), h: .8 + wash() * .45,
                lean: wash() * .7 - .35, seed: m.seed + side,
            }, ink, night);
        }
        p.globalAlpha = 1;
        const veil = p.createLinearGradient(0, -m.r, 0, 0);
        veil.addColorStop(0, css(ink, 0));
        veil.addColorStop(.7, css(ink, .06));
        veil.addColorStop(1, css(ink, 0));
        p.fillStyle = veil;
        p.beginPath();
        p.ellipse(0, -m.r * .4, m.r * 1.6, m.r * .28, -.08, 0, Math.PI * 2);
        p.fill();
        p.restore();
    }
    for (const m of peaks) paintMountain(p, m, ink, night);
    return canvas;
}

/** Une brume : quelques bouffées de lavis, peintes une fois. */
function paintCloud(w: number, h: number, seed: number) {
    const random = seeded(seed);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const p = canvas.getContext('2d')!;
    for (let i = 0; i < 9; i++) {
        const x = w * (0.2 + random() * 0.6), y = h * (0.3 + random() * 0.4), r = h * (0.25 + random() * 0.3);
        const g = p.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        p.fillStyle = g;
        p.fillRect(0, 0, w, h);
    }
    return canvas;
}

/** Le même papier et les mêmes réserves que dans le ciel du portfolio.
 * On peint une fois les deux calques : l’astre reste fixe, le pinceau suit le sens de la spirale. */
function victoryArt(moon: boolean) {
    const layer = () => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 384;
        const ctx = canvas.getContext('2d')!;
        ctx.translate(192, 192);
        ctx.scale(2, 2);
        return ctx;
    };
    const sky = layer();
    sky.scale(.61, .61);
    sky.translate(-1180, -230);
    const fill = (path: string, color: string) => {
        sky.fillStyle = color;
        sky.fill(new Path2D(path));
    };
    const disc = sky.createLinearGradient(1150, 156, 1200, 306);
    disc.addColorStop(0, moon ? '#655245' : '#f78b59');
    disc.addColorStop(1, moon ? '#352b2e' : '#aa2c16');
    sky.fillStyle = disc;
    sky.fill(new Path2D(SUN.disc));
    fill(SUN.pools, moon ? '#ffebbd22' : '#8a241055');
    fill(SUN.grains, '#8a241033');
    SUN.grain.forEach((group, i) => fill(group, ['#fff8df75', '#fff8df54', '#fff8df31'][i]));
    if (moon) fill(MOON, '#fff1cb');

    const ring = layer();
    const strokes = dryArc(seeded(20261221), [0, 0], 0, 352,
        t => 61 + 1.6 * Math.sin(t * 11), t => 9 * (1 - .85 * t), {
            bristle: 1.25, dryness: t => .06 + .66 * t * t, streaks: 3, steps: 100,
        });
    for (const [i, stroke] of strokes.entries()) {
        ring.fillStyle = i % 2 ? '#f5bc62be' : '#bd7734ce';
        ring.fill(new Path2D(stroke.d));
    }
    return { sky: sky.canvas, ring: ring.canvas };
}

// --- La colonne : quelles tranches du dessin s'allongent quand il grandit ---

const COLUMNS = SPINE.columns;
const SEGMENTS = SPINE.segments;
const BEFORE = SPINE.before;
const HEAD_SEGMENTS = Math.round(SPINE.head * SEGMENTS);
/** Les tranches du corps sans pattes ni tête ni touffe : là seulement le dragon s'allonge. */
const STRETCHY = (() => {
    const out = new Float32Array(COLUMNS);
    let x = SPINE.anchor[0];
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

export function celestialDragon(
    layers: { ground: HTMLCanvasElement; flesh: HTMLCanvasElement; air: HTMLCanvasElement },
    options: DragonOptions,
): DragonGame {
    const { ground, flesh, air } = layers;
    const REACTIONS: Partial<Record<DragonEvent, [PipPose, number]>> = {
        pearl: ['cheer', 900], gold: ['gold', 1800], 'spirit-end': ['fright', 900], 'close-call': ['fright', 900],
        reform: ['dizzy', 2600], won: ['gold', 3600],
    };
    const emit = (event: DragonEvent) => {
        const reaction = REACTIONS[event];
        if (reaction) react(reaction[0], reaction[1]);
        if (event === 'won' || event === 'lost') publish();
        options.onEvent(event);
    };
    const g = ground.getContext('2d', { alpha: false })!;
    const a = air.getContext('2d')!;
    const gl = flesh.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });

    let dragon: DragonBody | null = null;
    let art: Promise<void> | null = null;
    const pip: Partial<Record<PipPose, HTMLImageElement>> = {};
    let pipPose: PipPose = 'ride';
    let pipUntil = 0;
    const loadArt = () => art ??= (async () => {
        const image = new Image();
        image.src = '/yokai/dragon-vol.webp';
        // Les poses de Pip arrivent à leur rythme : il monte en selle dès que la sienne est là.
        for (const [pose, src] of Object.entries(PIP_POSES)) {
            const sprite = new Image();
            sprite.src = src;
            sprite.decode().then(() => { pip[pose as PipPose] = sprite; }).catch(() => {});
        }
        await image.decode();
        if (gl) dragon = body(gl, image);
    })();
    /** Pip réagit un moment, puis se remet en selle. */
    const react = (pose: PipPose, ms: number) => {
        pipPose = pose;
        pipUntil = clock + ms;
    };

    // Écran : zoom (le monde paraît plus petit sur téléphone), densité de pixels plafonnée pour Safari et Firefox.
    let vw = 0, vh = 0, dpr = 1, zoom = 1, landScale = 1;
    function measure() {
        vw = air.clientWidth || window.innerWidth;
        vh = air.clientHeight || window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, vw < 700 ? 2 : 1.5);
        zoom = Math.min(1.25, Math.max(0.58, Math.min(vw / 980, vh / 640)));
        for (const canvas of [ground, flesh, air]) {
            canvas.width = Math.round(vw * dpr);
            canvas.height = Math.round(vh * dpr);
        }
    }

    // État de la partie.
    let peaks: Mountain[] = [];
    let dayLand: HTMLCanvasElement | null = null;
    let nightLand: HTMLCanvasElement | null = null;
    let clouds: (Cloud & { art: HTMLCanvasElement })[] = [];
    let pearls: Pearl[] = [];
    let drops: Drop[] = [];
    let flies: { x: number; y: number; phase: number }[] = [];
    let ink: { x: number; y: number; at: number }[] = [];
    const head = { x: WORLD_W / 2, y: WORLD_H / 2 };
    const cam = { x: 0, y: 0 };
    let heading = -Math.PI / 2;
    let spin = 0;
    let gripping = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const orbit = { x: 0, y: 0, angle: 0, side: 1 };
    const radius = 94;
    const victory = victoryArt(!options.dark);
    function crown() {
        // Le cercle part de la tangente de vol, du côté qui laisse le plus de ciel.
        orbit.side = Math.cos(heading) * (WORLD_H / 2 - head.y) - Math.sin(heading) * (WORLD_W / 2 - head.x) > 0 ? 1 : -1;
        orbit.angle = heading - orbit.side * Math.PI / 2;
        orbit.x = head.x - radius * Math.cos(orbit.angle);
        orbit.y = head.y - radius * Math.sin(orbit.angle);
        spiritUntil = shieldUntil = -1;
        ink = [];
        pearls = [];
    }
    let roll = 1;
    let eaten = 0;
    let lives = options.lives;
    let clock = 0;
    let playTime = 0;
    let spiritUntil = -1;
    let goldenEaten = -Infinity;
    let goldenDue = 4;
    let state: 'flying' | 'scattered' | 'reforming' | 'won' | 'lost' = 'flying';
    let stateAt = 0;
    let shieldUntil = 0;
    let paused = true;
    let random: Random = seeded(1);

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
            trailX.push(head.x - Math.cos(heading) * d);
            trailY.push(head.y - Math.sin(heading) * d);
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

    // La colonne du moment : longueurs des tranches, angles, points dans le monde.
    const steps = new Float32Array(COLUMNS);
    const angles = new Float32Array(SEGMENTS);
    const brush = new Float32Array(2 * (SEGMENTS + 1));
    const spineX = new Float32Array(SEGMENTS + 1);
    const spineY = new Float32Array(SEGMENTS + 1);
    const growth = () => Math.min(1, eaten / options.goal);
    const scale = () => BASE_SCALE * (1 + 0.22 * growth());
    function pose() {
        const s = scale();
        const stretch = 1.15 * growth();
        for (let c = 0; c < COLUMNS; c++) steps[c] = SPINE.step * (1 + stretch * STRETCHY[c]);
        // Les points de la trajectoire derrière la tête, à la distance de chaque vertèbre.
        let j = trailX.length - 1;
        let distance = 0;
        spineX[0] = head.x;
        spineY[0] = head.y;
        for (let i = 1; i <= SEGMENTS; i++) {
            distance += steps[i - 1 + BEFORE] * s;
            const target = travelled - distance + Math.hypot(head.x - trailX[trailX.length - 1], head.y - trailY[trailY.length - 1]);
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
        const amplitude = state === 'won' ? .36 - .24 * smooth((clock - stateAt) / 850) : .36;
        for (let i = 0; i < SEGMENTS; i++) {
            const base = Math.atan2(spineY[i + 1] - spineY[i], spineX[i + 1] - spineX[i]);
            angles[i] = base + amplitude * SWAY[i] * Math.sin(clock / 330 - i * 0.16);
        }
        // Le corps réel (avec l'ondulation), pour les chocs et l'ombre.
        for (let i = 0; i < SEGMENTS; i++) {
            spineX[i + 1] = spineX[i] + Math.cos(angles[i]) * steps[i + BEFORE] * s;
            spineY[i + 1] = spineY[i] + Math.sin(angles[i]) * steps[i + BEFORE] * s;
        }
    }

    // --- Commandes : souris (le dragon suit le pointeur), doigt (manette virtuelle), clavier ---
    const keys = new Set<string>();
    let pointer: { x: number; y: number } | null = null;
    let stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null;
    function clearInput() {
        keys.clear();
        pointer = null;
        stick = null;
    }
    const onKey = (event: KeyboardEvent) => {
        if (paused || event.metaKey || event.ctrlKey || event.altKey) return;
        const key = event.key.toLowerCase();
        if (!['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'z', 'q'].includes(key)) return;
        if (event.type === 'keydown') {
            keys.add(key);
            pointer = null;
            event.preventDefault();
        } else keys.delete(key);
    };
    const onDown = (event: PointerEvent) => {
        if (paused || !event.isPrimary || event.pointerType === 'mouse') return;
        pointer = null;
        air.setPointerCapture(event.pointerId);
        stick = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
    };
    const onMove = (event: PointerEvent) => {
        if (paused) return;
        if (event.pointerType === 'mouse') {
            pointer = { x: event.clientX, y: event.clientY };
            return;
        }
        if (stick && event.pointerId === stick.id) {
            stick.dx = event.clientX - stick.x;
            stick.dy = event.clientY - stick.y;
            // La manette suit le doigt quand il s'éloigne trop : on peut tourner en rond sans lever le pouce.
            const len = Math.hypot(stick.dx, stick.dy);
            if (len > 70) {
                stick.x += stick.dx * (1 - 70 / len);
                stick.y += stick.dy * (1 - 70 / len);
            }
        }
    };
    const onUp = (event: PointerEvent) => {
        if (stick && event.pointerId === stick.id) stick = null;
    };
    const onLeave = () => { pointer = null; };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    air.addEventListener('pointerdown', onDown);
    air.addEventListener('pointermove', onMove);
    air.addEventListener('pointerup', onUp);
    air.addEventListener('pointercancel', onUp);
    air.addEventListener('pointerleave', onLeave);

    // Pilote automatique (développement seulement : vidéos et tests).
    let autopilot = false;
    if (process.env.NODE_ENV !== 'production') {
        (window as unknown as { __celestial?: object }).__celestial = {
            autopilot: (on: boolean) => { autopilot = on; },
            eat: (count: number) => { eaten = Math.min(options.goal - 1, eaten + count); },
            golden: () => { goldenDue = eaten; },
        };
    }
    function steer() {
        const gold = pearls.find(p => p.gold);
        const target = gold ?? pearls.reduce<Pearl | null>((best, p) => !best || Math.hypot(p.x - head.x, p.y - head.y) < Math.hypot(best.x - head.x, best.y - head.y) ? p : best, null);
        const aim = target ? Math.atan2(target.y - head.y, target.x - head.x) : heading;
        const spirit = clock < spiritUntil;
        let best = heading, score = -Infinity;
        for (let k = -14; k <= 14; k++) {
            const t = heading + k * 0.16;
            let value = -Math.abs(angleTo(t, aim)) - Math.abs(k) * 0.01;
            for (let d = 30; d <= 260; d += 23) {
                const x = head.x + Math.cos(t) * d, y = head.y + Math.sin(t) * d;
                const blocked = x < 60 || y < 60 || x > WORLD_W - 60 || y > WORLD_H - 60
                    || (!spirit && peaks.some(m => Math.hypot(m.cx - x, m.cy - y) < m.cr + 26));
                if (blocked) {
                    value -= (300 - d) / 25;
                    break;
                }
            }
            if (value > score) {
                score = value;
                best = t;
            }
        }
        return best;
    }

    function wanted(): number | null {
        if (autopilot) return steer();
        let kx = 0, ky = 0;
        if (keys.has('arrowleft') || keys.has('a') || keys.has('q')) kx -= 1;
        if (keys.has('arrowright') || keys.has('d')) kx += 1;
        if (keys.has('arrowup') || keys.has('w') || keys.has('z')) ky -= 1;
        if (keys.has('arrowdown') || keys.has('s')) ky += 1;
        if (kx || ky) return Math.atan2(ky, kx);
        if (stick && Math.hypot(stick.dx, stick.dy) > 10) return Math.atan2(stick.dy, stick.dx);
        if (pointer) {
            const rect = air.getBoundingClientRect();
            const sx = (head.x - cam.x) * zoom + rect.left, sy = (head.y - cam.y) * zoom + rect.top;
            if (Math.hypot(pointer.x - sx, pointer.y - sy) > 26) return Math.atan2(pointer.y - sy, pointer.x - sx);
        }
        return null;
    }

    // --- Monde ---
    function freeSpot(margin: number, avoid?: { x: number; y: number; d: number }) {
        for (let tries = 0; tries < 400; tries++) {
            const x = 180 + random() * (WORLD_W - 360);
            const y = 200 + random() * (WORLD_H - 380);
            if (peaks.some(m => Math.hypot(m.cx - x, m.cy - y) < m.cr + margin)) continue;
            if (pearls.some(p => Math.hypot(p.x - x, p.y - y) < 150)) continue;
            if (avoid && Math.hypot(avoid.x - x, avoid.y - y) < avoid.d) continue;
            return { x, y };
        }
        return { x: WORLD_W / 2, y: WORLD_H / 2 };
    }
    function scatterPearls() {
        while (pearls.filter(p => !p.gold).length < 3) {
            const spot = freeSpot(46, { x: head.x, y: head.y, d: 260 });
            pearls.push({ ...spot, born: clock, gold: false, bob: random() * 6 });
        }
    }

    function build() {
        random = seeded((Date.now() & 0xffff) + 7);
        peaks = lay(random);
        landScale = Math.min(1.25, zoom * dpr);
        dayLand = paintLand(peaks, DAY_INK, false, landScale, seeded(11));
        nightLand = paintLand(peaks, NIGHT_INK, true, landScale, seeded(11));
        clouds = Array.from({ length: 7 }, (_, i) => {
            const w = 360 + random() * 380, h = 150 + random() * 120;
            return { x: random() * WORLD_W, y: random() * WORLD_H, w, h, drift: 6 + random() * 10, seed: i * 31 + 5, art: paintCloud(Math.round(w / 2), Math.round(h / 2), i * 31 + 5) };
        });
        flies = Array.from({ length: 26 }, () => ({ x: random() * WORLD_W, y: random() * WORLD_H, phase: random() * 100 }));
    }

    // --- Événements de jeu ---
    function scatter() {
        state = 'scattered';
        stateAt = clock;
        const s = scale();
        const speed = BASE_SPEED * (1 + 0.012 * eaten);
        const vx = Math.cos(heading) * speed * 0.35, vy = Math.sin(heading) * speed * 0.35;
        for (let i = 0; i <= SEGMENTS; i++) {
            const nxa = i < SEGMENTS ? angles[i] : angles[SEGMENTS - 1];
            const nx = -Math.sin(nxa), ny = Math.cos(nxa);
            const per = i < HEAD_SEGMENTS + 4 ? 9 : 5;
            for (let k = 0; k < per; k++) {
                const off = (random() * 2 - 1) * 20 * s;
                const burst = 40 + random() * 260;
                const dir = random() * Math.PI * 2;
                drops.push({
                    x: spineX[i] + nx * off, y: spineY[i] + ny * off,
                    vx: vx + Math.cos(dir) * burst + nx * off * 3, vy: vy + Math.sin(dir) * burst + ny * off * 3,
                    r: (0.8 + random() ** 2 * 4.2) * (1 + s), life: 0.7 + random() * 1.5, age: 0, stain: random() < 0.18,
                });
            }
        }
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
        heading = best;
        spin = 0;
        roll = Math.cos(heading) > 0 ? -1 : 1;
        resetTrail();
        state = 'reforming';
        stateAt = clock;
        shieldUntil = clock + REFORM_MS + SHIELD_MS;
    }

    function update(dt: number) {
        clock += dt;
        if (state === 'flying' || state === 'reforming') playTime += paused || state === 'reforming' ? 0 : dt;
        // Gouttelettes : elles fusent, freinent, puis sèchent (quelques-unes restent en taches).
        for (const d of drops) {
            d.age += dt / 1000;
            const drag = Math.exp(-2.6 * dt / 1000);
            d.vx *= drag;
            d.vy *= drag;
            d.x += d.vx * dt / 1000;
            d.y += d.vy * dt / 1000;
        }
        drops = drops.filter(d => d.age < (d.stain ? 7 : d.life));
        ink = ink.filter(dot => clock - dot.at < 2600);
        if (state === 'scattered') {
            if (clock - stateAt > 1500) {
                if (lives > 0) {
                    reform();
                    emit('reform');
                } else if (state === 'scattered') {
                    state = 'lost';
                    emit('lost');
                }
            }
            return;
        }
        if (state === 'lost') return;
        if (state === 'reforming' && clock - stateAt > REFORM_MS) state = 'flying';

        const spirit = clock < spiritUntil;
        // Pilotage : on vise une direction, le dragon y tourne avec un peu d'inertie.
        const target = paused || state === 'won' ? null : wanted();
        const desired = target === null ? 0 : Math.max(-TURN, Math.min(TURN, angleTo(heading, target) * 5));
        spin += (desired - spin) * Math.min(1, dt / 150);
        // Il relâche sa prise plus tard qu’il ne la serre, sans alterner de pose à chaque correction.
        gripping = Math.abs(spin) > TURN * (gripping ? .53 : .71);
        heading += spin * dt / 1000;
        const speed = (state === 'reforming' ? 0.35 + 0.65 * smooth((clock - stateAt) / REFORM_MS) : 1)
            * BASE_SPEED * (1 + 0.012 * eaten) * (spirit ? 1.2 : 1);
        if (state === 'won') {
            if (reduced.matches) return;
            const elapsed = clock - stateAt;
            const angle = orbit.angle + orbit.side * elapsed * .00248;
            const r = radius - 46 * smooth((elapsed - 1350) / 1850);
            head.x = orbit.x + r * Math.cos(angle);
            head.y = orbit.y + r * Math.sin(angle);
            heading = angle + orbit.side * Math.PI / 2;
        } else {
            head.x += Math.cos(heading) * speed * dt / 1000;
            head.y += Math.sin(heading) * speed * dt / 1000;
        }
        // L’esprit traverse les crêtes, mais rebondit au bord du rouleau.
        if (spirit || clock < shieldUntil) {
            if (head.x < 22 || head.x > WORLD_W - 22) heading = Math.PI - heading;
            if (head.y < 22 || head.y > WORLD_H - 22) heading = -heading;
            head.x = Math.max(22, Math.min(WORLD_W - 22, head.x));
            head.y = Math.max(22, Math.min(WORLD_H - 22, head.y));
        }
        // Il roule sur lui-même pour garder les pattes vers le bas de l'écran.
        const cos = Math.cos(heading);
        const want = cos > 0.3 ? -1 : cos < -0.3 ? 1 : Math.sign(roll) || 1;
        roll += (want - roll) * Math.min(1, dt / 210);
        pushTrail();
        pose();
        if (spirit) ink.push({ x: spineX[2], y: spineY[2], at: clock });
        if (clock - dt < spiritUntil - 1300 && clock >= spiritUntil - 1300) emit('spirit-end');

        if (state === 'won') return;
        // Perles.
        const s = scale();
        const reach = 30 * s + 16;
        for (const pearl of pearls) {
            const px = pearl.x, py = pearl.y + Math.sin(clock / 500 + pearl.bob) * 4;
            if (Math.hypot(px - head.x, py - head.y) > reach) continue;
            pearl.born = -1;
            if (pearl.gold) {
                spiritUntil = clock + SPIRIT_MS;
                goldenEaten = clock;
                emit('gold');
            } else {
                eaten++;
                emit('pearl');
                if (eaten >= options.goal) {
                    state = 'won';
                    stateAt = clock;
                    crown();
                    emit('won');
                    break;
                }
            }
        }
        pearls = pearls.filter(p => p.born >= 0 && (!p.gold || clock - p.born < GOLDEN_MS));
        if (state !== 'won') scatterPearls();
        if (state !== 'won' && eaten >= goldenDue && !pearls.some(p => p.gold)) {
            goldenDue += 4;
            const spot = freeSpot(60, { x: head.x, y: head.y, d: 300 });
            pearls.push({ ...spot, born: clock, gold: true, bob: 0 });
            emit('golden-pearl');
        }
        if (state !== 'flying' || clock < shieldUntil || spirit) return;
        // Chocs : les montagnes (là où on voit leur masse), les bords du pays, sa propre queue.
        const hit = 9 * (1 + s);
        let close = false;
        for (const m of peaks) {
            const d = Math.hypot(m.cx - head.x, m.cy - head.y) - m.cr;
            if (d < hit) {
                lives--;
                scatter();
                emit('crash');
                return;
            }
            if (d < hit + 26) close = true;
        }
        if (head.x < 20 || head.y < 20 || head.x > WORLD_W - 20 || head.y > WORLD_H - 20) {
            lives--;
            scatter();
            emit('crash');
            return;
        }
        const thick = 15 * s * 1.15 + 5;
        for (let i = Math.round(SEGMENTS * 0.22); i < SEGMENTS - 6; i++) {
            if (Math.hypot(spineX[i] - head.x, spineY[i] - head.y) < thick) {
                lives--;
                scatter();
                emit('tail');
                return;
            }
        }
        if (close && clock - lastClose > 2500) {
            lastClose = clock;
            emit('close-call');
        }
    }
    let lastClose = 0;

    // --- Rendu ---
    function cycle() {
        const t = smooth(eaten / options.goal + (state === 'won' ? smooth((clock - stateAt) / 1500) * 0.05 : 0));
        return options.dark ? 1 - t * 0.72 : t;
    }

    function render(dt = 0) {
        const n = cycle();
        const night = smooth((n - 0.45) / 0.4);
        const paper = paperAt(n);
        const inkTone = mixInk(DAY_INK, NIGHT_INK, night);
        const spirit = clock < spiritUntil;
        const spiritFade = spirit ? Math.min(1, (spiritUntil - clock) / 900) : 0;
        const flicker = spirit && spiritUntil - clock < 1400 ? 0.5 + 0.5 * Math.cos(clock / 60) : 1;

        // Caméra : en avance sur le dragon, bornée au pays.
        const viewW = vw / zoom, viewH = vh / zoom;
        const finale = state === 'won' && !reduced.matches;
        const age = clock - stateAt;
        const center = finale ? smooth(age / 850) : 0;
        const lead = 90;
        const goalX = head.x + Math.cos(heading) * lead - viewW / 2;
        const goalY = head.y + Math.sin(heading) * lead - viewH / 2;
        const clampX = (x: number) => viewW >= WORLD_W ? (WORLD_W - viewW) / 2 : Math.max(0, Math.min(WORLD_W - viewW, x));
        const clampY = (y: number) => viewH >= WORLD_H ? (WORLD_H - viewH) / 2 : Math.max(0, Math.min(WORLD_H - viewH, y));
        const follow = 1 - 0.92 ** (dt * 0.06);
        cam.x += (mix(clampX(goalX), orbit.x - viewW / 2, center) - cam.x) * follow;
        cam.y += (mix(clampY(goalY), orbit.y - viewH / 2, center) - cam.y) * follow;
        const R = zoom * dpr;

        // Sol.
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = css(paper);
        g.fillRect(0, 0, ground.width, ground.height);
        if (dayLand && nightLand) {
            // En fin de partie la caméra suit l’astre, mais le papier reste dans le cadre du rouleau.
            const sx = clampX(cam.x) * landScale, sy = clampY(cam.y) * landScale;
            const sw = viewW * landScale, sh = viewH * landScale;
            const contrast = 1 - .52 * center;
            if (night < 1) {
                g.globalAlpha = (1 - night) * contrast;
                g.drawImage(dayLand, sx, sy, sw, sh, 0, 0, ground.width, ground.height);
            }
            if (night > 0) {
                g.globalAlpha = night * contrast;
                g.drawImage(nightLand, sx, sy, sw, sh, 0, 0, ground.width, ground.height);
            }
            g.globalAlpha = 1;
        }
        g.setTransform(R, 0, 0, R, -cam.x * R, -cam.y * R);
        const s = scale();
        const visible = state !== 'scattered' && state !== 'lost';
        const born = state === 'reforming' ? smooth((clock - stateAt) / REFORM_MS) : finale ? 1 - smooth((age - 2520) / 760) : 1;
        const bank = !reduced.matches && state === 'flying' ? smooth((Math.abs(spin) / TURN - .36) / .56) : 0;
        if (finale) {
            g.save();
            g.translate(orbit.x, orbit.y);
            g.globalAlpha = smooth(age / 470);
            const glow = g.createRadialGradient(0, 0, 16, 0, 0, 186);
            glow.addColorStop(0, '#ffdc87cc');
            glow.addColorStop(1, '#ffc24a00');
            g.fillStyle = glow;
            g.fillRect(-186, -186, 372, 372);
            const extent = 72 + 24 * smooth(age / 900);
            g.drawImage(victory.sky, -extent, -extent, extent * 2, extent * 2);
            // Le premier trait part de la tête. Une ouverture de papier demeure à la fin.
            g.rotate(orbit.angle);
            g.scale(1, orbit.side);
            g.save();
            g.beginPath();
            g.moveTo(0, 0);
            g.arc(0, 0, 90, 0, Math.min(2 * Math.PI, age * .00248));
            g.clip();
            g.drawImage(victory.ring, -96, -96, 192, 192);
            g.restore();
            // À la dissolution, les derniers grains d’or s’éloignent puis s’éteignent sans revenir.
            const release = smooth((age - 2320) / 1150);
            g.fillStyle = night > .5 ? '#ffda8e' : '#ae602d';
            for (let k = 0; k < 26; k++) {
                const angle = k * 2.4 + age * .00058 + .28 * release;
                const r = 63 + (k * 17) % 70 + release * (30 + (k * 11) % 90);
                g.globalAlpha = (1 - release) * smooth(age / 650) * (.65 + .3 * Math.sin(k + age / 220));
                g.beginPath();
                g.ellipse(r * Math.cos(angle), r * Math.sin(angle), .65 + k % 2, 1 + k % 4, angle, 0, 2 * Math.PI);
                g.fill();
            }
            g.restore();
        }
        // Filets effilés à l'extérieur du virage, le long de la colonne réelle.
        if (bank > 0) {
            g.save();
            // Une silhouette par filet, sans raccords sombres entre les segments.
            for (let k = 0; k < 3; k++) {
                const end = Math.floor(SEGMENTS * (.54 - k * .08));
                const start = HEAD_SEGMENTS + k * 2;
                g.beginPath();
                for (let j = 0; j <= 2 * (end - start); j++) {
                    const i = end - Math.abs(end - start - j);
                    const t = (i - start) / (end - start);
                    const edge = j <= end - start ? 1 : -1;
                    const width = Math.sin(t * Math.PI) * (1.3 - k * .35) * (1 - .7 * t);
                    const offset = Math.sign(spin) * (22 + k * 7 + t * 9) + edge * width;
                    const angle = angles[i - 1] + angleTo(angles[i - 1], angles[i]) / 2;
                    g.lineTo(spineX[i] - Math.sin(angle) * offset, spineY[i] + Math.cos(angle) * offset);
                }
                g.fillStyle = css(inkTone, bank * (.48 - .1 * k));
                g.fill();
            }
            g.restore();
        }

        // Traînée d'encre de l'esprit doré.
        if (ink.length > 1) {
            g.lineCap = 'round';
            for (let i = 1; i < ink.length; i++) {
                const age = (clock - ink[i].at) / 2600;
                if (Math.hypot(ink[i].x - ink[i - 1].x, ink[i].y - ink[i - 1].y) > 60) continue;
                g.strokeStyle = css(inkTone, 0.42 * (1 - age) ** 1.5);
                g.lineWidth = (22 * s + 3) * (1 - age * 0.6) * (0.75 + 0.25 * Math.sin(i * 1.7));
                g.beginPath();
                g.moveTo(ink[i - 1].x, ink[i - 1].y);
                g.lineTo(ink[i].x, ink[i].y);
                g.stroke();
            }
        }
        // Perles.
        for (const pearl of pearls) {
            const y = pearl.y + Math.sin(clock / 500 + pearl.bob) * 4;
            const appear = smooth((clock - pearl.born) / 500);
            const fading = pearl.gold ? 1 - smooth((clock - pearl.born - GOLDEN_MS + 1600) / 1600) : 1;
            const r = (pearl.gold ? 12 : 10) * appear;
            const halo = g.createRadialGradient(pearl.x, y, 0, pearl.x, y, r * (3.4 + night * 1.6));
            halo.addColorStop(0, pearl.gold ? `rgba(255,196,84,${0.6 * fading})` : night > 0.5 ? `rgba(255,246,214,${0.8 * fading})` : `rgba(255,255,255,${0.9 * fading})`);
            halo.addColorStop(1, 'rgba(255,240,200,0)');
            g.fillStyle = halo;
            g.beginPath();
            g.arc(pearl.x, y, r * 5, 0, Math.PI * 2);
            g.fill();
            const body = g.createRadialGradient(pearl.x - r * 0.35, y - r * 0.4, r * 0.1, pearl.x, y, r);
            body.addColorStop(0, pearl.gold ? '#fff3c4' : '#fffdf4');
            body.addColorStop(0.6, pearl.gold ? '#e8a73a' : '#eee3c8');
            body.addColorStop(1, pearl.gold ? '#a8641a' : '#c4b28c');
            g.globalAlpha = fading;
            g.fillStyle = body;
            g.beginPath();
            g.arc(pearl.x, y, r, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = css(inkTone, 0.5);
            g.lineWidth = 1;
            g.stroke();
            if (pearl.gold) {
                // Rayons au pinceau qui tournent lentement.
                g.strokeStyle = 'rgba(214,150,40,.8)';
                g.lineWidth = 1.6;
                for (let k = 0; k < 6; k++) {
                    const t = clock / 900 + k * Math.PI / 3;
                    g.beginPath();
                    g.moveTo(pearl.x + Math.cos(t) * r * 1.5, y + Math.sin(t) * r * 1.5);
                    g.lineTo(pearl.x + Math.cos(t) * r * 2.3, y + Math.sin(t) * r * 2.3);
                    g.stroke();
                }
            }
            g.globalAlpha = 1;
        }
        // Ombre portée du dragon : on le voit voler au-dessus du pays.
        if (visible && born > 0.2) {
            g.save();
            g.translate(24, 46);
            g.strokeStyle = css(inkTone.map(v => v * 0.4), 0.13 * born);
            g.lineCap = 'round';
            g.lineJoin = 'round';
            g.lineWidth = 15 * s * 1.6;
            g.beginPath();
            g.moveTo(spineX[0], spineY[0]);
            for (let i = 1; i < SEGMENTS - 4; i++) g.lineTo(spineX[i], spineY[i]);
            g.stroke();
            g.restore();
        }

        // Corps (WebGL) : un seul dessin plié le long de la colonne.
        const tint = spirit ? mixInk(inkTone, GOLD_INK, 0.75 * spiritFade * flicker) : inkTone;
        if (gl) {
            if (dragon && visible) {
                const S = s * R;
                const hx = (head.x - cam.x) * R, hy = (head.y - cam.y) * R;
                const [ax, ay] = SPINE.anchor;
                dragon.bend(angles, steps, tint, [ax - hx / S, ay - hy / S, flesh.width / S, flesh.height / S], born, 0, roll < 0 ? Math.min(-0.12, roll) : Math.max(0.12, roll));
            } else {
                gl.clearColor(0, 0, 0, 0);
                gl.clear(gl.COLOR_BUFFER_BIT);
            }
        }
        // Crête (sous le corps, sur le calque du sol) et tête (au-dessus, sur le calque de l'air).
        a.setTransform(1, 0, 0, 1, 0, 0);
        a.clearRect(0, 0, air.width, air.height);
        a.setTransform(R, 0, 0, R, -cam.x * R, -cam.y * R);
        if (visible) {
            // Sans WebGL, même colonne vertébrale, même crinière et même cavalier.
            const spine = dragon?.spine ?? brush;
            if (!dragon) {
                a.save();
                a.strokeStyle = css(tint);
                a.globalAlpha = born;
                a.lineCap = 'round';
                for (let i = 0; i <= SEGMENTS; i++) {
                    brush[i * 2] = SPINE.anchor[0] + (spineX[i] - head.x) / s;
                    brush[i * 2 + 1] = SPINE.anchor[1] + (spineY[i] - head.y) / s;
                    if (!i) continue;
                    a.lineWidth = (4 + 26 * (1 - (i / SEGMENTS) ** 3)) * s;
                    a.beginPath();
                    a.moveTo(spineX[i - 1], spineY[i - 1]);
                    a.lineTo(spineX[i], spineY[i]);
                    a.stroke();
                }
                a.restore();
            }
            const r = roll < 0 ? Math.min(-0.12, roll) : Math.max(0.12, roll);
            g.save();
            g.translate(head.x, head.y);
            g.scale(s, s);
            g.globalAlpha = 0.9 * born;
            g.fillStyle = css(tint);
            crest(g, spine, clock, r);
            g.restore();
            a.save();
            a.translate(head.x, head.y);
            a.scale(s, s);
            a.globalAlpha = born;
            a.fillStyle = css(tint);
            const turn = angles[HEAD_SEGMENTS];
            a.rotate(turn);
            a.scale(1, r);
            a.rotate(-turn);
            const flash = clock - goldenEaten < 900 ? 4310 + (clock - goldenEaten) : 500 + (clock % 3000);
            face(a, spine, clock, 1, night > 0.5, 0, flash);
            a.restore();
            // Pip à cheval, juste derrière la crinière : il reste droit, se balance avec le corps.
            const pose = gripping && bank > 0 ? 'grip' : clock < pipUntil ? pipPose : 'ride';
            const sprite = pip[pose] ?? pip.ride;
            if (sprite) {
                const i = PIP_VERTEBRA;
                const along = Math.atan2(spineY[i + 1] - spineY[i], spineX[i + 1] - spineX[i]);
                const height = PIP_HEIGHT * s / BASE_SCALE;
                const width = height * sprite.width / sprite.height;
                const jump = pose === 'fright' ? 6 * Math.sin(Math.PI * smooth((pipUntil - clock) / 900))
                    : pose === 'cheer' || pose === 'gold' ? 3 * Math.abs(Math.sin(clock / 120)) : 0;
                const bob = reduced.matches ? 0 : (Math.sin(clock / 170) * 1.4 - jump) * (1 - bank);
                a.save();
                a.globalAlpha = born;
                a.translate(spineX[i], spineY[i] + bob + bank * height * .16);
                a.rotate(-Math.sign(spin) * bank * .38);
                a.rotate(Math.max(-0.3, Math.min(0.3, Math.sin(along) * Math.cos(along) * 0.6)) + (pose === 'dizzy' ? Math.sin(clock / 140) * 0.15 : 0));
                // Ombre douce sous lui, sur le dos du dragon.
                a.fillStyle = 'rgba(0,0,0,.18)';
                a.beginPath();
                a.ellipse(0, 0, width * 0.34, height * 0.08, 0, 0, Math.PI * 2);
                a.fill();
                a.drawImage(sprite, -width / 2, -height * 0.86, width, height);
                if (bank > 0) {
                    // Les mèches passent entre les pattes, qui se referment devant la crinière.
                    a.scale(width, height);
                    a.globalAlpha = born * bank;
                    a.fillStyle = css(tint);
                    a.beginPath();
                    a.moveTo(-.32, .03);
                    a.quadraticCurveTo(-.19, -.04, -.32, -.21);
                    a.lineTo(-.08, -.11);
                    a.lineTo(-.15, -.27);
                    a.quadraticCurveTo(.12, -.11, .26, -.21);
                    a.lineTo(.32, .03);
                    a.fill();
                    a.fillStyle = '#271f1a';
                    for (const side of [-1, 1]) {
                        a.beginPath();
                        a.ellipse(side * .18, -.16, .084, .063, side * .56, 0, 2 * Math.PI);
                        a.fill();
                    }
                }
                a.restore();
            }
            if (spirit) {
                // Halo doré autour de la tête.
                const glow = a.createRadialGradient(head.x, head.y, 0, head.x, head.y, 80 * s + 30);
                glow.addColorStop(0, `rgba(255,205,110,${0.35 * spiritFade * flicker})`);
                glow.addColorStop(1, 'rgba(255,205,110,0)');
                a.fillStyle = glow;
                a.fillRect(head.x - 120, head.y - 120, 240, 240);
            }
            if (clock < shieldUntil && state === 'flying') {
                a.globalAlpha = 0.25 + 0.2 * Math.sin(clock / 80);
                a.strokeStyle = css(inkTone);
                a.lineWidth = 1.2;
                a.beginPath();
                a.arc(head.x, head.y, 26, 0, Math.PI * 2);
                a.stroke();
                a.globalAlpha = 1;
            }
        }
        // Gouttelettes d'encre.
        for (const d of drops) {
            const life = d.stain ? 7 : d.life;
            const t = d.age / life;
            a.globalAlpha = d.stain ? 0.55 * (1 - smooth((t - 0.6) / 0.4)) : (1 - t) ** 0.7;
            a.fillStyle = css(inkTone);
            a.beginPath();
            const stretch = Math.min(3, 1 + Math.hypot(d.vx, d.vy) / 140);
            a.ellipse(d.x, d.y, d.r * stretch * (d.stain ? 1.4 : 1), d.r * (d.stain ? 1.2 : 1), Math.atan2(d.vy, d.vx), 0, Math.PI * 2);
            a.fill();
        }
        a.globalAlpha = 1;
        // Lucioles, la nuit.
        if (night > 0.05) {
            for (const fly of flies) {
                const t = clock / 1000 + fly.phase;
                const x = fly.x + Math.sin(t * 0.6) * 30, y = fly.y + Math.cos(t * 0.43) * 24;
                const glow = (0.5 + 0.5 * Math.sin(t * 2.1)) * night;
                if (glow < 0.05) continue;
                a.fillStyle = `rgba(255,214,120,${0.75 * glow})`;
                a.beginPath();
                a.arc(x, y, 1.8, 0, Math.PI * 2);
                a.fill();
                a.fillStyle = `rgba(255,200,90,${0.15 * glow})`;
                a.beginPath();
                a.arc(x, y, 7, 0, Math.PI * 2);
                a.fill();
            }
        }
        // Brumes qui passent au-dessus du dragon (plus proches de l'œil : elles glissent plus vite).
        a.setTransform(R, 0, 0, R, -cam.x * R * 1.25, -cam.y * R * 1.25);
        for (const cloud of clouds) {
            const x = ((cloud.x + clock / 1000 * cloud.drift) % (WORLD_W * 1.25 + cloud.w)) - cloud.w;
            a.globalAlpha = 0.7 - night * 0.5;
            a.drawImage(cloud.art, x, cloud.y, cloud.w, cloud.h);
        }
        a.globalAlpha = 1;
        // Lumière : vignette chaude au crépuscule, froide la nuit.
        a.setTransform(1, 0, 0, 1, 0, 0);
        const W = air.width, H = air.height;
        const light = a.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6);
        const dusk = Math.max(0, 1 - Math.abs(n - 0.5) * 3);
        light.addColorStop(0, 'rgba(0,0,0,0)');
        light.addColorStop(1, night > 0.5 ? `rgba(4,6,18,${0.5 * night})` : `rgba(${Math.round(120 + 80 * dusk)},${Math.round(60 + 20 * dusk)},40,${0.12 + 0.18 * dusk})`);
        a.fillStyle = light;
        a.fillRect(0, 0, W, H);

        // Une perle et deux traits de pinceau indiquent la cible la plus proche hors champ.
        if (state === 'flying' || state === 'reforming') {
            a.setTransform(dpr, 0, 0, dpr, 0, 0);
            let nearest: Pearl | undefined;
            let distance = Infinity;
            for (const pearl of pearls) {
                const d = Math.hypot(pearl.x - head.x, pearl.y - head.y);
                if (d < distance) { distance = d; nearest = pearl; }
            }
            if (nearest) {
                const dx = (nearest.x - cam.x) * zoom - vw / 2;
                const dy = (nearest.y - cam.y) * zoom - vh / 2;
                const k = Math.min((vw / 2 - 30) / Math.abs(dx), (vh / 2 - 78) / Math.abs(dy));
                if (k > 0 && (Math.abs(dx) > vw / 2 - 12 || Math.abs(dy) > vh / 2 - 12)) {
                    a.save();
                    a.translate(vw / 2 + dx * k, vh / 2 + dy * k);
                    a.rotate(Math.atan2(dy, dx));
                    a.fillStyle = nearest.gold ? '#edaf38' : '#fff5db';
                    a.strokeStyle = '#533823';
                    a.lineWidth = 1.4;
                    a.beginPath();
                    a.arc(0, 0, 5, 0, Math.PI * 2);
                    a.fill();
                    a.stroke();
                    a.fillStyle = css(inkTone);
                    a.beginPath();
                    a.moveTo(6, -8); a.lineTo(17, 0); a.lineTo(6, 8); a.lineTo(11, 0);
                    a.fill();
                    a.restore();
                }
            }
            if (stick) {
                a.strokeStyle = css(inkTone, .5);
                a.lineWidth = 2;
                a.beginPath();
                a.arc(stick.x, stick.y, 36, 0, Math.PI * 2);
                a.stroke();
                const k = Math.min(1, 34 / (Math.hypot(stick.dx, stick.dy) || 1));
                a.beginPath();
                a.arc(stick.x + k * stick.dx, stick.y + k * stick.dy, 9, 0, Math.PI * 2);
                a.fillStyle = '#ce502b';
                a.fill();
            }
        }
    }

    let frame = 0;
    let ready = false;
    let generation = 0;
    let last = 0;
    let lastHud = 0;
    function publish() {
        options.onHud({ pearls: eaten, lives, spirit: Math.max(0, (spiritUntil - clock) / SPIRIT_MS), time: playTime, night: cycle() });
    }
    function tick(now: number) {
        // La fermeture du rouleau suit le temps réel, même si le navigateur saute des images.
        const dt = Math.min(state === 'won' ? 180 : 50, Math.max(0, now - (last || now)));
        last = now;
        update(dt);
        render(dt);
        if (now - lastHud > 120) {
            lastHud = now;
            publish();
        }
        const finished = state === 'won' && (reduced.matches || clock - stateAt >= 3480);
        if (!paused && state !== 'lost' && !finished) frame = requestAnimationFrame(tick);
    }

    const onResize = () => {
        measure();
        cam.x = head.x - vw / (2 * zoom);
        cam.y = head.y - vh / (2 * zoom);
        if (ready && (paused || state === 'lost' || state === 'won')) render();
    };
    window.addEventListener('resize', onResize);

    return {
        start() {
            const id = ++generation;
            ready = false;
            clearInput();
            measure();
            build();
            eaten = 0;
            lives = options.lives;
            playTime = 0;
            clock = 0;
            spiritUntil = -1;
            goldenEaten = -Infinity;
            lastClose = 0;
            goldenDue = 4;
            pipUntil = 0;
            drops = [];
            ink = [];
            pearls = [];
            head.x = WORLD_W / 2;
            head.y = WORLD_H / 2;
            heading = -Math.PI / 2 + 0.3;
            roll = 1;
            spin = 0;
            resetTrail();
            pose();
            state = 'reforming';
            stateAt = -REFORM_MS * .4;
            shieldUntil = REFORM_MS + SHIELD_MS;
            const viewW = vw / zoom, viewH = vh / zoom;
            cam.x = Math.max(0, Math.min(WORLD_W - viewW, head.x - viewW / 2));
            cam.y = Math.max(0, Math.min(WORLD_H - viewH, head.y - viewH / 2));
            scatterPearls();
            cancelAnimationFrame(frame);
            last = 0;
            publish();
            return loadArt().catch(() => { /* Le tracé au pinceau prend le relais. */ }).then(() => {
                if (generation !== id) return;
                ready = true;
                render();
                if (!paused) frame = requestAnimationFrame(tick);
            });
        },
        pause(on: boolean) {
            if (paused === on) return;
            paused = on;
            clearInput();
            last = 0;
            cancelAnimationFrame(frame);
            if (!paused && ready) frame = requestAnimationFrame(tick);
        },
        spawnPoint() {
            const rect = air.getBoundingClientRect();
            return { x: rect.left + (head.x - cam.x) * zoom, y: rect.top + (head.y - cam.y) * zoom };
        },
        destroy() {
            generation++;
            ready = false;
            paused = true;
            cancelAnimationFrame(frame);
            if (process.env.NODE_ENV !== 'production') delete (window as unknown as { __celestial?: object }).__celestial;
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('keyup', onKey);
            window.removeEventListener('resize', onResize);
            air.removeEventListener('pointerdown', onDown);
            air.removeEventListener('pointermove', onMove);
            air.removeEventListener('pointerup', onUp);
            air.removeEventListener('pointercancel', onUp);
            air.removeEventListener('pointerleave', onLeave);
        },
    };
}
