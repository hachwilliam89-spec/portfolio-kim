import { seeded } from '@/lib/ink/ink-brush';
import { GROUND, type Solid } from './level';
import { lantern } from './workshop';

type Pen = CanvasRenderingContext2D;
const rims = ['#89b989','#db9064','#98bbc8','#c69968','#f59ab5','#65c5bc','#9e87cd'];
const bell = new Path2D('M-28 0 Q-20 -7 -20 -35 Q-18 -62 0 -62 Q18 -62 20 -35 Q20 -7 28 0Z');
const stone = new Path2D('M-27 4 L-20 -13 L-12 -17 L-10 -59 L12 -59 L15 -18 L23 -14 L28 4Z');

// Strates, fissures et mousses sont préparées une seule fois à l’entrée dans le monde.
export function strata(s: Solid, route: number) {
    const random = seeded(510 + s.x + route);
    const facets = new Path2D(), veins = new Path2D(), moss = new Path2D();
    for (let x=s.x+14; x<s.x+s.w-18;) {
        const width = Math.min(20+random()*84, s.x+s.w-14-x);
        const y = s.y+6+random()*7;
        const depth = 14+random()*54;
        facets.moveTo(x,y);
        facets.quadraticCurveTo(x+width*.33,y-6,x+width,y+random()*7);
        facets.lineTo(x+width*.86,y+12);
        facets.quadraticCurveTo(x+width*.75,y+depth*.75,x+width*.47,y+depth*.74);
        facets.lineTo(x+width*.27,y+depth);
        facets.lineTo(x+width*.21,y+depth*.57);
        facets.lineTo(x+random()*8,y+12);
        facets.closePath();
        for (let j=0;j<6;j++) {
            const px = x+random()*width*.65;
            const py = y+random()*depth*.46;
            veins.moveTo(px,py);
            veins.lineTo(px+random()*12,py+3);
            veins.lineTo(px+random()*23,py+1);
        }
        for (let j=0;j<10;j++) {
            const px = x+random()*width;
            const py = y-4+random()*6;
            moss.moveTo(px,py);
            moss.quadraticCurveTo(px+4,py-4,px+random()*10,py);
            moss.lineTo(px+4,py+random()*5);
        }
        x += width+3;
    }
    return (c: Pen) => {
        const fade = c.createLinearGradient(0,s.y,0,s.y+68);
        fade.addColorStop(0,rims[route]+'37');
        fade.addColorStop(1,rims[route]+'00');
        c.fillStyle = fade;
        c.fill(facets);
        c.strokeStyle = '#07091163';
        c.lineWidth = 2;
        c.stroke(veins);
        c.fillStyle = rims[route]+'62';
        c.fill(moss);
    };
}

export function marker(c: Pen, x: number, route: number, t: number, still: boolean) {
    c.save();
    c.translate(x,GROUND);
    if (route === 1 || route === 4) {
        c.fillStyle = '#241a21';
        c.fillRect(-6,-179,13,181);
        c.fillRect(-24,-163,93,9);
        c.fillRect(-13,-181,26,6);
        c.fillStyle = '#9d6242';
        c.fillRect(-4,-171,3,155);
        c.fillRect(-24,-163,93,2);
        if (route === 1) lantern(c,39,-156,still ? 0 : t,.86);
        else {
            c.translate(40,-154);
            c.rotate(still ? 0 : Math.sin(t)*.04);
            c.fillStyle = '#382820';
            c.fillRect(-3,0,6,102);
            c.translate(0,93);
            c.fillStyle = '#38433e';
            c.strokeStyle = '#cca565';
            c.lineWidth = 2;
            c.fill(bell);
            c.stroke(bell);
            for (const y of [-36,-11,-6]) c.fillRect(-20,y,40,2);
            c.fillStyle = '#bf4930';
            c.fillRect(-4,8,8,39);
        }
    } else if (route === 3) {
        c.strokeStyle = '#161322';
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(-140,1);
        c.bezierCurveTo(-75,-7,-13,15,-42,-37);
        c.bezierCurveTo(-64,-94,-106,-15,-53,-9);
        c.lineTo(72,3);
        c.stroke();
        c.fillStyle = '#323044';
        c.fillRect(-33,-56,70,53);
        c.fillStyle = '#a0ebaf';
        c.font = 'bold 24px monospace';
        c.fillText('C#',-14,-20);
    } else {
        c.fillStyle = '#232733';
        c.strokeStyle = '#95a7a5';
        c.lineWidth = 1.5;
        c.fill(stone);
        c.stroke(stone);
        c.fillRect(-22,-81,44,23);
        const light = rims[route];
        c.shadowBlur = 17;
        c.shadowColor = light;
        c.fillStyle = light;
        for (let i=-1;i<=1;i++) c.fillRect(i*10-4,-78,8,16);
        c.shadowBlur = 0;
        c.fillStyle = '#17232c';
        c.fill(new Path2D('M-37 -79 Q-14 -88 0 -108 Q14 -88 37 -79Z'));
        c.stroke(new Path2D('M-37 -80 Q-14 -88 0 -108 Q14 -88 37 -80'));
        c.fillStyle = '#bc4e35';
        c.fillRect(-14,-49,29,6);
        c.fillRect(6,-47,5,21);
    }
    c.restore();
}
