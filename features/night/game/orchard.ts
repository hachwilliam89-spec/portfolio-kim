import { GROUND, type Level, type Solid } from './level.ts';
import type { GameEvent, World } from './simulation';

export function grove(level: Level) {
    const x = level.crane.from - 158;
    // Les détours possèdent déjà trois passerelles hautes. Les pétales y forment un chemin plus bas.
    const crowded = level.solids.filter(s => s.oneWay && s.x > x && s.x < level.crane.to).length >= 3;
    const heights = crowded ? [553, 466, 390] : [490, 378, 268];
    return {
        x, bloomed: false,
        steps: Array.from({ length: 3 }, (_, i): Solid => ({
            x: x + (crowded ? [25, 274, 486][i] : 85 + i * 182), y: heights[i], h: 12, w: crowded && i === 0 ? 120 : 138, oneWay: true,
        })),
    };
}

/** Enchantement du cerisier sec de la rive. Une seule goutte crée un raccourci durable. */
export function canBloom({ tree, player, art }: World) {
    return !tree.bloomed && player.grounded && player.y === GROUND &&
        Math.abs(player.x-tree.x) < 82 && art.ink > 0;
}
export function bloom(world: World, events: GameEvent[]) {
    world.tree.bloomed = true;
    world.art.ink--;
    events.push({ type: 'bloom', x: world.tree.x, y: GROUND-96 });
}
