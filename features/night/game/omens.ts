import { GROUND, type Boss, type Level } from './level.ts';
import { overlaps, type Box } from './boxes.ts';
import type { World, GameEvent } from './simulation';
import { angry, fighting, type Foe } from './foe.ts';

export type BoltPoint = { dx: number; up: number };

/** Les coudes sont tirés une fois, avant le premier avertissement. Pas de nouvelle cible en plein éclair. */
function channel(seed: number, side: number, fork: boolean) {
    const points: BoltPoint[] = [{dx:0,up:0}];
    const bends = fork
        ? [[60,12],[112,48],[171,51],[203,83],[216,72],[282,113]]
        : [[60,58],[112,92],[128,89],[190,179],[215,172],[268,263],[330,243]];
    for (const [up, offset] of bends) {
        const a = points[points.length-1];
        const steps = Math.ceil((up-a.up)/13);
        for (let i=1;i<=steps;i++) {
            const f = i/steps;
            const jag = i===steps ? 0 : 10*Math.sin(seed+points.length*13.97);
            points.push({ dx:a.dx*(1-f)-side*offset*f+jag, up:a.up+(up-a.up)*f });
        }
    }
    if (!fork || side<0) {
        const joint = points[points.length-1];
        for (let i=1;i<=88;i++) {
            const drift = 31*Math.sin(i*.32)+18*Math.sin(i*.74)+9*Math.sin(i*2.7);
            points.push({ dx:joint.dx+drift*side, up:joint.up+i*14 });
        }
    }
    return points;
}

type Shape =
    | { kind: 'tiger'; radius: number }
    | { kind: 'sumi'; radius: number; core: number }
    | { kind: 'dragon'; path: BoltPoint[]; half: number }
    | { kind: 'batman'; half: number; thickness: number };

export type Omen = Shape & { x: number; y: number; left: number; warning: number; duration: number };

/** Les coordonnées sont figées au premier signe. Le dessin et les collisions relisent le même tracé. */
export function pattern(boss: Boss, arena: Level['arena'], target: number, alternate: boolean) {
    const { from, to } = arena;
    const clamp = (x: number, margin: number) => Math.min(to-margin,Math.max(from+margin,x));
    const x = clamp(target,30);
    const inward = x < (from+to)/2 ? 1 : -1;
    const marks: Omen[] = [];
    function add(shape: Shape, x: number, y: number, delay: number, duration: number) {
        const warning = 1.15+delay;
        marks.push({ ...shape, x, y, warning, left: warning, duration });
    }
    switch (boss) {
        case 'tiger':
            // Le sol se fend du centre vers les bords, puis en sens inverse au tour suivant.
            for (const i of [0,-1,1]) {
                const at = x+i*174;
                if (at < from || at > to) continue;
                add({ kind: 'tiger', radius: 85 }, at, GROUND, (i === 0) !== alternate ? 0 : .42, .24);
            }
            break;
        case 'sumi':
            if (alternate) {
                // Dans la couronne, on peut se réfugier au cœur même de la fleur.
                add({ kind: 'sumi', radius: 162, core: 87 },x+inward*120,GROUND-55,0,.62);
            } else {
                add({ kind: 'sumi', radius: 90, core: 0 },x,GROUND-68,0,.34);
                add({ kind: 'sumi', radius: 74, core: 0 },x+inward*215,GROUND-165,.35,.32);
            }
            break;
        case 'dragon': {
            // Les deux chemins se croisent près du sol ou divergent à partir du même nuage.
            const center = alternate ? x+inward*113 : clamp(x,65);
            for (const side of [-1,1]) {
                const offset = alternate ? 113 : 58;
                const path = channel(center+side,side,alternate);
                add({ kind: 'dragon', path, half: 21 },center+side*offset,GROUND,0,.26);
            }
            break;
        }
        case 'batman': {
            const beam = (a: number,b: number,h: number,delay: number,duration: number) => {
                if (b>a) add({ kind: 'batman', half: (b-a)/2, thickness: 32 },(a+b)/2,GROUND-h,delay,duration);
            };
            if (alternate) {
                const gap = x+inward*142;
                beam(from,gap-72,36,0,.78);
                beam(gap+72,to,36,0,.78);
            } else {
                beam(from,to,36,0,.2);
                beam(from,to,146,.73,.22);
            }
        }
    }
    return marks;
}

/** Le joueur ne doit pas avoir à sauter un rayon pendant une charge ou une pluie d'encre. */
export function betweenAttacks(foe: Foe) {
    switch (foe.kind) {
        case 'tiger': return !foe.waves.length && ['prowl','land','skid'].includes(foe.mood);
        case 'sumi': return !foe.leaves.length && ['stroll','laugh','dizzy'].includes(foe.mood);
        case 'dragon': return !foe.drops.length && ['glide','pant','stuck'].includes(foe.mood);
        case 'batman': return !foe.cheese.length && ['stalk','bump','snack','yawn'].includes(foe.mood);
    }
}

export function omens(world: World, events: GameEvent[], dt: number) {
    const { foe, player, level: { arena } } = world;
    if (!fighting(foe) || !angry(foe) || foe.mood === 'wake') {
        world.marks = [];
        world.omenTime = 2;
        world.omenTurn = 0;
        return;
    }
    world.omenTime -= dt;
    if (world.omenTime <= 0 && betweenAttacks(foe)) {
        world.omenTime = 5.6;
        world.marks = pattern(foe.kind,arena,player.x,world.omenTurn++ % 2 === 1);
        events.push({ type: 'growl', x: foe.x, y: foe.y });
    }
    if (!world.marks.length) return;
    let sounded = false;
    for (const mark of world.marks) {
        mark.left -= dt;
        if (!sounded && mark.left <= 0 && mark.left + dt > 0) {
            const type = mark.kind === 'tiger' ? 'pound' : mark.kind === 'sumi' ? 'poof' : mark.kind === 'dragon' ? 'roar' : 'clink';
            const y = mark.kind === 'sumi' ? mark.y-mark.radius : mark.y;
            events.push({ type, x: mark.x, y });
            sounded = true;
        }
    }
    world.marks = world.marks.filter(m => m.left > -m.duration);
}

/** Demi-disque, couronne, bande oblique ou rayon. Le vide entre les traits est jouable. */
export function touches(m: Omen, b: Box) {
    const { x, y } = m;
    if (m.kind === 'batman') {
        return overlaps(b,{ x:x-m.half, y:y-m.thickness/2, w:m.half*2, h:m.thickness });
    }
    if (m.kind === 'dragon') {
        for (let i=1;i<m.path.length;i++) {
            const a = m.path[i-1], z = m.path[i];
            if (a.up >= y-b.y) break;
            const low = Math.max(a.up,y-b.y-b.h);
            const high = Math.min(z.up,y-b.y);
            if (high <= low) continue;
            const slope = (z.dx-a.dx)/(z.up-a.up);
            const start = x+a.dx+slope*(low-a.up), end = x+a.dx+slope*(high-a.up);
            if (b.x < Math.max(start,end)+m.half && b.x+b.w > Math.min(start,end)-m.half) return true;
        }
        return false;
    }
    if (m.kind === 'tiger' && b.y >= y) return false;
    const dx = Math.abs(b.x+b.w/2-x), dy = Math.abs(b.y+b.h/2-y);
    const near = Math.max(0,dx-b.w/2)**2 + Math.max(0,dy-b.h/2)**2;
    if (near >= m.radius**2) return false;
    return m.kind === 'tiger' || !m.core || (dx+b.w/2)**2 + (dy+b.h/2)**2 > m.core**2;
}

export function omenHit(world: World, box: Box) {
    return world.marks.find(m => m.left <= 0 && touches(m,box));
}
