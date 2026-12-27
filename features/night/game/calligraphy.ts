import { halo, shine, tau, wakeTrail, type Pen } from './effects';
import type { World } from './simulation';
import { arcBox, type Arc } from './arts';

const sickle = new Path2D('M-23 -50 Q63 -2 -32 51 Q18 -2 -23 -50 M-10 -49 Q48 -13 9 23 Q42 -15 -10 -49');
const spike = new Path2D('M-6 0 Q-4 -21 -16 -33 L-7 -29 L-15 -54 Q13 -20 6 0Z');
const spray = new Path2D('M-81 1 Q-70 -4 -52 -1 Q-19 4 22 1 L59 0 L87 -6 Q78 3 63 4 L72 5 Q26 16 -3 10 L9 14 Q-44 12 -81 1');
const filament = new Path2D('M-81 1 Q-36 8 42 3 L80 0 Q9 13 -81 1');
const feather = new Path2D('M-7 0 Q-16 -23 -2 -48 L-1 -27 L2 -57 Q14 -24 6 0Z');
// Le sceau est peint au pinceau, sans dépendre de la police du navigateur.
const moon = new Path2D('M-29 -49 L-17 -43 Q-20 41 -52 55 Q-26 20 -29 -49 M-24 -44 L30 -51 L40 -45 L35 47 L22 59 L4 39 L23 43 L26 -39 L-22 -34Z M-21 -18 L8 -23 L16 -16 L-22 -9Z M-25 7 L7 2 L17 10 L-26 16Z');

function seal(c: Pen, t: number, radius: number) {
    halo(c,0,0,162,'#32b9be');
    c.fillStyle = '#143541af';
    c.beginPath();
    c.arc(0,0,79,0,tau);
    c.fill();
    c.fillStyle = '#fff4bd';
    c.fill(moon);
    c.save();
    c.scale(radius,radius*.57);
    c.lineWidth = .009;
    c.strokeStyle = '#a9fff4';
    for (const size of [.96,1]) {
        c.beginPath();
        c.arc(0,0,size,0,tau);
        c.stroke();
    }
    c.rotate(t*.6);
    for (let i=0;i<48;i++) {
        c.rotate(tau/48);
        c.fillStyle = i%6 ? '#a2ffeb' : '#ffe396';
        c.fillRect(-.004,.91,.008,i%6?.039:.09);
        if (!(i%6)) {
            c.beginPath();
            c.arc(0,.68,.26,.24,Math.PI-.24);
            c.stroke();
            shine(c,0,.895,.009);
        }
    }
    c.restore();
}

function spell(c: Pen, a: Arc, t: number, fading: boolean) {
    const half = arcBox(a).w/2;
    c.save();
    c.translate(a.x,a.y);
    if (fading) c.globalAlpha = a.life/.22;
    if (a.kind === 'seal') seal(c,t,half);
    else if (a.kind === 'slam') {
        const f = Math.min(1,a.life/.26);
        halo(c,0,20,104,'#6cfcef');
        for (const side of [-1,1]) {
            c.save();
            c.scale(side,1);
            for (let i=0;i<8;i++) {
                c.save();
                c.translate(18+i*17,38);
                c.rotate(.28+i*.065);
                c.scale(1.3,(.55+f)*(1.3-.08*i));
                c.fillStyle = i%2 ? '#63dfcb' : '#ddfff3';
                c.fill(spike);
                c.restore();
            }
            c.restore();
        }
    } else {
        c.scale(a.dir,1);
        const echo = a.kind === 'echo';
        if (echo && !fading) c.globalAlpha = a.life>.12 ? .35 : 1;
        const tint = echo ? '#ffca60' : '#56ffd8';
        halo(c,0,0,70,tint);
        wakeTrail(c,4,0,0,tint);
        c.scale(half/24,1);
        c.fillStyle = tint;
        c.fill(sickle);
        c.scale(.74,.97);
        c.fillStyle = '#fffde3';
        c.fill(sickle);
        shine(c,12,3,.8);
    }
    c.restore();
}

export function brushArts(c: Pen, { art,player:p }: World, t: number, tone: string) {
    if (art.bridge) {
        const b = art.bridge;
        c.save();
        c.translate(b.x+b.w/2,b.y);
        c.globalAlpha = Math.min(1,b.life*2);
        halo(c,0,0,68,'#45eeca');
        c.fillStyle = '#14716d';
        c.fill(spray);
        c.fillStyle = '#afffe5';
        c.fill(filament);
        c.fillRect(-85,0,170,2);
        for (let i=0;i<6;i++) shine(c,-78+i*31,3+Math.sin(t*4+i)*4,.42);
        c.restore();
    }
    if (art.diving || p.roll) {
        c.save();
        c.translate(p.x,p.y-29);
        if (art.diving) c.rotate(Math.PI/2);
        else c.scale(p.facing,1);
        wakeTrail(c,3,0,0,tone,1.8);
        for (let i=-2;i<=2;i++) {
            c.save();
            c.translate(-15,i*11);
            c.rotate(-Math.PI/2);
            c.scale(.5,1.6+.5*Math.sin(i*12+t*19));
            c.fillStyle = i%2 ? tone+'bb' : '#fffbe499';
            c.fill(feather);
            c.restore();
        }
        c.restore();
    }
    if (art.imprint) spell(c,art.imprint,t,true);
    if (art.arc) spell(c,art.arc,t,false);
}
