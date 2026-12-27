import { offerings } from './offerings';
import { paintFlock, paintLamps, paintWater, paintWeather, paintWinds } from './ambiance';
import type { Wind } from './hazards';
import { blend, choosePeaks, easel, layLakes, MARGIN, paintClouds, paintPeaks, paintSea, stampOf, type Painted, type Paintings, type Stamps } from './landscape';
import { PAGODA_WINDOWS, PEAKS } from './peaks-atlas';
import type { Lens } from './perspective';
import { WORLD_H, WORLD_W, type Mountain, type Random } from './simulation';
import { SKIES, type SkyName } from './skies';

type Pen = CanvasRenderingContext2D;
/** Les nuages passent plus près de l'œil que le dragon : ils glissent plus vite. */
const VEIL_DEPTH = 1.25;
/**
 * Le sol de biais se pose par bandes, assez fines pour que l'œil n'y voie qu'une pente continue. Le décalage d'une bande
 * à l'autre grandit avec la largeur : un écran étroit se contente de bandes plus hautes, donc de moins de dessins.
 */
const bandOf = (width: number, height: number) => Math.round(Math.max(4, Math.min(14, 8 * height / width)));
/** Le mélange du jour et de la nuit se refait par pas : le ciel ne change qu'à chaque perle. */
const DUSK_STEPS = 50;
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
    /** Le pays à l'heure qu'il est, mélangé une fois plutôt qu'à chaque image. À midi et à minuit, rien à mélanger. */
    let dusk: { step: number; sea: HTMLCanvasElement; peaks: Stamps } | null = null;
    function hour(dark: number) {
        const step = Math.round(dark * DUSK_STEPS);
        if (step <= 0) return day;
        if (step >= DUSK_STEPS) return night;
        if (dusk?.step === step) return dusk;
        const share = step / DUSK_STEPS;
        const before = dusk;
        dusk = {
            step, sea: blend(day.sea, night.sea, share, before?.sea),
            peaks: new Map([...day.peaks].map(([key, stamp]) => [key, { ...stamp, art: blend(stamp.art, night.peaks.get(key)!.art, share, before?.peaks.get(key)?.art) }])),
        };
        return dusk;
    }
    /** La brume du lointain, préparée pour cette hauteur de vue et cette lumière. */
    let far: { key: string; art: HTMLCanvasElement } | null = null;
    function farMist(lens: Lens, mist: string) {
        const key = `${mist}${lens.h}`;
        if (far?.key === key) return far.art;
        const p = easel(4, 128);
        const air = p.createLinearGradient(0, 0, 0, 128);
        for (let i = 0; i <= 4; i++) {
            const alpha = Math.round(haze(i / 4 * lens.h * .42, lens) * 255);
            air.addColorStop(i / 4, mist + alpha.toString(16).padStart(2, '0'));
        }
        p.fillStyle = air;
        p.fillRect(0, 0, 4, 128);
        far = { key, art: p.canvas };
        return far.art;
    }

    function paintGround(g: Pen, lens: Lens, dark: number) {
        const { width, height } = g.canvas;
        const ratio = width / lens.w;
        g.fillStyle = light(dark).mist;
        g.fillRect(0, 0, width, height);
        const { sea } = hour(dark);
        const band = bandOf(width, height);
        for (let row = 0; row < height; row += band) {
            const from = lens.find(0, row / ratio), to = lens.find(lens.w, (row + band) / ratio);
            g.drawImage(sea, (from.x + MARGIN) * scale, (from.y + MARGIN) * scale, (to.x - from.x) * scale, (to.y - from.y) * scale, 0, row, width, band);
        }
    }

    /** Où se dresse le centre d'une roche dans la vue, et l'échelle de son dessin. */
    function stand({ m, k }: Painted, lens: Lens) {
        const { x, y, depth } = lens.see(m.cx, m.cy);
        return { x, y: y - LIFT * m.cr * depth, size: k * depth };
    }

    function paintPeak(c: Pen, item: Painted, lens: Lens, peaks: Stamps) {
        const { x, y, size } = stand(item, lens);
        const { art, left, top } = peaks.get(stampOf(item.name, item.flip))!;
        const from = x + left * size, high = y + top * size, w = art.width * size, h = art.height * size;
        if (from + w < 0 || from > lens.w || high + h < 0 || high > lens.h) return;
        c.drawImage(art, from, high, w, h);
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
            const { peaks: stamps } = hour(dark);
            for (const item of painted) {
                paintPeak(g, item, lens, stamps);
                if (item.name !== 'pagoda') continue;
                const at = stand(item, lens);
                const [, , , , cx, cy] = PEAKS.pagoda;
                paintLamps(g, PAGODA_WINDOWS.map(([x, y]) => ({ x: at.x + (x - cx) * at.size, y: at.y + (y - cy) * at.size })), beat, dark);
            }
            g.globalAlpha = 1;
            g.drawImage(farMist(lens, light(dark).mist), 0, 0, lens.w, lens.h * .42);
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
                paintPeak(a, item, lens, hour(dark).peaks);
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
