import { skiff, swim } from './prints';
import { wash, type Lake } from './landscape';
import type { Lens } from './perspective';
import type { SkyName } from './skies';

type Pen = CanvasRenderingContext2D;
const tau = 2*Math.PI;
const paper = new Path2D('M-6 -9 Q-11 0 -6 9 H6 Q11 0 6 -9Z');
const cap = new Path2D('M-7 -9 L-5 -12 H5 L7 -9Z M-6 9 H6 L4 12 H-4Z');
function lantern(c: Pen, night: number, t: number) {
    wash(c,0,0,26,30,'#ffb440',.42+.5*night);
    c.fillStyle = '#b14b29';
    c.fill(paper);
    c.strokeStyle = '#643732';
    c.lineWidth = 1;
    c.stroke(paper);
    c.fillStyle = '#ffbd64';
    c.beginPath();
    c.ellipse(0,0,5.7,9,0,0,tau);
    c.fill();
    c.fillStyle = '#fff1aa';
    c.beginPath();
    c.ellipse(0,0,2.4,6+Math.sin(t*4),0,0,tau);
    c.fill();
    c.strokeStyle = '#95393095';
    c.lineWidth = .82;
    for (let i=-2;i<=2;i++) {
        c.beginPath();
        c.moveTo(-7,i*3);
        c.quadraticCurveTo(0,i*3+2,7,i*3);
        c.stroke();
    }
    c.fillStyle = '#5c2a2a';
    c.fill(cap);
    c.fillStyle = '#c04228';
    c.rotate(.16*Math.sin(t*2));
    c.fillRect(-1,11,2,7);
    c.fillStyle = '#ffca6f';
    c.fillRect(-2,13,4,2);
}

/** Petites scènes au fond des trouées. Elles passent toujours derrière les reliefs. */
export function offerings(c: Pen, lens: Lens, lakes: Lake[], sky: SkyName, beat: number, night: number) {
    lakes.forEach((lake,index)=>{
        const t = beat/1000+index*17;
        const at = lens.see(lake.x,lake.y);
        // La scène reste dans sa trouée : hors champ, elle ne se dessine pas.
        const wide = (lake.rx*.6+90)*at.depth, high = 130*at.depth;
        if (at.x < -wide || at.y < -high || at.x > lens.w+wide || at.y > lens.h+high) return;
        c.save();
        c.translate(at.x,at.y);
        c.scale(at.depth,at.depth);
        if (sky==='moon') {
            c.globalAlpha = .57+.23*night;
            for (let j=0;j<4;j++) {
                c.save();
                c.translate((j-1.6)*49+9*Math.sin(t*.5+j),34+28*Math.cos(j*2.7+t*.36));
                c.scale(.56+.1*j,.56+.1*j);
                wash(c,0,27,9,18,'#ffaf55',.3+night*.22);
                c.rotate(.12*Math.sin(t+j));
                lantern(c,night,t+j);
                c.restore();
            }
        } else if (sky==='wind') {
            // Le banc évolue en contrebas. La perspective est plafonnée au premier plan.
            c.globalAlpha = .8;
            const direction = index%2 ? 1 : -1;
            const count = index%3===0 ? 2 : 3;
            const perspective = Math.min(1,1.08/at.depth);
            c.translate(lake.rx*.24*Math.sin(t*.21),index===0 ? 28 : 0);
            c.scale(direction*perspective,perspective);
            c.rotate(-.16+.09*Math.sin(t*.72));
            for (let j=0;j<count;j++) {
                const phase = t*.67-j*.26;
                c.save();
                c.translate(48-j*(index%2 ? 21 : 12)+5*Math.sin(phase),
                    (j-(count-1)/2)*29+5*Math.sin(phase+j*.36));
                c.rotate(.05*Math.cos(phase));
                const size = (.49-j*.081)*Math.min(1,lake.rx/190);
                c.scale(size,size);
                swim(c,t+j*1.2,(j+index)%3);
                c.restore();
            }
        } else {
            for (let j=0;j<11;j++) {
                const f = (j*.62+t*.48)%1;
                c.strokeStyle = '#d6e5fa';
                c.globalAlpha = .7*(1-f);
                c.beginPath();
                c.ellipse(Math.cos(j*13.9)*lake.rx*.59,Math.sin(j*39)*lake.ry*.58,36*f,11*f,0,0,tau);
                c.stroke();
            }
            c.globalAlpha = .87;
            const drift = index ? .36*Math.sin(t*.12) : .46+.09*Math.sin(t*.24);
            c.translate(lake.rx*drift,lake.ry*.28);
            const size = .66*Math.min(1,1.12/at.depth);
            c.scale(index%3===0 ? -size : size,size);
            skiff(c,t,index,night);
        }
        c.restore();
    });
}
