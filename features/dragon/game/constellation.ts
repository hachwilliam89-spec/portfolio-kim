import { WORLD_W, WORLD_H, type Mountain, type Pearl } from './simulation.ts';

type Point = { x: number; y: number };

/** Un chapelet se dessine dans le prolongement du vol. On vérifie tout le trajet, pas seulement les perles. */
export function constellation(head: Point, heading: number, clock: number, peaks: Mountain[], pearls: Pearl[], spineX: Float32Array, spineY: Float32Array) {
    const reach = 184;
    function next(from: Point, angle: number, star: number): Pearl | null {
        const dx = Math.cos(angle), dy = Math.sin(angle);
        const x = from.x + reach * dx, y = from.y + reach * dy;
        if (x < 180 || x > WORLD_W - 180 || y < 200 || y > WORLD_H - 180) return null;
        if (pearls.some(p => Math.hypot(p.x - x, p.y - y) < 150)) return null;
        const distance = (px: number, py: number) => {
            const t = Math.max(0, Math.min(reach, (px - from.x) * dx + (py - from.y) * dy));
            return Math.hypot(px - from.x - t * dx, py - from.y - t * dy);
        };
        for (const m of peaks) {
            if (distance(m.cx, m.cy) < m.cr + 30 || Math.hypot(x - m.cx, y - m.cy) < m.cr + 46) return null;
        }
        for (let i = Math.floor(spineX.length * .22); i < spineX.length; i += 2) {
            if (distance(spineX[i], spineY[i]) < 22) return null;
        }
        return { x, y, born: clock, bob: angle, gold: false, star };
    }
    const side = Math.sin(clock) > 0 ? 1 : -1;
    for (const offset of [.14, -.14, .42, -.42, .65, -.65]) {
        const angle = heading + offset * side;
        const first = next(head, angle, 1);
        if (!first) continue;
        for (const bend of [.38, -.38, .2, -.2]) {
            const second = next(first, angle + bend * side, 2);
            if (second) return [first, second];
        }
    }
    return [];
}
