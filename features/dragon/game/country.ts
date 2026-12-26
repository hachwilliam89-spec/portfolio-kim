import { paintFlock, paintLamps, paintWater, paintWeather, paintWinds } from './ambiance';
import type { Wind } from './hazards';
import { layLakes, paintClouds, paintLand, type Lamp, type Paintings } from './landscape';
import { WORLD_H, WORLD_W, type Mountain, type Random } from './simulation';
import { SKIES, type SkyName } from './skies';

type Pen = CanvasRenderingContext2D;
/** Ce que l'écran montre du pays : coin haut gauche et taille, en unités du monde. */
export type View = { x: number; y: number; w: number; h: number };
/** Les nuages passent plus près de l'œil que le dragon : ils glissent plus vite. */
const VEIL_DEPTH = 1.25;

/**
 * Le pays survolé : peint une fois de jour et une fois de nuit au début du vol, puis seulement recopié.
 * `beat` est l'horloge du décor, arrêtée à zéro en mouvement réduit.
 */
export function createCountry(name: SkyName, peaks: Mountain[], paintings: Paintings | null, scale: number, random: Random) {
    const sky = SKIES[name];
    const lakes = layLakes(peaks, random);
    const lamps: Lamp[] = [];
    const day = paintLand(peaks, sky, sky.day, lakes, paintings, scale);
    const night = paintLand(peaks, sky, sky.night, lakes, paintings, scale, lamps);
    const veils = [paintClouds(paintings, sky.day), paintClouds(paintings, sky.night)];
    const clouds = Array.from({ length: 6 }, () => ({
        x: random() * WORLD_W, y: random() * WORLD_H, w: 420 + random() * 360, drift: 7 + random() * 12, kind: random() < .75 ? 0 : 1,
    }));
    const light = (dark: number) => dark > .5 ? sky.night : sky.day;

    return {
        light,
        /** Le sol, dans le repère de l'écran. La nuit se pose par-dessus le jour. */
        paintGround(g: Pen, view: View, dark: number, strength: number) {
            const { width, height } = g.canvas;
            g.fillStyle = light(dark).mist;
            g.fillRect(0, 0, width, height);
            const layers: [HTMLCanvasElement, number][] = [[day, dark < 1 ? 1 : 0], [night, dark]];
            for (const [land, share] of layers) {
                if (share <= 0) continue;
                g.globalAlpha = share * strength;
                g.drawImage(land, view.x * scale, view.y * scale, view.w * scale, view.h * scale, 0, 0, width, height);
            }
            g.globalAlpha = 1;
        },
        /** L'eau, les fenêtres, le vent et les grues, dans le repère du monde. */
        paintLife(g: Pen, winds: readonly Wind[], clock: number, beat: number, dark: number) {
            paintWater(g, lakes, beat, dark, paintings?.sheet);
            paintLamps(g, lamps, beat, dark);
            paintWinds(g, winds, clock, dark);
            if (beat) paintFlock(g, beat, WORLD_W, WORLD_H, dark);
        },
        /** Les nuages puis la pluie ou les pétales. `ratio` : pixels par unité du monde, `dpr` : pixels par point d'écran. */
        paintAir(a: Pen, cam: { x: number; y: number }, ratio: number, dpr: number, beat: number, dark: number) {
            a.setTransform(ratio, 0, 0, ratio, -cam.x * ratio * VEIL_DEPTH, -cam.y * ratio * VEIL_DEPTH);
            a.globalAlpha = .34;
            const arts = veils[dark > .5 ? 1 : 0];
            if (arts.length) for (const { x, y, w, drift, kind } of clouds) {
                const art = arts[kind];
                a.drawImage(art, (x + beat / 1000 * drift) % (WORLD_W * VEIL_DEPTH + w) - w, y, w, w * art.height / art.width);
            }
            a.globalAlpha = 1;
            a.setTransform(dpr, 0, 0, dpr, 0, 0);
            const zoom = ratio / dpr;
            if (beat) paintWeather(a, sky.weather, a.canvas.width / dpr, a.canvas.height / dpr, { x: cam.x * zoom, y: cam.y * zoom }, beat, dark);
        },
    };
}
