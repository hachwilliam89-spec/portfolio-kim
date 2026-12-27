import { offerings } from './offerings';
import { paintFlock, paintLamps, paintWater, paintWeather, paintWinds } from './ambiance';
import type { Wind } from './hazards';
import { choosePeaks, layLakes, MARGIN, paintClouds, paintPeaks, paintSea, type Painted, type Paintings } from './landscape';
import { PAGODA_WINDOWS, PEAKS } from './peaks-atlas';
import type { Lens } from './perspective';
import { WORLD_H, WORLD_W, type Mountain, type Random } from './simulation';
import { SKIES, type SkyName } from './skies';

type Pen = CanvasRenderingContext2D;
/** Les nuages passent plus près de l'œil que le dragon : ils glissent plus vite. */
const VEIL_DEPTH = 1.25;
/** Le sol de biais se pose par bandes de quelques pixels : assez fines pour que l'œil n'y voie qu'une pente continue. */
const BAND = 5;
/** Les cimes se dressent au-dessus du plan du vol : leur dessin remonte un peu sur le disque des chocs. */
const LIFT = .16;

/**
 * Le pays survolé. La mer de nuages est peinte une fois de jour et une fois de nuit, puis couchée en perspective ;
 * les montagnes restent dressées face à l'œil. `beat` est l'horloge du décor, arrêtée à zéro en mouvement réduit.
 */
export function createCountry(name: SkyName, peaks: Mountain[], paintings: Paintings | null, scale: number, random: Random) {
    const sky = SKIES[name];
    const lakes = layLakes(peaks, random);
    const painted = choosePeaks(peaks, sky, random);
    const [day, night] = [sky.day, sky.night].map(light => ({
        sea: paintSea(light, lakes, paintings, scale), peaks: paintPeaks(sky, light, paintings), veils: paintClouds(paintings, light),
    }));
    const clouds = Array.from({ length: 6 }, () => ({
        x: random() * WORLD_W, y: random() * WORLD_H, w: 420 + random() * 360, drift: 7 + random() * 12, kind: random() < .75 ? 0 : 1,
    }));
    const light = (dark: number) => dark > .5 ? sky.night : sky.day;
    /** Le jour dessous, la nuit par-dessus : à midi et à minuit, une seule des deux se dessine. */
    const layers = (dark: number) => [[day, dark < 1 ? 1 : 0] as const, [night, dark] as const].filter(([, share]) => share > 0);

    function paintGround(g: Pen, lens: Lens, dark: number) {
        const { width, height } = g.canvas;
        const ratio = width / lens.w;
        g.fillStyle = light(dark).mist;
        g.fillRect(0, 0, width, height);
        for (const [{ sea }, share] of layers(dark)) {
            g.globalAlpha = share;
            for (let row = 0; row < height; row += BAND) {
                const from = lens.find(0, row / ratio), to = lens.find(lens.w, (row + BAND) / ratio);
                g.drawImage(sea, (from.x + MARGIN) * scale, (from.y + MARGIN) * scale, (to.x - from.x) * scale, (to.y - from.y) * scale, 0, row, width, BAND);
            }
        }
        g.globalAlpha = 1;
    }

    /** Où se dresse une montagne dans la vue, ou null si elle est hors champ. */
    function stand({ m, name: art, k }: Painted, lens: Lens) {
        const { x, y, depth } = lens.see(m.cx, m.cy);
        const [, , w, h, cx, cy] = PEAKS[art];
        const size = k * depth, top = y - LIFT * m.cr * depth;
        if (x + w * size < 0 || x - w * size > lens.w || top + h * size < 0 || top - h * size > lens.h) return null;
        return { x, y: top, size, depth, w, h, cx, cy };
    }

    function paintPeak(c: Pen, item: Painted, lens: Lens, dark: number) {
        const at = stand(item, lens);
        if (!at) return;
        const { x, y, size, w, h, cx, cy } = at;
        const r = item.m.cr * at.depth;
        const strength = c.globalAlpha;
        for (const [{ peaks: { arts, shade, veil, curl } }, share] of layers(dark)) {
            c.globalAlpha = strength * share;
            c.drawImage(shade, x - r * 1.5, y + r * .35, r * 3.4, r * 1.1);
            c.save();
            c.translate(x, y);
            c.scale(item.flip * size, size);
            c.drawImage(arts.get(item.name)!, -cx, -cy, w, h);
            c.restore();
            c.drawImage(veil, x - r * 2.1, y + r * .62, r * 4.2, r);
            c.drawImage(curl, x - r * (1.3 + item.flip * .4), y + r * .8, r * 2.6, r * .5);
        }
        c.globalAlpha = strength;
    }

    /** L'air épaissit avec la distance : le haut de l'écran pâlit vers la couleur de la brume. */
    const haze = (y: number, lens: Lens) => .62 * Math.max(0, 1 - y / (lens.h * .42)) ** 1.4;

    return {
        light,
        /** Le sol et tout ce qui y vit, du plus loin au plus près. Le contexte est déjà à l'échelle de la vue. */
        paint(g: Pen, lens: Lens, winds: readonly Wind[], clock: number, beat: number, dark: number, strength: number) {
            g.save();
            g.setTransform(1, 0, 0, 1, 0, 0);
            paintGround(g, lens, dark);
            g.restore();
            paintWater(g, lens, lakes, beat, dark, paintings?.sheet);
            offerings(g,lens,lakes,name,beat,dark);
            g.globalAlpha = strength;
            for (const item of painted) {
                paintPeak(g, item, lens, dark);
                const at = item.name === 'pagoda' && stand(item, lens);
                if (at) paintLamps(g, PAGODA_WINDOWS.map(([x, y]) => ({ x: at.x + (x - at.cx) * at.size, y: at.y + (y - at.cy) * at.size })), beat, dark);
            }
            g.globalAlpha = 1;
            const mist = light(dark).mist;
            const air = g.createLinearGradient(0, 0, 0, lens.h * .42);
            for (let i = 0; i <= 4; i++) {
                const alpha = Math.round(haze(i / 4 * lens.h * .42, lens) * 255);
                air.addColorStop(i / 4, mist + alpha.toString(16).padStart(2, '0'));
            }
            g.fillStyle = air;
            g.fillRect(0, 0, lens.w, lens.h * .42);
            paintWinds(g, lens, winds, clock, dark, beat);
            if (beat) paintFlock(g, lens, beat, WORLD_W, WORLD_H, dark);
        },
        /** Les cimes plus proches que le dragon repassent devant lui : il vole derrière elles, pas dessus. */
        paintFront(a: Pen, lens: Lens, xs: Float32Array, ys: Float32Array, dark: number) {
            for (const item of painted) {
                const { m, name: art, k } = item;
                const [, , w, h, cx, cy] = PEAKS[art];
                let behind = false, before = false;
                for (let i = 0; i < xs.length; i += 4) {
                    const dx = Math.abs(xs[i] - m.cx), dy = ys[i] - m.cy;
                    if (dx > Math.max(cx, w - cx) * k + 20 || dy < -cy * k * 1.4 || dy > (h - cy) * k) continue;
                    if (dy < 0) behind = true;
                    else before = true;
                }
                if (!behind || before) continue;
                a.save();
                a.globalAlpha *= 1 - haze(lens.see(m.cx, m.cy).y, lens);
                paintPeak(a, item, lens, dark);
                a.restore();
            }
        },
        /** Les nuages puis la pluie ou les pétales. `ratio` : pixels par unité du monde, `dpr` : pixels par point d'écran. */
        paintAir(a: Pen, cam: { x: number; y: number }, ratio: number, dpr: number, beat: number, dark: number) {
            a.setTransform(ratio, 0, 0, ratio, -cam.x * ratio * VEIL_DEPTH, -cam.y * ratio * VEIL_DEPTH);
            a.globalAlpha = .34;
            const { veils } = dark > .5 ? night : day;
            if (veils.length) for (const { x, y, w, drift, kind } of clouds) {
                const art = veils[kind];
                a.drawImage(art, (x + beat / 1000 * drift) % (WORLD_W * VEIL_DEPTH + w) - w, y, w, w * art.height / art.width);
            }
            a.globalAlpha = 1;
            a.setTransform(dpr, 0, 0, dpr, 0, 0);
            const zoom = ratio / dpr;
            if (beat) paintWeather(a, sky.weather, a.canvas.width / dpr, a.canvas.height / dpr, { x: cam.x * zoom, y: cam.y * zoom }, beat, dark);
        },
    };
}
