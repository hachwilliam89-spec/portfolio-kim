import { GROUND } from './level';
import type { Player, World } from './simulation';
import { arcBox } from './arts';
import { SKIES } from './scenery';

type Pen = CanvasRenderingContext2D;
const hues = ['#9df4d7','#ffaa66','#97ccff','#edb2ff','#ffbfda','#75edff','#eee8db'];
export const skies = [SKIES.tiger, SKIES.sumi, SKIES.dragon, SKIES.batman,
    ['#251c39','#775373','#d99c99'], ['#0b1936','#175066','#74afa8'], ['#0c0b10','#34313a','#aaa69d']] as const;

function glow(c: Pen, x: number, y: number, r: number, color: string) {
    const light = c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color+'88');
    light.addColorStop(1,color+'00');
    c.fillStyle = light;
    c.fillRect(x-r,y-r,r*2,r*2);
}

export function weather(c: Pen, w: number, h: number, offset: number, t: number, route: number, p: Player, top: number) {
    c.save();
    const petal = route === 4, rain = route === 2;
    const hue = hues[route];
    const radius = p.roll || p.strike ? 158 : 86;
    const wind = 10*Math.sin(t*.84)+4*Math.cos(t*2);
    for (let i=0;i<(rain ? 102 : 48);i++) {
        const depth = .25+i%5*.17;
        const drift = t*(rain ? -112 : 21) - offset + wind*3;
        let x = ((i*179+Math.sin(i*12)*80+drift*depth)%(w+50)+w+50)%(w+50)-25;
        let y = ((i*113+(rain ? t*680 : t*24)*depth)%(h+32))-16 + Math.sin(i+t)*10;
        if (rain) {
            c.strokeStyle = '#d7eaff66';
            c.lineWidth = depth*1.35;
            c.beginPath();
            c.moveTo(x,y);
            c.lineTo(x-3*depth,y+17*depth);
            c.stroke();
            continue;
        }
        // Dans le sillage de Pip, les lucioles s’écartent et les pétales tourbillonnent.
        x += 16*Math.sin(i+t*1.6);
        const dx = x - (p.x-offset), dy = y - (p.y-top-40);
        const push = Math.max(0,1-Math.hypot(dx,dy)/radius);
        x += (dx+wind)*push*1.6;
        y += (dy-29)*push;
        const pulse = .5+.5*Math.sin(i*3+t*2.35);
        c.globalAlpha = .26+.63*pulse;
        c.fillStyle = hue;
        c.beginPath();
        c.ellipse(x,y,(petal ? 7 : 2.8)*depth,(petal ? 1.8+1.6*Math.cos(i+t*3) : 2)*depth,t+i,0,Math.PI*2);
        c.fill();
        if (i%4 === 0) glow(c,x,y,10+10*pulse,hue);
    }
    c.restore();
}

export function river(c: Pen, world: World, start: number, end: number, t: number, route: number) {
    const hue = hues[route];
    c.save();
    const water = GROUND+32;
    c.fillStyle = '#0c2430';
    c.fillRect(start,water,end-start,900);
    for (let i=0;i<34;i++) {
        const x = start + (i*117 + 12*Math.sin(i+t)) % (end-start);
        c.fillStyle = hue+'48';
        c.fillRect(x,water+i*2.7,18+17*Math.cos(t+i),1.5);
    }
    c.fillStyle = hue+'aa';
    c.fillRect(start,water,end-start,1.5);
    const p = world.player;
    if (p.y < water) {
        c.globalAlpha = .23;
        c.fillStyle = hue;
        for (let i=0;i<14;i++) {
            const r = 18*Math.sin(i/14*Math.PI);
            c.fillRect(p.x-r+Math.cos(i+t*4)*6,water+(water-p.y)*.45+i*2.6,r*2,1.8);
        }
    }
    c.restore();
}

export function techniques(c: Pen, world: World, t: number, route: number) {
    const { player: p, art, marks } = world;
    c.save();
    if (art.bridge) {
        const b = art.bridge;
        c.globalAlpha = Math.min(1,b.life*2);
        glow(c,b.x+85,b.y,70,'#62f1d0');
        c.fillStyle = '#acffec';
        c.beginPath();
        c.moveTo(b.x,b.y);
        c.lineTo(b.x+b.w,b.y);
        c.quadraticCurveTo(b.x+34,b.y+20,b.x,b.y);
        c.fill();
        c.globalAlpha = 1;
    }
    if (p.roll || art.diving) {
        c.strokeStyle = hues[route]+'ad';
        for (let i=0;i<4;i++) {
            c.lineWidth = i+1;
            c.beginPath();
            c.moveTo(p.x,p.y-22-i*7);
            c.lineTo(p.x-(art.diving ? i*6 : p.facing*(80+i*11)),p.y-(art.diving ? 160 : 35+i*4));
            c.stroke();
        }
    }
    if (art.imprint) {
        const { x, y, kind, life } = art.imprint;
        c.save();
        c.globalAlpha = life / .22;
        c.strokeStyle = '#d8fffb';
        c.lineWidth = 5;
        c.beginPath();
        c.ellipse(x,y,(kind === 'seal' ? 330 : 90) * (1.22-life*3),kind === 'seal' ? 190 : 56,0,0,Math.PI*2);
        c.stroke();
        if (kind === 'seal') {
            c.font = 'bold 160px serif';
            c.fillStyle = '#fff2bb';
            c.textAlign = 'center';
            c.fillText('月',x,y+40);
        }
        c.restore();
    }
    if (art.arc) {
        const a = art.arc, box = arcBox(a);
        glow(c,a.x,a.y,box.w*.62+16,'#7effec');
        c.strokeStyle = '#dcfff6';
        c.lineWidth = 6;
        c.beginPath();
        c.ellipse(a.x,a.y,box.w/2,box.h/2,0,0,2*Math.PI);
        c.stroke();
        if (a.kind === 'seal') {
            c.font = 'bold 180px serif';
            c.textAlign = 'center';
            c.fillStyle = '#fff2bb';
            c.fillText('月',a.x,a.y+58);
        }
    }
    for (const m of marks) {
        const firing = m.left <= 0;
        const color = { tiger: '#ffa34f', sumi: '#dd81ff', dragon: '#94dcff', batman: '#ff434d' }[world.foe.kind];
        c.fillStyle = color + (firing ? 'bb' : '25');
        c.fillRect(m.x-m.width/2,0,m.width,GROUND);
        if (world.foe.kind === 'tiger' && firing) {
            c.fillStyle = '#43261b';
            for (let y=0;y<GROUND;y+=70) c.fillRect(m.x-m.width/2,y,m.width,5);
        }
        if (world.foe.kind === 'dragon' && firing) {
            c.strokeStyle = '#efffff';
            c.lineWidth = 6;
            c.beginPath();
            c.moveTo(m.x,0);
            for (let y=40;y<=GROUND;y+=40) c.lineTo(m.x+16*Math.sin(y),y);
            c.stroke();
        }
        c.fillStyle = firing ? '#fff7df' : color;
        c.fillRect(m.x-1,0,firing ? 5 : 2,GROUND);
        c.fillRect(m.x-m.width/2,GROUND-6,m.width,6);
        if (!firing) c.fillRect(m.x-7,GROUND-175*Math.min(1,m.left),14,5);
    }
    if (p.strike || p.charge === 2) glow(c,p.x,p.y-43,85+Math.cos(t*3)*6,p.gold ? '#ffc863' : hues[route]);
    c.restore();
}

const branch = new Path2D('M-16 4 Q10 -35 -6 -72 L-18 -108 L-62 -131 L-85 -169 L-55 -138 L-23 -126 L-35 -165 L-24 -193 L-27 -163 L-4 -126 L7 -99 Q45 -153 67 -162 L82 -200 L76 -163 L114 -181 L65 -145 L44 -125 L94 -124 L134 -146 L103 -118 L34 -111 L14 -72 Q24 -30 11 -16 L30 5 Z');
/** Les fleurs et le bois sont attachés au même repère que les nouvelles passerelles. */
export function orchard(c: Pen, world: World, left: number, right: number) {
    const { x, bloomed, steps } = world.tree;
    if (x + 620 < left || x-120 > right) return;
    c.save();
    c.translate(x,GROUND);
    c.fillStyle = '#312432';
    c.strokeStyle = '#edc8a9a0';
    c.lineWidth = 1.6;
    c.stroke(branch);
    c.fill(branch);
    for (const [cx,cy] of [[-80,-166],[-24,-193],[82,-195],[114,-180],[131,-145],[72,-134]]) {
        if (!bloomed) {
            glow(c,cx,cy,12,'#ffc195');
            continue;
        }
        for (let k=0;k<19;k++) {
            c.fillStyle = ['#d58394','#ffb8bb','#ffe7cb'][k%3];
            c.beginPath();
            c.ellipse(cx+Math.sin(k*2.7)*Math.sqrt(k)*6,cy+Math.cos(k*2.7)*Math.sqrt(k)*4,7,5,k,0,Math.PI*2);
            c.fill();
        }
    }
    c.restore();
    if (!bloomed) return;
    for (const s of steps) {
        c.fillStyle = '#442839';
        c.beginPath();
        c.moveTo(s.x,s.y);
        c.lineTo(s.x+s.w,s.y);
        c.quadraticCurveTo(s.x+s.w*.46,s.y+25,s.x,s.y);
        c.fill();
        c.fillStyle = '#ffc8c2';
        for (let i=0;i<18;i++) {
            c.beginPath();
            c.ellipse(s.x+i*s.w/17,s.y+Math.sin(i*3)*2,6,3,i*.4,0,Math.PI*2);
            c.fill();
        }
    }
}
