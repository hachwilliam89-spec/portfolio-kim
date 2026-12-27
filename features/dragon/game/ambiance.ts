import { gust, type Wind } from './hazards';
import { MOON } from './peaks-atlas';
import { wash, type Lake } from './landscape';
import type { Lens, Point } from './perspective';
import { sparkle } from './gilding';
import type { Sky } from './skies';

/** Ce qui bouge dans le pays : l'eau, les fenêtres, les oiseaux, le vent, l'orage et le temps qu'il fait. */
type Pen = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
const TAU = PI * 2;
const blossom = new Path2D('M-7 0 Q-3 -6 7 -3 L4 0 L7 2 Q-3 5 -7 0Z');

/** La lune, ou le soleil, posée sur l'eau : des éclats courts qui s'élargissent vers le bas. */
export function paintWater(c: Pen, lens: Lens, lakes: readonly Lake[], clock: number, night: number, sheet?: HTMLImageElement) {
    const t = clock / 1000;
    c.save();
    lakes.forEach(({ x: lakeX, y: lakeY, rx, ry }, lake) => {
        const at = lens.see(lakeX, lakeY);
        if (at.y < -lens.h * .3 || at.y > lens.h * 1.3 || Math.abs(at.x - lens.w / 2) > lens.w / 2 + rx * 2) return;
        c.save();
        c.translate(at.x, at.y);
        c.scale(at.depth, at.depth);
        const x = 0, y = 0;
        const main = lake === 0;
        if (main) {
            // Le reflet de l'astre : un halo qui éclaire l'eau, puis le disque un peu écrasé.
            c.globalCompositeOperation = 'screen';
            wash(c, x, y - ry * .3, rx * .62, rx * .36, night > .5 ? '#8fa6d8' : '#fff4d8', .6);
            c.globalCompositeOperation = 'source-over';
            c.globalAlpha = .82;
            const r = rx * .17;
            const [mx, my, mw, mh] = MOON;
            if (sheet && night > .5) c.drawImage(sheet, mx, my, mw, mh, x - r, y - ry * .32 - r * .78, r * 2, r * 1.56);
            else {
                c.fillStyle = night > .5 ? '#fff4d2' : '#f6b48a';
                c.beginPath();
                c.ellipse(x, y - ry * .32, r, r * .78, 0, 0, TAU);
                c.fill();
            }
        }
        c.fillStyle = night > .5 ? '#fff6d2' : '#fffdf2';
        for (let i = 0; i < (main ? 34 : 12); i++) {
            const k = i / (main ? 34 : 12);
            const spread = main ? (.08 + .3 * k) * rx : rx * .55;
            // Tirage fixe par éclat : la lumière s'éparpille sans dessiner de motif.
            const scatter = ((sin(i * 127.1 + lake * 31.7) * 43758.5) % 1) * (i % 2 ? 1 : -1);
            const px = x + scatter * spread + sin(i * 2.7 + t * 1.3) * 5;
            const py = y + (k - .42) * ry * 1.15 + sin(t * 1.7 + i) * .8;
            c.globalAlpha = (main ? .5 : .28) * (.55 + .45 * sin(i * 7 + t * 2.3));
            c.beginPath();
            c.ellipse(px, py, 4 + 7 * k + 3 * sin(t * 2 + i * 8), .7 + k, 0, 0, TAU);
            c.fill();
        }
        c.restore();
    });
    c.restore();
}

export function paintLamps(c: Pen, lamps: readonly Point[], clock: number, night: number) {
    if (night < .05) return;
    lamps.forEach(({ x, y }, i) => wash(c, x, y, 30, 30, '#ffb35b', night * (.55 + .15 * sin(clock / 500 + i * 3))));
}

/** Un vol de grues traverse le pays de temps en temps, sous le dragon. */
export function paintFlock(c: Pen, lens: Lens, clock: number, width: number, height: number, night: number) {
    const t = clock / 1000;
    const turn = Math.floor(t / 26);
    const k = (t % 26) / 22;
    if (k >= 1) return;
    const way = turn % 2 ? -1 : 1;
    const x0 = way > 0 ? -120 + k * (width + 240) : width + 120 - k * (width + 240);
    const y0 = height * (.25 + .5 * ((turn * .37) % 1)) + 60 * sin(k * PI * 2);
    const at = lens.see(x0, y0);
    c.save();
    c.translate(at.x, at.y);
    c.scale(at.depth, at.depth);
    c.translate(-x0, -y0);
    c.fillStyle = night > .5 ? '#dfe9ff' : '#fffdf6';
    c.strokeStyle = night > .5 ? '#101c38' : '#3b332b';
    c.lineWidth = .5;
    for (let i = 0; i < 7; i++) {
        const row = Math.ceil(i / 2);
        const x = x0 - way * row * 30 + sin(i * 8 + t) * 3, y = y0 + (i % 2 ? 1 : -1) * row * 13 + sin(i + t * 1.6) * 2;
        const lift = sin(t * 6.5 + i * 5) * Math.max(.15, cos(t * .8 + i * .6)) * 8 - 2;
        c.beginPath();
        c.moveTo(x - 15, y + lift);
        c.quadraticCurveTo(x - 6, y - 3, x, y - 1.5);
        c.quadraticCurveTo(x + 6, y - 3, x + 15, y + lift);
        c.quadraticCurveTo(x + 6, y + 1, x + way * 9, y + 1);
        c.lineTo(x - way * 8, y + 2.5);
        c.quadraticCurveTo(x - 6, y + 1, x - 15, y + lift);
        c.fill();
        c.stroke();
    }
    c.restore();
}

/** Le vent se lit au sol : des filets qui filent dans le sens de la dérive, plus denses quand il force. */
export function paintWinds(c: Pen, lens: Lens, winds: readonly Wind[], clock: number, night: number, beat: number) {
    c.save();
    c.lineCap = 'round';
    for (const wind of winds) {
        const force = gust(wind, clock);
        const cos = Math.cos(wind.angle), sin = Math.sin(wind.angle);
        /** Du couloir (le long, en travers) vers la vue. */
        const place = (along: number, across: number) => lens.see(wind.x + along * cos - across * sin, wind.y + along * sin + across * cos);
        // Hors rafale, le couloir reste deviné : on sait où il soufflera.
        for (const at of [-.3, -.1, .1, .3]) {
            const { x, y, depth } = place(at * wind.length, 0);
            wash(c, x, y, wind.width * .72 * depth, wind.width * .72 * lens.flat(depth) * depth, night > .5 ? '#beffef' : '#ffffff', .12 + .14 * force);
        }
        c.strokeStyle = night > .5 ? '#d7fff5' : '#ffffff';
        for (let i = 0; i < 20; i++) {
            const k = (beat / 1000 * (.42 + (i % 5) * .07) + i * .377) % 1;
            const along = (k - .5) * wind.length, across = (((i * .618) % 1) - .5) * wind.width * .84;
            const long = 34 + (i % 4) * 16;
            const head = place(along, across), bend = place(along - long * .4, across - 5 * Math.sin(i * 3 + k * 6)), tail = place(along - long, across + 3 * Math.sin(i + k * 9));
            c.globalAlpha = Math.sin(k * PI) * (.12 + .75 * force);
            c.lineWidth = (1.2 + (i % 3) * .7) * head.depth;
            c.beginPath();
            c.moveTo(tail.x, tail.y);
            c.quadraticCurveTo(bend.x, bend.y, head.x, head.y);
            c.stroke();
            if (i%2===0) {
                c.save();
                c.translate(head.x,head.y);
                c.rotate(Math.atan2(head.y-bend.y,head.x-bend.x)+k*5);
                c.scale(head.depth,head.depth);
                c.fillStyle = i%4 ? '#f38791' : '#fff3d4';
                c.fill(blossom);
                c.restore();
            }
        }
        // Les pointes et la poussière de lumière indiquent la dérive, même sur la brume blanche.
        for (let j=0;j<3;j++) {
            const k = (beat/2450+j/3)%1;
            const y = (j-1)*wind.width*.23;
            c.globalAlpha = (.22+.63*force)*Math.sin(PI*k);
            c.beginPath();
            for (let i=0;i<26;i++) {
                const a = i/25;
                const p = place((k-.5-a*.22)*wind.length,y+11*Math.sin(k*13-a*4+j));
                c.lineTo(p.x,p.y);
                if (i===0) sparkle(c,p.x,p.y,p.depth,'#fff5b4');
            }
            c.strokeStyle = night>.5 ? '#61cbbb' : '#35716f';
            c.lineWidth = 3.4;
            c.stroke();
            c.strokeStyle = '#fffbd9';
            c.lineWidth = 1.8;
            c.stroke();
        }
    }
    c.restore();
}

/** Pétales, pluie ou poussières de lumière, à l'écran. Le décalage de la caméra leur donne de la profondeur. */
export function paintWeather(c: Pen, kind: Sky['weather'], w: number, h: number, cam: { x: number; y: number }, clock: number, night: number) {
    const t = clock / 1000;
    const rain = kind === 'rain';
    const count = Math.round(Math.min(1, w * h / 900_000 + .35) * (rain ? 95 : 40));
    c.save();
    c.strokeStyle = night > .5 ? '#dce6ffa0' : '#5f5a78a0';
    c.fillStyle = kind === 'petals' ? '#ffc2c8' : night > .5 ? '#ffdf9a' : '#fffaf0';
    const depthOf = (i: number) => .35 + (i % 5) * .17;
    /** Les gouttes d'une même profondeur partagent un seul trait. */
    const showers: Path2D[] = [];
    for (let i = 0; i < count; i++) {
        const depth = depthOf(i);
        const wrap = (value: number, size: number) => ((value % size) + size) % size - 30;
        const x = wrap(i * 179 + sin(i * 12) * 80 + t * (rain ? -150 : 26) * depth - cam.x * depth * 1.2 + (rain ? 0 : 18 * sin(i + t)), w + 60);
        const y = wrap(i * 113 + t * (rain ? 720 : 28) * depth - cam.y * depth * 1.2, h + 60);
        if (rain) {
            const drops = showers[i % 5] ??= new Path2D();
            drops.moveTo(x, y);
            drops.lineTo(x - 4 * depth, y + 20 * depth);
            continue;
        }
        const petal = kind === 'petals';
        c.globalAlpha = petal ? .85 : .25 + .5 * (.5 + .5 * sin(i * 3 + t * 2.2));
        if (petal) {
            c.save();
            c.translate(x,y);
            c.rotate(i+t);
            c.scale(depth,depth*(.25+.75*Math.abs(cos(i+t*2.4))));
            c.fillStyle = i%3 ? '#ffc2c8' : '#e98798';
            c.fill(blossom);
            c.restore();
        } else sparkle(c,x,y,depth*.53);
    }
    showers.forEach((drops, i) => {
        c.globalAlpha = .35 + depthOf(i) * .4;
        c.lineWidth = depthOf(i) * 1.4;
        c.stroke(drops);
    });
    c.restore();
}
