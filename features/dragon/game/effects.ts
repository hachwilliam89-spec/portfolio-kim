import { nacre, sparkle } from './gilding';
import { css, wash } from './landscape';
import { angleTo, GOLDEN_MS, STAR_MS, smooth, type Pearl, type Random } from './simulation';
import { HEAD_SEGMENTS, SEGMENTS, type Flight } from './flight';
import type { SeenPearl } from './vision';

type Point = { x: number; y: number };
export type Drop = { x: number; y: number; vx: number; vy: number; r: number; life: number; age: number; stain: boolean };

export function paintPearls(
    g: CanvasRenderingContext2D, pearls: SeenPearl[], clock: number, night: number, inkTone: readonly number[], beat: number,
) {
    starlight(g, pearls, clock, beat, night);
    for (const pearl of pearls) {
        const { y } = pearl;
        const appear = smooth((clock - pearl.born) / 500);
        const fading = pearl.gold ? 1 - smooth((clock - pearl.born - GOLDEN_MS + 1600) / 1600) : 1;
        const r = (pearl.gold ? 12 : 10) * appear * pearl.depth;
        g.globalCompositeOperation = 'screen';
        if (appear > 0) wash(g, pearl.x, y, r * 6.5, r * 6.5, pearl.gold ? '#ffb030' : night > .5 ? '#fff0b8' : '#ffffff', (.42 + .1 * Math.sin(clock / 420 + pearl.bob)) * appear * fading);
        g.globalCompositeOperation = 'source-over';
        const halo = g.createRadialGradient(pearl.x, y, 0, pearl.x, y, r * (3.4 + night * 1.6));
        halo.addColorStop(0, pearl.gold ? `rgba(255,196,84,${0.6 * fading})` : night > 0.5 ? `rgba(255,246,214,${0.8 * fading})` : `rgba(255,255,255,${0.9 * fading})`);
        halo.addColorStop(1, 'rgba(255,240,200,0)');
        g.fillStyle = halo;
        g.beginPath();
        g.arc(pearl.x, y, r * 5, 0, Math.PI * 2);
        g.fill();
        const body = g.createRadialGradient(pearl.x - r * 0.35, y - r * 0.4, r * 0.1, pearl.x, y, r);
        body.addColorStop(0, pearl.gold ? '#fff3c4' : '#fffdf4');
        body.addColorStop(0.6, pearl.gold ? '#e8a73a' : '#eee3c8');
        body.addColorStop(.83, pearl.gold ? '#dd7725' : '#abd9de');
        body.addColorStop(1, pearl.gold ? '#a8641a' : '#727ca1');
        g.globalAlpha = fading;
        g.fillStyle = body;
        g.beginPath();
        g.arc(pearl.x, y, r, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = css(inkTone, 0.5);
        g.lineWidth = 1;
        g.stroke();
        nacre(g,pearl.x,y,r,pearl.gold,beat/1200+pearl.bob);
        if (pearl.star) {
            g.globalAlpha = appear * smooth((STAR_MS - clock + pearl.born) / 650);
            sparkle(g, pearl.x, y - r - 8, .87, night > .5 ? '#ffe4a0' : '#284954');
            sparkle(g, pearl.x, y - r - 8, .48);
        }
        g.globalAlpha = 1;
    }
}

export function paintParticles(
    a: CanvasRenderingContext2D, drops: Drop[], flies: (Point & { phase: number })[],
    clock: number, night: number, inkTone: readonly number[], view: { w: number; h: number },
) {
    // Gouttelettes d'encre.
    for (const d of drops) {
        const t = d.age / lifeOf(d);
        a.globalAlpha = d.stain ? 0.55 * (1 - smooth((t - 0.6) / 0.4)) : (1 - t) ** 0.7;
        a.fillStyle = css(inkTone);
        a.beginPath();
        const stretch = Math.min(3, 1 + Math.hypot(d.vx, d.vy) / 140);
        a.ellipse(d.x, d.y, d.r * stretch * (d.stain ? 1.4 : 1), d.r * (d.stain ? 1.2 : 1), Math.atan2(d.vy, d.vx), 0, Math.PI * 2);
        a.fill();
    }
    a.globalAlpha = 1;
    // Lucioles, la nuit.
    if (night > 0.05) {
        for (const fly of flies) {
            if (fly.x < -40 || fly.y < -40 || fly.x > view.w + 40 || fly.y > view.h + 40) continue;
            const t = clock / 1000 + fly.phase;
            const x = fly.x + Math.sin(t * 0.6) * 30, y = fly.y + Math.cos(t * 0.43) * 24;
            const glow = (0.5 + 0.5 * Math.sin(t * 2.1)) * night;
            if (glow < 0.05) continue;
            a.fillStyle = `rgba(255,214,120,${0.75 * glow})`;
            a.beginPath();
            a.arc(x, y, 1.8, 0, Math.PI * 2);
            a.fill();
            a.fillStyle = `rgba(255,200,90,${0.15 * glow})`;
            a.beginPath();
            a.arc(x, y, 7, 0, Math.PI * 2);
            a.fill();
        }
    }
}

export function pointToPearl(
    a: CanvasRenderingContext2D, pearls: Pearl[], head: Point, cam: Point,
    zoom: number, vw: number, vh: number, inkTone: readonly number[],
) {
    let nearest: Pearl | undefined;
    let distance = Infinity;
    for (const pearl of pearls) {
        const d = Math.hypot(pearl.x - head.x, pearl.y - head.y);
        if (d < distance) { distance = d; nearest = pearl; }
    }
    if (nearest) {
        const dx = (nearest.x - cam.x) * zoom - vw / 2;
        const dy = (nearest.y - cam.y) * zoom - vh / 2;
        const k = Math.min((vw / 2 - 30) / Math.abs(dx), (vh / 2 - 78) / Math.abs(dy));
        if (k > 0 && (Math.abs(dx) > vw / 2 - 12 || Math.abs(dy) > vh / 2 - 12)) {
            a.save();
            a.translate(vw / 2 + dx * k, vh / 2 + dy * k);
            a.rotate(Math.atan2(dy, dx));
            wash(a,0,0,19,19,nearest.gold ? '#ffb234' : '#efffff',.8);
            a.fillStyle = nearest.gold ? '#edaf38' : '#fff5db';
            a.strokeStyle = '#533823';
            a.lineWidth = 1.4;
            a.beginPath();
            a.arc(0, 0, 5, 0, Math.PI * 2);
            a.fill();
            a.stroke();
            a.fillStyle = css(inkTone);
            a.beginPath();
            a.moveTo(6, -8); a.lineTo(17, 0); a.lineTo(6, 8); a.lineTo(11, 0);
            a.fill();
            a.restore();
        }
    }
}

/** Au choc, tout le corps se disperse en gouttelettes. */
export function burst({ heading, angles, spineX, spineY, scale }: Flight, speed: number, random: Random): Drop[] {
    const drops: Drop[] = [];
    const s = scale();
    const vx = Math.cos(heading) * speed * 0.35, vy = Math.sin(heading) * speed * 0.35;
    for (let i = 0; i <= SEGMENTS; i++) {
        const along = angles[Math.min(i, SEGMENTS - 1)];
        const nx = -Math.sin(along), ny = Math.cos(along);
        const per = i < HEAD_SEGMENTS + 4 ? 9 : 5;
        for (let k = 0; k < per; k++) {
            const off = (random() * 2 - 1) * 20 * s;
            const force = 40 + random() * 260;
            const dir = random() * Math.PI * 2;
            drops.push({
                x: spineX[i] + nx * off, y: spineY[i] + ny * off,
                vx: vx + Math.cos(dir) * force + nx * off * 3, vy: vy + Math.sin(dir) * force + ny * off * 3,
                r: (0.8 + random() ** 2 * 4.2) * (1 + s), life: 0.7 + random() * 1.5, age: 0, stain: random() < 0.18,
            });
        }
    }
    return drops;
}

const lifeOf = (drop: Drop) => drop.stain ? 7 : drop.life;

/** Les gouttelettes fusent, freinent, puis sèchent (quelques-unes restent en taches). */
export function dry(drops: Drop[], dt: number) {
    const drag = Math.exp(-2.6 * dt / 1000);
    for (const d of drops) {
        d.age += dt / 1000;
        d.vx *= drag;
        d.vy *= drag;
        d.x += d.vx * dt / 1000;
        d.y += d.vy * dt / 1000;
    }
    return drops.filter(d => d.age < lifeOf(d));
}

/** L'ombre du dragon sur la mer de nuages : trois passes de plus en plus étroites, sans filtre, donnent un bord doux. */
export function paintShadow(g: CanvasRenderingContext2D, { spineX, spineY, scale }: Flight, color: string, born: number) {
    const width = 15 * scale() * 1.6;
    g.save();
    g.translate(30, 58);
    g.strokeStyle = color;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const [spread, alpha] of [[2.6, .12], [1.8, .16], [1, .22]]) {
        g.globalAlpha = alpha * born;
        // Le corps s'amincit vers la queue, son ombre aussi.
        for (const [end, thin] of [[SEGMENTS - 4, .55], [Math.round(SEGMENTS * .62), 1]]) {
            g.lineWidth = width * spread * thin;
            g.beginPath();
            g.moveTo(spineX[0], spineY[0]);
            for (let i = 1; i < end; i++) g.lineTo(spineX[i], spineY[i]);
            g.stroke();
        }
    }
    g.restore();
}

/** Filets effilés à l'extérieur du virage, le long de la colonne réelle. */
export function paintBank(g: CanvasRenderingContext2D, { angles, spineX, spineY, spin }: Flight, bank: number, inkTone: readonly number[]) {
    if (bank <= 0) return;
    g.save();
    // Une silhouette par filet, sans raccords sombres entre les segments.
    for (let k = 0; k < 3; k++) {
        const end = Math.floor(SEGMENTS * (.54 - k * .08));
        const start = HEAD_SEGMENTS + k * 2;
        g.beginPath();
        for (let j = 0; j <= 2 * (end - start); j++) {
            const i = end - Math.abs(end - start - j);
            const t = (i - start) / (end - start);
            const edge = j <= end - start ? 1 : -1;
            const width = Math.sin(t * Math.PI) * (1.3 - k * .35) * (1 - .7 * t);
            const offset = Math.sign(spin) * (22 + k * 7 + t * 9) + edge * width;
            const angle = angles[i - 1] + angleTo(angles[i - 1], angles[i]) / 2;
            g.lineTo(spineX[i] - Math.sin(angle) * offset, spineY[i] + Math.cos(angle) * offset);
        }
        g.fillStyle = css(inkTone, bank * (.48 - .1 * k));
        g.fill();
    }
    g.restore();
}

/** Traînée d'encre de l'esprit doré. */
export function paintTrail(g: CanvasRenderingContext2D, { ink, clock, scale }: Flight, inkTone: readonly number[]) {
    const s = scale();
    g.lineCap = 'round';
    for (let i = 1; i < ink.length; i++) {
        const age = (clock - ink[i].at) / 2600;
        if (Math.hypot(ink[i].x - ink[i - 1].x, ink[i].y - ink[i - 1].y) > 60) continue;
        g.strokeStyle = css(inkTone, 0.42 * Math.max(0,1 - age) ** 1.5);
        g.lineWidth = (22 * s + 3) * (1 - age * 0.6) * (0.75 + 0.25 * Math.sin(i * 1.7));
        g.beginPath();
        g.moveTo(ink[i - 1].x, ink[i - 1].y);
        g.lineTo(ink[i].x, ink[i].y);
        g.stroke();
        g.lineWidth *= .35;
        g.strokeStyle = css([1,.78,.33],.88*(1-age));
        g.stroke();
    }
}

/** La manette sous le pouce. */
export function paintStick(a: CanvasRenderingContext2D, stick: { x: number; y: number; dx: number; dy: number }, inkTone: readonly number[]) {
    a.strokeStyle = css(inkTone, .5);
    a.lineWidth = 2;
    a.beginPath();
    a.arc(stick.x, stick.y, 36, 0, Math.PI * 2);
    a.stroke();
    const k = Math.min(1, 34 / (Math.hypot(stick.dx, stick.dy) || 1));
    a.beginPath();
    a.arc(stick.x + k * stick.dx, stick.y + k * stick.dy, 9, 0, Math.PI * 2);
    a.fillStyle = '#ce502b';
    a.fill();
}

/** Entre les deux perles, un trait de laque et une étoile filante indiquent la courbe. */
function starlight(g: CanvasRenderingContext2D, pearls: SeenPearl[], clock: number, beat: number, night: number) {
    const first = pearls.find(p => p.star === 1), last = pearls.find(p => p.star === 2);
    if (!first || !last) return;
    const dx = last.x - first.x, dy = last.y - first.y;
    const bow = Math.sin(last.bob - first.bob) * .32;
    const age = clock - first.born;
    g.save();
    g.globalAlpha = smooth(age / 350) * smooth((STAR_MS - age) / 650);
    g.beginPath();
    g.moveTo(first.x, first.y);
    g.quadraticCurveTo(first.x + dx / 2 + dy * bow, first.y + dy / 2 - dx * bow, last.x, last.y);
    g.lineWidth = 3;
    g.strokeStyle = night > .5 ? '#70dfed70' : '#2b576469';
    g.stroke();
    g.setLineDash([6, 4]);
    g.lineDashOffset = -beat / 52;
    g.strokeStyle = '#fff6cb';
    g.lineWidth = 1.3;
    g.stroke();
    for (let i = 0; i < 4; i++) {
        const t = beat ? (age / 1450 + i / 4) % 1 : (i + .5) / 4;
        const bend = 2 * t * (1 - t) * bow;
        const x = first.x + t * dx + dy * bend, y = first.y + t * dy - dx * bend;
        wash(g, x, y, 13, 13, '#94efff', .4);
        sparkle(g, x, y, .7 * Math.sin(Math.PI * t));
    }
    g.restore();
}

/** Deux filets de jade épousent la trajectoire réelle, même en sortie de virage. */
export function paintTailwind(g: CanvasRenderingContext2D, { boost, angles, spineX, spineY }: Flight, beat: number) {
    if (boost < .04) return;
    g.save();
    g.lineCap = 'round';
    for (const side of [-1, 1]) {
        for (let ribbon = 0; ribbon < 2; ribbon++) {
            const start = HEAD_SEGMENTS + ribbon * 4;
            const end = Math.floor(SEGMENTS * (.69 - .2 * ribbon));
            const spark = start + Math.floor(((beat / 680 + ribbon * .5 + side * .15 + 1) % 1) * (end - start));
            g.globalAlpha = boost * (.85 - .32 * ribbon);
            g.beginPath();
            for (let i = start; i <= end; i++) {
                const t = (i - start) / (end - start);
                const r = side * (11 + (10 + 7 * ribbon) * Math.sin(Math.PI * t));
                const x = spineX[i] - Math.sin(angles[i]) * r, y = spineY[i] + Math.cos(angles[i]) * r;
                g.lineTo(x, y);
                if (i === spark) sparkle(g, x, y, .72, '#effff7');
            }
            g.lineWidth = 3.8;
            g.strokeStyle = '#198c756b';
            g.stroke();
            g.lineWidth = 1.35;
            g.strokeStyle = '#a4ffea';
            g.stroke();
        }
    }
    g.restore();
}
