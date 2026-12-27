import { glazes } from './thresholds';
import { strata } from './relief';
import { leaf, seeded, stalk, type Point } from '@/lib/ink/ink-brush';
import { GROUND, type Solid, type Boss } from './level';

/** Le décor de la forêt, la nuit : des plans de bambous peints une seule fois, le sol et le torii tracés à chaque image. */
export const NIGHT = { ink: '#0b1014', rim: '#c9d3cc', cream: '#f3ead2', vermillon: '#c73e1d', gold: '#e2b865' };

export type Plane = { tile: HTMLCanvasElement; w: number; h: number; depth: number };

function bamboos(seed: number, color: string, count: number, width: number, depth: number, blur = 0): Plane {
    const w = 1500, h = 1100, scale = 1.1;
    const tile = document.createElement('canvas');
    tile.width = w * scale;
    tile.height = h * scale;
    const p = tile.getContext('2d')!;
    p.scale(scale, scale);
    p.fillStyle = color;
    if (blur) {
        p.shadowColor = color;
        p.shadowBlur = blur;
    }
    const random = seeded(seed);
    for (let i = 0; i < count; i++) {
        const x = (i + 0.2 + random() * 0.6) * w / count;
        const thick = width * (0.65 + random() * 0.7);
        const grown = stalk(random, [x, h + 20], Array.from({ length: 11 }, () => 92 + random() * 34), thick, -90 + (random() - 0.5) * 5, (random() - 0.5) * 0.5, 0.3, 0.6);
        // La planche se répète : ce qui dépasse d'un bord revient de l'autre.
        for (const shift of [-w, 0, w]) {
            p.save();
            p.translate(shift, 0);
            for (const { dense, light } of grown.strokes) {
                p.globalAlpha = 1;
                p.fill(new Path2D(dense));
                p.globalAlpha = 0.7;
                p.fill(new Path2D(light));
            }
            p.globalAlpha = 1;
            for (const knot of grown.knots) p.fill(new Path2D(knot));
            const spray = seeded(seed + i * 31);
            for (const { at } of grown.joints.slice(3)) {
                if (spray() < 0.45) continue;
                const side = spray() < 0.5 ? 1 : -1;
                for (let k = 0; k < 4; k++) {
                    const base: Point = [at[0] + side * (8 + k * 9), at[1] + k * 5];
                    p.fill(new Path2D(leaf(spray, base, 90 - side * (28 + spray() * 48), 42 + spray() * 34, 7 + thick * 0.14, side * 0.12).shape));
                }
            }
            p.restore();
        }
    }
    return { tile, w, h, depth };
}

export function paintPlanes(): { back: Plane[]; front: Plane } {
    return {
        back: [
            bamboos(11, '#4f666c', 11, 13, 0.18, 6),
            bamboos(23, '#30444b', 8, 19, 0.38, 3),
            bamboos(37, '#1a2930', 5, 26, 0.62),
        ],
        front: bamboos(53, '#070b0e', 2, 40, 1.35, 10),
    };
}

type Tones = readonly [string, string, string];
/** Une heure de la nuit par chapitre : bleu froid pour le tigre, braises des lanternes pour Sumi. */
export const SKIES: Record<Boss, Tones> = {
    tiger: ['#17222b', '#41565c', '#7d908c'], sumi: ['#1d1f33', '#5a4c5e', '#a8836c'],
    dragon: ['#0e1526', '#2c4560', '#8ba6b2'], batman: ['#130f1d', '#432d3f', '#96604c'],
};

/** Ciel, lune et brumes, dans le repère de l'écran. */
export function paintSky(c: CanvasRenderingContext2D, w: number, h: number, moon: { x: number; y: number; r: number }, tones: Tones = SKIES.tiger) {
    const sky = c.createLinearGradient(0, 0, 0, h);
    tones.forEach((tone, i) => sky.addColorStop([0, 0.55, 1][i], tone));
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    const { x, y, r } = moon;
    const glow = c.createRadialGradient(x, y, r * 0.8, x, y, r * 4.5);
    glow.addColorStop(0, 'rgba(226,232,214,.34)');
    glow.addColorStop(0.35, 'rgba(210,224,212,.13)');
    glow.addColorStop(0.7, 'rgba(210,224,212,.03)');
    glow.addColorStop(1, 'rgba(210,224,212,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
    c.fillStyle = NIGHT.cream;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(150,140,118,.2)';
    for (const [dx, dy, s] of [[-0.3, -0.2, 0.3], [0.25, 0.15, 0.36], [-0.1, 0.5, 0.2]]) {
        c.beginPath();
        c.ellipse(x + dx * r, y + dy * r, s * r, s * r * 0.7, 0.4, 0, Math.PI * 2);
        c.fill();
    }
}

type GroundArt = { mass: Path2D; edge: Path2D; grass: Path2D };

/** Un bloc de terre : dessus légèrement bosselé (le pied reste sur la ligne), flancs rongés, touffes d'herbe. */
function groundArt(s: Solid, seed: number): GroundArt {
    const random = seeded(seed);
    const mass = new Path2D(), edge = new Path2D(), grass = new Path2D();
    const rock = s.h < 200;
    mass.moveTo(s.x, s.y + 6);
    edge.moveTo(s.x, s.y + 6);
    for (let x = s.x + 24; x < s.x + s.w - 10; x += 24 + random() * 22) {
        const y = s.y + (random() - 0.35) * 5;
        mass.lineTo(x, y);
        if (random() < 0.82) edge.lineTo(x, y);
        else edge.moveTo(x, y);
    }
    mass.lineTo(s.x + s.w, s.y + 6);
    for (let y = s.y + 40; y < s.y + s.h; y += 40 + random() * 30) mass.lineTo(s.x + s.w - random() * 16, y);
    mass.lineTo(s.x + s.w, s.y + s.h);
    mass.lineTo(s.x, s.y + s.h);
    for (let y = s.y + s.h - 40; y > s.y + 30; y -= 40 + random() * 30) mass.lineTo(s.x + random() * 16, y);
    mass.closePath();
    if (!rock) for (let x = s.x + 30; x < s.x + s.w - 20; x += 26 + random() * 80) {
        for (let k = 0; k < 3; k++) grass.addPath(new Path2D(leaf(random, [x + k * 4, s.y + 5], -90 + (random() - 0.5) * 70, 13 + random() * 17, 4, 0.15).shape));
    }
    return { mass, edge, grass };
}

/** Une passerelle : trois chaumes couchés, liés aux bouts. */
export function raft(c: CanvasRenderingContext2D, s: Solid, route: number) {
    const light = glazes[route];
    const wood = ['#68836a','#ad5340','#556982','#775444','#8d4151','#32666a','#54426d'][route];
    c.lineCap = 'round';
    for (const [dy, inset, tone] of [[13, 10, '#292233'], [5, 0, wood]] as const) {
        c.strokeStyle = NIGHT.ink;
        c.lineWidth = 13;
        c.beginPath();
        c.moveTo(s.x + inset, s.y + dy + 1);
        c.lineTo(s.x + s.w - inset, s.y + dy + 1);
        c.stroke();
        c.strokeStyle = tone;
        c.lineWidth = 9;
        c.stroke();
    }
    c.fillStyle = light;
    c.fillRect(s.x+3,s.y+1,s.w-6,2);
    c.fillStyle = '#ffffff52';
    for (let i=0;i<6;i++) c.fillRect(s.x+s.w*(.06+i*.14),s.y+5+i%3,s.w*.09,1);
    c.fillStyle = light;
    for (let i=-2;i<=2;i++) {
        c.save();
        c.translate(s.x+s.w/2+i*9,s.y+14);
        c.rotate(Math.PI/4);
        c.fillRect(-1.6,-1.6,3.2,3.2);
        c.restore();
    }
    c.fillStyle = NIGHT.ink;
    for (const at of [0.12, 0.36, 0.62, 0.88]) c.fillRect(s.x + s.w * at, s.y - 1, at > 0.2 && at < 0.8 ? 2 : 6, 13);
    for (const at of [.12,.88]) {
        c.save();
        c.translate(s.x+s.w*at,s.y);
        c.rotate(at < .5 ? -.12 : .12);
        for (let i=0;i<3;i++) {
            c.fillStyle = i === 1 ? '#c99d59' : '#826239';
            c.fillRect(i*3-4,-2,2.7,21);
        }
        c.restore();
    }
    c.strokeStyle = 'rgba(243,234,210,.55)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(s.x + 4, s.y + 1.5);
    c.lineTo(s.x + s.w - 6, s.y + 1.5);
    c.stroke();
}

/** Le grand bambou à grimper : plus clair que la forêt, pour qu'on voie qu'il compte. */
export function drawPole(c: CanvasRenderingContext2D, x: number, top: number) {
    const crown = top - 34;
    c.fillStyle = NIGHT.ink;
    c.fillRect(x - 10, crown, 20, GROUND + 6 - crown);
    const skin = c.createLinearGradient(x - 8, 0, x + 8, 0);
    skin.addColorStop(0, '#93a87c');
    skin.addColorStop(1, '#4d6350');
    c.fillStyle = skin;
    c.fillRect(x - 8, crown + 2, 16, GROUND + 6 - crown);
    c.fillStyle = NIGHT.ink;
    for (let y = GROUND - 42; y > crown; y -= 58) c.fillRect(x - 11, y, 22, 4);
    const random = seeded(64);
    for (let i = 0; i < 7; i++) {
        const side = i % 2 ? 1 : -1;
        c.fillStyle = i % 3 ? '#5d7458' : '#8aa074';
        c.fill(new Path2D(leaf(random, [x + side * 6, crown + 6 + i * 4], 90 - side * (50 + random() * 60), 40 + random() * 22, 11, side * 0.14).shape));
    }
}

export function groundPainter(solids: Solid[], route: number) {
    const lands = solids.filter(s => !s.oneWay).map((s, i) => ({ s, relief: strata(s, route), art: groundArt(s, 90 + i) }));
    const rafts = solids.filter(s => s.oneWay);
    return (c: CanvasRenderingContext2D, left: number, right: number) => {
        const seen = (s: Solid) => s.x < right && s.x + s.w > left;
        for (const { s, art, relief } of lands) {
            if (!seen(s)) continue;
            c.fillStyle = NIGHT.ink;
            c.fill(art.grass);
            c.fill(art.mass);
            relief(c);
            c.strokeStyle = 'rgba(201,211,204,.5)';
            c.lineWidth = 2;
            c.stroke(art.edge);
        }
        for (const s of rafts) if (seen(s)) raft(c, s, route);
    };
}

/** La tanière du boss : un amas de rochers, plus sombre que la forêt. */
export function paintLair(c: CanvasRenderingContext2D, x: number) {
    c.fillStyle = '#121c22';
    c.fill(new Path2D(`M${x - 150} ${GROUND + 6}q14-70 52-84q10-62 66-74q48-30 92 8q58 10 64 70q34 22 40 80z`));
    c.save();
    c.translate(x,GROUND);
    c.fillStyle = '#30414a';
    c.fill(new Path2D('M-140 -21 L-99 -77 L-75 -121 L-33 -146 L-69 -94 L-88 -84Z M-62 -106 L-23 -153 L12 -161 L53 -137 L5 -140Z M31 -125 L79 -126 L114 -80 L76 -99Z'));
    c.fillStyle = '#496453';
    c.fill(new Path2D('M-93 -90 Q-69 -146 -30 -151 L-53 -131 L-47 -115 L-63 -122Z M-20 -151 Q18 -182 71 -129 L44 -138 L38 -126 L12 -151Z'));
    c.strokeStyle = '#c48753';
    c.lineWidth = 2;
    for (let i=0;i<3;i++) {
        c.beginPath();
        c.moveTo(81+i*10,-74);
        c.quadraticCurveTo(75+i*10,-48,51+i*10,-30);
        c.stroke();
    }
    c.restore();
    c.fillStyle = '#060a0d';
    c.fill(new Path2D(`M${x - 104} ${GROUND + 6}q-4-92 58-104q74-8 78 104z`));
    c.strokeStyle = 'rgba(201,211,204,.28)';
    c.lineWidth = 2;
    c.stroke(new Path2D(`M${x - 148} ${GROUND - 4}q14-62 50-74q10-62 66-74q48-30 92 8`));
}

/** Le torii ; `seal` va de 1 (noué d'encre) à 0 (ouvert). */
export function paintGate(c: CanvasRenderingContext2D, x: number, seal: number, time: number, label: string) {
    const top = GROUND - 232;
    c.save();
    c.translate(x, 0);
    const beam = (half: number, y: number, thick: number, lift: number) => {
        c.beginPath();
        c.moveTo(-half, y - lift);
        c.quadraticCurveTo(0, y + lift, half, y - lift);
        c.lineTo(half - 5, y + thick - lift);
        c.quadraticCurveTo(0, y + thick + lift, -half + 5, y + thick - lift);
        c.closePath();
        c.fill();
    };
    c.fillStyle = '#8f2a14';
    for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(side * 62 - 8, top + 20);
        c.lineTo(side * 62 + 8, top + 20);
        c.lineTo(side * 72 + 10, GROUND + 4);
        c.lineTo(side * 72 - 10, GROUND + 4);
        c.fill();
    }
    c.fillStyle = NIGHT.vermillon;
    for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(side * 62 - 8, top + 20);
        c.lineTo(side * 62 + 2, top + 20);
        c.lineTo(side * 72 + 3, GROUND + 4);
        c.lineTo(side * 72 - 10, GROUND + 4);
        c.fill();
    }
    beam(94, top + 46, 13, 0);
    beam(118, top + 8, 15, 7);
    c.fillStyle = NIGHT.ink;
    beam(126, top - 6, 13, 8);
    c.fillStyle = '#c79751';
    beam(116, top + 6, 2, 7);
    for (const side of [-1,1]) {
        c.fillStyle = '#1c1c25';
        c.fillRect(side*72-13,GROUND-28,26,34);
        c.fillStyle = '#e2af62';
        c.fillRect(side*72-13,GROUND-28,26,3);
        c.fillRect(side*63-9,top+62,18,3);
    }
    c.strokeStyle = '#d9ac69';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-63,top+65);
    c.quadraticCurveTo(0,top+104,63,top+65);
    c.stroke();
    for (let i=-2;i<=2;i++) {
        c.save();
        c.translate(24*i,top+84-i*i*2.7);
        c.rotate(Math.sin(time*1.6+i)*.13);
        c.fillStyle = '#f6e5bb';
        c.fill(new Path2D('M-4 0 H4 V8 L0 10 L5 17 L-2 23 L-5 15 L-1 10 L-4 8Z'));
        c.restore();
    }
    if (seal > 0) {
        // L'encre noue les piliers ; elle respire tant que des taches vivent.
        c.globalAlpha = seal;
        c.strokeStyle = NIGHT.ink;
        c.lineCap = 'round';
        const random = seeded(7);
        for (let i = 0; i < 9; i++) {
            const y = GROUND - 14 - i * 17, sway = Math.sin(time * 1.6 + i) * 5;
            c.lineWidth = (8 + random() * 11) * seal;
            c.beginPath();
            c.moveTo(-68, y - random() * 26);
            c.bezierCurveTo(-26, y + (random() - 0.5) * 90 + sway, 24, y + (random() - 0.5) * 90 - sway, 68, y - random() * 26);
            c.stroke();
        }
        c.fillStyle = NIGHT.cream;
        c.fillRect(-17, GROUND - 128, 34, 62);
        c.fillStyle = NIGHT.vermillon;
        c.font = '700 26px "Hiragino Mincho ProN", "Yu Mincho", serif';
        c.textAlign = 'center';
        c.fillText(label, 0, GROUND - 88);
    }
    c.restore();
}
