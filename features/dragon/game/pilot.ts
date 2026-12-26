import { BOLT_WARNING, boltPeak, type Bolt } from './hazards.ts';
import { WORLD_W, WORLD_H, angleTo, type Mountain, type Pearl } from './simulation.ts';

type Sky = { head: { x: number; y: number }; heading: number; pearls: Pearl[]; spirit: () => boolean; clock?: number; bolts?: Bolt[] };

/** Le cap que prend le dragon livré à lui-même : la perle la plus proche (l'or d'abord), en évitant les crêtes. */
export function autopilot({ head, heading, pearls, spirit, clock = 0, bolts = [] }: Sky, mountains: readonly Mountain[]) {
    const peaks = [...mountains, ...bolts.filter(bolt => clock - bolt.born < BOLT_WARNING).map(boltPeak)];
    const far = (p: Pearl) => Math.hypot(p.x - head.x, p.y - head.y);
    const target = pearls.find(p => p.gold) ?? pearls.reduce<Pearl | null>((best, p) => !best || far(p) < far(best) ? p : best, null);
    const aim = target ? Math.atan2(target.y - head.y, target.x - head.x) : heading;
    const ghost = spirit();
    let best = heading, score = -Infinity;
    for (let k = -14; k <= 14; k++) {
        const t = heading + k * 0.16;
        let value = -Math.abs(angleTo(t, aim)) - Math.abs(k) * 0.01;
        for (let d = 30; d <= 260; d += 23) {
            const x = head.x + Math.cos(t) * d, y = head.y + Math.sin(t) * d;
            const blocked = x < 60 || y < 60 || x > WORLD_W - 60 || y > WORLD_H - 60
                || (!ghost && peaks.some(m => Math.hypot(m.cx - x, m.cy - y) < m.cr + 26));
            if (!blocked) continue;
            value -= (300 - d) / 25;
            break;
        }
        if (value > score) {
            score = value;
            best = t;
        }
    }
    return best;
}
