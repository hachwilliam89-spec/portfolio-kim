import { seeded } from '@/lib/ink/ink-brush';
import { GROUND } from './level';

type Pen = CanvasRenderingContext2D;
const ink = '#14141e';
const tiles = new Path2D('M-174 -188 Q-94 -183 -53 -255 Q0 -249 53 -255 Q94 -183 174 -188 L158 -166 Q0 -137 -158 -166Z');
const lip = new Path2D('M-176 -193 Q0 -152 176 -193 L168 -179 Q0 -143 -168 -179Z');
const crest = new Path2D('M-16 9 Q-15 -13 18 -12 Q13 14 -16 9 L9 -7Z');
const curtain = new Path2D('M-19 -3 H19 L17 46 Q0 54 -18 44Z');
const ridge = new Path2D('M-69 -268 Q0 -258 69 -268 L59 -251 Q0 -247 -59 -251Z');

function roof(c: Pen) {
    const slate = c.createLinearGradient(0,-255,0,-155);
    slate.addColorStop(0,'#1b2233');
    slate.addColorStop(.68,'#435064');
    slate.addColorStop(1,'#19202e');
    c.fillStyle = slate;
    c.strokeStyle = ink;
    c.lineWidth = 5;
    c.fill(tiles);
    c.stroke(tiles);
    c.save();
    c.clip(tiles);
    for (let i=-10; i<=10; i++) {
        c.beginPath();
        c.moveTo(i*5,-254);
        c.quadraticCurveTo(i*8,-196,i*18,-159);
        c.lineWidth = 4;
        c.strokeStyle = '#141424ad';
        c.stroke();
        c.translate(-2,0);
        c.lineWidth = 1.4;
        c.strokeStyle = '#b7cde280';
        c.stroke();
        c.translate(2,0);
    }
    c.restore();
    c.fillStyle = ink;
    c.fill(ridge);
    c.fill(lip);
    c.strokeStyle = '#b4c3cd';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-175,-193);
    c.quadraticCurveTo(0,-153,175,-193);
    c.moveTo(-68,-268);
    c.quadraticCurveTo(0,-258,68,-268);
    c.stroke();
    for (let i=-9;i<=9;i++) {
        c.fillStyle = i%3 ? '#77543a' : '#c79453';
        c.fillRect(i*16-4,-161-i*i*.12,8,6);
    }
}

export function lantern(c: Pen, x: number, y: number, t: number, scale = 1) {
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    c.rotate(.065*Math.sin(t*1.6));
    c.fillStyle = ink;
    c.fillRect(-1.5,0,3,103);
    c.translate(0,51);
    const pool = c.createRadialGradient(0,0,3,0,0,84);
    pool.addColorStop(0,'#ffc469ca');
    pool.addColorStop(1,'#ff852400');
    c.fillStyle = pool;
    c.fillRect(-84,-84,168,168);
    const paper = c.createRadialGradient(-4,1,1,0,0,29);
    paper.addColorStop(0,'#fff2a1');
    paper.addColorStop(.63,'#ff9437');
    paper.addColorStop(1,'#aa3322');
    c.fillStyle = paper;
    c.strokeStyle = '#40191c';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0,0,18,29,0,0,Math.PI*2);
    c.fill();
    c.stroke();
    c.save();
    c.clip();
    c.strokeStyle = '#802b1c88';
    c.lineWidth = 1.25;
    for (let i=-3;i<=3;i++) {
        c.beginPath();
        c.moveTo(-19,i*7);
        c.quadraticCurveTo(0,i*7+6,19,i*7);
        c.stroke();
    }
    c.restore();
    c.fillStyle = ink;
    for (const dy of [-31,26]) c.fillRect(-11,dy,22,6);
    c.fillStyle = '#a8321e';
    c.fillRect(-3,39,6,16);
    c.fillStyle = '#fcc569';
    c.fillRect(-4,38,8,3);
    c.restore();
}

// Lavis sec sur les tuiles et le bois. Un seul tirage pour toutes les images du duel.
function pigment() {
    const random = seeded(47);
    const grain = document.createElement('canvas');
    grain.width = 352;
    grain.height = 300;
    const g = grain.getContext('2d')!;
    for (let i=0;i<26000;i++) {
        g.fillStyle = random() < .5 ? '#1f122419' : '#ffe5ae1c';
        g.fillRect(random()*352,random()*300,random()*3+.4,random()*2);
    }
    for (let i=0;i<850;i++) {
        g.fillStyle = random() < .5 ? '#1a101a19' : '#efbb821b';
        g.fillRect(random()*352,random()*300,random()*34,random()*1.7);
    }
    return grain;
}
let grain: HTMLCanvasElement | undefined;
const facade = new Path2D('M-120 0 V-165 H120 V0Z');

// L’atelier de Sumi. Les panneaux de papier laissent voir les portraits qui sèchent.
export function paintStall(c: Pen, x: number, clock: number, still: boolean) {
    c.save();
    c.translate(x,GROUND);
    const t = still ? 0 : clock;
    c.fillStyle = ink;
    c.fillRect(-120,-178,240,184);
    const light = c.createLinearGradient(0,-155,0,-25);
    light.addColorStop(0,'#5e3028');
    light.addColorStop(.48,'#ffc875');
    light.addColorStop(1,'#913c25');
    for (const side of [-1,1]) {
        c.save();
        c.scale(side,1);
        c.fillStyle = light;
        c.fillRect(48,-148,59,101);
        c.fillStyle = '#351f24';
        for (let i=0;i<5;i++) c.fillRect(48+i*14,-148,3,103);
        for (let i=0;i<6;i++) c.fillRect(48,-148+i*20,60,3);
        for (let i=0;i<4;i++) {
            c.fillStyle = '#573126';
            c.fillRect(48,-47+i*7,60,5);
        }
        for (const dx of [40,109]) {
            c.fillStyle = '#713927';
            c.fillRect(dx,-163,8,145);
            c.fillStyle = '#be7544';
            c.fillRect(dx,-154,2,129);
            c.fillStyle = '#c49a5d';
            c.fillRect(dx,-41,8,3);
        }
        c.restore();
    }
    c.fillStyle = '#2c1e26';
    c.fillRect(-38,-128,76,108);
    for (let i=-1;i<=1;i++) {
        c.save();
        c.translate(i*22,-89);
        c.rotate(i*.12+.04*Math.sin(t*2+i));
        c.fillStyle = '#d2ad79';
        c.fillRect(-9,0,18,26);
        c.fillStyle = '#43292a';
        c.beginPath();
        c.arc(0,13,6,0,2*Math.PI);
        c.fill();
        c.fillRect(-6,6,3,5);
        c.fillRect(3,6,3,5);
        c.restore();
    }
    for (let i=-2;i<=2;i++) {
        c.save();
        c.translate(i*40,-152);
        c.rotate(.036*Math.sin(t*1.7+i*.52));
        c.fillStyle = i%2 ? '#902723' : '#ab3827';
        c.fill(curtain);
        c.fillStyle = '#edbb76';
        c.fillRect(-16,39,32,1);
        c.translate(0,24);
        if (!i) c.fill(crest);
        else c.fillRect(-2,-3,4,6);
        c.restore();
    }
    for (const [w,y] of [[132,-24],[82,-14],[96,-4]]) {
        c.fillStyle = '#36262a';
        c.fillRect(-w,y,2*w,11);
        c.fillStyle = '#99603a';
        c.fillRect(-w,y,2*w,3);
    }
    roof(c);
    // Lucarne ronde et pignon au-dessus du faîtage.
    c.fillStyle = ink;
    c.fillRect(-44,-265,88,65);
    c.fillStyle = '#70402d';
    for (const side of [-1,1]) {
        c.fillRect(side*39-2,-254,4,53);
        for (let i=0;i<6;i++) c.fillRect(side*30-5,-245+i*7,10,2);
    }
    c.fillRect(-46,-204,92,4);
    c.fillStyle = '#ffc66f';
    c.beginPath();
    c.arc(0,-226,19,0,Math.PI*2);
    c.fill();
    c.save();
    c.translate(0,-226);
    c.fillStyle = '#592923';
    c.fill(crest);
    c.restore();
    c.save();
    c.translate(0,-175);
    c.scale(.44,.45);
    roof(c);
    c.restore();
    c.save();
    const surface = new Path2D(facade);
    surface.addPath(tiles);
    surface.addPath(tiles,new DOMMatrix([.44,0,0,.45,0,-175]));
    c.clip(surface);
    grain ??= pigment();
    c.drawImage(grain,-176,-300);
    c.restore();
    for (const side of [-1,1]) lantern(c,side*133,-169,still ? 0 : t+side);
    c.restore();
}
