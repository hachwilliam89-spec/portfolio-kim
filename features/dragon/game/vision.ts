import type { Drop } from './effects';
import { BEFORE, COLUMNS, SEGMENTS, type Flight } from './flight';
import type { Lens, Seen } from './perspective';
import { pearlY, type Pearl } from './simulation';

/** Une perle dans la vue, avec sa taille apparente. */
export type SeenPearl = Pearl & { depth: number };

/**
 * Le vol tel que la caméra le voit : mêmes champs que la partie, mais en coordonnées de la vue.
 * Les pinceaux du dragon n'ont ainsi pas à connaître la perspective.
 */
export function createVision() {
    const spineX = new Float32Array(SEGMENTS + 1), spineY = new Float32Array(SEGMENTS + 1);
    const angles = new Float32Array(SEGMENTS), steps = new Float32Array(COLUMNS);
    return (flight: Flight, lens: Lens) => {
        const head: Seen = lens.see(flight.head.x, flight.head.y);
        const scale = flight.scale() * head.depth;
        for (let i = 0; i <= SEGMENTS; i++) {
            const at = lens.see(flight.spineX[i], flight.spineY[i]);
            spineX[i] = at.x;
            spineY[i] = at.y;
        }
        steps.set(flight.steps);
        for (let i = 0; i < SEGMENTS; i++) {
            const dx = spineX[i + 1] - spineX[i], dy = spineY[i + 1] - spineY[i];
            angles[i] = Math.atan2(dy, dx);
            // Vu de biais, le corps raccourcit : ses tranches se resserrent, son dessin garde son échelle.
            steps[i + BEFORE] = Math.hypot(dx, dy) / scale;
        }
        const pearls = flight.pearls.map((pearl): SeenPearl => {
            const float = pearlY(pearl, flight.clock) - pearl.y;
            const at = lens.see(pearl.x, pearl.y);
            return { ...pearl, x: at.x, y: at.y + float * at.depth, depth: at.depth };
        });
        const ink = flight.ink.map(dot => ({ ...dot, ...lens.see(dot.x, dot.y) }));
        const orbit = { ...flight.orbit, ...lens.see(flight.orbit.x, flight.orbit.y) };
        return { ...flight, head, spineX, spineY, angles, steps, pearls, ink, orbit, scale: () => scale };
    };
}

export const seeDrops = (drops: readonly Drop[], lens: Lens) => drops.map(drop => {
    const { x, y, depth } = lens.see(drop.x, drop.y);
    return { ...drop, x, y, r: drop.r * depth };
});
