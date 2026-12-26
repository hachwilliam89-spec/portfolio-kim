import { GROUND, type Solid } from './level';
import { NIGHT, raft } from './scenery';
import { isGone, TRICK } from './simulation';
import { put, type Sprites } from './sprites';
import { SUMI, type Leaf, type Trickster } from './trickster';

/** Sumi, ses doubles, ses feuilles et ses fausses passerelles. */
const PLACING = { scale: 0.37, foot: 352 };
const LEAF = new Path2D('M-14 0C-8-9 5-10 15-1C6 9-7 9-14 0Z');
const VEIN = new Path2D('M-19 1L10-1');

function poseOf(s: Trickster, angry: boolean, clock: number) {
    const t = s.time, beat = (rate: number) => Math.floor(clock * rate) % 2;
    switch (s.mood) {
        case 'asleep': return beat(1.5) ? 'sumiBack' : 'sumiBackWag';
        case 'wake': return t < 0.5 ? 'sumiGlance' : t < 1 ? 'sumiPlot' : 'sumiPoint';
        case 'stroll': return angry ? 'sumiGrump' : beat(3) ? 'sumi' : 'sumiPlot';
        case 'pick': return t < SUMI.windup * 0.5 ? 'sumiBag' : 'sumiLeaf';
        case 'throw': return (t % SUMI.leafGap) < SUMI.leafGap * 0.55 ? 'sumiToss' : 'sumiLeafUp';
        case 'laugh': return t < 0.2 ? 'sumiHold' : beat(5) ? 'sumiRoll' : 'sumiRoll2';
        case 'hide': return 'sumiHat';
        case 'hop': return 'sumiHat';
        case 'dizzy': return t < 0.25 ? 'sumiGasp' : beat(4) ? 'sumiDizzy' : 'sumiGasp';
        case 'spell': return t < SUMI.windup * 0.6 ? 'sumiLeafHat' : 'sumiSpell';
        case 'doubles': return 'sumi';
        case 'beaten': return t < 0.6 ? 'sumiHatOff' : t < 1.4 ? 'sumiSulk' : 'sumiSit';
    }
}

export function drawSumi(c: CanvasRenderingContext2D, sprites: Sprites, s: Trickster, angry: boolean, clock: number, still: boolean) {
    if (s.mood === 'doubles') {
        s.doubles.forEach((double, i) => {
            if (double.gone) return;
            const sway = still ? 0 : Math.sin(clock * 3 + i * 2) * 0.03;
            // La feuille sur le chapeau trahit les faux ; le vrai étouffe un rire de temps en temps.
            const pose = !double.real ? 'sumiLeafHat' : (s.time + 0.4) % 1.5 < 0.5 ? 'sumiSnicker' : 'sumiInnocent';
            put(c, sprites.get(pose), double.x, GROUND + 4, PLACING, -1, sway);
        });
    } else {
        const ready = s.mood === 'hide' || s.mood === 'spell' || s.mood === 'pick';
        const tremble = ready && !still ? Math.sin(clock * 55) * 1.5 : 0;
        const squash = s.mood === 'hide' ? 0.88 : s.mood === 'hop' ? (s.y < GROUND ? 1.08 : 0.82) : 1;
        if (s.y < GROUND) shadow(c, s.x);
        c.globalAlpha = s.flash > 0 ? 0.45 : 1;
        // Ses dessins sont de face : seul le regard en coin change de côté.
        put(c, sprites.get(poseOf(s, angry, clock)), s.x + tremble, s.y + 4, PLACING, s.facing, 0, squash);
        c.globalAlpha = 1;
        if (ready) omen(c, s.x, s.y - 142, angry);
    }
    for (const leaf of s.leaves) drawLeaf(c, leaf, clock);
}

function shadow(c: CanvasRenderingContext2D, x: number) {
    c.fillStyle = 'rgba(0,0,0,.4)';
    c.beginPath();
    c.ellipse(x, GROUND + 3, 48, 7, 0, 0, Math.PI * 2);
    c.fill();
}

/** Même signe que le tigre : trois traits, vermillon une fois en colère. */
function omen(c: CanvasRenderingContext2D, x: number, y: number, angry: boolean) {
    c.strokeStyle = angry ? NIGHT.vermillon : NIGHT.gold;
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    for (const lean of [-0.6, 0, 0.6]) {
        c.moveTo(x + Math.sin(lean) * 8, y - Math.cos(lean) * 8);
        c.lineTo(x + Math.sin(lean) * 23, y - Math.cos(lean) * 23);
    }
    c.stroke();
}

function drawLeaf(c: CanvasRenderingContext2D, leaf: Leaf, clock: number) {
    c.save();
    c.translate(leaf.x, leaf.y);
    c.rotate(clock * 13 + leaf.vx);
    paintLeaf(c, 1.25);
    c.restore();
}

function paintLeaf(c: CanvasRenderingContext2D, scale: number) {
    c.scale(scale, scale);
    c.lineWidth = 4;
    c.strokeStyle = NIGHT.cream;
    c.stroke(LEAF);
    c.fillStyle = '#6f9a3c';
    c.fill(LEAF);
    c.lineWidth = 1.6;
    c.strokeStyle = '#26351a';
    c.stroke(VEIN);
}

/** Une fausse passerelle porte une feuille de Sumi ; elle tremble avant de s'évanouir, et revient en transparence. */
export function drawTrick(c: CanvasRenderingContext2D, s: Solid, trick: number, clock: number, still: boolean) {
    const back = TRICK.hold + TRICK.gone - trick;
    if (isGone(trick) && back > 0.5) return;
    c.save();
    c.globalAlpha = isGone(trick) ? 0.35 : 1;
    if (trick > 0 && !isGone(trick) && !still) c.translate(Math.sin(clock * 70) * 2.5, 0);
    raft(c, s);
    c.translate(s.x + s.w - 20, s.y - 5);
    c.rotate(-0.35 + (still ? 0 : Math.sin(clock * 2 + s.x) * 0.12));
    paintLeaf(c, 0.95);
    c.restore();
}

/** Son échoppe : un toit de paille, un comptoir et deux lanternes. */
export function paintStall(c: CanvasRenderingContext2D, x: number, clock: number, still: boolean) {
    const y = GROUND;
    c.fillStyle = '#1b2226';
    c.fillRect(x - 96, y - 150, 10, 154);
    c.fillRect(x + 86, y - 150, 10, 154);
    c.fillStyle = '#0d1216';
    c.fillRect(x - 88, y - 140, 176, 90);
    c.fillStyle = '#4a3a28';
    c.fillRect(x - 104, y - 62, 208, 12);
    c.fillStyle = '#2b241c';
    c.fillRect(x - 96, y - 50, 192, 54);
    c.fillStyle = '#8b7446';
    c.strokeStyle = NIGHT.ink;
    c.lineWidth = 3;
    const roof = new Path2D(`M${x - 136} ${y - 134}Q${x - 60} ${y - 176} ${x - 26} ${y - 214}H${x + 26}Q${x + 60} ${y - 176} ${x + 136} ${y - 134}Q${x} ${y - 146} ${x - 136} ${y - 134}Z`);
    c.fill(roof);
    c.stroke(roof);
    for (const side of [-1, 1]) {
        const sway = still ? 0 : Math.sin(clock * 1.4 + side) * 3, lx = x + side * 112 + sway, ly = y - 104;
        const glow = c.createRadialGradient(lx, ly, 4, lx, ly, 62);
        glow.addColorStop(0, 'rgba(255,196,110,.5)');
        glow.addColorStop(1, 'rgba(255,196,110,0)');
        c.fillStyle = glow;
        c.fillRect(lx - 62, ly - 62, 124, 124);
        c.fillStyle = '#e8a04c';
        c.beginPath();
        c.ellipse(lx, ly, 15, 20, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
    }
}
