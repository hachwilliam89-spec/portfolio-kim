import { GROUND } from './level.ts';
import { overlaps, type Box } from './boxes.ts';
import type { World, GameEvent } from './simulation';
import { angry, fighting } from './foe.ts';

export type Omen = { x: number; left: number; width: number };
/** Les signatures de seconde phase visent un endroit fixe. La marge de fuite reste la même dans les trois modes. */
export function omens(world: World, events: GameEvent[], dt: number) {
    const { foe, player, level: { arena } } = world;
    if (!fighting(foe) || !angry(foe) || foe.mood === 'wake') {
        world.marks = [];
        world.omenTime = 2;
        return;
    }
    world.omenTime -= dt;
    if (world.omenTime <= 0) {
        world.omenTime = 5.6;
        const mirror = arena.to + arena.from - player.x;
        const targets = {
            tiger: [player.x - 90, player.x, player.x + 90],
            sumi: [player.x, mirror],
            dragon: [player.x, player.x - 170, player.x + 170],
            batman: [player.x, player.x + player.facing * 125],
        };
        world.marks = targets[foe.kind].filter(x => x > arena.from && x < arena.to)
            .map((x,i) => ({ x, left: 1.15 + i * 0.18, width: foe.kind === 'batman' ? 30 : 54 }));
        events.push({ type: 'growl', x: foe.x, y: foe.y });
    }
    for (const mark of world.marks) {
        mark.left -= dt;
        if (mark.left <= 0 && mark.left + dt > 0) events.push({ type: 'drip', x: mark.x, y: GROUND });
    }
    world.marks = world.marks.filter(m => m.left > -0.18);
}
export function omenHit(world: World, box: Box) {
    return world.marks.find(m => m.left <= 0 && overlaps(box, { x: m.x - m.width/2, y: 0, w: m.width, h: GROUND }));
}
