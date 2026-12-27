import { alertFan, wakeTrail, shine } from './effects';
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
    if (t.mood === 'charge' || t.mood === 'leap') {
        wakeTrail(c,t.x,t.y-50,Math.atan2(t.vy,t.vx),'#ffb663',2.2);
        wakeTrail(c,t.x,t.y-24,Math.atan2(t.vy,t.vx),'#ffe3bd',1.8);
    }
    c.globalAlpha = t.flash > 0 ? 0.45 : 1;
    put(c, sprites.get(poseOf(t, clock)), t.x + tremble, t.y + 4, { scale: SCALE, foot: FOOT }, t.facing, 0, t.mood === 'crouch' ? 0.95 : breath);
    c.globalAlpha = 1;
    if (ready) alertFan(c,t.x+t.facing*74,t.y-112,angry,still ? 0 : clock);
    if (t.mood === 'roar' || (t.mood === 'wake' && t.time > 0.8)) drawCry(c, t, clock);
    for (const wave of t.waves) drawWave(c, wave, still ? 0 : clock);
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

const crest = new Path2D('M-54 0 Q-30 -6 -20 -25 C-9 -50 24 -52 17 -24 Q11 -35 6 -27 C1 -19 20 -13 26 0Z');
const curl = new Path2D('M-40 -2 Q-25 -9 -15 -25 Q-8 -38 4 -37 Q-8 -34 -9 -21 Q-12 -7 -40 -2 M-16 -2 Q0 -10 0 -21 Q1 -6 15 -2Z');
function drawWave(c: CanvasRenderingContext2D, { x, dir }: Wave, clock: number) {
    c.save();
    c.translate(x,GROUND+2);
    c.scale(dir,1+.05*Math.sin(clock*18));
    wakeTrail(c,-9,-8,0,'#ffb24c');
    c.fillStyle = '#351827';
    c.strokeStyle = NIGHT.cream;
    c.lineWidth = 2.5;
    c.stroke(crest);
    c.fill(crest);
    c.fillStyle = '#ffae4c';
    c.fill(curl);
    for (let i=0;i<5;i++) {
        const f = (clock*2+i/5)%1;
        shine(c,12-70*f,-34-19*Math.sin(f*3)+23*f,.42*(1-f),'#ffe29e');
    }
    c.restore();
}
