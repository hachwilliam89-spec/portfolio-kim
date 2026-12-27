import { BOLT_GLOW, BOLT_RADIUS, BOLT_WARNING } from './hazards';
import { wash } from './landscape';
import { smooth } from './simulation';
import { sparkle } from './gilding';
import type { Lens } from './perspective';
import type { Flight } from './flight';

type Pen = CanvasRenderingContext2D;
const tau = Math.PI*2;
const boltSign = new Path2D('M4 -18 L-13 3 H-2 L-6 18 L14 -5 H3 L10 -18Z');

/** Le cercle extérieur reste exactement sur le rayon qui blesse. Le second se ferme sur l'impact. */
export function paintOmens(c: Pen, lens: Lens, { bolts, clock }: Flight, still: boolean) {
    for (const bolt of bolts) {
        const k = (clock-bolt.born)/BOLT_WARNING;
        if (k>=1) continue;
        const {x,y,depth} = lens.see(bolt.x,bolt.y);
        c.save();
        c.translate(x,y);
        c.scale(depth,depth*lens.flat(depth));
        const r = BOLT_RADIUS;
        wash(c,0,0,r*1.35,r*1.35,'#eb401f',.36+.5*k);
        c.beginPath();
        c.arc(0,0,r,0,tau);
        c.strokeStyle = '#712340';
        c.lineWidth = 5;
        c.stroke();
        c.strokeStyle = '#fff1ab';
        c.lineWidth = 2.4;
        c.stroke();
        c.strokeStyle = '#5b1d3e';
        c.lineJoin = 'round';
        c.lineWidth = 4;
        c.stroke(boltSign);
        c.fillStyle = '#ffefab';
        c.fill(boltSign);
        c.rotate(still ? 0 : k*1.7);
        const inside = r*(1-smooth(k));
        for (let i=0;i<8;i++) {
            c.rotate(tau/8);
            c.beginPath();
            c.arc(0,0,inside,0,.68);
            c.lineWidth = 3;
            c.strokeStyle = '#fff8c6';
            c.stroke();
            sparkle(c,r,0,i%2 ? .54 : .87);
        }
        c.restore();
    }
}

/** Le canal et ses ramifications restent au même endroit du premier filament à la rémanence. */
function discharge(c: Pen, height: number, seed: number, age: number) {
    const reach = age<0 ? smooth(1+age*2.7) : 1;
    const strength = age<0 ? .34*reach : 1-smooth(age*1.46);
    if (!strength) return;
    const limit = height*(1-reach);
    const trunk = new Path2D(), veins = new Path2D();
    for (let i=0;i<=Math.ceil(height/13);i++) {
        const up = i*13;
        if (up<limit) continue;
        const x = Math.min(1,up/180)*(36*Math.sin(seed+i*.26)+16*Math.cos(i*.77)+10*Math.sin(i*i*8.15));
        trunk.lineTo(x,-up);
        if (i%6!==4 || i<8) continue;
        const side = i%12===4 ? -1 : 1;
        veins.moveTo(x,-up);
        for (let j=1;j<=9;j++) {
            const dx = x+side*(j*11+8*Math.sin(seed+j*5.2));
            const dy = -up+j*9+Math.cos(i+j*7.7)*11;
            veins.lineTo(dx,dy);
            if (j===4) {
                veins.lineTo(dx+5*side,dy+23);
                veins.lineTo(dx+18*side,dy+30);
                veins.lineTo(dx+21*side,dy+41);
                veins.moveTo(dx,dy);
            }
        }
    }
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineJoin = 'bevel';
    for (const spread of [44,28,16,8,4,2]) {
        c.lineWidth = spread;
        c.strokeStyle = spread>5 ? '#6473ff' : '#cdedff';
        c.globalAlpha = strength*Math.min(1,3.8/spread);
        c.stroke(trunk);
        if (spread===8 || spread===2) {
            c.globalAlpha *= .63;
            c.lineWidth = spread*.65;
            c.stroke(veins);
        }
    }
    c.restore();
}

export function paintBolts(c: Pen, lens: Lens, { bolts, clock }: Flight, still: boolean) {
    for (const bolt of bolts) {
        const age = (clock-bolt.born-BOLT_WARNING)/BOLT_GLOW;
        if (age>=1 || age<-.4) continue;
        const {x,y,depth} = lens.see(bolt.x,bolt.y);
        c.save();
        c.translate(x,y);
        if (!still) {
            wash(c,0,-y,310,105,'#a49aff',age<0 ? .26 : .69*(1-age));
            discharge(c,Math.max(100,y+30),bolt.born,age);
        }
        if (age>=0) {
            c.scale(depth,depth*lens.flat(depth));
            c.globalAlpha = 1-smooth(age);
            wash(c,0,0,120,110,'#bfcfff',.96);
            wash(c,0,0,66,61,'#fffada',.94);
            const radius = BOLT_RADIUS*(still ? 1 : .45+.72*smooth(age*2));
            c.beginPath();
            c.arc(0,0,radius,0,tau);
            c.strokeStyle = '#fffde8';
            c.lineWidth = 4*(1-age);
            c.stroke();
            if (!still) for (let i=0;i<20;i++) {
                c.rotate(2.4);
                sparkle(c,radius*(.5+.72*Math.sin(i*28)),0,.36+i%5*.17);
            }
        }
        c.restore();
    }
}
