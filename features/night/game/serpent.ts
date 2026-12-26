import { type Dragon, resting } from './dragon';
import { GROUND, type Wind } from './level';
import { NIGHT } from './scenery';

/** Le dragon du ciel, descendu dans l'arène : sa bande dessinée est posée en tranches sur le chemin que sa tête vient de parcourir. */
const SCALE = 0.6, SLICE = 8, GAP = 5;
/** Milieu de la tête et axe du corps dans la bande. */
const HEAD = 46, AXIS = 78;

type Point = { x: number; y: number };

export function serpentPainter() {
    let trail: Point[] = [];
    let twist = 1;

    /** Le corps suit la tête, à distance constante ; un saut (nouvelle partie) le range derrière elle. */
    function follow(d: Dragon, reach: number) {
        const head = trail[0];
        if (!head || Math.hypot(d.x - head.x, d.y - head.y) > 260) {
            trail = Array.from({ length: Math.ceil(reach / GAP) + 2 }, (_, i) => ({ x: d.x + i * GAP * 0.3, y: d.y - i * GAP * 0.95 }));
            return;
        }
        trail[0] = { x: d.x, y: d.y };
        for (let i = 1; i < trail.length; i++) {
            const a = trail[i - 1], b = trail[i];
            const dx = b.x - a.x, dy = b.y - a.y, far = Math.hypot(dx, dy) || 1;
            trail[i] = { x: a.x + dx / far * GAP, y: Math.min(GROUND - 16, a.y + dy / far * GAP) };
        }
    }

    return function drawSerpent(c: CanvasRenderingContext2D, strips: { ink: HTMLCanvasElement; pale: HTMLCanvasElement; pad: number }, d: Dragon, angry: boolean, clock: number, still: boolean) {
        for (const drop of d.drops) drawDrop(c, drop, d);
        if (d.mood === 'asleep') { trail = []; return; }
        const { pad } = strips;
        const strip = d.mood === 'beaten' ? strips.pale : strips.ink;
        const width = strip.width - pad * 2;
        follow(d, width * SCALE);
        const lead = trail[Math.min(14, trail.length - 1)];
        // Il se retourne en vrillant, jamais d'un coup.
        const goal = lead.x < d.x ? -1 : 1;
        twist += Math.max(-0.14, Math.min(0.14, goal - twist));
        const flip = (twist < 0 ? -1 : 1) * Math.max(0.5, Math.abs(twist));
        c.save();
        c.globalAlpha = d.flash > 0 ? 0.5 : 1;
        const base = c.getTransform();
        // De la queue vers la tête, pour que la tête reste devant.
        for (let sx = Math.floor(width / SLICE) * SLICE; sx >= -pad; sx -= SLICE) {
            const along = Math.max(0, (sx - HEAD) * SCALE);
            const at = Math.min(trail.length - 2, along / GAP), i = Math.floor(at), k = at - i;
            const a = trail[i], b = trail[i + 1];
            const back = trail[Math.min(trail.length - 1, i + 5)], front = trail[Math.max(0, i - 3)];
            const angle = Math.atan2(back.y - front.y, back.x - front.x);
            const wave = still ? 0 : Math.sin(along * 0.026 - clock * 5) * 9 * Math.min(1, along / 130);
            c.setTransform(base);
            c.translate(a.x + (b.x - a.x) * k - Math.sin(angle) * wave, a.y + (b.y - a.y) * k + Math.cos(angle) * wave);
            c.rotate(angle);
            c.scale(SCALE, SCALE * flip);
            // Devant le milieu de la tête, la bande dépasse le bout du chemin.
            c.drawImage(strip, sx + pad, 0, SLICE + 2, strip.height, Math.min(0, sx - HEAD), -AXIS - pad, SLICE + 2.5, strip.height);
        }
        c.setTransform(base);
        c.globalAlpha = 1;
        c.restore();
        drawEye(c, d, angry, trail[4], flip);
        if (d.mood === 'aim' || d.mood === 'loom' || d.mood === 'gather') drawOmen(c, d.x, d.y - 62, angry);
        if (d.mood === 'loom') drawTarget(c, d.x);
        if (resting(d)) drawBreath(c, d, clock);
    };
}

function drawEye(c: CanvasRenderingContext2D, d: Dragon, angry: boolean, back: Point, flip: number) {
    const angle = Math.atan2(back.y - d.y, back.x - d.x);
    c.save();
    c.translate(d.x, d.y);
    c.rotate(angle);
    c.scale(1, Math.sign(flip));
    c.fillStyle = d.mood === 'beaten' ? NIGHT.ink : angry ? NIGHT.vermillon : NIGHT.gold;
    c.beginPath();
    c.ellipse(-4, -8, 5, resting(d) ? 1.4 : 3, 0.3, 0, Math.PI * 2);
    c.fill();
    c.restore();
}

function drawOmen(c: CanvasRenderingContext2D, x: number, y: number, angry: boolean) {
    c.strokeStyle = angry ? NIGHT.vermillon : NIGHT.gold;
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    for (const lean of [-0.6, 0, 0.6]) {
        c.moveTo(x + Math.sin(lean) * 8, y - Math.cos(lean) * 8);
        c.lineTo(x + Math.sin(lean) * 23, y - Math.cos(lean) * 23);
    }
    c.stroke();
}

/** L'ombre au sol dit où tombera le plongeon. */
function drawTarget(c: CanvasRenderingContext2D, x: number) {
    c.fillStyle = 'rgba(199,62,29,.4)';
    c.beginPath();
    c.ellipse(x, GROUND + 2, 56, 8, 0, 0, Math.PI * 2);
    c.fill();
}

function drawBreath(c: CanvasRenderingContext2D, d: Dragon, clock: number) {
    c.fillStyle = NIGHT.rim;
    for (let i = 0; i < 3; i++) {
        const k = (clock * 0.9 + i / 3) % 1;
        c.globalAlpha = (1 - k) * 0.4;
        c.beginPath();
        c.arc(d.x + d.facing * (40 + k * 46), d.y - k * 26, 5 + k * 12, 0, Math.PI * 2);
        c.fill();
    }
    c.globalAlpha = 1;
}

function drawDrop(c: CanvasRenderingContext2D, drop: { x: number; y: number; wait: number }, d: Dragon) {
    const near = drop.wait > 0 ? 1 - drop.wait / 0.7 : 1;
    c.strokeStyle = NIGHT.vermillon;
    c.lineWidth = 2.5;
    c.globalAlpha = 0.35 + near * 0.6;
    c.beginPath();
    c.ellipse(drop.x, GROUND + 2, 34 - near * 14, 7 - near * 2, 0, 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = 1;
    if (drop.wait > 0) {
        // Un fil d'encre relie le dragon à la goutte qui se forme.
        c.fillStyle = NIGHT.ink;
        c.beginPath();
        c.arc(d.x + (drop.x - d.x) * near, d.y + (drop.y - d.y) * near, 5 + near * 6, 0, Math.PI * 2);
        c.fill();
        return;
    }
    const drip = new Path2D(`M${drop.x} ${drop.y - 34}C${drop.x + 4} ${drop.y - 12} ${drop.x + 14} ${drop.y - 4} ${drop.x + 13} ${drop.y + 8}A13 13 0 0 1 ${drop.x - 13} ${drop.y + 8}C${drop.x - 14} ${drop.y - 4} ${drop.x - 4} ${drop.y - 12} ${drop.x} ${drop.y - 34}Z`);
    c.fillStyle = NIGHT.ink;
    c.strokeStyle = NIGHT.rim;
    c.lineWidth = 2;
    c.fill(drip);
    c.stroke(drip);
}

/** Les rafales : de longs traits qui filent dans le sens du vent, pâles quand il retombe. */
export function drawWind(c: CanvasRenderingContext2D, wind: Wind, blowing: boolean, clock: number, still: boolean) {
    c.strokeStyle = NIGHT.rim;
    c.lineCap = 'round';
    c.lineWidth = 2;
    c.globalAlpha = blowing ? 0.5 : 0.1;
    const way = Math.sign(wind.force);
    for (let i = 0; i < 9; i++) {
        const y = 250 + ((i * 137) % 330), long = 50 + (i * 53) % 60;
        const run = still ? i * 0.11 : (clock * (0.5 + (i % 3) * 0.12) + i * 0.37) % 1;
        const x = way > 0 ? wind.x + run * (wind.w - long) : wind.x + wind.w - run * (wind.w - long);
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + way * long / 2, y - 7, x + way * long, y);
        c.stroke();
    }
    c.globalAlpha = 1;
}

/** L'autel du sommet : deux marches, une perle qui attend son dragon. */
export function paintAltar(c: CanvasRenderingContext2D, x: number, clock: number, still: boolean) {
    c.fillStyle = '#141c26';
    c.strokeStyle = 'rgba(201,211,204,.35)';
    c.lineWidth = 2;
    for (const [half, y, h] of [[96, 24, 30], [66, 50, 28], [26, 118, 70]]) {
        c.fillRect(x - half, GROUND - y, half * 2, h);
        c.strokeRect(x - half, GROUND - y, half * 2, h);
        c.save();
        c.fillStyle = '#465775';
        c.fillRect(x-half+1,GROUND-y+2,half*2-2,5);
        c.fillStyle = '#cca973';
        c.fillRect(x-half+3,GROUND-y+10,half*2-6,1.5);
        c.restore();
    }
    c.save();
    c.translate(x,GROUND-145);
    c.strokeStyle = '#ccb17d';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0,0,45,-Math.PI*.2,Math.PI*1.2);
    c.stroke();
    c.rotate(still ? 0 : clock*.26);
    for (let i=0;i<9;i++) {
        c.rotate(Math.PI*2/9);
        c.fillStyle = '#afe7fc';
        c.fillRect(-2,-38,4,7);
    }
    c.restore();
    const y = GROUND - 142 + (still ? 0 : Math.sin(clock * 1.6) * 4);
    const glow = c.createRadialGradient(x, y, 6, x, y, 80);
    glow.addColorStop(0, 'rgba(255,240,200,.55)');
    glow.addColorStop(1, 'rgba(255,240,200,0)');
    c.fillStyle = glow;
    c.fillRect(x - 80, y - 80, 160, 160);
    c.fillStyle = '#fff8e6';
    c.beginPath();
    c.arc(x, y, 17, 0, Math.PI * 2);
    c.fill();
}
