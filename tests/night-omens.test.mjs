import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROUND, LEVELS } from '../features/night/game/level.ts';
import { BODY, createWorld, STEP, step, IDLE_INPUT } from '../features/night/game/simulation.ts';
import { pattern, omenHit, touches, omens } from '../features/night/game/omens.ts';

const body = (x, height = 0) => ({x: x-BODY.w/2, y: GROUND-BODY.h-height, ...BODY});
const arena = {from: 0, to: 900};
const cast = (boss, alt = false) => pattern(boss, arena, 300, alt);

test('les griffes du tigre se sautent et la seconde salve inverse le rythme', () => {
    const [center, side] = cast('tiger');
    assert.ok(center.left < side.left);
    assert.ok(touches(center,body(300)));
    assert.ok(!touches(center,body(300,86)));
    assert.ok(!touches(center,body(389,68)));
    const [last,first] = cast('tiger',true);
    assert.ok(last.left > first.left);
});

test('la couronne de Sumi laisse le cœur libre, la fleur pleine le remplit', () => {
    const [ring] = cast('sumi',true);
    assert.ok(!touches(ring,body(ring.x)));
    assert.ok(touches(ring,body(300)));
    assert.ok(!touches(ring,body(ring.x-190)));
    assert.ok(touches(cast('sumi')[0],body(300)));
});

test('le X du dragon touche au croisement et laisse ses coins libres, la fourche ouvre un abri', () => {
    const cross = cast('dragon');
    assert.ok(cross.every(m=>touches(m,body(300))));
    assert.ok(cross.every(m=>!touches(m,body(300,170))));
    assert.ok(cross.some(m=>touches(m,body(490,230))));
    const fork = cast('dragon',true);
    assert.ok(fork.every(m=>!touches(m,body(413))));
    assert.ok(fork.some(m=>touches(m,body(300))));
});

test('les rayons de Batman alternent les hauteurs puis réservent une ouverture à portée de course', () => {
    const [low,high] = cast('batman');
    assert.ok(low.left+low.duration < high.left);
    assert.ok(touches(low,body(300)) && !touches(high,body(300)));
    assert.ok(!touches(low,body(300,110)) && touches(high,body(300,110)));
    const split = cast('batman',true);
    assert.ok(split.every(m=>!touches(m,body(442))));
    assert.ok(split.some(m=>touches(m,body(300))));
});

test('les huit attaques préviennent sans blesser et laissent une sortie même dans les coins', () => {
    for (const boss of ['sumi','dragon','tiger','batman']) for (const alt of [false,true]) {
        for (const x of [19,300,450,881]) {
            const marks = pattern(boss,arena,x,alt);
            assert.ok(marks.every(m=>m.left>=1.15));
            assert.equal(omenHit({marks},body(x)),undefined);
            for (const m of marks) {
                const group = marks.filter(other=>other.left===m.left);
                const safe = [0,110].some(h=>Array.from({length:41},(_,i)=>x+10*(i-20))
                    .some(at=>at>=19 && at<=881 && group.every(a=>!touches(a,body(at,h)))));
                assert.ok(safe,boss);
            }
        }
    }
});

test('une charge en cours retarde la signature, qui laisse finir la récupération avant la prochaine attaque', () => {
    const world = createWorld(LEVELS[0]);
    Object.assign(world.foe,{hp:2,mood:'charge'});
    world.omenTime = 0;
    omens(world,[],STEP);
    assert.equal(world.marks.length,0);
    Object.assign(world.foe,{mood:'land',time:.85});
    omens(world,[],STEP);
    assert.equal(world.omenTurn,1);
    world.player.x = world.level.arena.from+200;
    world.player.shield = 4;
    for (let i=0;i<240;i++) {
        step(world,IDLE_INPUT);
        assert.ok(['land','prowl'].includes(world.foe.mood));
    }
    assert.equal(world.marks.length,0);
    for (let i=0;i<100;i++) step(world,IDLE_INPUT);
    assert.notEqual(world.foe.mood,'prowl');
});

test('Pip peut quitter la passerelle du carton entre les deux rayons sans subir de dégât', () => {
    const world = createWorld(LEVELS[3]);
    const { player, foe, level } = world;
    Object.assign(player,{ x:3050, y:484, grounded:true });
    Object.assign(foe,{ hp:10, mood:'stalk' });
    world.marks = pattern('batman', level.arena, player.x, false);
    world.omenTime = 5.6;
    const lives = player.lives;
    for (let frame=0;frame<270;frame++) {
        // Sortir de la plateforme dès la fin du faisceau bas.
        step(world,{...IDLE_INPUT, x:frame>=163 ? 1 : 0});
    }
    assert.equal(player.y,GROUND);
    assert.equal(player.lives,lives);
    assert.equal(world.marks.length,0);
});
