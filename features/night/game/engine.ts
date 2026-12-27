import { storm } from './signatures';
import { crossing, gateDetails, glazes, portalFrame } from './thresholds';
import { impacts } from './effects';
import { initialWardrobe, type Outfit } from '@/lib/threads';
import { silk } from './silk';
import { bank, landmark } from './landmarks';
import type { Scene } from '../story';
import { controller } from './controller';
import { canBloom } from './orchard';
import { makeMist, canopy, reeds } from './breeze';
import { panorama } from './panorama';
import { orchard, weather, techniques, river, skies } from './atmosphere';
import { expedition, nearbyPassage, passage, ROUTES, sample, type Ghost, type Trial, type RecordTime } from './journey';
import type { Charm } from './arts';
import { drawBlot, drawButterfly, drawDragon, drawPearl, drawPip, drawShoot, type Mime } from './actors';
import { angry, fighting, foeHealth } from './foe';
import { drawCat, paintBoxes, paintEars } from './feline';
import { drawTiger } from './guardian';
import { FOREST, GROUND, type Level } from './level';
import { paintStall } from './workshop';
import { drawSumi, drawTrick } from './prankster';
import { drawPole, groundPainter, NIGHT, paintGate, paintLair, paintPlanes, paintSky, type Plane } from './scenery';
import { RULES, type Mode } from './mode';
import { blowing, changeMode, createWorld, IDLE_INPUT, nextGoal, step, STEP, type GameEvent, type Input } from './simulation';
import { drawWind, paintAltar, serpentPainter } from './serpent';
import { loadSprites, put } from './sprites';

/** Boucle, caméra et effets du jeu. Les règles sont dans simulation.ts, les dessins dans actors.ts et scenery.ts. */
export type Hud = { rested: boolean; portal: number | null; ink: number; ready: boolean; wounds: number; charge: number; lives: number; most: number; snacks: number; pearls: number; blots: number; time: number; faints: number; /** Part de vie du gardien pendant son combat, sinon null. */ foe: number | null };
export type Lines = { sprout: string; scenes: Scene[]; crane: string };
export type NightEngine = {
    /** Commandes tenues, modifiées sur place par le clavier et le tactile. */
    held: { x: number; y: number; jump: boolean; strike: boolean };
    press: (action: 'jump' | 'roll' | 'strike' | 'eat' | 'paint') => void;
    /** Recommence le chapitre, ou en ouvre un autre. */
    restart: (route: number, trial: Trial, charms: Charm[], ghost: Ghost, travel: boolean) => void;
    result: () => RecordTime;
    dress: (pip: Outfit, cat: Outfit) => void;
    setMode: (mode: Mode) => void;
    pause: (on: boolean) => void;
    destroy: () => void;
};
type Options = {
    /** Préfixe des images, vide sur le site. */
    root: string; still: boolean; lines: Lines; level?: Level;
    onToggle: () => void;
    onHud: (hud: Hud) => void; onEvent: (event: GameEvent) => void;
};
type Drop = { x: number; y: number; vx: number; vy: number; r: number; life: number; color: string };

export async function nightEngine(canvas: HTMLCanvasElement, { root, still, lines, level: first = FOREST, onToggle, onHud, onEvent }: Options): Promise<NightEngine> {
    const c = canvas.getContext('2d', { alpha: false })!;
    const paper = panorama(root);
    const mist = makeMist();
    const [sprites] = await Promise.all([loadSprites(root),paper.load(0)]);
    const planes = paintPlanes();
    const drawSerpent = serpentPainter();
    let pipSilk = initialWardrobe.pip, catSilk = initialWardrobe.cat;
    let level = first;
    const drawn = (next: Level) => groundPainter(next.solids.filter(s => !s.trick), ROUTES.indexOf(next));
    let paintGround = drawn(level);

    let world = createWorld(level);
    let entering = false;
    let portal: number | null = null;
    let route = 0, trial: Trial = 'story', trace: Ghost = [], ghost: Ghost = [];
    const visits = new Map<number, { world: typeof world; trace: Ghost }>();
    const pad = controller(onToggle);
    let vw = 0, vh = 0, dpr = 1, zoom = 1, pull = 1, veil = 1;
    const camera = { x: 0, y: 0, lead: 0 };
    const held = { x: 0, y: 0, jump: false, strike: false };
    const tapped = { jump: false, roll: false, strike: false, paint: false, eat: false };
    const hits = impacts();
    let drops: Drop[] = [];
    let stains: { x: number; r: number }[] = [];
    const butterfly = { x: 200, y: 460, facing: 1 as 1 | -1 };
    let mime: Mime = { waiting: 0, dazed: 0 };
    let cinema = 0;
    let clock = 0, shake = 0, seal = 1, dragonAt = 6, bannerCrane = 0;
    let paused = true, frame = 0, last = 0, spare = 0, hudKey = '';

    /** Portrait : le sol remonte pour laisser la place aux pouces. */
    const portrait = () => vh > vw;
    /** Pendant le combat, un écran étroit prend du recul pour garder le tigre en vue. */
    const view = () => ({ w: vw / (zoom * pull), h: vh / (zoom * pull) });
    function measure() {
        vw = canvas.clientWidth || window.innerWidth;
        vh = canvas.clientHeight || window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, vw < 700 ? 2 : 1.5);
        zoom = portrait() ? Math.max(vw / 430, vh / 1150) : Math.min(vh / 560, vw / 780);
        canvas.width = Math.round(vw * dpr);
        canvas.height = Math.round(vh * dpr);
        follow(1);
        if (paused) draw();
    }

    function follow(rate: number) {
        const { w, h } = view();
        const p = world.player;
        camera.lead += (p.facing * Math.min(110, w * 0.12) - camera.lead) * Math.min(1, rate * 0.35);
        const floor = GROUND + (portrait() ? h * 0.36 : 84) - h;
        // En combat, la caméra vise le milieu entre Pip et le gardien, sans jamais perdre Pip.
        // Quand Sumi se dédouble, elle vise le milieu de l'arène : elle ne doit pas trahir le vrai.
        const { foe } = world, { from, to } = level.arena;
        const watched = foe.mood === 'doubles' ? (from + to) / 2 : foe.x;
        const focus = fighting(world.foe)
            ? Math.min(p.x + w * 0.37, Math.max(p.x - w * 0.37, (p.x + watched) / 2))
            : p.x + camera.lead;
        const goalX = Math.min(level.width - w, Math.max(0, focus - w / 2));
        const goalY = Math.min(floor, p.y - h * (portrait() ? 0.42 : 0.5) - 40);
        camera.x += (goalX - camera.x) * rate;
        camera.y += (goalY - camera.y) * rate;
    }

    function splash(x: number, y: number, count: number, color: string, force: number) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2, speed = force * (0.3 + Math.random());
            drops.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - force * 0.4, r: 1.5 + Math.random() * 5, life: 0.5 + Math.random() * 0.5, color });
        }
        if (drops.length > 220) drops = drops.slice(-220);
    }

    function react(event: GameEvent) {
        const { type, x, y } = event;
        if (!still) hits.add(event,clock);
        if (type === 'wake' || type === 'beaten') cinema = type === 'wake' ? 1.4 : 1.8;
        if (!still && (type === 'claw' || type === 'hurt' || type === 'splash')) pad.pulse(type === 'hurt');
        if (type === 'bloom') splash(x,y,still ? 6 : 38,'#ffb1c2',235);
        else if (type === 'paint' || type === 'flutter' || type === 'seal') splash(x,y,still ? 4 : 20,'#a8ffe1',185);
        else if (type === 'ready' || type === 'gold') splash(x, y, still ? 4 : 18, NIGHT.gold, 180);
        else if (type === 'land' || type === 'jump') splash(x, y, 5, 'rgba(201,211,204,.6)', 60);
        else if (type === 'roll') splash(x, y - 34, 12, NIGHT.ink, 130);
        else if (type === 'hit') { splash(x, y, 14, NIGHT.ink, 230); shake = 5; }
        else if (type === 'splash') { splash(x, y, 46, NIGHT.ink, 360); stains.push({ x, r: 40 + Math.random() * 16 }); shake = 9; }
        else if (type === 'pick' || type === 'healed') splash(x, y - 40, type === 'pick' ? 8 : 22, '#b9d684', 130);
        else if (type === 'pearl') splash(x, y, 18, '#fff3d4', 170);
        else if (type === 'hurt' || type === 'fall') { splash(x, y - 34, 18, NIGHT.vermillon, 220); shake = 12; }
        else if (type === 'faint') mime.dazed = 1.2;
        else if (type === 'open') dragonAt = clock;
        else if (type === 'board') bannerCrane = Infinity;
        else if (type === 'claw') { splash(x, y, 18, NIGHT.ink, 260); shake = 5; }
        else if (type === 'pound') { splash(x, y, 16, 'rgba(201,211,204,.6)', 170); shake = 8; }
        else if (type === 'roar' || type === 'wake') shake = 10;
        else if (type === 'rage') { splash(x, y - 50, 40, NIGHT.vermillon, 330); shake = 14; }
        else if (type === 'poof') splash(x, y, 26, world.foe.kind === 'sumi' ? '#ffd0be' : '#8fae5c', 200);
        else if (type === 'drip') { splash(x, y - 6, 12, NIGHT.ink, 190); shake = Math.max(shake, 2); }
        else if (type === 'sink') splash(x, y - 20, 24, NIGHT.ink, 200);
        else if (type === 'spring') { splash(x, y - 10, 34, NIGHT.ink, 330); shake = 7; }
        else if (type === 'pluck') splash(x, y, 7, '#8fae5c', 120);
        else if (type === 'clink') splash(x, y, 8, NIGHT.gold, 200);
        else if (type === 'beaten') { splash(x, y, 80, NIGHT.ink, 460); stains.push({ x, r: 70 }); shake = 14; }
        onEvent(event);
    }

    function advance(dt: number) {
        clock += dt;
        cinema = Math.max(0,cinema-dt);
        spare = Math.min(0.1, spare + dt);
        while (spare >= STEP) {
            spare -= STEP;
            const input: Input = { ...IDLE_INPUT, x: held.x, y: held.y, jumpHeld: held.jump, strikeHeld: held.strike, ...tapped };
            pad.poll(input, paused);
            if (paused) break;
            // Un appui bref pendant l'arrêt sur image ne se perd pas.
            if (world.freeze === 0) tapped.paint = tapped.roll = tapped.eat = false;
            tapped.strike = tapped.jump = false;
            const events = step(world, input);
            for (const event of events) react(event);
            sample(world, trace);
            if (trial === 'flawless' && world.art.wounds) {
                conversation = -1;
                world = expedition(route, world.mode, trial, world.art.charms);
                hits.reset();
                drops = [];
                stains = [];
                seal = 1;
                bannerCrane = 0;
                butterfly.x = world.player.x;
                butterfly.y = world.player.y-120;
                trace = [];
                follow(1);
                break;
            }
            if (world.won) break;
        }
        const p = world.player;
        const busy = !p.grounded || Math.abs(p.vx) > 5 || p.strike > 0 || p.eating > 0 || p.hurt > 0;
        mime.waiting = busy ? 0 : mime.waiting + dt;
        mime.dazed = Math.max(0, mime.dazed - dt);
        if (p.roll > 0 && Math.random() < 0.7) splash(p.x - p.facing * 20, p.y - 30, 1, NIGHT.ink, 40);
        for (const d of drops) {
            d.life -= dt;
            d.vy += 900 * dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            // Les gouttes s'écrasent sur la terre, sauf au-dessus du ravin.
            if (d.y > GROUND + 4 && d.vy > 0 && level.solids.some(s => !s.oneWay && d.x > s.x && d.x < s.x + s.w)) d.life = 0;
        }
        drops = drops.filter(d => d.life > 0);
        shake = Math.max(0, shake - dt * 40);
        const fight = fighting(world.foe);
        seal = Math.min(1, Math.max(0, seal + dt * (world.open && !fight ? -0.9 : 2.5)));
        pull += ((fight && portrait() ? 0.66 : 1) - pull) * (1 - Math.exp(-dt * 3));
        veil += ((world.foe.mood === 'asleep' ? 1 : 0) - veil) * (1 - Math.exp(-dt * 3));
        // L'encre s'échappe de lui tant qu'il est en colère.
        if (fight && angry(world.foe) && Math.random() < 0.25) splash(world.foe.x, world.foe.y - 60, 1, NIGHT.ink, 70);
        if (bannerCrane !== Infinity && Math.abs(p.x - level.crane.from) < 260) bannerCrane = 1;

        // Le papillon précède Pip sans jamais sortir de l'écran.
        const goal = nextGoal(world);
        const dx = goal.x - p.x, dy = goal.y - (p.y - 60), far = Math.hypot(dx, dy) || 1, reach = Math.min(150, far);
        // Pendant le combat, il s'abrite derrière Pip : sa lueur masquerait les signes du tigre.
        const lead = fight ? { x: -p.facing * 62, y: -30 } : { x: dx / far * reach, y: dy / far * reach * 0.8 };
        const tx = p.x + lead.x + Math.sin(clock * 1.7) * 16, ty = p.y - 78 + lead.y + Math.sin(clock * 2.9) * 13;
        const ease = 1 - Math.exp(-dt * 3.2);
        if (Math.abs(tx - butterfly.x) > 12) butterfly.facing = tx > butterfly.x ? 1 : -1;
        butterfly.x += (tx - butterfly.x) * ease;
        butterfly.y += (ty - butterfly.y) * ease;
        follow(1 - Math.exp(-dt * 7));
        publish();
    }

    function publish() {
        portal = nearbyPassage(route, world, trial, portal);
        const hud: Hud = {
            rested: world.rested, portal, ink: world.art.ink, ready: world.art.cooldown === 0, wounds: world.art.wounds, charge: world.player.charge, lives: world.player.lives, most: RULES[world.mode].lives, snacks: world.player.snacks, pearls: world.pearls.filter(Boolean).length,
            blots: world.blots.filter(b => b.hp > 0).length, time: world.time, faints: world.faints, foe: fighting(world.foe) ? foeHealth(world.foe) : null,
        };
        // React ne se redessine que si un compteur change, pas à chaque image.
        const key = `${hud.rested}/${hud.portal}/${hud.ink}/${hud.ready}/${hud.wounds}/${Math.floor(hud.time)}/${hud.charge}/${hud.lives}/${hud.most}/${hud.snacks}/${hud.pearls}/${hud.blots}/${hud.faints}/${hud.foe}/${world.won}`;
        if (key === hudKey) return;
        hudKey = key;
        onHud(hud);
    }

    function drawPlane({ tile, w, h, depth }: Plane) {
        const { w: seen, h: tall } = view();
        const offset = still ? camera.x : camera.x * depth;
        const y = GROUND + 60 - h - camera.y * (depth > 1 ? 1 : 0.4 + depth * 0.6) + (depth > 1 ? 120 : 0);
        const stretch = Math.max(1, (tall + 40) / h);
        for (let x = -(((offset % w) + w) % w); x < seen; x += w) c.drawImage(tile, x, Math.min(0, y + h - h * stretch), w, h * stretch);
    }

    function bubble(text: string, x: number, y: number) {
        c.font = '600 16px "Source Sans 3", system-ui, sans-serif';
        c.textAlign = 'center';
        const rows: string[] = [''];
        for (const word of text.split(' ')) {
            const line = `${rows[rows.length - 1]} ${word}`.trim();
            if (c.measureText(line).width > 230) rows.push(word);
            else rows[rows.length - 1] = line;
        }
        const w = Math.max(...rows.map(row => c.measureText(row).width)) + 30, h = rows.length * 21 + 20;
        const { w: seen } = view();
        const left = Math.min(camera.x + seen - w - 10, Math.max(camera.x + 10, x - w / 2));
        c.fillStyle = NIGHT.cream;
        c.beginPath();
        c.roundRect(left, y - h, w, h, 9);
        c.moveTo(x - 9, y - 1);
        c.lineTo(x + 9, y - 1);
        c.lineTo(x, y + 11);
        c.fill();
        c.fillStyle = '#1c1713';
        rows.forEach((row, i) => c.fillText(row, left + w / 2, y - h + 27 + i * 21));
    }

    function drawCast() {
        const door = passage(route,world,trial);
        const right = camera.x + view().w;
        if (door && door.x > camera.x-110 && door.x < right+110) {
            portalFrame(c,door.x,door.to,paper.preview(door.to),portal !== null,still ? 0 : clock);
        }
        const p = world.player;
        const near = (x: number, reach: number) => Math.abs(p.x - x) < reach;
        const { host, batman, lair, gate } = level;
        // Le tigre apaisé accueille Pip chez Sumi ; Sumi l'accueille partout ailleurs.
        if (level.boss !== 'sumi') put(c, sprites.get(world.open ? 'sumiLaugh' : near(host.x, 190) ? 'sumiWave' : 'sumi'), host.x, GROUND + 3, { scale: 0.36, foot: 344 });
        else put(c, sprites.get(near(host.x, 190) ? 'tiger11' : 'tigerSleep'), host.x, GROUND + 4, { scale: 0.62, foot: 213 });
        const cat = !world.rested ? 'nap' : near(batman.x, 130) ? 'boxUp' : 'box';
        // Dans la cachette de Batman, c'est le tigre qui garde une place au chaud.
        if (level.boss === 'batman') put(c, sprites.get(near(batman.x, 130) ? 'tiger11' : 'tigerSleep'), batman.x, GROUND + 4, { scale: 0.62, foot: 213 });
        else {
            put(c, sprites.get(cat, catSilk.game ? catSilk.mask : 'off'), batman.x, GROUND + 4, { scale: 0.27, foot: 378 });
            if (catSilk.game) silk(c,'cat',false,batman.x,GROUND-15,-1,.58,0,true);
        }
        if (gate.x > camera.x-140 && gate.x < right+140) {
            paintGate(c, gate.x, seal, still ? 0 : clock, '封');
            gateDetails(c,gate.x,still ? 0 : clock,glazes[route],seal);
        }
        if (lair.x < camera.x - 240 || lair.x > camera.x + view().w + 240) return;
        if (level.boss === 'tiger') paintLair(c, lair.x);
        else if (level.boss === 'dragon') paintAltar(c, lair.x, clock, still);
        else if (level.boss === 'batman') paintBoxes(c, lair.x);
        else paintStall(c, lair.x, clock, still);
    }

    /** Gardien hors de l'écran : ses yeux restent au bord, du côté d'où il viendra. */
    function drawEyes(w: number) {
        const { foe } = world;
        const right = foe.x - 60 > camera.x + w;
        if (!fighting(foe) || foe.mood === 'doubles' || (!right && foe.x + 60 > camera.x)) return;
        c.fillStyle = angry(foe) ? NIGHT.vermillon : NIGHT.gold;
        for (const gap of [-9, 9]) {
            c.beginPath();
            c.ellipse((right ? camera.x + w - 28 : camera.x + 28) + gap, foe.y - 74, 6, 3.5, gap > 0 ? -0.3 : 0.3, 0, Math.PI * 2);
            c.fill();
        }
    }

    function drawCrane() {
        const { crane } = world;
        const beat = [0, 1, 2, 3][Math.floor(clock * 6) % 4];
        // Les quatre dessins n'ont pas la même hauteur de dos : on cale le dos, pas les pattes.
        const back = [174, 176, 158, 178][beat];
        put(c, sprites.get(`fly${beat}`), crane.x, crane.y + 6, { scale: 0.62, foot: back }, crane.facing);
    }

    let conversation = -1;
    function drawTalk() {
        const p = world.player;
        const { host } = level, scene = lines.scenes[route];
        const visiting = Math.abs(p.x - host.x) < 190;
        if (!visiting) conversation = -1;
        else if (conversation < 0) conversation = world.time;
        if (portal !== null) return;
        if (canBloom(world)) {
            bubble(lines.sprout,world.tree.x,GROUND-203);
            return;
        }
        if (visiting) {
            const reply = world.time - conversation >= Math.max(3.2, scene.host.length * .06);
            bubble(reply ? scene.reply : scene.host, reply ? p.x : host.x, GROUND - (level.detour ? 170 : level.boss === 'sumi' ? 112 : 146));
        }
        else if (world.rested && Math.abs(p.x - level.batman.x) < 130) bubble(scene.rest, level.batman.x, GROUND - 170);
        else if (!world.tree.bloomed && bannerCrane === 1 && Math.abs(p.x - level.crane.from) < 260 && p.x < level.crane.from) bubble(lines.crane, world.crane.x, world.crane.y - 128);
    }

    function draw() {
        const { w, h } = view();
        const { foe } = world;
        const scale = dpr * zoom * pull;
        c.setTransform(scale, 0, 0, scale, 0, 0);
        const moon = { x: w * 0.68 - (still ? 0 : camera.x * 0.03), y: h * (portrait() ? 0.2 : 0.25), r: Math.min(w, h) * 0.105 };
        const painted = paper.draw(c,w,h,camera.x / Math.max(1,level.width-w),still,clock);
        if (!painted) {
            paintSky(c, w, h, moon, skies[route]);
            if (level.boss === 'batman') paintEars(c, moon);
        }
        // Dans son propre chapitre, il quitte le ciel dès qu'il descend se battre.
        if (sprites.dragon && !still && route !== 3 && route !== 6 && (foe.kind !== 'dragon' || foe.mood === 'asleep')) {
            // Le dragon passe devant la lune de temps en temps, et quand le torii s'ouvre.
            const flight = (clock - dragonAt) / 11;
            if (flight > 3.2) dragonAt = clock;
            if (flight > 0 && flight < 1) drawDragon(c, sprites.dragon, w * 1.1 - flight * (w + 760), moon.y - 46 + Math.sin(flight * 5) * 26, 0.62, clock);
        }
        if (!painted && route === 0) for (const plane of planes.back) {
            drawPlane(plane);
            const mist = c.createLinearGradient(0, h * 0.35, 0, h);
            mist.addColorStop(0, 'rgba(140,162,158,0)');
            mist.addColorStop(1, 'rgba(150,172,166,.3)');
            c.fillStyle = mist;
            c.fillRect(0, 0, w, h);
        }
        c.save();
        if (!still) {
            mist(c,w,h,camera.x,clock,route);
            weather(c,w,h,camera.x,clock,route,world.player,camera.y);
            // Les silhouettes du combat restent lisibles devant les papiers les plus clairs.
            if (veil < .99) {
                c.fillStyle = 'rgba(11,15,36,' + ((1-veil)*(angry(foe) ? .27 : .16)) + ')';
                c.fillRect(0,0,w,h);
            }
        }
        storm(c,world.marks[0],w,h,camera.x,still);
        const jolt = still ? 0 : shake;
        c.translate(-camera.x + (Math.random() - 0.5) * jolt, -camera.y + (Math.random() - 0.5) * jolt);
        for (const wind of level.winds ?? []) drawWind(c, wind, blowing(world.time), clock, still);
        for (const pole of level.poles) drawPole(c, pole.x, pole.top);
        river(c,world,camera.x-20,camera.x+w+20,still ? 0 : clock,route);
        orchard(c,world,camera.x,camera.x+w);
        for (const x of [56, level.gate.x-196]) {
            if (x > camera.x-110 && x < camera.x+w+145) landmark(c,x,route,still ? 0 : clock);
        }
        for (const solid of level.solids) {
            const edge = solid.x + solid.w;
            if (solid.y===GROUND && edge<level.width && edge>camera.x-170 && edge<camera.x+w+140) {
                bank(c,solid,route,still ? 0 : clock);
            }
        }
        drawCast();
        drawCrane();
        if (!still) reeds(c,level,world.player,camera.x,w,clock,route);
        paintGround(c, camera.x - 60, camera.x + w + 60);
        c.fillStyle = 'rgba(0,0,0,.75)';
        for (const { x, r } of stains) {
            c.beginPath();
            c.ellipse(x, GROUND + 3, r, 6, 0, 0, Math.PI * 2);
            c.fill();
        }
        level.solids.forEach((solid, i) => { if (solid.trick) drawTrick(c, solid, world.tricks[i], clock, still, route); });
        for (const shoot of world.shoots) if (!shoot.taken) drawShoot(c, shoot.x, GROUND, still ? 0 : clock);
        level.pearls.forEach((pearl, i) => { if (!world.pearls[i]) drawPearl(c, pearl.x, pearl.y, still ? 0 : clock); });
        techniques(c,world,still ? 0 : clock,route);
        const shadow = ghost[Math.floor(world.time*10)];
        if (shadow) {
            c.save();
            c.globalAlpha = .32;
            put(c,sprites.get('stand'),shadow[0],shadow[1],{ scale: .262, foot: 409 },shadow[2] > 0 ? 1 : -1);
            c.restore();
        }
        world.blots.forEach((blot, i) => { if (blot.hp > 0) drawBlot(c, blot, still ? 0 : clock, i * 2.1); });
        if (foe.kind === 'tiger') drawTiger(c, sprites, foe, angry(foe), clock, still);
        else if (foe.kind === 'dragon') { if (sprites.serpent) drawSerpent(c, sprites.serpent, foe, angry(foe), clock, still); }
        else if (foe.kind === 'batman') drawCat(c, sprites, foe, angry(foe), clock, still, catSilk);
        else drawSumi(c, sprites, foe, angry(foe), clock, still);
        drawPip(c, sprites, world.player, clock, world.won, mime, pipSilk, still);
        drawEyes(w);
        hits.draw(c,clock);
        for (const d of drops) {
            c.fillStyle = d.color;
            c.globalAlpha = Math.min(1, d.life * 3);
            c.beginPath();
            c.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            c.fill();
        }
        c.globalAlpha = 1;
        if (!world.won) drawButterfly(c, butterfly.x, butterfly.y, butterfly.facing, clock);
        c.restore();
        // Les tiges du premier plan resteraient devant l'action sur un écran étroit, et cacheraient les attaques du tigre.
        if (route === 0 && vw / zoom > 700 && veil > 0.02) {
            c.globalAlpha = 0.21 * veil;
            drawPlane(planes.front);
            c.globalAlpha = 1;
        }
        if (!still) canopy(c,w,h,camera.x,clock,route,veil);
        c.translate(-camera.x, -camera.y);
        if (entering && clock < .54 && !still) {
            crossing(c,world.player.x,world.player.y-50,Math.max(w,h),glazes[route],clock);
        }
        if (!paused) drawTalk();
        if (cinema > 0 && !still) {
            const bars = Math.min(1,cinema*3) * h * 0.054;
            c.fillStyle = '#07090c';
            c.fillRect(camera.x,camera.y,w,bars);
            c.fillRect(camera.x,camera.y+h-bars,w,bars);
        }
    }

    // L'écran titre montre le paysage, sans démarrer le chrono ni réveiller les ennemis.
    const preview = (now: number) => {
        frame = requestAnimationFrame(preview);
        if (document.hidden || now - last < 1000/24) return;
        clock += Math.min(.09,(now-last)/1000);
        last = now;
        draw();
    };
    const tick = (now: number) => {
        frame = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        advance(dt);
        draw();
    };
    const pause = (on: boolean) => {
        if (on === paused) return;
        paused = on;
        cancelAnimationFrame(frame);
        if (on) {
            Object.assign(tapped, { jump: false, roll: false, strike: false, paint: false, eat: false });
            world.player.rollBuffer = world.player.pending = world.player.buffer = 0;
            return;
        }
        pad.resume();
        last = performance.now();
        frame = requestAnimationFrame(tick);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    measure();
    camera.lead = 80;
    publish();
    draw();
    if (!still) frame = requestAnimationFrame(preview);

    return {
        held,
        press: action => { if (!paused) tapped[action] = true; },
        result: () => ({ seconds: world.time, wounds: world.art.wounds, ghost: trace.slice() }),
        restart: (index, challenge, charms, record, travel) => {
            const origin = route;
            if (travel && !world.won && trial === 'story') visits.set(route, { world, trace });
            const saved = travel && challenge === 'story' ? visits.get(index) : undefined;
            visits.delete(index);
            conversation = -1;
            entering = travel && portal === index;
            portal = null;
            route = index;
            trial = challenge;
            const next = ROUTES[index];
            if (next !== level) {
                level = next;
                void paper.load(route).then(() => { if (paused && route === index) draw(); });
                paintGround = drawn(level);
            }
            const mode = world.mode;
            world = saved?.world ?? expedition(route, mode, trial, charms);
            if (travel && trial === 'story' && !saved && origin === route + 4) {
                Object.assign(world.player, { x: next.batman.x, y: GROUND });
                world.player.safe = { x: next.batman.x, y: GROUND };
            }
            changeMode(world, mode);
            trace = saved?.trace ?? [];
            ghost = record;
            hits.reset();
            drops = [];
            stains = [];
            mime = { waiting: 0, dazed: 0 };
            seal = pull = veil = 1;
            cinema = clock = shake = spare = bannerCrane = 0;
            dragonAt = 6;
            butterfly.x = world.player.x + 80;
            butterfly.y = level.start.y - 140;
            camera.lead = 80;
            hudKey = '';
            Object.assign(tapped, { jump: false, roll: false, strike: false, paint: false, eat: false });
            follow(1);
            publish();
        },
        dress: (pip,cat) => {
            pipSilk = pip;
            catSilk = cat;
            if (paused) draw();
        },
        setMode: mode => {
            changeMode(world, mode);
            publish();
        },
        pause,
        destroy: () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        },
    };
}
