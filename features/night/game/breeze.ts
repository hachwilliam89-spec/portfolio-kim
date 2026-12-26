import { GROUND, type Level } from './level';
import type { Player } from './simulation';

type Pen = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
const wrap = (n: number, period: number) => ((n % period) + period) % period;

/** Le voile est peint une seule fois. Les deux courants ont des vitesses de défilement distinctes. */
export function makeMist() {
    const cloud = document.createElement('canvas');
    cloud.width = 640;
    cloud.height = 112;
    const c = cloud.getContext('2d')!;
    for (let i=0;i<32;i++) {
        const x = 132+376*i/31, y = 55+sin(i*.69)*12;
        const r = 62+38*cos(i*4);
        const g = c.createRadialGradient(x,0,0,x,0,r);
        g.addColorStop(0,'#e1f3ff59');
        g.addColorStop(1,'#e1f3ff00');
        c.save();
        c.translate(0,y);
        c.scale(1,.22+.08*sin(i*8));
        c.fillStyle = g;
        c.fillRect(x-r,-r,2*r,2*r);
        c.restore();
    }
    return (p: Pen,w: number,h: number,offset: number,t: number,route: number) => {
        if (route === 3) return;
        p.save();
        const height = h > w ? h*.74 : h;
        for (let i=0;i<5;i++) {
            const depth = .12+i*.044;
            const size = Math.max(460,w*(.58+i*.09));
            const x = wrap(238*i+(.5+i*.39)*w + t*(12+i*4) - offset*depth,w+size) - size;
            const y = height*(.28+i*.08) + sin(i*3+t*.48)*9;
            p.globalAlpha = route === 6 ? .36 : .23;
            p.drawImage(cloud,x,y,size,size*(.12+i*.014));
        }
        p.restore();
    };
}

/** Les brins fléchissent sous une rafale ou devant le pinceau, puis se redressent. */
export function reeds(c: Pen, level: Level, p: Player, left: number, w: number, t: number, route: number) {
    if (route === 3) return;
    c.save();
    const gust = sin(t*.94) + .32*sin(t*2.7);
    for (const s of level.solids) {
        if (s.oneWay || s.y !== GROUND || s.x > left+w+70 || s.x+s.w < left-70) continue;
        const from = Math.ceil(Math.max(left-70,s.x+18)/72);
        const to = Math.floor(Math.min(left+w+70,s.x+s.w-20)/72);
        for (let i=from;i<=to;i++) {
            const x = i*72+sin(i*54)*14;
            const dx = x-p.x;
            const brush = p.strike && Math.sign(dx) === p.facing;
            const proximity = Math.max(0,1-Math.abs(dx)/(brush ? 156 : 74)) * Math.max(0,1-Math.abs(p.y-GROUND)/105);
            const push = proximity*(brush ? 45 : 24)*Math.sign(dx);
            const bend = 5*gust+5*sin(x*.02-t*3)+push;
            const high = 25+13*cos(i*6.79);
            c.fillStyle = route === 6 ? '#181826db' : '#10232ade';
            c.beginPath();
            for (let j=0;j<7;j++) {
                const base = x+4*j-12;
                const lean = bend+(j-3)*6;
                const height = high*(.72+.3*sin(i+j*8))*(1-proximity*.52);
                c.moveTo(base-2,GROUND+4);
                c.quadraticCurveTo(base-1,GROUND-height*.74,base+lean,GROUND-height);
                c.quadraticCurveTo(base+4+lean*.24,GROUND-height*.4,base+2,GROUND+4);
            }
            c.fill();
            if (i%3 === 0) {
                c.fillStyle = route === 4 ? '#ffb9c9' : '#e5da9b';
                c.beginPath();
                c.ellipse(x+bend,GROUND-high*(.72+.3*sin(i+24))*(1-proximity*.52),2.3,4,bend*.035,0,2*PI);
                c.fill();
            }
        }
    }
    c.restore();
}

/** Une ramure proche traverse le haut du champ. Les feuilles pivotent chacune sur leur pétiole. */
export function canopy(c: Pen, w: number, h: number, offset: number, t: number, route: number, veil: number) {
    if (![0,4,5].includes(route) || veil < .04) return;
    c.save();
    c.globalAlpha = veil*.82;
    const size = Math.min(1, w/780, h/550);
    for (let i=0;i<3;i++) {
        const distance = Math.max(440,w*.72);
        const x = wrap(100+i*distance-offset*1.14,3*distance)-80;
        if (x > w+230) continue;
        c.save();
        c.translate(x,-6);
        c.scale((i%2 ? -1 : 1)*size,size);
        c.rotate(.05*sin(t*1.6+i));
        c.strokeStyle = route === 4 ? '#392437' : '#0b2028';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-20,-10);
        c.quadraticCurveTo(58,54,170,41);
        c.stroke();
        for (let n=1;n<=14;n++) {
            const u = n/14;
            c.save();
            c.translate(-20+156*u+34*u*u,-10+128*u-77*u*u);
            c.rotate((n%2 ? -.65 : .41)+sin(n*8)*.38+sin(t*2.1+n*.35+i)*.18);
            c.fillStyle = n%2 ? '#0c252c' : '#18343b';
            const l = 22+11*sin(n*34);
            c.beginPath();
            c.moveTo(0,0);
            c.quadraticCurveTo(l*.94,-3,l+15,27);
            c.quadraticCurveTo(l*.57,10,0,0);
            c.fill();
            if (route === 4 && n%3 !== 0) {
                c.translate(5+3*cos(n*8),3*sin(n*7));
                const bloom = .65+.26*Math.cos(n*4);
                c.scale(bloom,bloom);
                c.fillStyle = '#f1a9c1';
                for (let k=0;k<5;k++) {
                    c.rotate(2*PI/5);
                    c.beginPath();
                    c.ellipse(6,0,6,3,0,0,2*PI);
                    c.fill();
                }
            }
            c.restore();
        }
        c.restore();
    }
    c.restore();
}
