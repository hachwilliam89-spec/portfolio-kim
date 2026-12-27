import { halo, shine, tau, type Pen } from './effects';
import { glazes, tassel } from './thresholds';
import { lantern } from './workshop';
import { GROUND, type Solid } from './level';

const ink = '#121623', brass = '#c39153', gold = '#ffdb87';
const eave = new Path2D('M-51 -6 Q-25 -1 -6 -27 H6 Q23 -1 51 -6 L43 3 L29 6 H-27 L-44 3Z');
const carving = new Path2D('M-37 -2 Q-15 -6 -4 -21 L-12 -4 L-2 -18 L-2 -3Z M6 -17 Q18 -4 35 -2 L16 -2Z');
const socket = new Path2D('M-33 4 L-30 -8 L-19 -13 L-12 -23 L-10 -64 L-24 -70 L-28 -79 H28 L24 -70 L10 -64 L12 -23 L19 -13 L30 -8 L33 4Z');
const bell = new Path2D('M-28 0 Q-20 -7 -20 -35 Q-18 -62 0 -62 Q18 -62 20 -35 Q20 -7 28 0Z');
const lobe = new Path2D('M0 0 Q-16 -9 -5 -25 L0 -20 L5 -25 Q16 -9 0 0Z');
const curl = new Path2D('M-16 -1 C-29 -14 -7 -24 -8 -12 Q-9 -6 -15 -10 M-8 -4 C-18 -7 0 -16 0 -25 C11 -12 12 1 -8 -4');
const leaf = new Path2D('M0 0 Q5 -18 33 -19 Q13 -16 10 -7Z');
const flag = new Path2D('M0 0 L23 1 L22 35 L12 25 L2 41Z');

function roof(c: Pen, y: number, cap: string) {
    c.save();
    c.translate(0,y);
    c.fillStyle = '#26323a';
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.stroke(eave);
    c.fill(eave);
    c.fillStyle = cap;
    c.fill(carving);
    c.fillRect(-28,3,56,2);
    c.fillStyle = brass;
    for (let i=-4;i<=4;i++) c.fillRect(i*9,-1,3,2);
    c.fillRect(-8,-28,16,3);
    shine(c,0,-34,.59,gold);
    c.restore();
}

function bloom(c: Pen,x: number,y: number,r: number,tone: string) {
    c.save();
    c.translate(x,y);
    c.scale(r,r);
    for (let i=0;i<5;i++) {
        c.rotate(tau/5);
        c.fillStyle = tone;
        c.fill(lobe);
        c.fillStyle = gold;
        c.fillRect(-1,-13,2,13);
    }
    c.restore();
}

function beacon(c: Pen, route: number, t: number) {
    const hue = glazes[route];
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.stroke(socket);
    c.fillStyle = '#35414a';
    c.fill(socket);
    c.fillStyle = '#647275';
    c.fillRect(-9,-62,4,36);
    c.fillRect(-26,-8,52,2);
    c.fillStyle = '#51212a';
    c.fillRect(-14,-46,28,8);
    tassel(c,9,-40,t,.82);
    halo(c,0,-98,74,hue);
    c.fillStyle = ink;
    c.fillRect(-23,-117,46,41);
    const paper = c.createLinearGradient(0,-114,0,-81);
    paper.addColorStop(0,hue);
    paper.addColorStop(.55,'#fffada');
    paper.addColorStop(1,hue);
    c.fillStyle = paper;
    c.fillRect(-19,-113,38,33);
    c.fillStyle = '#312531';
    for (let j=-1;j<=1;j+=2) c.fillRect(j*11-1,-114,2,36);
    c.fillRect(-21,-88,42,2);
    c.fillRect(-21,-107,42,2);
    bloom(c,0,-97,.32,'#995433');
    roof(c,-118,route===2 ? '#c1e1ea' : '#69716a');
    if (route===2) {
        for (let i=-2;i<=2;i++) {
            c.fillStyle = '#e6faffc4';
            const x = i*16;
            c.beginPath();
            c.moveTo(x-3,-112);
            c.lineTo(x,-103+Math.sin(i*4)*6);
            c.lineTo(x+3,-112);
            c.fill();
        }
    }
    if (route===6) {
        for (const side of [-1,1]) {
            c.save();
            c.translate(side*34,-121);
            c.rotate(side*.15+.09*Math.sin(t*2));
            c.fillStyle = '#e9d8bd';
            c.fillRect(-6,0,12,43);
            c.fillStyle = '#92323c';
            c.fillRect(-4,32,8,7);
            for (let i=0;i<6;i++) c.fillRect(-3,i*4+5,4+i%3,2);
            c.restore();
        }
    }
}

function belfry(c: Pen,t: number,village: boolean) {
    for (const x of [-32,32]) {
        c.fillStyle = ink;
        c.fillRect(x-6,-183,12,185);
        c.fillStyle = '#933e2b';
        c.fillRect(x-4,-180,6,171);
        for (const y of [-149,-142,-21,-14]) {
            c.fillStyle = brass;
            c.fillRect(x-7,y,14,3);
        }
    }
    c.fillStyle = '#371e1e';
    c.fillRect(-42,-166,84,12);
    c.fillStyle = brass;
    c.fillRect(-40,-164,80,2);
    roof(c,-181,'#90563e');
    if (village) {
        lantern(c,0,-158,t,1.28);
        for (const x of [-33,33]) tassel(c,x,-114,t,1.1);
        return;
    }
    c.translate(0,-155);
    c.rotate(Math.sin(t*1.6)*.058);
    c.fillStyle = brass;
    c.fillRect(-3,0,6,96);
    c.translate(0,87);
    const bronze = c.createLinearGradient(-24,0,24,0);
    bronze.addColorStop(0,'#1d3634');
    bronze.addColorStop(.34,'#799080');
    bronze.addColorStop(.58,'#414d42');
    bronze.addColorStop(1,'#192725');
    c.fillStyle = bronze;
    c.strokeStyle = brass;
    c.lineWidth = 2;
    c.fill(bell);
    c.stroke(bell);
    c.fillStyle = brass;
    for (const y of [-39,-36,-13,-8]) c.fillRect(-21,y,42,1.7);
    for (let i=-2;i<=2;i++) c.fillRect(i*6-1,-47,3,4);
    bloom(c,0,-24,.4,'#753522');
    tassel(c,0,6,t,1.25);
}

function terminal(c: Pen, t: number) {
    c.strokeStyle = ink;
    c.lineWidth = 6;
    c.stroke(cable);
    c.fillStyle = '#744835';
    c.fillRect(-33,-39,70,42);
    c.fillStyle = '#ce9866';
    c.fillRect(-30,-36,58,33);
    c.fillStyle = '#f1daa4';
    c.fillRect(-10,-36,16,12);
    c.fillRect(-25,-20,22,12);
    c.fillStyle = ink;
    for (let i=0;i<6;i++) c.fillRect(-23+3*i,-19,i%2+1,9);
    c.fillStyle = '#302736';
    c.fillRect(-30,-46,62,7);
    c.fillStyle = '#796256';
    c.beginPath();
    c.roundRect(-39,-113,76,68,8);
    c.fill();
    c.fillStyle = '#dfbe97';
    c.beginPath();
    c.roundRect(-38,-112,70,62,7);
    c.fill();
    c.fillStyle = '#10242b';
    c.beginPath();
    c.roundRect(-32,-106,58,40,6);
    c.fill();
    halo(c,-3,-87,48,'#45bd98');
    c.fillStyle = '#bcffbd';
    c.font = 'bold 20px monospace';
    c.textAlign = 'center';
    c.fillText('C#',-6,-79);
    if (Math.cos(t*4)>0) c.fillRect(10,-81,9,2);
    c.fillStyle = '#503e3a';
    c.fillRect(-28,-60,31,3);
    c.fillStyle = '#ae392b';
    c.fillRect(18,-62,5,6);
}
const looseWire = new Path2D('M-65 3 C-61 -52 14 -56 -12 -15 C-30 6 -47 -20 -6 -37 Q21 -48 29 -15 L34 12');
const cable = new Path2D('M-60 2 Q-94 -42 -33 -52 M28 -68 C90 -53 9 2 88 0');
const boat = new Path2D('M-37 -8 L-12 -5 L0 -24 L11 -6 L38 -10 L18 6 L-19 6Z');
const fold = new Path2D('M-37 -8 L-8 -4 L0 -24 L2 -2 L38 -10 L-19 6Z');

export function landmark(c: Pen, x: number, route: number, t: number) {
    c.save();
    c.translate(x,GROUND);
    if (route===3) terminal(c,t);
    else if (route===1 || route===4) belfry(c,t,route===1);
    else beacon(c,route,t);
    c.restore();
}

/** Chaque rive part d’un vrai bord de terrain, même dans les détours. */
export function bank(c: Pen, s: Solid, route: number, t: number) {
    c.save();
    c.translate(s.x+s.w-37,s.y);
    const hue = glazes[route];
    if (route===5) {
        c.save();
        c.translate(124+17*Math.sin(t*.8),29+2*Math.cos(t*3));
        c.rotate(.064*Math.cos(t*2));
        c.fillStyle = '#ffedca';
        c.fill(boat);
        c.fillStyle = '#a68470';
        c.fill(fold);
        halo(c,0,-4,34,hue);
        c.restore();
    }
    if (route===1 || route===2 || route===4) {
        c.fillStyle = '#281d25';
        c.fillRect(-4,-116,8,120);
        c.fillStyle = brass;
        c.fillRect(-3,-111,2,106);
        c.fillRect(-6,-118,12,7);
        if (route===1) lantern(c,0,-109,t,.74);
        else {
            c.save();
            c.translate(0,-105);
            c.rotate(-.8+.14*Math.sin(t*2));
            c.fillStyle = route===4 ? '#b34342' : '#47758b';
            c.fill(flag);
            bloom(c,11,13,.31,gold);
            c.restore();
        }
    }
    if (route===3) {
        c.strokeStyle = '#211829';
        c.lineWidth = 5;
        c.stroke(looseWire);
        c.strokeStyle = '#795473';
        c.lineWidth = 1.2;
        c.stroke(looseWire);
        c.fillStyle = '#7b4734';
        c.fillRect(-57,-37,38,40);
        c.fillStyle = '#d7a065';
        c.fillRect(-54,-34,28,34);
        c.fillStyle = '#fff2ca';
        c.fillRect(-44,-34,8,12);
        c.fillRect(-51,-17,13,9);
    }
    for (let i=0;i<5 && route!==3;i++) {
        c.save();
        c.translate(28-i*17,1);
        c.rotate((i-2)*.44+.08*Math.sin(t*2+i));
        c.fillStyle = '#182a30';
        c.fillRect(-1,-42,2,43);
        c.translate(0,-26);
        c.fillStyle = i%2 ? '#385451' : '#23383a';
        c.fill(leaf);
        c.scale(-.7,.7);
        c.fill(leaf);
        if (route===6) {
            c.translate(0,-19);
            c.strokeStyle = hue;
            c.lineWidth = 2;
            c.stroke(curl);
        } else bloom(c,0,-20,.38,hue);
        c.restore();
    }
    c.restore();
}
