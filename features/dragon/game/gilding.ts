import { HEAD_SEGMENTS, SEGMENTS, REFORM_MS, type Flight, type DragonEvent } from './flight';
import { wash } from './landscape';
import { smooth, type Mountain } from './simulation';
import type { Lens } from './perspective';
import type { SkyName } from './skies';

type Pen = CanvasRenderingContext2D;
const tau = Math.PI*2;
const gleam = new Path2D('M0 -10 Q1 -1 7 0 Q1 1 0 10 Q-1 1 -7 0 Q-1 -1 0 -10');
const scale = new Path2D('M-3 -4 Q5 0 -3 4 Q2 0 -3 -4 M-5 -3 Q-1 0 -5 3 Q-3 0 -5 -3');
const edge = new Path2D('M-8 -3 Q-6 -10 3 -8 Q-5 -7 -8 -3 M-6 4 Q3 9 8 0 Q4 12 -6 4');
const leaf = new Path2D('M0 0 Q-7 -6 0 -15 Q7 -6 0 0 M0 -2 L1 -7 L0 -12Z');
const accents = {moon:'#ffb653',wind:'#63f6ca',storm:'#92caff'};

export function sparkle(c: Pen, x: number, y: number, size: number, tone = '#fff9da') {
    c.save();
    c.translate(x,y);
    c.scale(size,size);
    c.fillStyle = tone;
    c.fill(gleam);
    c.restore();
}

/** Une lune dans la nacre. L'or s'ouvre comme un lotus. */
export function nacre(c: Pen, x: number, y: number, radius: number, gold: boolean, t: number) {
    if (radius < .1) return;
    c.save();
    c.translate(x,y);
    c.scale(radius/10,radius/10);
    c.fillStyle = '#ffffffed';
    c.fill(edge);
    c.beginPath();
    c.ellipse(-3,-4,3.8,2.1,-.55,0,tau);
    c.fill();
    c.rotate(t);
    if (gold) {
        for (let i=0;i<8;i++) {
            c.rotate(tau/8);
            c.save();
            c.translate(0,-11);
            c.scale(.83,.71+.23*Math.sin(t*4+i*Math.PI));
            c.strokeStyle = '#ae5219';
            c.lineWidth = 1.15;
            c.stroke(leaf);
            c.fillStyle = '#ffdb71';
            c.fill(leaf,'evenodd');
            c.restore();
        }
    } else {
        for (const dir of [-1,1]) {
            c.rotate(Math.PI);
            c.beginPath();
            c.arc(0,0,14,-.94,.69);
            c.lineWidth = 1.25;
            c.strokeStyle = '#91704c';
            c.stroke();
            sparkle(c,11,9,dir>0 ? .43 : .65);
        }
    }
    sparkle(c,6,-6,.62+.24*Math.sin(t*3));
    c.restore();
}

type Echo = { x:number; y:number; born:number; event: DragonEvent };

/** Les échos restent dans le paysage au passage du dragon, même en plein virage. */
export function createGilding() {
    const echoes: Echo[] = [];
    let taken = -Infinity;
    function react(event: DragonEvent, flight: Flight) {
        if (event === 'pearl' || event === 'gold') taken = flight.clock;
        else if (!['crash','tail','reform','close-call'].includes(event)) return;
        if (echoes.length >= 8) echoes.shift();
        echoes.push({...flight.head,born:flight.clock,event});
    }

    function rings(c: Pen, lens: Lens, clock: number) {
        while (echoes.length && clock-echoes[0].born >= 950) echoes.shift();
        for (const echo of echoes) {
            const {x,y,depth} = lens.see(echo.x,echo.y);
            const f = (clock-echo.born)/950;
            const hurt = echo.event==='crash' || echo.event==='tail';
            const tone = hurt ? '#ff7045' : echo.event==='gold' ? '#ffc03c' : '#fff3b6';
            const radius = (echo.event==='reform' ? 1-f : 1-(1-f)**3)*(echo.event==='gold' ? 106 : 67);
            c.save();
            c.translate(x,y);
            c.scale(depth,depth*lens.flat(depth));
            c.globalAlpha = 1-smooth(f);
            wash(c,0,0,79,79,tone,.62*(1-f));
            c.lineWidth = 2.4*(1-f);
            c.strokeStyle = tone;
            for (let i=0;i<3;i++) {
                c.rotate(tau/3);
                c.beginPath();
                c.arc(0,0,radius,.06,tau/3-.08);
                c.stroke();
                sparkle(c,radius,0,.83,tone);
            }
            for (let i=0;i<14;i++) {
                c.rotate(2.4);
                const d = radius*(.52+i%6*.14);
                sparkle(c,d,0,.19+i%4*.13,i%2 ? '#fffaff' : tone);
            }
            c.restore();
        }
    }

    /** Les écailles s'alignent sur la colonne projetée, y compris derrière les sommets. */
    function scales(c: Pen, f: Flight, sky: SkyName, born: number, still: boolean) {
        const {spineX:xs,spineY:ys,angles,clock} = f;
        const s = f.scale()/.28;
        const gold = f.spirit() || f.state==='won';
        const tone = gold ? '#fff1aa' : accents[sky];
        const wave = still ? -1 : (clock-taken)/870;
        c.save();
        for (let j=0;j<21;j++) {
            const u = j/21;
            const i = Math.floor(HEAD_SEGMENTS+(SEGMENTS-HEAD_SEGMENTS)*(.06+u*.85));
            const pulse = Math.max(0,1-Math.abs(wave-u)*7);
            c.save();
            c.translate(xs[i],ys[i]);
            c.rotate(angles[i]);
            const w = s*(1-.35*u*u);
            c.scale(w,w*Math.max(.2,Math.abs(f.roll)));
            c.globalAlpha = born*(.5+.5*pulse);
            c.fillStyle = gold || pulse>.4 ? '#fff8cf' : tone;
            c.fill(scale);
            if (pulse>0) {
                wash(c,0,0,23,20,tone,pulse*.8);
                sparkle(c,0,-4,pulse);
            }
            c.restore();
        }
        c.globalAlpha = born;
        if (!still) {
            const i = SEGMENTS-1;
            c.translate(xs[i],ys[i]);
            c.rotate(angles[i]);
            c.scale(s,s);
            for (let j=0;j<10;j++) {
                const f = (clock/870+j*.618)%1;
                c.globalAlpha = born*(1-f);
                sparkle(c,8+f*62,Math.sin(j*39+clock/410)*(5+11*f),j%3 ? .28 : .54,j%2 ? '#ffefbc' : tone);
            }
        }
        c.restore();
    }

    function cloak(c: Pen, f: Flight, still: boolean) {
        const {clock,head,stateAt} = f;
        const rising = f.state==='reforming';
        if (!rising && !f.sheltered() && !f.spirit()) return;
        const t = still ? 0 : clock/1000;
        const r = 30+(rising ? 48*(1-smooth((clock-stateAt)/REFORM_MS)) : 0);
        c.save();
        c.translate(head.x,head.y);
        c.scale(f.scale()/.28,f.scale()/.28);
        c.rotate(t*1.5);
        for (let i=0;i<3;i++) {
            c.rotate(tau/3);
            c.strokeStyle = f.spirit() ? '#ffce67' : '#365c678c';
            c.lineWidth = 1.7;
            c.beginPath();
            c.arc(0,0,r,.12,1.81);
            c.stroke();
            c.strokeStyle = '#fff5cb';
            c.lineWidth = 1.1;
            c.beginPath();
            c.arc(0,0,r+2,.16,1.65);
            c.stroke();
            sparkle(c,r,0,.75);
        }
        c.restore();
    }

    return { react,rings,scales,cloak };
}

/** En approche, seule la portion de crête tournée vers la tête se détache de la brume. */
export function rockWarning(c: Pen, f: Flight, peaks: readonly Mountain[], lens: Lens) {
    if (f.stroll || f.state!=='flying' || f.spirit() || f.sheltered()) return;
    const hx = Math.cos(f.heading), hy = Math.sin(f.heading);
    const reach = 128;
    for (const m of peaks) {
        const dx = m.cx-f.head.x, dy = m.cy-f.head.y;
        const ahead = dx*hx+dy*hy;
        if (ahead<=0 || ahead>reach+m.cr) continue;
        const across = Math.abs(dx*hy-dy*hx);
        if (across>m.cr+22) continue;
        const gap = Math.hypot(dx,dy)-m.cr;
        if (gap>=reach) continue;
        const angle = Math.atan2(-dy,-dx);
        c.save();
        c.globalAlpha = smooth(1-gap/reach);
        c.beginPath();
        for (let j=-12;j<=12;j++) {
            const a = angle+j*.049;
            const p = lens.see(m.cx+m.cr*Math.cos(a),m.cy+m.cr*Math.sin(a));
            c.lineTo(p.x,p.y);
            if (!(j%6)) sparkle(c,p.x,p.y,.48,'#ffb355');
        }
        c.strokeStyle = '#b53d24';
        c.lineWidth = 3.8;
        c.stroke();
        c.strokeStyle = '#ffe0a2';
        c.lineWidth = 1.6;
        c.stroke();
        c.restore();
    }
}
