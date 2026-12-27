import { seeded } from '@/lib/ink/ink-brush';
import type { Solid } from './level';

type Pen = CanvasRenderingContext2D;
const rims = ['#89b989','#db9064','#98bbc8','#c69968','#f59ab5','#65c5bc','#9e87cd'];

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
    const roots = new Path2D(), leaves = new Path2D(), seams = new Path2D();
    // Les racines s’accrochent sous les dalles, sans empiéter sur les trous jouables.
    if (s.h > 200) for (let x=s.x+45; x<s.x+s.w-46; x+=47+random()*112) {
        const y = s.y+14;
        const depth = 46+random()*116;
        const bend = random()*40-20;
        seams.moveTo(x-25,y);
        seams.lineTo(x-12,y+depth*.55);
        seams.lineTo(x+21,y+depth*.88);
        seams.lineTo(x+17,y+depth*.33);
        seams.lineTo(x+29,y);
        if (route===3) continue;
        roots.moveTo(x,y);
        roots.lineTo(x+bend,y+depth);
        for (let j=36;j<depth;j+=13) {
            const px = x+bend*(j/depth);
            const dx = (random()>.5 ? 1 : -1)*(5+random()*13);
            leaves.moveTo(px,y+j);
            leaves.quadraticCurveTo(px+dx,y+j,px+dx,y+j+16);
            leaves.quadraticCurveTo(px,y+j+11,px,y+j);
        }
    }
    return (c: Pen) => {
        const shade = c.createLinearGradient(0,s.y,0,s.y+155);
        shade.addColorStop(0,rims[route]+'21');
        shade.addColorStop(1,rims[route]+'00');
        c.fillStyle = shade;
        c.fill(seams);
        c.strokeStyle = rims[route]+'3a';
        c.lineWidth = 1.5;
        c.stroke(roots);
        c.fill(leaves);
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
