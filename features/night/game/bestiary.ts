import { GROUND } from './level.ts';
import type { Blot } from './simulation';

// Les trajectoires servent à la fois au déplacement et au présage peint avant le départ.
export const species = {
    drop:    { hp: 3, speed: 62, warn: .50, duration: .42, distance: 181, altitude: 0, rest: .75 },
    frog:    { hp: 2, speed: 42, warn: .46, duration: .68, distance: 184, altitude: 0, rest: .60 },
    mouse:   { hp: 2, speed: 94, warn: .56, duration: .72, distance: 145, altitude: 0, rest: .92 },
    lantern: { hp: 3, speed: 38, warn: .64, duration: .44, distance: 152, altitude: 115, rest: 1.05 },
    kite:    { hp: 2, speed: 81, warn: .46, duration: .62, distance: 208, altitude: 92, rest: .62 },
    shade:   { hp: 3, speed: 70, warn: .57, duration: .56, distance: 0, altitude: 0, rest: .84 },
};
export type Species = keyof typeof species;

export function flight(b: Blot, t: number) {
    const { distance, altitude } = species[b.kind];
    const end = Math.max(b.from - 10, Math.min(b.to + 10, b.origin + b.facing * distance));
    const across = b.kind === 'mouse' ? Math.min(1, (1 - Math.abs(2*t-1)) * 1.2) : t;
    const x = b.origin + (end - b.origin) * across;
    let height = altitude * (1-t);
    if (b.kind === 'frog') height = 152 * 4*t*(1-t);
    if (b.kind === 'shade') height = 183 * Math.sin(Math.PI * t);
    if (b.kind === 'kite') height = altitude * Math.max(0, 1-t*2.7);
    return { x, y: GROUND - height };
}
