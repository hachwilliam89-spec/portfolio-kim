import { seeded } from '@/lib/ink/ink-brush';
import { momijiLeaf } from '@/features/sumi/ink-hideouts';
import DRAGON from './dragon-spine';

// Tous les détails sont attachés à la colonne du dessin. Les érables du premier plan
// et les objets du jeu restent sur leur propre calque.
const random = seeded(40417);
const [ax, ay] = DRAGON.anchor;
const leaves = Array.from({ length: 19 }, (_, i) => ({
    x: 1180 + random() * 240, y: 370 + random() * 76,
    delay: 2780 + random() * 2300, rise: 76 + random() * 135,
    reach: 390 + random() * 320, duration: 2450 + random() * 1700,
    turn: random() * 7, shape: momijiLeaf(i, [0, 0], 4 + random() * 6),
}));
const mane = Array.from({ length: 11 }, () => ({
    root: 26 + random() * 35, y: 6 + random() * 13, length: 45 + random() * 65,
    bend: 10 + random() * 47, width: 1 + random() * 5,
}));

/** Les feuilles de l'érable sont prises dans le sillage, puis retombent chacune à son rythme. */
export function wind(paint: CanvasRenderingContext2D) {
    const paths = leaves.map(leaf => new Path2D(leaf.shape));
    return (ms: number, night: boolean) => {
        leaves.forEach((leaf, i) => {
            const t = (ms - leaf.delay) / leaf.duration;
            if (t <= 0 || t >= 1) return;
            const phase = t * 10 + leaf.turn;
            paint.save();
            paint.globalAlpha *= .88 * Math.sin(Math.PI * t) ** .55;
            paint.translate(leaf.x - leaf.reach * (1 - (1 - t) ** 2),
                leaf.y - leaf.rise * Math.sin(t * Math.PI * .89) + 18 * Math.sin(phase));
            paint.rotate(phase * .81);
            paint.scale(1, Math.cos(phase));
            paint.fillStyle = i % 4 ? (night ? '#f38755' : '#b53316') : (night ? '#ffe7b0' : '#cf7327');
            paint.fill(paths[i]);
            paint.restore();
        });
    };
}

type Brush = CanvasRenderingContext2D;

/** La crête sèche s'effile vers la queue et ondule avec le dos. */
export function crest(p: Brush, spine: Float32Array, ms: number, roll = 1) {
    p.save();
    p.globalAlpha *= .76;
    for (let k = 10; k < spine.length / 2 - 9; k++) {
        const i = k * 2;
        const x = spine[i] - ax, y = spine[i + 1] - ay;
        const a = Math.atan2(spine[i + 3] - spine[i - 1], spine[i + 2] - spine[i - 2]);
        const h = (1 - k / 90) * (10 + 5 * Math.sin(k * 2.4) + 3 * Math.sin(k * .66 - ms / 280));
        const r = 9 + 5 * Math.sin(k * .051);
        p.save();
        p.translate(x, y);
        p.rotate(a);
        if (roll !== 1) p.scale(1, roll);
        p.beginPath();
        p.moveTo(-5, -r + 4);
        p.quadraticCurveTo(2, -r - h, 17 + h, -r - h * 1.3);
        p.quadraticCurveTo(10, -r - h * .6, 8, -r + 5);
        p.fill();
        p.restore();
    }
    p.restore();
}

/** Cornes, barbiche et vibrisses. La tête reste rigide, les mèches prennent le vent avec du retard. */
export function face(p: Brush, spine: Float32Array, ms: number, awake: number, night: boolean, gaze: number, flight: number) {
    p.save();
    const neck = Math.round((spine.length / 2 - 1) * .08) * 2;
    const turn = Math.atan2(spine[neck + 3] - spine[neck + 1], spine[neck + 2] - spine[neck]);
    p.rotate(turn - DRAGON.source[neck / 2]);
    const ink = p.fillStyle;
    const beat = Math.sin(ms / 290);
    const gilding = night ? '#fcc079' : '#e8b064';
    for (const strand of mane) {
        const { root, y, length, bend, width } = strand;
        const ripple = Math.sin(ms / (144 + root) - length / 18);
        const tip = -y - bend + 9 * Math.sin(ms / 285 - length / 29) + 4 * ripple;
        p.beginPath();
        p.moveTo(root, -y + width);
        p.quadraticCurveTo(root + length * .35, tip + 10 * beat, root + length, tip);
        p.quadraticCurveTo(root + length * .35, tip - width * 1.6 + 10 * beat, root, -y - width);
        p.fill();
    }
    // Les cornes bifurquent au-dessus des mèches. Le croc reste détaché de la mâchoire.
    p.beginPath();
    p.moveTo(-8, -2);
    p.quadraticCurveTo(-8, -12, 1, -12);
    p.quadraticCurveTo(10, -5, 23, -17);
    p.lineTo(13, -24);
    p.quadraticCurveTo(29, -16, 43, -30);
    p.quadraticCurveTo(60, -41, 58, -65);
    p.lineTo(64, -48);
    p.lineTo(91, -78);
    p.quadraticCurveTo(79, -55, 62, -42);
    p.lineTo(53, -29);
    p.quadraticCurveTo(87, -39, 101, -55);
    p.quadraticCurveTo(87, -33, 47, -22);
    p.lineTo(38, -11);
    p.lineTo(72, -21);
    p.quadraticCurveTo(39, 2, 76, 11);
    p.lineTo(42, 9);
    p.lineTo(58, 21);
    p.quadraticCurveTo(29, 4, 12, 7);
    p.lineTo(8, 14);
    p.lineTo(6, 6);
    p.quadraticCurveTo(-4, 6, -8, -2);
    p.fill();
    p.beginPath();
    p.moveTo(12, 23);
    p.quadraticCurveTo(28, 17, 38, 6);
    p.quadraticCurveTo(49, 26, 82, 29 + beat * 8);
    p.lineTo(44, 23);
    p.quadraticCurveTo(51, 35, 78, 40 + beat * 4);
    p.quadraticCurveTo(43, 36, 32, 24);
    p.lineTo(24, 39);
    p.fill();
    // Une vibrisse file au-dessus de la crinière, l'autre déroule une vague sous le menton.
    const sway = Math.sin(ms / 390) * 12;
    const tipLag = Math.sin((ms - 155) / 390) * 6 + Math.sin(ms / 172) * 2;
    p.beginPath();
    p.moveTo(1, -6);
    p.bezierCurveTo(-40, -7, -46, -62 + sway, 6, -52 + sway);
    p.quadraticCurveTo(62, -42 + sway, 85, -90 + beat * 12 + tipLag);
    p.quadraticCurveTo(62, -40 + sway, 6, -51 + sway);
    p.bezierCurveTo(-44, -61 + sway, -37, -10, 4, -9);
    p.moveTo(-1, -5);
    p.bezierCurveTo(-51, 3, -13, 65 - sway, 44, 46 - sway);
    p.quadraticCurveTo(113, 24 - sway, 147, 63 + beat * 11 - tipLag);
    p.quadraticCurveTo(112, 26 - sway, 44, 47 - sway);
    p.bezierCurveTo(-15, 68 - sway, -54, 2, -1, -8);
    p.fill();
    p.fillStyle = night ? '#463535' : '#dcc498';
    p.beginPath();
    p.ellipse(-1, -6, 2.4, 1.4, -.35, 0, Math.PI * 2);
    p.fill();
    // L'œil s'ouvre avant le départ.
    p.translate(28, -8);
    p.rotate(-.32);
    // Éclat furtif dans le regard lorsqu'il émerge à gauche du pilier.
    const flash = Math.max(0, 1 - Math.abs(flight - 4770) / 460) ** 2;
    if (flash > 0) {
        p.save();
        p.globalAlpha *= flash;
        p.rotate(.21);
        const glint = p.createRadialGradient(0, 0, 1, 0, 0, 32);
        glint.addColorStop(0, '#fff7b2');
        glint.addColorStop(.31, '#ff962fb8');
        glint.addColorStop(1, '#ee5d1400');
        p.fillStyle = glint;
        p.fillRect(-32, -32, 64, 64);
        p.fillStyle = '#fff1ab';
        p.beginPath();
        p.moveTo(-51, 0);
        p.lineTo(0, -1.6);
        p.lineTo(91, 0);
        p.lineTo(0, 1.6);
        p.fill();
        p.restore();
    }
    // La paupière tombe plus vite qu'elle ne se rouvre. L'horloge du vol reste monotone au retour.
    const lid = (at: number) => Math.min(1, Math.abs(flight - at) / (flight < at ? 90 : 205));
    const blink = Math.min(lid(1640), lid(6180), lid(17100));
    p.scale(1, .08 + (.06 + awake * .86) * blink);
    p.fillStyle = night ? '#6c2018' : gilding;
    p.beginPath();
    p.moveTo(-9, -2);
    p.quadraticCurveTo(-2, 10, 11, -4);
    p.quadraticCurveTo(4, -2, -9, -2);
    p.fill();
    p.fillStyle = night ? '#ffb444' : ink;
    p.translate(2.8 * gaze * awake, 0);
    p.fillRect(-3, -2, 2, 5);
    p.fillStyle = '#fff6db';
    p.fillRect(-5, -2, 2, 2);
    p.restore();
}
