import { css } from './landscape';
import { GOLDEN_MS, pearlY, smooth, type Pearl } from './simulation';

type Point = { x: number; y: number };
export type Drop = { x: number; y: number; vx: number; vy: number; r: number; life: number; age: number; stain: boolean };
export type Cloud = { x: number; y: number; w: number; h: number; drift: number; seed: number };

export function paintPearls(
    g: CanvasRenderingContext2D, pearls: Pearl[], clock: number, night: number, inkTone: readonly number[],
) {
    // Perles.
    for (const pearl of pearls) {
        const y = pearlY(pearl, clock);
        const appear = smooth((clock - pearl.born) / 500);
        const fading = pearl.gold ? 1 - smooth((clock - pearl.born - GOLDEN_MS + 1600) / 1600) : 1;
        const r = (pearl.gold ? 12 : 10) * appear;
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
        body.addColorStop(1, pearl.gold ? '#a8641a' : '#c4b28c');
        g.globalAlpha = fading;
        g.fillStyle = body;
        g.beginPath();
        g.arc(pearl.x, y, r, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = css(inkTone, 0.5);
        g.lineWidth = 1;
        g.stroke();
        if (pearl.gold) {
            // Rayons au pinceau qui tournent lentement.
            g.strokeStyle = 'rgba(214,150,40,.8)';
            g.lineWidth = 1.6;
            for (let k = 0; k < 6; k++) {
                const t = clock / 900 + k * Math.PI / 3;
                g.beginPath();
                g.moveTo(pearl.x + Math.cos(t) * r * 1.5, y + Math.sin(t) * r * 1.5);
                g.lineTo(pearl.x + Math.cos(t) * r * 2.3, y + Math.sin(t) * r * 2.3);
                g.stroke();
            }
        }
        g.globalAlpha = 1;
    }
}

export function paintParticles(
    a: CanvasRenderingContext2D, drops: Drop[], flies: (Point & { phase: number })[],
    clock: number, night: number, inkTone: readonly number[],
) {
    // Gouttelettes d'encre.
    for (const d of drops) {
        const life = d.stain ? 7 : d.life;
        const t = d.age / life;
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
