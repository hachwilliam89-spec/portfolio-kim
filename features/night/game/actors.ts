import { shine, wakeTrail } from './effects';
import type { Outfit } from '@/lib/threads';
import { silk } from './silk';
import { GROUND } from './level';
import { familiar, warning } from './familiars';
import { dryArc, seeded } from '@/lib/ink/ink-brush';
import { FEEL, type Blot, type Player } from './simulation';
import { put, type Placing, type Sprites } from './sprites';
import { NIGHT } from './scenery';

type Pen = CanvasRenderingContext2D;

/** Les planches de foulée sont peintes plus petites que les autres : même taille de tête à l'écran. */
const STANDING: Placing = { scale: 0.262, foot: 409 };
const RUNNING: Placing = { scale: 0.327, foot: 356 };

/** Deux tours sur lui-même, puis les bouchées du repas. */
const ROLL = [0, 1, 2, 3, 1, 2, 3, 0];
const BITES = [12, 14, 14, 16, 19, 20, 21, 20, 21];

/** Mêmes enchaînements que sur le site (features/pip/animation/poses.ts) : l'élan, le freinage, l'escalade, l'étourdissement. */
const LUNGE = [1, 2, 3, 3];
const BRAKE = [5, 4];
const CLIMB = [4, 14, 12, 8, 2, 9, 10];
const DIZZY = [5, 6, 6, 7, 7, 6, 7, 8];
const CLIMBING: Placing = { scale: 0.3, foot: 392 };

/** Ce qui ne change que le dessin : depuis quand Pip attend, et depuis quand il est revenu à lui. */
export type Mime = { waiting: number; dazed: number };

function pipPose(p: Player, time: number, won: boolean, mime: Mime): [string, Placing] {
    if (won && p.grounded) return ['proud', STANDING];
    if (p.hurt > 0) return ['scared', STANDING];
    if (mime.dazed > 0 && p.grounded && Math.abs(p.vx) < 40 && p.strike === 0) return [`dizzy${DIZZY[Math.floor((1.2 - mime.dazed) / 1.2 * 7.99)]}`, STANDING];
    if (p.climbing) return [`climb${CLIMB[Math.floor((600 - p.y) / 17) % CLIMB.length]}`, CLIMBING];
    if (p.roll > 0) return [`roll${ROLL[Math.min(ROLL.length - 1, Math.floor((1 - p.roll / FEEL.rollTime) * ROLL.length))]}`, STANDING];
    if (p.eating > 0) return [`eat${BITES[Math.floor(p.eating / 0.12) % BITES.length]}`, STANDING];
    if (p.strike > 0 && p.aim === 'side') return [`elan${LUNGE[Math.min(3, Math.floor((1 - p.strike / FEEL.strikeTime) * 4))]}`, STANDING];
    if (p.strike > 0) return [p.aim === 'up' ? 'up' : 'roll2', STANDING];
    if (!p.grounded) return [p.vy < 60 ? 'leap' : 'drop', STANDING];
    if (p.braking) return [`elan${BRAKE[Math.abs(p.vx) > 130 ? 0 : 1]}`, STANDING];
    if (Math.abs(p.vx) > 40) return [`run${Math.floor(time * 22) % 12}`, RUNNING];
    // Laissé seul, il s'assoit avec son ordinateur et cligne des yeux.
    if (mime.waiting > 5) return [time % 3.4 < 0.14 ? 'sit1' : time % 11 < 1.6 ? 'sit2' : 'sit0', STANDING];
    return ['stand', STANDING];
}

/** Le grand pinceau de Pip : dans son dos au repos, il suit l'arc pendant un coup. */
const tuft = new Path2D('M0 -6 C9 -11 19 -8 33 0 Q23 1 17 6 Q11 9 0 6Z');
const soaked = new Path2D('M9 -8 Q20 -7 33 0 Q23 1 14 7 L18 3 L9 6 L14 2 L7 1 L15 -2 L10 -3 L14 -4Z');
const threads = new Path2D('M0 -5 Q9 -9 24 -3 Q9 -7 0 -3 M1 -2 L14 -1 L0 0 M2 4 Q10 6 22 3 Q13 7 2 5');
const ribbon = new Path2D('M0 0 C-9 -6 -11 4 -24 -2 L-20 1 L-26 4 Q-14 7 -9 3 L-16 9 Q-6 7 0 0Z');
const ferrule = new Path2D('M-16 -4 L-12 -6 L-9 -5 L-3 -7 L1 -7 L1 7 L-3 7 L-9 5 L-12 6 L-16 4Z');

function brush(c: Pen, angle: number, length: number, charged: boolean, bend: number, flutter: number) {
    c.save();
    c.rotate(angle);
    const brass = c.createLinearGradient(0,-7,0,7);
    brass.addColorStop(0,'#844528');
    brass.addColorStop(.28,'#fff2a1');
    brass.addColorStop(.64,'#df8a3d');
    brass.addColorStop(1,'#763126');
    c.strokeStyle = NIGHT.ink;
    c.lineWidth = 2;
    c.lineJoin = 'round';
    c.fillStyle = '#7b261c';
    c.strokeRect(-4,-3.6,length-20,7.2);
    c.fillRect(-4,-3.6,length-20,7.2);
    c.fillStyle = '#ed7140';
    c.fillRect(-3,-2,length-23,1.8);
    c.fillStyle = brass;
    for (const x of [-4,4,22,26,length-38]) c.fillRect(x,-4,2.4,8);
    c.translate(length-18,0);
    c.save();
    c.translate(-14,3);
    c.rotate(-.43+flutter);
    c.fillStyle = NIGHT.vermillon;
    c.stroke(ribbon);
    c.fill(ribbon);
    c.fillStyle = '#ffae56';
    c.fill(path('M-19 2 Q-6 -3 0 0 Q-8 -1 -19 2'));
    c.restore();
    c.save();
    c.transform(1,bend,0,1,0,0);
    c.fillStyle = NIGHT.cream;
    c.stroke(tuft);
    c.fill(tuft);
    c.fillStyle = charged ? '#ed9413' : '#102132';
    c.fill(soaked);
    c.fillStyle = '#b48454';
    c.fill(threads);
    c.fillStyle = charged ? '#fff7b1' : '#64d9c8';
    c.fill(path('M13 -5 Q20 -6 29 -1 L21 -3 L22 -2 Z M18 3 Q22 0 31 0 L23 1Z'));
    if (charged) shine(c,31,0,.91);
    c.restore();
    c.stroke(ferrule);
    c.fillStyle = brass;
    c.fill(ferrule);
    c.fillStyle = '#2c1a28';
    c.fillRect(-10,-5,6,10);
    c.fillStyle = charged ? '#fff095' : '#69fff2';
    c.fill(path('M-7 -4 L-4 0 L-7 4 L-10 0Z'));
    c.restore();
}

const edge = new Path2D('M42 -83 Q148 -3 39 85 Q133 -3 42 -83 M47 -69 Q116 -6 64 58 Q107 -9 47 -69');
const hairline = new Path2D('M51 -97 Q167 -3 65 88 Q161 -2 51 -97 M43 -54 Q90 1 43 57 Q96 -1 43 -54');
const SWEEP = 130;
const slash = dryArc(seeded(2026), [0, 0], -SWEEP / 2, SWEEP / 2, s => 92 + 6 * Math.sin(s * Math.PI),
    s => 34 * Math.sin(Math.PI * s) ** 0.7, { bristle: 2.6, dryness: s => 0.1 + 0.7 * s, streaks: 3, splay: 0.15, steps: 40 });
let slashPaths: Path2D[] | null = null;

export function drawPip(c: Pen, sprites: Sprites, p: Player, time: number, won: boolean, mime: Mime, outfit: Outfit, still: boolean) {
    const [pose, placing] = pipPose(p, time, won, mime);
    const stretch = p.grounded ? 1 : 1 + Math.min(0.07, Math.abs(p.vy) / 9000);
    const swing = p.strike > 0 ? 1 - p.strike / FEEL.strikeTime : -1;
    const heading = p.aim === 'up' ? -Math.PI / 2 : p.aim === 'down' ? Math.PI / 2 : (p.facing > 0 ? 0 : Math.PI);
    // Pâlit par à-coups tant qu'il est protégé après un choc.
    const faded = p.shield > 0 && p.hurt === 0 && Math.floor(time * 12) % 2 ? 0.4 : 1;
    c.globalAlpha = faded;
    c.save();
    c.translate(p.x - p.facing * 14, p.y - 26);
    const seated = p.eating > 0 || mime.waiting > 5 || mime.dazed > 0 && p.grounded;
    if (swing < 0 && p.roll === 0 && !seated) brush(c, p.facing > 0 ? -2.25 : -0.9, 78, p.charge === 2, 0, still ? 0 : .18*Math.sin(time*5));
    c.restore();
    const moving = pose.startsWith('run');
    const tucked = pose.startsWith('roll') || pose.startsWith('dizzy');
    const high = moving ? 53 : pose.startsWith('climb') ? 50 : pose === 'leap' ? 35 : 39;
    const flow = still ? 0 : .065*Math.sin(time*(moving ? 15 : 4)) - .19*Math.abs(p.vx)/300 - .0003*p.vy;
    const cape = (back: boolean) => {
        if (outfit.game) silk(c,'pip',back,p.x,p.y-high,p.facing,moving ? .42 : .5,flow,tucked);
    };
    cape(true);
    put(c, sprites.get(pose, outfit.game ? outfit.mask : 'off'), p.x, p.y + 3, placing, /^(roll|dizzy|climb)/.test(pose) ? (p.facing > 0 ? -1 : 1) : p.facing, 0, stretch);
    cape(false);
    c.globalAlpha = 1;
    if (swing < 0) return;
    const direction = p.backhand ? -p.facing : p.facing;
    const turn = direction * (Math.min(1, swing * 1.7) - 0.5) * SWEEP * Math.PI / 180;
    c.save();
    c.translate(p.x + (p.aim === 'side' ? p.facing * 12 : 0), p.y - (p.aim === 'down' ? 24 : 40));
    if (p.gold) {
        c.scale(FEEL.goldReach, FEEL.goldReach);
        c.shadowBlur = 12;
        c.shadowColor = NIGHT.gold;
    }
    const flex = still ? 0 : direction*Math.sin(Math.min(1,swing*1.7)*Math.PI);
    brush(c, heading + turn, 82, p.gold, -.31*flex, .6*flex);
    c.shadowBlur = 0;
    c.rotate(heading);
    c.scale(1, direction);
    slashPaths ??= slash.map(bristle => new Path2D(bristle.d));
    c.globalAlpha = Math.min(1, 2.4 * (1 - swing));
    const pigment = c.createLinearGradient(0,-82,0,88);
    pigment.addColorStop(0,p.gold ? '#d74c22' : '#359ea8');
    pigment.addColorStop(.54,p.gold ? '#ffbc38' : '#98fff1');
    pigment.addColorStop(1,'#fffbea');
    c.fillStyle = pigment;
    // Le trait se découvre dans le sens du geste.
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 140, -SWEEP / 2 * Math.PI / 180, (-SWEEP / 2 + SWEEP * Math.min(1, 0.28 + swing * 1.65)) * Math.PI / 180);
    c.clip();
    for (const path of slashPaths) c.fill(path);
    c.fillStyle = '#fffce1';
    c.fill(edge);
    c.fillStyle = p.gold ? '#ffe485' : '#d8fffe';
    c.fill(hairline);
    for (let i=0;i<12;i++) {
        const angle = -1.02+i*.18;
        const radius = 111+9*Math.sin(i*37)+(still ? 0 : swing*14);
        shine(c,Math.cos(angle)*radius,Math.sin(angle)*radius,i%3 ? .18 : .49);
    }
    c.restore();
}

/** Une tache d'encre vivante : elle ondule, se tasse avant de charger (yeux vermillon), s'étire pendant la charge. */
export function drawBlot(c: Pen, blot: Blot, time: number, seed: number) {
    const angry = blot.mood === 'windup' || blot.mood === 'lunge';
    const squash = blot.mood === 'windup' ? 0.72 + 0.05 * Math.sin(time * 50) : blot.mood === 'lunge' ? 0.84 : blot.mood === 'rest' ? 0.8 : 1 + 0.06 * Math.sin(time * 5 + seed);
    const wide = blot.mood === 'lunge' ? 1.32 : 2 - squash;
    c.save();
    c.translate(blot.x, blot.y + 3);
    if (blot.mood === 'windup') warning(c, blot);
    if (blot.mood === 'lunge') wakeTrail(c,0,-20,Math.atan2(blot.y-GROUND,blot.vx),'#ff835d',.87);
    c.scale(wide * blot.facing, squash);
    if (blot.kind !== 'drop') {
        familiar(c, blot, time + seed);
        c.restore();
        return;
    }
    const size = 0.86 + blot.hp * 0.05;
    c.beginPath();
    for (let i = 0; i <= 72; i++) {
        const t = Math.PI + (i / 72) * Math.PI;
        const wave = 1 + 0.07 * Math.sin(i * 0.34 + time * 6 + seed) + 0.05 * Math.sin(i * 0.83 - time * 4);
        const x = Math.cos(t) * 33 * size * wave, y = Math.sin(t) * 56 * size * wave;
        if (i === 0) c.moveTo(x, 0);
        c.lineTo(x, y);
    }
    // Le pied s'étale en flaque et goutte.
    c.quadraticCurveTo(50, 2, 44, 5);
    c.quadraticCurveTo(0, 12, -44, 5);
    c.quadraticCurveTo(-50, 2, -33, 0);
    c.closePath();
    c.fillStyle = blot.mood === 'stun' ? '#d9583a' : '#07090c';
    c.shadowColor = angry ? 'rgba(231,92,52,.8)' : 'rgba(214,224,216,.6)';
    c.shadowBlur = 14;
    c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = 'rgba(214,224,216,.5)';
    c.lineWidth = 1.6;
    c.stroke();
    c.fillStyle = blot.mood === 'stun' ? '#07090c' : angry ? '#ff7a4d' : NIGHT.cream;
    const blink = Math.sin(time * 1.3 + seed * 3) > 0.97 ? 0.15 : 1;
    for (const x of [4, 20]) {
        c.beginPath();
        c.ellipse(x, -31, 4.6, (angry ? 4.2 : 7) * blink, angry ? (x < 10 ? 0.5 : -0.35) : 0, 0, Math.PI * 2);
        c.fill();
    }
    c.restore();
}

const FORE = new Map<string, Path2D>();
const path = (d: string) => {
    if (!FORE.has(d)) FORE.set(d, new Path2D(d));
    return FORE.get(d)!;
};
/** Les ailes du papillon du cerisier (features/landscape/branches/SakuraButterfly.tsx), charnière en (46, 62). */
const WINGS = {
    hind: 'M54 64C62 58 80 54 92 62C100 70 94 84 82 85C70 86 60 76 55 68C54 66 54 65 54 64Z',
    fore: 'M42 61C40 40 50 14 64 5C74-1 90 8 90 22C90 36 76 48 64 57C60 60 56 63 52 64C47 65 43 64 42 61Z',
};

export function drawButterfly(c: Pen, x: number, y: number, facing: 1 | -1, time: number) {
    const beat = 0.5 + 0.5 * Math.sin(time * 17);
    c.save();
    c.translate(x, y);
    const glow = c.createRadialGradient(0, 0, 2, 0, 0, 62);
    glow.addColorStop(0, 'rgba(255,226,160,.5)');
    glow.addColorStop(1, 'rgba(255,226,160,0)');
    c.fillStyle = glow;
    c.fillRect(-62, -62, 124, 124);
    c.scale(-facing * 0.42, 0.42);
    for (const [alpha, flap] of [[0.55, 1 - beat * 0.7], [1, Math.cos(beat * 2)]] as const) {
        c.save();
        c.scale(1, flap);
        c.translate(-46, -62);
        c.globalAlpha = alpha;
        c.fillStyle = '#ffe9b8';
        c.fill(path(WINGS.fore));
        c.fillStyle = '#eeb98f';
        c.fill(path(WINGS.hind));
        c.strokeStyle = 'rgba(60,40,26,.7)';
        c.lineWidth = 1.6;
        c.stroke(path(WINGS.fore));
        c.stroke(path(WINGS.hind));
        c.restore();
    }
    c.fillStyle = '#2a1d16';
    c.beginPath();
    c.ellipse(0, 1, 15, 3.6, 0.2, 0, Math.PI * 2);
    c.fill();
    c.restore();
}

/** Pousse de bambou à cueillir. */
export function drawShoot(c: Pen, x: number, y: number, time: number) {
    c.save();
    c.translate(x, y + 2);
    c.rotate(Math.sin(time * 1.6 + x) * 0.05);
    c.shadowColor = 'rgba(214,236,170,.8)';
    c.shadowBlur = 14;
    c.fillStyle = '#9fbd6c';
    for (const [dx, h, w, lean] of [[-7, 30, 8, -9], [8, 26, 7, 10], [0, 44, 10, 0]]) {
        c.beginPath();
        c.moveTo(dx - w, 0);
        c.quadraticCurveTo(dx - w + lean * 0.3, -h * 0.6, dx + lean, -h);
        c.quadraticCurveTo(dx + w + lean * 0.3, -h * 0.6, dx + w, 0);
        c.fill();
    }
    c.shadowBlur = 0;
    c.fillStyle = '#dbed91';
    c.fill(path('M-7 -4 Q-18 -26 0 -35 Q-8 -21 -7 -4 M1 -4 Q6 -24 22 -28 Q11 -24 1 -4'));
    c.strokeStyle = '#4c6236';
    c.lineWidth = 1.8;
    for (const y1 of [-11, -23]) {
        c.beginPath();
        c.moveTo(-8 - y1 * 0.12, y1);
        c.quadraticCurveTo(0, y1 - 6, 8 + y1 * 0.12, y1);
        c.stroke();
    }
    c.restore();
}

export function drawPearl(c: Pen, x: number, y: number, time: number) {
    const bob = y + Math.sin(time * 2.2 + x) * 5;
    const glow = c.createRadialGradient(x, bob, 3, x, bob, 44);
    glow.addColorStop(0, 'rgba(255,243,212,.75)');
    glow.addColorStop(1, 'rgba(255,243,212,0)');
    c.fillStyle = glow;
    c.fillRect(x - 44, bob - 44, 88, 88);
    c.save();
    c.translate(x,bob);
    c.rotate(time*.7 + x);
    c.lineWidth = 1.6;
    c.strokeStyle = '#ffe4a8';
    for (const side of [0,Math.PI]) {
        c.beginPath();
        c.arc(0,0,17,side,side+2.25);
        c.stroke();
        c.fillStyle = '#fff6db';
        c.fillRect(17*Math.cos(side)-2,-2,4,4);
    }
    c.restore();
    const pearl = c.createRadialGradient(x-4,bob-5,1,x,bob,11);
    pearl.addColorStop(0,'#ffffff');
    pearl.addColorStop(.58,'#fff6d2');
    pearl.addColorStop(1,'#d5a367');
    c.fillStyle = pearl;
    c.beginPath();
    c.arc(x, bob, 11, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(199,160,96,.5)';
    c.beginPath();
    c.arc(x + 3, bob + 3, 6, 0, Math.PI * 2);
    c.fill();
}

/** Le dragon du ciel, découpé en tranches qui ondulent. Il regarde vers la gauche ; (x, y) est sa tête. */
export function drawDragon(c: Pen, strip: HTMLCanvasElement, x: number, y: number, scale: number, time: number) {
    const slice = 8;
    for (let sx = 0; sx < strip.width; sx += slice) {
        const wave = Math.sin(sx * 0.012 - time * 2.4) * 22 * Math.min(1, sx / 260);
        c.drawImage(strip, sx, 0, slice, strip.height, x + sx * scale, y + wave * scale, slice * scale + 0.1, strip.height * scale);
    }
}
