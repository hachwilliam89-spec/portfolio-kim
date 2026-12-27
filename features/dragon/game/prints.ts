import { dryStroke, seeded } from '@/lib/ink/ink-brush';
import { easel, wash } from './landscape';

type Pen = CanvasRenderingContext2D;
const ink = '#232638', ivory = '#fff2d6', red = '#b33826';
const tau = Math.PI*2;
const {sin,cos} = Math;
const seed = seeded(72);

function bristles(length: number, width: number) {
    const {dense,light} = dryStroke(seed,[0,0],[length,0],width,1.4);
    return new Path2D(dense+light);
}
const foam = bristles(47,2.4), wood = bristles(69,3.8), streak = bristles(-31,2.7);
const ripple = new Path2D('M-34 0 Q-17 -2 -5 -1 L-11 0 Q7 -1 36 .2 Q11 1 4 2 L7 1 Q-9 2 -34 0');
const fin = new Path2D('M0 0 C-11 -3 -12 -15 -33 -14 L-27 -12 L-31 -11 Q-19 2 -1 4Z');
const rays = new Path2D('M-3 1 Q-13 0 -25 -11 Q-13 -2 -3 1 M-5 0 Q-16 -13 -27 -13 Q-15 -9 -5 0');
const cheek = new Path2D('M-4 -5 Q-16 -14 -29 -9 Q-20 1 -29 10 Q-13 13 -4 5 L-1 0Z');
const collar = new Path2D('M-27 -10 Q-17 -2 -27 10 Q-13 0 -27 -10 M-30 -9 Q-23 0 -31 10 Q-20 1 -30 -9');
const tuft = new Path2D('M0 0 Q-4 -11 -14 -9 Q-20 -13 -29 -6 L-36 -9 L-30 -1Z');
const plates = new Path2D('M0 -4 Q-8 0 0 4 Q-13 0 0 -4 M-2 -2 Q-6 0 -2 2 Q-8 0 -2 -2');
const palette = [
    ['#17283a','#365774','#e4c691'],
    ['#882e25','#d9512d','#ffe8b7'],
    ['#12484e','#368d81','#d0e7ca'],
];

function speck(c: Pen, x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x,y,r,0,tau);
    c.fill();
}

/** Une onde parcourt le tissu de la bouche à la queue. Les motifs suivent la tangente locale. */
function carp(c: Pen, t: number, index: number) {
    const [back,body,trim] = palette[index];
    const bend = (d: number) => .0026*d*d*sin(d*.078-t*3);
    const tangent = (d: number) => Math.atan((bend(d-1)-bend(d+1))*.5);
    const width = (d: number) => 4+8*sin(Math.PI*(.17+d/100));
    c.save();
    c.lineJoin = 'round';
    c.save();
    c.translate(-30,bend(30)-7);
    c.rotate(tangent(30));
    c.fillStyle = back;
    c.fill(tuft);
    c.restore();
    // Nageoire caudale fendue, avec deux pinceaux qui se croisent.
    c.save();
    c.translate(-73,bend(73));
    c.rotate(tangent(73));
    for (const sign of [-1,1]) {
        c.save();
        c.scale(1,sign);
        c.rotate(.05+.18*sin(t*3+sign));
        c.strokeStyle = ivory;
        c.lineWidth = 1.5;
        c.stroke(fin);
        c.fillStyle = sign>0 ? back : body;
        c.fill(fin);
        c.fillStyle = trim;
        c.fill(rays);
        c.restore();
    }
    c.restore();
    c.beginPath();
    for (let d=1;d<=73;d+=2) c.lineTo(-d,bend(d)-width(d));
    for (let d=73;d>=1;d-=2) c.lineTo(-d,bend(d)+width(d));
    c.closePath();
    c.lineWidth = 2.7;
    c.strokeStyle = ivory;
    c.stroke();
    c.fillStyle = body;
    c.fill();
    c.save();
    c.clip();
    for (let d=29;d<=73;d+=6) {
        c.save();
        c.translate(-d,bend(d));
        c.rotate(tangent(d));
        c.fillStyle = trim;
        for (let j=-2;j<=2;j++) {
            c.save();
            c.translate(j%2*3,j*7);
            c.fill(plates);
            c.restore();
        }
        c.restore();
    }
    for (const side of [-1,1]) {
        c.beginPath();
        for (let d=1;d<=73;d+=2) c.lineTo(-d,bend(d)+side*(width(d)-1.4));
        c.strokeStyle = side<0 ? back : ivory;
        c.lineWidth = side<0 ? 5 : 3.8;
        c.stroke();
    }
    c.translate(-29,bend(29)-7);
    c.rotate(tangent(29));
    c.fillStyle = trim;
    c.fill(streak);
    c.restore();
    c.fillStyle = back;
    c.fill(cheek);
    c.fillStyle = ivory;
    c.fill(collar);
    c.save();
    c.translate(-22,5);
    c.rotate(-.8+.21*cos(t*3));
    c.scale(.74,.67);
    c.fillStyle = body;
    c.strokeStyle = trim;
    c.lineWidth = 1.5;
    c.stroke(fin);
    c.fill(fin);
    c.fillStyle = ivory;
    c.fill(rays);
    c.restore();
    speck(c,-13,-2,6.6,ivory);
    speck(c,-13,-2,5.1,index===1 ? '#efaf50' : '#c85833');
    speck(c,-12,-2,3.6,ink);
    speck(c,-11,-3,1.2,'#fff');
    c.beginPath();
    c.ellipse(-1,0,2.7,8,.04,0,tau);
    c.strokeStyle = ivory;
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = ink;
    c.fill();
    c.restore();
}

/** La nage boucle : ses poses se peignent au fil de la première boucle, puis chaque carpe n'est plus qu'une image. */
const POSES = 48, SWIM = tau/3;
const CARP = { left: -118, top: -44, w: 132, h: 88 };
const poses: HTMLCanvasElement[] = [];
export function swim(c: Pen, t: number, index: number) {
    const pose = Math.floor(((t%SWIM+SWIM)%SWIM)/SWIM*POSES);
    const key = index*POSES+pose;
    if (!poses[key]) {
        const p = easel(CARP.w,CARP.h);
        p.translate(-CARP.left,-CARP.top);
        carp(p,pose/POSES*SWIM,index);
        poses[key] = p.canvas;
    }
    c.drawImage(poses[key],CARP.left,CARP.top);
}

const hull = new Path2D('M-55 -8 Q-6 -1 37 -9 L59 -16 Q51 -9 36 4 Q0 8 -40 4Z');
const rail = new Path2D('M-48 -6 Q10 1 50 -11 L36 -4 Q6 3 -45 -3Z');
const roof = new Path2D('M-37 -8 Q-36 -22 -23 -23 L-5 -23 Q5 -22 5 -8Z');
const coat = new Path2D('M-6 1 Q-6 -7 -2 -12 L3 -11 L9 -4 L6 -2 L1 -7 L3 2Z');
const hat = new Path2D('M-11 -14 L0 -20 L10 -15 Q2 -13 -11 -14Z');
const prow = new Path2D('M0 0 Q7 -11 18 -9 L13 -7 L22 -6 Q13 -3 20 -1 Q10 -4 0 0');
const lantern = new Path2D('M-3 -5 Q-6 0 -3 5 H3 Q6 0 3 -5Z');

function sail(c: Pen, t: number, crimson: boolean) {
    const swell = 3*sin(t*1.6)+1.2*sin(t*3);
    c.fillStyle = ink;
    c.fillRect(-1,-68,2,63);
    c.beginPath();
    c.moveTo(0,-67);
    c.quadraticCurveTo(-10,-73+swell,-28,-65+swell);
    c.quadraticCurveTo(-9,-70+swell,0,-62);
    c.fillStyle = red;
    c.fill();
    const canvas = c.createLinearGradient(-24,0,11,0);
    canvas.addColorStop(0,crimson ? '#852627' : '#ac8869');
    canvas.addColorStop(.64,crimson ? '#ec8051' : ivory);
    canvas.addColorStop(1,crimson ? '#a34032' : '#d4bd96');
    c.lineWidth = 1.2;
    c.strokeStyle = ink;
    c.beginPath();
    c.moveTo(-2,-61);
    c.quadraticCurveTo(-32+swell,-46,-26+swell,-17);
    c.lineTo(13,-11);
    c.quadraticCurveTo(19+swell,-35,7,-54);
    c.closePath();
    c.fillStyle = canvas;
    c.fill();
    c.stroke();
    c.save();
    c.clip();
    speck(c,-6,-33,8,crimson ? '#ffdfaa' : red);
    for (let i=0;i<7;i++) {
        const y = -55+i*6.6;
        c.beginPath();
        c.moveTo(-31,y-4);
        c.quadraticCurveTo(-3,y,17,y+2);
        c.strokeStyle = '#533426b0';
        c.stroke();
    }
    c.fillStyle = '#462e2b9c';
    c.fillRect(-1,-63,1.8,53);
    c.restore();
}

/** La pagaie prend l'eau sur le retour. Le reflet se brise sur les vaguelettes. */
export function skiff(c: Pen, t: number, index: number, night: number) {
    const rigged = index%2===0;
    const wave = t*1.8;
    const pace = t*1.42;
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    wash(c,0,6,73,11,'#242a3c',.38);
    for (let i=0;i<10;i++) {
        c.save();
        c.translate(6*sin(wave+i*2.7),7+2.7*i);
        c.scale(.93-.061*i,.5);
        c.globalAlpha *= (1-i/10)*.59;
        c.fillStyle = i%2 ? '#f5ead5' : rigged && i>3 ? '#aa513e' : ink;
        c.fill(ripple);
        c.translate(-34,0);
        c.globalAlpha *= .48;
        c.fill(wood);
        c.restore();
    }
    for (let i=0;i<5;i++) {
        c.save();
        c.translate(-64-i*6+sin(wave+i)*6,i*2.4);
        c.scale(.74+.19*cos(i+wave),.68);
        c.fillStyle = i%2 ? '#e7dfd2ad' : '#3f53666b';
        c.fill(foam);
        c.restore();
    }
    c.save();
    c.translate(0,1.8*sin(wave));
    c.rotate(.036*sin(wave+.71));
    if (rigged) {
        c.save();
        c.translate(-5,0);
        sail(c,t,index%4===0);
        c.restore();
    } else {
        c.fillStyle = '#83624c';
        c.strokeStyle = ink;
        c.lineWidth = 2;
        c.fill(roof);
        c.stroke(roof);
        for (let i=0;i<5;i++) {
            c.beginPath();
            c.moveTo(-37+i*7,-7);
            c.quadraticCurveTo(-35+i*7,-24,-27+i*7,-22);
            c.strokeStyle = i===4 ? ink : '#dabc87';
            c.lineWidth = i===4 ? 3 : 1;
            c.stroke();
        }
    }
    c.fillStyle = ink;
    c.fill(hull);
    c.fillStyle = '#e2bb85';
    c.fill(rail);
    c.save();
    c.translate(-35,1);
    c.scale(1,.38);
    c.fill(wood);
    c.restore();
    c.save();
    c.translate(22,-7);
    c.rotate(.12*sin(pace));
    c.fillStyle = ink;
    c.fill(coat);
    speck(c,0,-13,3.1,ink);
    c.fill(hat);
    c.strokeStyle = ink;
    c.lineWidth = 1.75;
    c.beginPath();
    c.moveTo(9,-3);
    c.lineTo(2+16*sin(pace),22+3*cos(pace));
    c.stroke();
    c.restore();
    c.fillStyle = ink;
    c.fillRect(-44,-27,1.6,21);
    c.fillRect(-45,-26,13,1.6);
    c.translate(-35,-19);
    wash(c,0,0,21,21,'#ffb543',.48+.38*night);
    c.fillStyle = red;
    c.fill(lantern);
    c.fillStyle = '#ffd687';
    c.fillRect(-1.6,-4,3.2,8);
    c.restore();
    c.save();
    c.translate(40,-5);
    c.fillStyle = ivory;
    c.fill(prow);
    c.restore();
    c.strokeStyle = '#f7ecdb';
    c.lineWidth = 1.35;
    c.beginPath();
    c.ellipse(24+15*sin(pace),15,9+4*cos(pace),2.3,0,0,tau);
    c.stroke();
    c.restore();
}
