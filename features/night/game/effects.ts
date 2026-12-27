import type { GameEvent } from './simulation';

export type Pen = CanvasRenderingContext2D;
export const tau = Math.PI * 2;
const star = new Path2D('M0 -12 Q1 -2 8 0 Q1 1 0 12 Q-1 2 -8 0 Q-1 -1 0 -12');
const shard = new Path2D('M0 0 L6 -2 L32 0 L10 1.4Z');
const warning = new Path2D('M-3 -12 L-5 -28 L0 -35 L5 -28 L3 -12 L0 -8Z M0 -5 L3 -2 L0 2 L-3 -2Z');
const plume = new Path2D('M-2 -3 Q-19 -13 -47 -3 L-29 -4 Q-54 1 -76 -4 Q-49 8 -27 4 L-38 9 Q-17 7 -2 3Z');

export function shine(c: Pen, x: number, y: number, scale: number, tone = '#fff8d3') {
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    c.fillStyle = tone;
    c.fill(star);
    c.restore();
}

export function halo(c: Pen, x: number, y: number, r: number, tone: string) {
    const light = c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,tone+'9c');
    light.addColorStop(.42,tone+'42');
    light.addColorStop(1,tone+'00');
    c.fillStyle = light;
    c.fillRect(x-r,y-r,r*2,r*2);
}

/** Même silhouette d’alerte pour les quatre gardiens, même sur un fond clair. */
export function alertFan(c: Pen, x: number, y: number, angry: boolean, t: number) {
    c.save();
    c.translate(x,y);
    const color = angry ? '#ff5b35' : '#ffc856';
    const beat = 1+.08*Math.sin(t*12);
    c.scale(beat,beat);
    halo(c,0,-15,38,color);
    for (let i=-1;i<=1;i++) {
        c.save();
        c.rotate(i*.76);
        if (i) c.scale(.72,.72);
        c.strokeStyle = '#381722';
        c.lineWidth = 3;
        c.stroke(warning);
        c.fillStyle = color;
        c.fill(warning);
        c.fillStyle = '#fff8d3';
        c.fillRect(-1,-28,2,12);
        c.restore();
    }
    c.restore();
}

export function wakeTrail(c: Pen, x: number, y: number, angle: number, tone: string, scale=1) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.scale(scale,scale);
    c.fillStyle = tone+'72';
    c.fill(plume);
    c.fillStyle = tone;
    c.scale(.82,.32);
    c.fill(plume);
    c.restore();
}

type Burst = { x: number; y: number; start: number; tone: string; radius: number; flat: boolean };
const sparks: Partial<Record<GameEvent['type'], [string,number]>> = {
    hit:['#7fffe5',55], claw:['#ffe495',76], pluck:['#86ffed',62], clink:['#ffbb51',68],
    splash:['#adfff2',88], beaten:['#ffe18a',153], poof:['#ffa8d6',68], spring:['#ee90ff',93],
    hurt:['#ff785f',50], pound:['#ffc690',132], drip:['#9adaff',49], rage:['#ff7541',105],
    healed:['#bcff9d',49], pearl:['#fff1c1',70], ready:['#ffca65',42],
};

/** Une trace par contact, attachée au monde et suspendue avec le jeu. */
export function impacts() {
    const active: Burst[] = [];
    return {
        reset() { active.length = 0; },
        add({type,x,y}: GameEvent, clock: number) {
            const style = sparks[type];
            if (!style) return;
            if (active.length >= 12) active.shift();
            active.push({x,y,start:clock,tone:style[0],radius:style[1],flat:type==='pound'||type==='drip'});
        },
        draw(c: Pen, clock: number) {
            while (active.length && clock-active[0].start >= .36) active.shift();
            for (const {x,y,start,tone,radius,flat} of active) {
                const f = (clock-start)/.36, lift = 1-(1-f)**3;
                c.save();
                c.translate(x,y);
                c.globalAlpha = (1-f)**1.4;
                if (flat) c.scale(1,.32);
                halo(c,0,0,radius*.7,tone);
                shine(c,0,0,radius*(1-f)/24);
                c.strokeStyle = tone;
                c.lineWidth = 3*(1-f);
                c.beginPath();
                c.arc(0,0,radius*lift*.65,0,tau);
                c.stroke();
                c.rotate(x%3);
                for (let i=0;i<13;i++) {
                    c.rotate(2.4);
                    c.save();
                    c.translate(radius*lift*(.4+i%4*.14),0);
                    c.scale((1-f)*radius/65,i%3+1);
                    c.fillStyle = i%2 ? '#fffde3' : tone;
                    c.fill(shard);
                    c.restore();
                }
                c.restore();
            }
        },
    };
}
