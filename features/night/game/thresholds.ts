import { GROUND } from './level';
import { halo, shine, tau, type Pen } from './effects';

export const glazes = ['#9df4c2','#ffb663','#a5e1ff','#ebacff','#ffa1b5','#70fff2','#c6a9ff'];
const ink = '#161625', gold = '#e2af62';
const windowShape = new Path2D();
windowShape.ellipse(0,0,42,65,0,0,tau);
const foot = new Path2D('M-54 70 L-49 61 L-32 58 L-20 45 H20 L32 58 L49 61 L54 70Z');
const finial = new Path2D('M-31 -66 Q-13 -67 0 -89 Q13 -67 31 -66 L13 -62 L0 -53 L-13 -62Z');
const knot = new Path2D('M0 -9 L8 0 L0 9 L-8 0Z');
const fringe = new Path2D('M-2 0 L-6 28 L-2 27 L0 32 L2 22 L4 29 L6 24 L2 0Z');
const hill = new Path2D('M-52 48 L-39 6 L-31 13 L-17 -4 L-6 20 L12 26 L26 0 L38 9 L48 -21 V73 H-52Z');

export function tassel(c: Pen, x: number, y: number, t: number, scale=1) {
    c.save();
    c.translate(x,y);
    c.rotate(.16*Math.sin(t*2+x));
    c.scale(scale,scale);
    c.fillStyle = '#af362d';
    c.fill(fringe);
    c.fillStyle = '#f4794b';
    c.fillRect(-2,4,1.8,20);
    c.fillStyle = gold;
    c.fillRect(-4,1,8,3);
    c.fill(knot);
    c.scale(.57,.57);
    c.fillStyle = '#932f28';
    c.fill(knot);
    c.restore();
}

/** Une vraie vue sur le papier d'arrivée, enchâssée dans un miroir de bronze. */
export function portalFrame(c: Pen, x: number, to: number, paper: HTMLImageElement | undefined, close: boolean, t: number) {
    const tint = glazes[to];
    c.save();
    c.translate(x,GROUND-68);
    halo(c,0,0,close ? 119 : 83,tint);
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    c.lineWidth = 19;
    c.stroke(windowShape);
    c.strokeStyle = gold;
    c.lineWidth = 13;
    c.stroke(windowShape);
    c.strokeStyle = '#553939';
    c.lineWidth = 10;
    c.stroke(windowShape);
    c.save();
    c.clip(windowShape);
    c.fillStyle = '#2c3b4d';
    c.fill(windowShape);
    if (paper) {
        const w = 134*paper.naturalWidth/paper.naturalHeight;
        c.drawImage(paper,-w*(to===4 ? .71 : .46)+Math.sin(t*.7)*3,-67,w,134);
    }
    const shade = c.createLinearGradient(0,-65,0,65);
    shade.addColorStop(0,'#18132fce');
    shade.addColorStop(.52,tint+'42');
    shade.addColorStop(1,'#0e1227');
    c.fillStyle = shade;
    c.fill(windowShape);
    c.fillStyle = '#12183282';
    c.fill(hill);
    c.fillStyle = '#fff6db';
    c.beginPath();
    c.arc(6,-26,14,-.96,2.38);
    c.bezierCurveTo(10,-11,11,-32,14,-37.5);
    c.fill();
    c.fillStyle = ink+'cf';
    c.fillRect(-12,5,24,41);
    c.strokeStyle = gold;
    c.lineWidth = 1;
    c.strokeRect(-12,5,24,41);
    c.fillStyle = '#fff2bb';
    c.font = 'bold 19px serif';
    c.textAlign = 'center';
    c.fillText(['竹','灯','天','猫','鐘','湖','墨'][to],0,32);
    c.restore();
    for (let i=0;i<36;i++) {
        const a = i*tau/36;
        c.save();
        c.translate(Math.cos(a)*46,Math.sin(a)*69);
        c.rotate(a);
        c.fillStyle = i%3 ? gold : tint;
        c.fillRect(-3,-1,6,2);
        if (!(i%3)) shine(c,0,0,.39,tint);
        c.restore();
    }
    c.strokeStyle = tint;
    c.lineWidth = close ? 3 : 1.6;
    c.stroke(windowShape);
    c.fillStyle = ink;
    c.strokeStyle = gold;
    c.lineWidth = 2;
    for (const shape of [foot,finial]) { c.fill(shape); c.stroke(shape); }
    c.fillStyle = gold;
    c.fillRect(-41,62,82,2);
    for (const side of [-1,1]) {
        tassel(c,side*47,1,t,.95);
        shine(c,side*21,57,.48,tint);
    }
    shine(c,0,-70,.96,tint);
    for (let i=0;i<(close?15:6);i++) {
        const f = (i*.618+t*.29)%1;
        shine(c,56*Math.sin(13*i+f*2),49-127*f,Math.sin(f*Math.PI)*.44,tint);
    }
    c.restore();
}

const tile = new Path2D('M-5 0 L-4 -9 L4 -9 L5 0 Q0 6 -5 0Z');
const edict = new Path2D('M-10 0 H10 V41 L0 36 L-10 41Z');
export function gateDetails(c: Pen, x: number, t: number, tint: string, seal: number) {
    c.save();
    c.translate(x,GROUND-232);
    for (let i=-10;i<=10;i++) {
        c.save();
        c.translate(11.5*i,3-.071*i*i);
        c.rotate(-.012*i);
        c.fillStyle = '#303342';
        c.fill(tile);
        c.strokeStyle = '#0c141e';
        c.lineWidth = 1.6;
        c.stroke(tile);
        c.fillStyle = '#997449';
        c.fillRect(-2,-2,4,2);
        c.restore();
    }
    for (const side of [-1,1]) {
        tassel(c,side*86,61,t,.85);
        for (let i=0;i<4;i++) {
            c.save();
            c.translate(side*(64+i*2),78+i*35);
            c.fillStyle = '#301827';
            c.fillRect(-10,-3,20,7);
            c.fillStyle = gold;
            c.fillRect(-10,-3,20,1);
            c.scale(.47,.47);
            c.fill(knot);
            c.restore();
        }
    }
    c.fillStyle = ink;
    c.fill(edict);
    c.strokeStyle = gold;
    c.lineWidth = 1.5;
    c.stroke(edict);
    shine(c,0,18,.95,tint);
    if (seal<1) {
        c.globalAlpha = 1-seal;
        halo(c,0,198,70,tint);
        for (let i=0;i<9;i++) {
            const f = (i*.37+t*.4)%1;
            shine(c,46*Math.sin(i*37+f),222-f*124,.48*Math.sin(f*Math.PI),tint);
        }
    }
    c.restore();
}

/** Le bord du miroir s’éloigne du point d’arrivée, sans masquer le joueur. */
export function crossing(c: Pen, x: number, y: number, size: number, tint: string, elapsed: number) {
    const f = elapsed/.54;
    const r = 76+size*f*(.55+.45*f);
    c.save();
    c.translate(x,y);
    c.scale(1,1.22);
    c.globalAlpha = .8*(1-f);
    c.lineWidth = 2;
    c.strokeStyle = tint;
    c.beginPath();
    c.arc(0,0,r,0,tau);
    c.stroke();
    c.strokeStyle = gold;
    c.beginPath();
    c.arc(0,0,r+10,0,tau);
    c.stroke();
    for (let i=0;i<32;i++) {
        c.rotate(tau/32);
        shine(c,r+5,0,i%4 ? .45 : 1.15,tint);
    }
    c.restore();
}
