import { BOLT_GLOW, BOLT_RADIUS, BOLT_WARNING, gust, type Wind } from './hazards';
import { MOON } from './peaks-atlas';
import { wash, type Lake } from './landscape';
import type { Lens, Point } from './perspective';
import { smooth } from './simulation';
import type { Flight } from './flight';
import type { Sky } from './skies';

/** Ce qui bouge dans le pays : l'eau, les fenêtres, les oiseaux, le vent, l'orage et le temps qu'il fait. */
type Pen = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
const TAU = PI * 2;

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
export function paintWinds(c: Pen, lens: Lens, winds: readonly Wind[], clock: number, night: number) {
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
            const k = (clock / 1000 * (.42 + (i % 5) * .07) + i * .377) % 1;
            const along = (k - .5) * wind.length, across = (((i * .618) % 1) - .5) * wind.width * .84;
            const long = 34 + (i % 4) * 16;
            const head = place(along, across), bend = place(along - long * .4, across - 5 * Math.sin(i * 3 + k * 6)), tail = place(along - long, across + 3 * Math.sin(i + k * 9));
            c.globalAlpha = Math.sin(k * PI) * (.12 + .75 * force);
            c.lineWidth = (1.2 + (i % 3) * .7) * head.depth;
            c.beginPath();
            c.moveTo(tail.x, tail.y);
            c.quadraticCurveTo(bend.x, bend.y, head.x, head.y);
            c.stroke();
        }
    }
    c.restore();
}

/** Le cercle qui annonce la foudre : il se referme jusqu'à l'éclair. */
export function paintOmens(c: Pen, lens: Lens, { bolts, clock }: Flight) {
    for (const bolt of bolts) {
        const k = (clock - bolt.born) / BOLT_WARNING;
        if (k >= 1) continue;
        const { x, y, depth } = lens.see(bolt.x, bolt.y);
        c.save();
        c.translate(x, y);
        c.scale(depth, depth * lens.flat(depth));
        wash(c, 0, 0, BOLT_RADIUS * 1.25, BOLT_RADIUS * 1.25, '#ffd46b', .22 + .4 * k);
        c.strokeStyle = '#fff0b8';
        c.lineWidth = 3;
        c.setLineDash([16, 9]);
        c.lineDashOffset = -clock / 30;
        c.beginPath();
        c.arc(0, 0, BOLT_RADIUS, 0, TAU);
        c.stroke();
        c.setLineDash([]);
        c.strokeStyle = '#d2431f';
        c.lineWidth = 3.5;
        c.beginPath();
        c.arc(0, 0, BOLT_RADIUS * (1 - smooth(k)) + 5, 0, TAU);
        c.stroke();
        c.restore();
    }
}

/** L'éclair, au pinceau. La lumière reste près de l'impact : pas de flash plein écran. */
export function paintBolts(c: Pen, lens: Lens, { bolts, clock }: Flight) {
    for (const bolt of bolts) {
        const k = (clock - bolt.born - BOLT_WARNING) / BOLT_GLOW;
        if (k < 0 || k >= 1) continue;
        const at = lens.see(bolt.x, bolt.y);
        c.save();
        c.translate(at.x, at.y);
        c.scale(at.depth, at.depth);
        c.translate(-bolt.x, -bolt.y);
        c.globalAlpha = 1 - smooth(k);
        wash(c, bolt.x, bolt.y, BOLT_RADIUS * 1.9, BOLT_RADIUS * 1.5, '#fff2c0', .8);
        c.lineJoin = 'round';
        c.lineCap = 'round';
        for (const [color, width] of [['#8f7bff', 13], ['#fffbe8', 5]] as const) {
            c.strokeStyle = color;
            c.beginPath();
            c.moveTo(bolt.x + 60, bolt.y - 520);
            for (let i = 1; i < 9; i++) c.lineTo(bolt.x + (60 - i * 7) + 34 * sin(i * 5 + bolt.born), bolt.y - 520 + i * 60);
            c.lineTo(bolt.x, bolt.y);
            c.lineWidth = width * (1 - k * .6);
            c.stroke();
        }
        c.restore();
    }
}

/** Pétales, pluie ou poussières de lumière, à l'écran. Le décalage de la caméra leur donne de la profondeur. */
export function paintWeather(c: Pen, kind: Sky['weather'], w: number, h: number, cam: { x: number; y: number }, clock: number, night: number) {
    const t = clock / 1000;
    const rain = kind === 'rain';
    const count = Math.round(Math.min(1, w * h / 900_000 + .35) * (rain ? 95 : 40));
    c.save();
    c.strokeStyle = night > .5 ? '#dce6ffa0' : '#5f5a78a0';
    c.fillStyle = kind === 'petals' ? '#ffc2c8' : night > .5 ? '#ffdf9a' : '#fffaf0';
    for (let i = 0; i < count; i++) {
        const depth = .35 + (i % 5) * .17;
        const wrap = (value: number, size: number) => ((value % size) + size) % size - 30;
        const x = wrap(i * 179 + sin(i * 12) * 80 + t * (rain ? -150 : 26) * depth - cam.x * depth * 1.2 + (rain ? 0 : 18 * sin(i + t)), w + 60);
        const y = wrap(i * 113 + t * (rain ? 720 : 28) * depth - cam.y * depth * 1.2, h + 60);
        if (rain) {
            c.globalAlpha = .35 + depth * .4;
            c.lineWidth = depth * 1.4;
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x - 4 * depth, y + 20 * depth);
            c.stroke();
            continue;
        }
        const petal = kind === 'petals';
        c.globalAlpha = petal ? .85 : .25 + .5 * (.5 + .5 * sin(i * 3 + t * 2.2));
        c.beginPath();
        c.ellipse(x, y, (petal ? 7 : 2.4) * depth, (petal ? 1.6 + 1.8 * Math.abs(cos(i + t * 2.4)) : 2) * depth, t + i, 0, TAU);
        c.fill();
    }
    c.restore();
}
