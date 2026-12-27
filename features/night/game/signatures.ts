import { halo, shine, tau, type Pen } from './effects';
import { GROUND, type Boss } from './level';
import type { Omen } from './omens';

const colors = { tiger:'#ffac48', sumi:'#fe94d1', dragon:'#8ae4ff', batman:'#ff645b' };
const signs = {
    tiger: new Path2D('M-16 12 Q-14 -6 -3 -12 L-12 11 M-6 15 Q-5 -3 8 -16 L-2 12 M4 13 Q7 -3 17 -9 L8 11'),
    sumi: new Path2D('M-14 14 L-9 5 Q-16 -10 14 -14 Q14 12 -6 8 L9 -9Z'),
    dragon: new Path2D('M4 -16 L-12 3 H-2 L-6 17 L12 -3 H3 L10 -16Z'),
    batman: new Path2D('M-14 -12 L-6 -6 H6 L14 -12 L12 6 Q0 19 -12 6Z M-9 -1 Q-7 6 -2 4Z M9 -1 Q7 6 2 4Z'),
};

export function groundRing(c: Pen, x: number, radius: number, tone='#ff7242') {
    c.save();
    c.translate(x,GROUND);
    c.scale(radius,Math.min(11,radius*.29));
    c.beginPath();
    c.arc(0,0,1,0,tau);
    c.fillStyle = tone+'55';
    c.fill();
    c.lineWidth = .19;
    c.strokeStyle = tone;
    c.stroke();
    c.beginPath();
    c.arc(0,0,.68,0,tau);
    c.lineWidth = .1;
    c.strokeStyle = '#fff6cf';
    c.stroke();
    c.restore();
}

const ivory = '#fff9d8', ink = '#20142b';
const petal = new Path2D('M0 0 C-9 -4 -9 -15 -3 -20 L0 -16 L3 -20 C12 -11 5 -3 0 0');
const leaf = new Path2D('M0 0 Q-5 -19 12 -23 Q17 -4 0 0 M1 -2 L10 -20 L4 -6Z');
const knot = new Path2D('M0 -7 L5 0 L0 7 L-5 0 Z M0 -3 L-2 0 L0 3 L2 0 Z');

function blossom(c: Pen, size: number) {
    c.save();
    c.scale(size,size);
    for (let j=0;j<5;j++) {
        c.rotate(tau/5);
        c.fillStyle = j%2 ? '#f891bb' : '#ffc9d4';
        c.strokeStyle = '#9b375f';
        c.lineWidth = 1.4;
        c.stroke(petal);
        c.fill(petal);
        c.fillStyle = '#fff0d9';
        c.beginPath();
        c.moveTo(-2,-3);
        c.lineTo(0,-14);
        c.lineTo(2,-3);
        c.fill();
        c.fillStyle = '#be4660';
        c.fillRect(-1,-8,2,3);
    }
    shine(c,0,0,.68,'#ffe068');
    c.restore();
}

const claw = new Path2D('M-10 0 Q-21 -48 14 -84 Q-1 -49 5 -34 L2 -39 L10 -2Z');
const gleam = new Path2D('M-6 0 Q-16 -46 11 -78 Q-7 -37 5 -1Z');
const crack = new Path2D('M-84 0 L-38 -6 L-53 -11 L-24 -6 L-8 -14 L13 -7 L40 -11 L26 -6 L84 0 L33 4 L16 1 L-14 6 L-21 2Z');
const fin = new Path2D('M0 0 Q-17 -27 -7 -40 L0 -33 L7 -40 Q15 -27 0 0Z');
const veins = new Path2D('M0 0 L-1 -24 L-7 -32 L-1 -27 L0 -32 L1 -23 L7 -28 L1 -20Z');
const brushLines = new Path2D('M-17 -4 Q-20 -44 4 -74 Q-16 -46 -17 -4 M11 -8 Q5 -42 10 -53 Q7 -26 11 -8');

function rim(c: Pen, color: string, width=2) {
    c.strokeStyle = ink;
    c.lineWidth = width+2;
    c.stroke();
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
}

function disc(c: Pen, radius: number) {
    c.beginPath();
    c.arc(0,0,radius,0,tau);
}

/** Les étincelles dessinent le compte à rebours autour de l'emblème. */
function crest(c: Pen, boss: Boss, x: number, y: number, progress: number) {
    c.save();
    c.translate(x,y);
    halo(c,0,0,39,colors[boss]);
    c.lineWidth = 4;
    c.strokeStyle = ink;
    c.stroke(signs[boss]);
    c.fillStyle = ivory;
    c.fill(signs[boss],'evenodd');
    c.beginPath();
    c.arc(0,0,21,-tau/4,tau*(progress-.25));
    c.lineWidth = 1.8;
    c.strokeStyle = colors[boss];
    c.stroke();
    c.rotate(tau*progress);
    shine(c,0,-21,.64);
    c.restore();
}

type Mark<K extends Boss> = Extract<Omen,{ kind: K }>;

function rake(c: Pen, m: Mark<'tiger'>, progress: number, phase: number) {
    const r = m.radius, hot = m.left<=0;
    const wash = c.createRadialGradient(0,0,3,0,0,r);
    wash.addColorStop(0,hot ? '#fff5a4' : '#fd821aa0');
    wash.addColorStop(.64,hot ? '#ff5a1dbc' : '#da381a54');
    wash.addColorStop(1,hot ? '#ff762a42' : '#f4983022');
    c.fillStyle = wash;
    c.beginPath();
    c.arc(0,0,r,Math.PI,tau);
    c.fill();
    c.fillStyle = '#33121e';
    c.fill(crack);
    c.save();
    c.scale(progress,.4);
    c.fillStyle = '#ffdb73';
    c.fill(crack);
    c.restore();
    // Fractures, éclats de roche et escarbilles au bord de chaque griffe.
    for (let i=0;i<27;i++) {
        const a = i*Math.PI/26;
        const f = (progress*2.35+i*.61+phase*.87)%1;
        const x = r*Math.cos(a), y = -r*Math.sin(a);
        shine(c,x,y,i%4 ? .17 : .46,'#ffde82');
        c.save();
        c.translate(x*(.7+f*.42),y*f);
        c.rotate(a+f*6);
        c.fillStyle = hot && i%3===0 ? '#3d2026' : '#ffbd4e';
        c.scale(.55,hot ? .84 : .48);
        c.fill(knot);
        c.restore();
    }
    const fire = c.createLinearGradient(0,0,0,-r);
    fire.addColorStop(0,'#ffd651');
    fire.addColorStop(.42,'#fa4e1b');
    fire.addColorStop(1,'#ffef9f');
    for (let i=-3;i<=3;i++) {
        c.save();
        c.rotate(i*.42+(phase-.5)*.24);
        if (hot) {
            c.scale(i%2 ? .72 : 1, i%2 ? .86 : 1);
            c.strokeStyle = '#601824';
            c.lineWidth = 2;
            c.stroke(claw);
            c.fillStyle = fire;
            c.fill(claw);
            c.fillStyle = ivory;
            c.fill(gleam);
            c.fill(brushLines);
            shine(c,9,-78,.72);
        } else {
            c.scale(.61,.15+.79*progress**2);
            c.fillStyle = '#ffad3d98';
            c.fill(gleam);
            c.fillStyle = ivory;
            c.fill(brushLines);
        }
        c.restore();
    }
    if (hot) halo(c,0,-18,86,'#ffb13e');
    else crest(c,'tiger',0,-r-15,progress);
}

function garden(c: Pen, m: Mark<'sumi'>, progress: number, phase: number, t: number) {
    const {radius:r, core} = m, hot = m.left<=0;
    c.save();
    c.beginPath();
    c.rect(-r-24,-r-24,2*r+48,GROUND-m.y+r+24);
    c.clip();
    const bloom = c.createRadialGradient(0,0,core,0,0,r);
    bloom.addColorStop(0,hot ? '#ffd5b5d8' : '#ffb2b373');
    bloom.addColorStop(.6,hot ? '#d34a91c4' : '#ba376766');
    bloom.addColorStop(1,'#ff84a933');
    disc(c,r);
    if (core) {
        c.moveTo(core,0);
        c.arc(0,0,core,0,tau);
    }
    c.fillStyle = bloom;
    c.fill('evenodd');
    if (core) {
        disc(c,core);
        c.strokeStyle = '#ffeacbba';
        c.lineWidth = 1.5;
        c.stroke();
    }
    const count = core ? 19 : 10;
    c.rotate(t*.28+phase*.23);
    const silk = c.createLinearGradient(0,0,0,-40);
    silk.addColorStop(0,'#ab2455');
    silk.addColorStop(.55,'#ff8baf');
    silk.addColorStop(1,'#fff1c8');
    for (let i=0;i<count;i++) {
        c.rotate(tau/count);
        c.save();
        const open = Math.min(1,Math.max(0,progress*1.72-.65*((i*.39)%1)));
        c.translate(0,-core);
        c.rotate(.18*Math.sin(t*2+i*6.9));
        c.scale((core ? 1.65 : 1.95)*(.24+.76*open),(r-core)/40*(.12+open*(i%2 ? .79 : .88)));
        c.lineWidth = .85;
        c.strokeStyle = '#ffedca';
        c.globalAlpha *= hot ? .91 : .59;
        c.fillStyle = silk;
        c.fill(fin);
        c.stroke(fin);
        c.fillStyle = ivory;
        c.fill(veins);
        c.restore();
        shine(c,0,-r,.28+.21*Math.cos(t*4+i));
        c.save();
        c.translate(0,-r+18-i%4*3);
        c.rotate(t*2+i);
        c.scale(.5,.63);
        c.fillStyle = '#ffccb7';
        c.fill(petal);
        c.restore();
    }
    for (let i=0;i<(core ? 9 : 5);i++) {
        c.rotate(tau/(core ? 9 : 5));
        c.save();
        c.translate(0,-(r+core)*.5+7*Math.sin(i+t*2));
        c.rotate(i-t);
        c.fillStyle = '#648e85';
        c.fill(leaf,'evenodd');
        if (hot) halo(c,0,0,37,'#ffcb94');
        blossom(c,(hot ? 1.04 : .34+progress*.39)+.16*Math.sin(i*2));
        c.restore();
    }
    if (!core && hot) {
        halo(c,0,0,55,'#ffdeab');
        blossom(c,1.53);
    }
    c.restore();
    if (!hot) crest(c,'sumi',0,core ? -r+23 : 0,progress);
}

/** Les petits filaments se dissipent dans le ciel. Seul le canal central atteint le sol. */
function fork(c: Pen, x: number, y: number, dir: number, seed: number, size: number) {
    c.save();
    c.translate(x,y);
    c.scale(dir*size,size);
    c.beginPath();
    c.moveTo(0,0);
    for (let j=1;j<=11;j++) {
        const dx = 8*j+8*Math.sin(seed+j*1.77);
        const dy = 6*j+11*Math.sin(seed+j*.67);
        c.lineTo(dx,dy);
        if (j===4 || j===7) {
            c.lineTo(dx+5,dy+17);
            c.lineTo(dx+13,dy+21);
            c.lineTo(dx+16,dy+32);
            c.moveTo(dx,dy);
        }
    }
    const fade = c.createLinearGradient(0,0,90,65);
    fade.addColorStop(0,'#ffffff');
    fade.addColorStop(.6,'#a4edffb9');
    fade.addColorStop(1,'#93baff00');
    c.strokeStyle = fade;
    c.lineWidth = 1.65;
    c.stroke();
    c.restore();
}

function bolt(c: Pen, m: Mark<'dragon'>, progress: number, phase: number) {
    const {path, half} = m, hot = m.left<=0;
    const power = hot ? 1-phase*.75 : .13+progress*.18;
    const first = path[path.length-1];
    // Le traceur descend avant l'impact. Dès que la zone blesse, tout le trajet est blanc.
    const tip = hot ? 0 : (1-progress)**1.5*520;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const trace = (limit: number) => {
        c.beginPath();
        c.moveTo(first.dx,-first.up);
        for (let i=path.length-2;i>=0;i--) {
            const a = path[i], b = path[i+1];
            if (a.up < limit) break;
            c.lineTo((a.dx+b.dx)*.5+5*Math.sin(i*34.7),-(a.up+b.up)*.5);
            c.lineTo(a.dx,-a.up);
        }
    };
    trace(0);
    // Diffusion bleue très douce autour d'un cœur fin et anguleux.
    for (const spread of [2,1.52,1.1,.71,.42]) {
        c.strokeStyle = 'rgba(63,132,255,'+power*.109/spread+')';
        c.lineWidth = half*spread;
        c.stroke();
    }
    c.lineJoin = 'bevel';
    c.strokeStyle = 'rgba(128,194,255,'+power*.8+')';
    c.lineWidth = hot ? 5 : 2;
    c.stroke();
    if (!hot) trace(tip);
    c.lineWidth = hot ? 2.8-phase*1.35 : 1.4;
    c.strokeStyle = hot ? '#ffffff' : '#cefaffbe';
    c.stroke();
    for (let i=7;i<path.length;i+=5) {
        const {dx,up} = path[i];
        if (up<tip || up>950) continue;
        c.save();
        c.globalAlpha *= hot ? 1-phase : .56;
        fork(c,dx,-up,i%2 ? 1 : -1,i+m.x,Math.min(1.48,up/185)*(.7+.5*Math.sin(i)));
        c.restore();
    }
    c.restore();
    if (hot) {
        halo(c,0,0,116*power,colors.dragon);
        c.save();
        c.scale(2.6,.68);
        shine(c,0,0,2.4*power);
        c.restore();
        for (let i=-3;i<=3;i++) {
            shine(c,i*(6+phase*12),-(1+phase)*(4+17*Math.cos(i*.5)),.63*power);
        }
    } else {
        const point = path[10];
        crest(c,'dragon',point.dx,-point.up,progress);
        c.save();
        c.scale(1,.27);
        disc(c,half+8*(1-progress));
        rim(c,ivory,3);
        c.restore();
    }
}

const talisman = new Path2D('M-25 -22 Q-15 -19 -10 -12 L-3 -13 Q13 -18 18 -7 L12 -8 Q22 -1 16 6 L9 3 Q15 14 2 17 L-11 13 Q-15 18 -25 22 Q-24 13 -20 9 Q-27 0 -20 -10Z');

function relay(c: Pen, m: Mark<'batman'>, progress: number, phase: number, t: number) {
    const {half:w, thickness} = m, hot = m.left<=0;
    const r = thickness/2;
    const light = c.createLinearGradient(0,-r,0,r);
    light.addColorStop(0,'#ed24782a');
    light.addColorStop(.5,hot ? '#ffdeb5' : '#ff685187');
    light.addColorStop(1,'#ff196544');
    c.fillStyle = light;
    c.fillRect(-w,-r,2*w,thickness);
    // Fils de soie torsadés. Leur lumière se resserre au déclenchement.
    for (let j=0;j<5;j++) {
        c.beginPath();
        for (let i=0;i<=72;i++) {
            const x = (2*i/72-1)*w;
            const y = Math.sin(x*.038+j*2+t*6)*Math.sin(i/72*Math.PI)*(hot ? 6+j*2 : r);
            c.lineTo(x,y);
        }
        c.strokeStyle = ['#fa3675','#ffaa85','#ff497b','#ffc66e',ivory][j];
        c.lineWidth = hot ? 4.7-j*.56 : .7;
        c.stroke();
    }
    for (let i=0;i<30;i++) {
        const x = ((i*.618+t*.29)%1*2-1)*w;
        const y = Math.sin(i*31.7+t*4)*(hot ? 23 : r);
        shine(c,x,y,i%5 ? .23 : .54,i%2 ? ivory : '#ffbd79');
    }
    for (const side of [-1,1]) {
        c.save();
        c.translate(side*w,0);
        c.scale(-side,1);
        halo(c,-4,0,55,'#ff6e53');
        c.strokeStyle = '#ffbf73';
        c.lineWidth = 2;
        c.fillStyle = '#251633';
        c.fill(talisman);
        c.stroke(talisman);
        c.fillStyle = ivory;
        c.save();
        c.scale(-side*.8,.8);
        c.translate(side*8,0);
        c.lineWidth = 2.3;
        c.strokeStyle = ivory;
        c.beginPath();
        c.arc(-5,0,6,.86,tau-.86);
        c.stroke();
        c.translate(13,0);
        for (const d of [-3,3]) {
            c.fillRect(d-10,-8,2,16);
            c.fillRect(-15,d-1,12,2);
        }
        c.restore();
        c.fillStyle = '#ff8b78';
        for (let i=-1;i<=1;i++) {
            c.save();
            c.translate(5,i*6);
            c.rotate(i*.35);
            c.scale(.22,.2);
            c.rotate(1.57);
            c.fill(gleam);
            c.restore();
        }
        if (hot) shine(c,18,0,1.8-phase);
        else shine(c,w*(1-progress),0,1);
        c.restore();
    }
    if (!hot) crest(c,'batman',0,0,progress);
}

export function signature(c: Pen, mark: Omen, t: number) {
    // Le second rayon se révèle plus tard pour que le premier saut reste lisible.
    const lead = mark.kind === 'batman' ? 1.15 : mark.warning;
    if (mark.left > lead) return;
    const progress = 1-Math.max(0,mark.left/lead);
    const phase = t ? Math.max(0,-mark.left/mark.duration) : 0;
    c.save();
    c.translate(mark.x,mark.y);
    if (mark.left>0) c.globalAlpha *= .56+.44*progress;
    c.lineJoin = 'round';
    switch (mark.kind) {
        case 'tiger': rake(c,mark,progress,phase); break;
        case 'sumi': garden(c,mark,progress,phase,t); break;
        case 'dragon': bolt(c,mark,progress,phase); break;
        case 'batman': relay(c,mark,progress,phase,t); break;
    }
    c.restore();
}

/** Le ciel se charge avant la décharge, en suivant le cadre même au sommet d'un saut. */
export function storm(c: Pen, mark: Omen | undefined, width: number, height: number, cameraX: number, still: boolean) {
    if (mark?.kind !== 'dragon' || still) return;
    const power = mark.left > 0 ? 1-mark.left/mark.warning : 1+mark.left/mark.duration;
    c.save();
    c.globalAlpha = power;
    const shade = c.createLinearGradient(0,0,0,height*.78);
    shade.addColorStop(0,'#0c133eea');
    shade.addColorStop(.58,'#14225091');
    shade.addColorStop(1,'#0f193600');
    c.fillStyle = shade;
    c.fillRect(0,0,width,height);
    c.translate(mark.x-cameraX,height*.08);
    c.scale(1,.44);
    const flash = mark.left<=0;
    halo(c,0,0,390,flash ? '#bbcaff' : '#43569e');
    for (let i=-7;i<=7;i++) {
        const x = i*82, y = 44*Math.sin(i*7.7);
        halo(c,x,y,140,flash ? '#9ea6fe' : '#4451a1');
        halo(c,x,y-60,148,'#111937');
    }
    c.restore();
}
