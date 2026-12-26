import { GROUND } from './level';
import { NIGHT } from './scenery';
import { put, type Sprites } from './sprites';
import { TIGER, type Tiger, type Wave } from './tiger';

/** Le tigre du site, en gardien : chaque attaque s'annonce par une pose que l'on peut lire de loin. */
const FOOT = 213, SCALE = 0.78;
const WALK = ['tigerWalk3', 'tigerWalk4', 'tigerWalk5', 'tigerWalk4'];
const GALLOP = ['tiger5', 'tiger7', 'tiger8', 'tiger4'];

function poseOf(t: Tiger, clock: number) {
    switch (t.mood) {
        case 'asleep': return 'tigerSleep';
        case 'wake': return t.time < 0.55 ? 'tiger11' : t.time < 0.8 ? 'tiger10' : 'tiger9';
        case 'prowl': return t.vx === 0 ? 'tiger0' : WALK[Math.floor(clock * 7) % 4];
        case 'crouch': return 'tiger2';
        case 'leap': {
            const k = t.time / TIGER.leapTime;
            return k < 0.12 ? 'tiger3' : k < 0.4 ? 'tiger4' : k < 0.75 ? 'tiger5' : 'tiger6';
        }
        case 'brace': return Math.floor(t.time * 9) % 2 ? 'tiger1' : 'tiger0';
        case 'charge': return GALLOP[Math.floor(t.time * 13) % 4];
        case 'inhale': return 'tiger10';
        case 'roar': return 'tiger9';
        case 'land': return t.time < 0.14 ? 'tiger7' : 'tiger8';
        case 'skid': return t.time < 0.2 ? 'tiger8' : 'tiger18';
        case 'beaten': return t.time < 0.5 ? 'tiger8' : t.time < 1.5 ? 'tiger11' : 'tigerSleep';
    }
}

export function drawTiger(c: CanvasRenderingContext2D, sprites: Sprites, t: Tiger, angry: boolean, clock: number, still: boolean) {
    const ready = t.mood === 'crouch' || t.mood === 'brace' || t.mood === 'inhale';
    const tremble = ready && !still ? Math.sin(clock * 60) * 1.6 : 0;
    const breath = t.mood === 'asleep' || t.mood === 'skid' || t.mood === 'land' ? 1 + Math.sin(clock * (t.mood === 'asleep' ? 1.8 : 9)) * 0.015 : 1;
    if (t.y < GROUND) {
        c.fillStyle = 'rgba(0,0,0,.35)';
        c.beginPath();
        c.ellipse(t.x, GROUND + 3, 70 - (GROUND - t.y) * 0.15, 7, 0, 0, Math.PI * 2);
        c.fill();
    }
    c.globalAlpha = t.flash > 0 ? 0.45 : 1;
    put(c, sprites.get(poseOf(t, clock)), t.x + tremble, t.y + 4, { scale: SCALE, foot: FOOT }, t.facing, 0, t.mood === 'crouch' ? 0.95 : breath);
    c.globalAlpha = 1;
    if (ready) drawOmen(c, t, angry);
    if (t.mood === 'roar' || (t.mood === 'wake' && t.time > 0.8)) drawCry(c, t, clock);
    for (const wave of t.waves) drawWave(c, wave, clock);
}

/** Le signe avant l'attaque : trois traits au-dessus de la tête, vermillon quand il est en colère. */
function drawOmen(c: CanvasRenderingContext2D, t: Tiger, angry: boolean) {
    const x = t.x + t.facing * 74, y = t.y - 112;
    c.strokeStyle = angry ? NIGHT.vermillon : NIGHT.gold;
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    for (const lean of [-0.6, 0, 0.6]) {
        c.moveTo(x + Math.sin(lean) * 10, y - Math.cos(lean) * 10);
        c.lineTo(x + Math.sin(lean) * 25, y - Math.cos(lean) * 25);
    }
    c.stroke();
}

function drawCry(c: CanvasRenderingContext2D, t: Tiger, clock: number) {
    c.strokeStyle = NIGHT.cream;
    c.lineWidth = 3;
    const x = t.x + t.facing * 60, y = t.y - 100, aim = t.facing > 0 ? -0.5 : Math.PI + 0.5;
    for (let i = 0; i < 3; i++) {
        const k = (clock * 1.6 + i / 3) % 1;
        c.globalAlpha = (1 - k) * 0.8;
        c.beginPath();
        c.arc(x, y, 20 + k * 75, aim - 0.55, aim + 0.55);
        c.stroke();
    }
    c.globalAlpha = 1;
}

/** Une vague d'encre et de poussière, haute comme ce qu'il faut sauter. */
function drawWave(c: CanvasRenderingContext2D, { x, dir }: Wave, clock: number) {
    c.save();
    c.translate(x, GROUND + 4);
    c.scale(dir, 1 + Math.sin(clock * 18) * 0.06);
    c.fillStyle = NIGHT.ink;
    c.strokeStyle = NIGHT.cream;
    c.lineWidth = 2.5;
    const crest = new Path2D('M-44 0C-24-4-20-30 0-42C13-46 23-36 18-27C12-32 5-28 9-18C12-8 18-2 26 0Z');
    c.fill(crest);
    c.stroke(crest);
    c.restore();
}
