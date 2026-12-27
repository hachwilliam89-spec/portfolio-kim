import { nacre } from './gilding';
import { dryArc, seeded } from '@/lib/ink/ink-brush';
import { MOON, SUN } from '@/lib/ink/ink-sky';
import { smooth } from './simulation';
import type { Flight } from './flight';

/** Durée de la spirale : le dragon s'enroule autour de l'astre, puis s'y dissout. */
export const FINALE_MS = 3480;

/** L'astre de la victoire et l'anneau d'or que le dragon trace autour. */
export function paintFinale(g: CanvasRenderingContext2D, { orbit, eaten }: Flight, victory: ReturnType<typeof victoryArt>, age: number, night: number) {
    g.save();
    g.translate(orbit.x, orbit.y);
    g.globalAlpha = smooth(age / 470);
    const glow = g.createRadialGradient(0, 0, 16, 0, 0, 186);
    glow.addColorStop(0, '#ffdc87cc');
    glow.addColorStop(1, '#ffc24a00');
    g.fillStyle = glow;
    g.fillRect(-186, -186, 372, 372);
    const extent = 72 + 24 * smooth(age / 900);
    g.drawImage(victory.sky, -extent, -extent, extent * 2, extent * 2);
    // Le premier trait part de la tête. Une ouverture de papier demeure à la fin.
    g.rotate(orbit.angle);
    g.scale(1, orbit.side);
    g.save();
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 90, 0, Math.min(2 * Math.PI, age * .00248));
    g.clip();
    g.drawImage(victory.ring, -96, -96, 192, 192);
    g.restore();
    // À la dissolution, les derniers grains d’or s’éloignent puis s’éteignent sans revenir.
    const release = smooth((age - 2320) / 1150);
    // Les douze perles gagnées reprennent leur place autour de la lune avant de s'y fondre.
    for (let i=0;i<eaten;i++) {
        const open = smooth((age-290-i*94)/410);
        const angle = i*2*Math.PI/eaten+age*.00039;
        const radius = (169-48*open)*(1-release);
        g.globalAlpha = open*(1-release);
        const x = radius*Math.cos(angle), y = radius*Math.sin(angle);
        g.fillStyle = '#ffe3a3';
        g.beginPath();
        g.arc(x,y,5.6,0,2*Math.PI);
        g.fill();
        nacre(g,x,y,5.6,false,angle);
    }
    g.fillStyle = night > .5 ? '#ffda8e' : '#ae602d';
    for (let k = 0; k < 26; k++) {
        const angle = k * 2.4 + age * .00058 + .28 * release;
        const r = 63 + (k * 17) % 70 + release * (30 + (k * 11) % 90);
        g.globalAlpha = (1 - release) * smooth(age / 650) * (.65 + .3 * Math.sin(k + age / 220));
        g.beginPath();
        g.ellipse(r * Math.cos(angle), r * Math.sin(angle), .65 + k % 2, 1 + k % 4, angle, 0, 2 * Math.PI);
        g.fill();
    }
    g.restore();
}

/** Le même papier et les mêmes réserves que dans le ciel du portfolio.
 * On peint une fois les deux calques : l’astre reste fixe, le pinceau suit le sens de la spirale. */
export function victoryArt(moon: boolean) {
    const layer = () => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 384;
        const ctx = canvas.getContext('2d')!;
        ctx.translate(192, 192);
        ctx.scale(2, 2);
        return ctx;
    };
    const sky = layer();
    sky.scale(.61, .61);
    sky.translate(-1180, -230);
    const fill = (path: string, color: string) => {
        sky.fillStyle = color;
        sky.fill(new Path2D(path));
    };
    const disc = sky.createLinearGradient(1150, 156, 1200, 306);
    disc.addColorStop(0, moon ? '#655245' : '#f78b59');
    disc.addColorStop(1, moon ? '#352b2e' : '#aa2c16');
    sky.fillStyle = disc;
    sky.fill(new Path2D(SUN.disc));
    fill(SUN.pools, moon ? '#ffebbd22' : '#8a241055');
    fill(SUN.grains, '#8a241033');
    SUN.grain.forEach((group, i) => fill(group, ['#fff8df75', '#fff8df54', '#fff8df31'][i]));
    if (moon) fill(MOON, '#fff1cb');

    const ring = layer();
    const strokes = dryArc(seeded(20261221), [0, 0], 0, 352,
        t => 61 + 1.6 * Math.sin(t * 11), t => 9 * (1 - .85 * t), {
            bristle: 1.25, dryness: t => .06 + .66 * t * t, streaks: 3, steps: 100,
        });
    for (const [i, stroke] of strokes.entries()) {
        ring.fillStyle = i % 2 ? '#f5bc62be' : '#bd7734ce';
        ring.fill(new Path2D(stroke.d));
    }
    return { sky: sky.canvas, ring: ring.canvas };
}
