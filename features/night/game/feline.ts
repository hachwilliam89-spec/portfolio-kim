import { alertFan, wakeTrail } from './effects';
import { groundRing } from './signatures';
import type { Outfit } from '@/lib/threads';
import { silk } from './silk';
import { BATMAN, dozing, type Cat, type Cheese } from './cat';
import { GROUND } from './level';
import { NIGHT } from './scenery';
import { put, type Sprites } from './sprites';

/** Batman, son carton, son fromage et son ombre. */
const PLACING = { scale: 0.33, foot: 378 };
const facet = new Path2D('M-15 -3 L6 -13 Q13 -11 17 -1 L-16 1 Z');
const WEDGE = new Path2D('M-17 7L-15-3L6-13Q17-9 17-1V9Z');

function poseOf(b: Cat, angry: boolean, clock: number) {
    const t = b.time, beat = (rate: number) => Math.floor(clock * rate) % 2;
    switch (b.mood) {
        case 'asleep': return 'nap';
        case 'wake': return t < 0.7 ? 'boxUp' : t < 1.3 ? 'box' : 'catGrump';
        case 'stalk': return b.vx === 0 ? (angry ? 'catGrump' : 'catStare') : `catWalk${Math.floor(clock * 9) % 6}`;
        case 'duck': case 'slide': return 'catHide';
        case 'bump': return t < 0.9 ? 'catStartle' : 'catSulk';
        case 'type': return beat(8) ? 'catType' : 'catType2';
        case 'lob': return t % BATMAN.lobGap < 0.17 ? 'catSend' : 'catType';
        case 'snack': return t < 0.3 ? 'catCheese' : beat(4) ? 'catBite' : 'catYum';
        case 'wink': return 'catWink';
        case 'shade': case 'burst': return 'batLaugh';
        case 'yawn': return t < 0.25 ? 'catStretch' : t < 1 ? 'catYawn' : 'catRub';
        case 'beaten':
            if (t < 0.4) return 'catStartle';
            if (t < 1.1) return 'catGrump';
            if (t < 1.7) return 'catSulk';
            return t < 2 ? 'catHide' : 'nap';
    }
}

export function drawCat(c: CanvasRenderingContext2D, sprites: Sprites, b: Cat, angry: boolean, clock: number, still: boolean, outfit: Outfit) {
    for (const piece of b.cheese) groundRing(c,piece.goal,24);
    if (b.mood === 'shade') drawShade(c, b, angry, clock, still);
    else {
        const ready = b.mood === 'duck' || b.mood === 'type' || b.mood === 'wink';
        const fuming = b.mood === 'beaten' && b.time < 1.1;
        const tremble = (ready || fuming) && !still ? Math.sin(clock * 55) * 1.5 : 0;
        const squash = b.mood === 'duck' ? 0.94 : b.mood === 'burst' ? 1.08 : 1;
        if (b.mood === 'burst') drawPuddle(c, b.x, 46);
        c.globalAlpha = b.flash > 0 ? 0.45 : 1;
        const pose = poseOf(b, angry, clock);
        const box = pose === 'nap' || pose === 'catHide' || pose.startsWith('box');
        const walking = pose.startsWith('catWalk');
        const cape = (back: boolean) => {
            if (outfit.game) silk(c,'cat',back,b.x+tremble+(walking ? b.facing*19 : 0),b.y-(box ? 19 : 42)*squash,
                b.facing,box ? .78 : walking ? .49 : .63,still ? 0 : .07*Math.sin(clock*6),box);
        };
        if (b.mood==='slide') wakeTrail(c,b.x,b.y-20,b.facing>0 ? 0 : Math.PI,'#f398ff',1.95);
        if (b.mood==='burst') wakeTrail(c,b.x,b.y-29,-Math.PI/2,'#d798ff',1.6);
        cape(true);
        put(c, sprites.get(pose, outfit.game ? outfit.mask : 'off'), b.x + tremble, b.y + 4, PLACING, b.facing, b.mood === 'slide' && !still ? Math.sin(clock * 40) * 0.03 : 0, squash);
        cape(false);
        c.globalAlpha = 1;
        if (ready || fuming) alertFan(c,b.x,b.y-136,angry || fuming,still ? 0 : clock);
        if (b.mood === 'beaten' && b.time >= 2) drawDoze(c, b, still ? 0 : clock);
        if (b.mood === 'type' || b.mood === 'lob') {
            c.save();
            c.fillStyle = '#100f20e8';
            c.strokeStyle = '#a4ebc9';
            c.lineWidth = 1;
            c.beginPath();
            c.roundRect(b.x-68,b.y-202,136,26,6);
            c.fill();
            c.stroke();
            c.fillStyle = '#bdfada';
            c.font = 'bold 16px monospace';
            c.textAlign = 'center';
            c.fillText('> dotnet run', b.x, b.y - 184);
            c.restore();
        }
        if (dozing(b) && b.mood === 'yawn') drawDoze(c, b, clock);
    }
    for (const piece of b.cheese) drawCheese(c, piece, still ? 0 : clock);
}

function drawPuddle(c: CanvasRenderingContext2D, x: number, half: number) {
    c.fillStyle = '#05070a';
    c.strokeStyle = 'rgba(214,224,216,.6)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(x, GROUND + 3, half, 8, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
}

/** L'ombre au sol, deux oreilles et deux yeux qui dépassent ; tout s'aplatit juste avant qu'il jaillisse. */
function drawShade(c: CanvasRenderingContext2D, b: Cat, angry: boolean, clock: number, still: boolean) {
    const locked = b.time > BATMAN.shade;
    drawPuddle(c, b.x, locked ? 58 : 46 + (still ? 0 : Math.sin(clock * 9) * 4));
    if (locked) { alertFan(c,b.x,GROUND-40,angry,still ? 0 : clock); return; }
    c.fillStyle = '#05070a';
    c.fill(new Path2D(`M${b.x - 26} ${GROUND + 2}L${b.x - 22} ${GROUND - 24}L${b.x - 8} ${GROUND - 13}H${b.x + 8}L${b.x + 22} ${GROUND - 24}L${b.x + 26} ${GROUND + 2}Z`));
    c.fillStyle = angry ? NIGHT.vermillon : NIGHT.gold;
    for (const side of [-1, 1]) {
        c.beginPath();
        c.ellipse(b.x + side * 10, GROUND - 5, 5, 2.6, side * 0.3, 0, Math.PI * 2);
        c.fill();
    }
}

function drawCheese(c: CanvasRenderingContext2D, piece: Cheese, clock: number) {
    c.save();
    c.translate(piece.x, piece.y);
    wakeTrail(c,0,0,Math.atan2(piece.vy,piece.vx),'#ffc350');
    c.rotate(clock * 7 * (Math.sign(piece.vx) || 1));
    c.lineJoin = 'round';
    c.lineWidth = 4;
    c.strokeStyle = NIGHT.ink;
    c.stroke(WEDGE);
    c.fillStyle = '#f0c14b';
    c.fill(WEDGE);
    c.fillStyle = '#ffe797';
    c.fill(facet);
    c.fillStyle = '#ab5923';
    for (const [x, y, r] of [[-5, 2, 2.6], [5, -4, 3.2], [9, 4, 2.2]]) {
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
    }
    c.restore();
}

function drawDoze(c: CanvasRenderingContext2D, b: Cat, clock: number) {
    c.font = '700 18px "Source Sans 3", system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = NIGHT.cream;
    for (let i = 0; i < 2; i++) {
        const k = (clock * 0.8 + i / 2) % 1;
        c.globalAlpha = 1 - k;
        c.fillText('z', b.x + 42 + k * 20, b.y - 96 - k * 34);
    }
    c.globalAlpha = 1;
}

/** Deux oreilles sur la lune : le signal de Batman. */
export function paintEars(c: CanvasRenderingContext2D, { x, y, r }: { x: number; y: number; r: number }) {
    c.fillStyle = NIGHT.cream;
    for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(x + side * r * 0.96, y - r * 0.3);
        c.quadraticCurveTo(x + side * r * 1.04, y - r * 1.05, x + side * r * 0.86, y - r * 1.42);
        c.quadraticCurveTo(x + side * r * 0.45, y - r * 1.2, x + side * r * 0.2, y - r * 0.95);
        c.fill();
    }
}

/** Sa cachette : une montagne de cartons. */
export function paintBoxes(c: CanvasRenderingContext2D, x: number) {
    c.strokeStyle = NIGHT.ink;
    c.lineWidth = 3;
    for (const [dx, y, w, h, tone] of [[-92, 0, 96, 78, '#8a6237'], [8, 0, 112, 92, '#7a5630'], [-48, 78, 90, 70, '#966c3e'], [44, 92, 74, 58, '#84602f'], [-14, 148, 70, 54, '#9c7243']] as const) {
        const top = GROUND + 4 - y - h;
        c.fillStyle = tone;
        c.fillRect(x + dx, top, w, h);
        c.strokeRect(x + dx, top, w, h);
        c.fillStyle = 'rgba(240,214,160,.4)';
        c.fillRect(x + dx + w / 2 - 7, top + 1, 14, h - 2);
        c.fillStyle = '#291a262e';
        c.fillRect(x+dx+2,top+3,w-4,9);
        c.fillStyle = '#eed39a';
        c.fillRect(x+dx+7,top+h-24,24,16);
        c.fillStyle = '#30212a';
        c.font = 'bold 12px monospace';
        c.textAlign = 'left';
        c.fillText(y === 148 ? 'C#' : '↑↑',x+dx+11,top+h-12);
    }
}
