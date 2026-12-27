import { createGilding, rockWarning } from './gilding';
import { burst, dry, paintBank, paintParticles, paintPearls, paintStick, paintShadow, paintTailwind, paintTrail, pointToPearl, type Drop } from './effects';
import { body, SPINE, type DragonBody } from '@/features/dragon/dragon-mesh';
import { crest, face } from '@/features/dragon/guardian-ink';
import { seeded } from '@/lib/ink/ink-brush';
import { WORLD_W, WORLD_H, TURN, smooth, lay, flightSpeed, type Mountain, type Random } from './simulation';
import { createFlight, HEAD_SEGMENTS, COMBO_MS, GRAZE_MS, REFORM_MS, SEGMENTS, type DragonEvent, type Flight } from './flight';
import { autopilot } from './pilot';
import { flightControls } from './controls';
import { FINALE_MS, paintFinale, victoryArt } from './finale';
import { rider } from './rider';
import { mix, mixInk, css, easel, loadPaintings, type Paintings } from './landscape';
import { createCountry } from './country';
import { createLens, lookWithin } from './perspective';
import { createVision, seeDrops } from './vision';
import { paintBolts, paintOmens } from './tempest';
import { FLIGHT_RULES, type Mode } from './rules';
import { SKIES, type SkyName } from './skies';

/**
 * « Le Dragon céleste », cinquième défi de Sumi : le jeu à l'écran, en Canvas 2D (plus le corps en WebGL).
 *
 * Le dragon du ciel (le même dessin que sur l'accueil et la 404, dragon-mesh.ts) survole un pays de montagnes
 * au lavis, vu de dessus et un peu de biais. Les règles vivent ailleurs : la partie dans flight.ts, les commandes
 * dans controls.ts. Ici, la boucle, la caméra et le dessin.
 *
 * Trois calques : le sol (papier, montagnes précalculées, ombre, perles, traînée, crête), le corps (WebGL),
 * l'air (tête, gouttelettes, brumes, lumière du jour ou de la nuit).
 */

export type { DragonEvent };
export type DragonHud = {
    arcade: boolean; score: number; combo: number; comboLeft: number; grazes: number; grazeLeft: number;
    pearls: number; lives: number; spirit: number; time: number; night: number; helpBelow: boolean;
};
export type DragonOptions = {
    /** Le thème du site : la partie part du jour vers la nuit, ou de la nuit vers l'aube. */
    dark: boolean;
    goal: number;
    onEvent: (event: DragonEvent) => void;
    onHud: (hud: DragonHud) => void;
    /** Le bouton Start de la manette, en plein vol. */
    onPause: () => void;
};
export type DragonGame = {
    /** Peint un pays neuf sous ce ciel : le dragon s'y promène en attendant la partie. */
    start: (sky: SkyName) => Promise<void>;
    /** Donne les commandes au joueur ; après une partie, ou sous un autre ciel, dans un pays neuf. */
    play: (sky: SkyName, mode: Mode, arcade: boolean) => void;
    /** Arrête le temps (menu ouvert). */
    pause: (on: boolean) => void;
    /** Écoute déjà le joueur pendant le compte à rebours, avant de relancer le temps. */
    ready: () => void;
    destroy: () => void;
    /** Position à l'écran du dragon (pour que l'encre s'y retire en premier). */
    spawnPoint: () => { x: number; y: number };
};

const DAY_INK: [number, number, number] = [0.16, 0.13, 0.11];
const NIGHT_INK: [number, number, number] = [0.86, 0.79, 0.68];
const GOLD_INK: [number, number, number] = [0.80, 0.55, 0.16];

export function celestialDragon(
    layers: { ground: HTMLCanvasElement; flesh: HTMLCanvasElement; air: HTMLCanvasElement },
    options: DragonOptions,
): DragonGame {
    const { ground, flesh, air } = layers;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const g = ground.getContext('2d', { alpha: false })!;
    const a = air.getContext('2d')!;
    const gl = flesh.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    const controls = flightControls(air, options.onPause);
    const pip = rider();
    const victory = victoryArt(!options.dark);
    /** Sans WebGL, la même colonne vertébrale se trace au pinceau. */
    const brush = new Float32Array(2 * (SEGMENTS + 1));

    let dragon: DragonBody | null = null;
    let drawing: HTMLImageElement | null = null;
    let art: Promise<unknown> | null = null;
    let paintings: Paintings | null = null;
    const embody = () => { dragon = gl && drawing && !gl.isContextLost() ? body(gl, drawing) : null; };
    const loadDragon = async () => {
        const image = new Image();
        image.src = '/yokai/dragon-vol.webp';
        await image.decode();
        drawing = image;
        embody();
    };
    // Sans son dessin, le dragon se trace au pinceau ; sans les peintures, les crêtes se posent au lavis.
    const loadArt = () => {
        pip.load();
        return art ??= Promise.allSettled([loadDragon(), loadPaintings().then(sheets => { paintings = sheets; })]);
    };
    // Un téléphone reprend parfois la carte graphique à un onglet en veille : le pinceau tient le relais.
    const onLost = (event: Event) => {
        event.preventDefault();
        dragon = null;
        redraw();
    };
    const onRestored = () => {
        embody();
        redraw();
    };
    flesh.addEventListener('webglcontextlost', onLost);
    flesh.addEventListener('webglcontextrestored', onRestored);

    // Écran : zoom (le monde paraît plus petit sur téléphone), densité de pixels plafonnée pour Safari et Firefox.
    let vw = 0, vh = 0, dpr = 1, zoom = 1;
    function measure() {
        vw = air.clientWidth || window.innerWidth;
        vh = air.clientHeight || window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, vw < 700 ? 2 : 1.5);
        zoom = Math.min(1.25, Math.max(0.58, Math.min(vw / 980, vh / 640)));
        for (const canvas of [ground, flesh, air]) {
            canvas.width = Math.round(vw * dpr);
            canvas.height = Math.round(vh * dpr);
        }
    }

    let random: Random = seeded(1);
    let peaks: Mountain[] = [];
    let flight: Flight;
    let country: ReturnType<typeof createCountry>;
    let skyName: SkyName = 'moon';
    let mode: Mode = 'normal';
    let drops: Drop[] = [];
    let flies: { x: number; y: number; phase: number }[] = [];
    let paused = true;

    let gilding = createGilding();
    function emit(event: DragonEvent) {
        pip.react(event, flight.clock);
        if (!reduced.matches) gilding.react(event,flight);
        if (event === 'crash' || event === 'tail') drops.push(...burst(flight, flightSpeed(flight.eaten), random));
        // Le compteur précède l'événement : la note de koto suit le nombre de perles affiché.
        publish();
        options.onEvent(event);
    }

    function build() {
        random = seeded((Date.now() & 0xffff) + 7);
        peaks = lay(random);
        country = createCountry(skyName, peaks, paintings, Math.min(.8, zoom * dpr), random);
        flies = Array.from({ length: 26 }, () => ({ x: random() * WORLD_W, y: random() * WORLD_H, phase: random() * 100 }));
        drops = [];
        gilding = createGilding();
        pip.settle();
        const { lives, pace } = FLIGHT_RULES[mode];
        flight = createFlight({ goal: options.goal, lives, pace, danger: SKIES[skyName].danger, peaks, random, emit, still: () => reduced.matches });
    }

    // Pilote automatique (développement seulement : vidéos et tests).
    let piloted = false;
    if (process.env.NODE_ENV !== 'production') {
        (window as unknown as { __celestial?: object }).__celestial = {
            autopilot: (on: boolean) => { piloted = on; },
            eat: (count: number) => { flight.eaten = Math.min(options.goal - 1, flight.eaten + count); },
            lives: (count: number) => { flight.lives = count; },
        };
    }
    function wanted() {
        const heading = controls.heading(toScreen());
        if (flight.stroll || piloted) return autopilot(flight, peaks);
        return heading === null ? null : lens.heading(heading, flight.head);
    }

    // --- Caméra ---
    /** Le point du pays au centre de l'écran, et la perspective qui en découle. */
    const look = { x: 0, y: 0 };
    let lens = createLens(look, 1, 1);
    const see = createVision();
    const EDGE = 60;
    const within = (x: number, y: number) => lookWithin({ x, y }, vw / zoom, vh / zoom, { w: WORLD_W, h: WORLD_H }, EDGE);
    /** Où se tient le dragon à l'écran : pendant la promenade, le menu lui laisse la gauche (ou le haut en portrait). */
    const place = () => {
        if (!flight.stroll) return { x: 0.5, y: 0.5 };
        return vw > 760 && vw > vh ? { x: 0.3, y: 0.63 } : { x: 0.5, y: 0.42 };
    };
    /** Le regard qui met ce point à la place du dragon. */
    function aim(x: number, y: number) {
        const at = place();
        const view = createLens({ x: 0, y: 0 }, vw / zoom, vh / zoom);
        const offset = view.find(vw / zoom * at.x, vh / zoom * at.y);
        return within(x - offset.x, y - offset.y);
    }
    function frameDragon() {
        Object.assign(look, aim(flight.head.x, flight.head.y));
        lens = createLens(look, vw / zoom, vh / zoom);
    }
    function toScreen() {
        const rect = air.getBoundingClientRect();
        const at = lens.see(flight.head.x, flight.head.y);
        return { x: rect.left + at.x * zoom, y: rect.top + at.y * zoom };
    }
    /** En avance sur le dragon, bornée au pays ; à la victoire, elle rejoint l'astre et passe à la verticale. */
    function follow(dt: number, center: number) {
        const { head, heading, orbit } = flight;
        const lead = 90;
        const speed = 1 - 0.92 ** (dt * 0.06);
        const goal = aim(head.x + Math.cos(heading) * lead, head.y + Math.sin(heading) * lead);
        look.x += (mix(goal.x, orbit.x, center) - look.x) * speed;
        look.y += (mix(goal.y, orbit.y, center) - look.y) * speed;
        lens = createLens(look, vw / zoom, vh / zoom, 1 - center);
    }

    // --- Rendu ---
    function cycle() {
        const laps = flight.eaten / options.goal;
        const progress = flight.arcade ? 1 - Math.abs(1 - laps % 2) : laps;
        const t = smooth(progress + (flight.state === 'won' ? smooth((flight.clock - flight.stateAt) / 1500) * 0.05 : 0));
        return options.dark ? 1 - t * 0.72 : t;
    }

    /** La lumière du bord de l'écran, préparée au huitième : elle ne change qu'avec l'heure ou la taille de l'écran. */
    let rim: { key: string; art: HTMLCanvasElement } | null = null;
    function vignette(W: number, H: number, color: string) {
        const key = `${W}×${H} ${color}`;
        if (rim?.key === key) return rim.art;
        const p = easel(W / 8, H / 8);
        const { width: w, height: h } = p.canvas;
        const light = p.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.6);
        light.addColorStop(0, 'rgba(0,0,0,0)');
        light.addColorStop(1, color);
        p.fillStyle = light;
        p.fillRect(0, 0, w, h);
        rim = { key, art: p.canvas };
        return rim.art;
    }

    function render(dt = 0) {
        const { clock, state, spin, roll } = flight;
        const n = cycle();
        const night = smooth((n - 0.35) / 0.5);
        // L'encre du dragon bascule vite : au crépuscule, elle ne se fond pas dans le pays.
        const inkTone = mixInk(DAY_INK, NIGHT_INK, smooth((n - 0.52) / 0.12));
        const spirit = flight.spirit();
        const spiritFade = spirit ? Math.min(1, (flight.spiritUntil - clock) / 900) : 0;
        const flicker = !reduced.matches && spirit && flight.spiritUntil - clock < 1400 ? 0.5 + 0.5 * Math.cos(clock / 60) : 1;
        const finale = state === 'won' && !reduced.matches;
        const age = clock - flight.stateAt;
        const center = finale ? smooth(age / 850) : 0;
        follow(dt, center);
        const seen = see(flight, lens);
        const { head, angles, steps, spineX, spineY } = seen;
        const R = zoom * dpr;

        // De face, le corps garde un peu d'épaisseur au lieu de disparaître.
        const r = roll < 0 ? Math.min(-0.12, roll) : Math.max(0.12, roll);
        const visible = state !== 'scattered' && state !== 'lost';
        const born = state === 'reforming' ? smooth(age / REFORM_MS) : finale ? 1 - smooth((age - 2520) / 760) : 1;
        const bank = !reduced.matches && state === 'flying' ? smooth((Math.abs(spin) / TURN - .36) / .56) : 0;
        // Le ciel garde son mouvement tant que le jeu n'est pas en mouvement réduit.
        const beat = reduced.matches ? 0 : clock;
        g.setTransform(R, 0, 0, R, 0, 0);
        country.paint(g, lens, flight.winds, clock, beat, night, 1 - .4 * center);
        const s = seen.scale();
        if (finale) paintFinale(g, seen, victory, age, night);
        paintOmens(g, lens, flight, reduced.matches);
        paintBank(g, seen, bank, inkTone);
        paintTrail(g, seen, inkTone);
        paintTailwind(g, seen, beat);
        paintPearls(g, seen.pearls, clock, night, inkTone, beat);
        if (beat) gilding.rings(g,lens,clock);
        if (visible && born > 0.2) paintShadow(g, seen, country.light(night).deep, born * (1 - .7 * center));

        // Corps (WebGL) : un seul dessin plié le long de la colonne.
        const tint = spirit ? mixInk(inkTone, GOLD_INK, 0.75 * spiritFade * flicker) : inkTone;
        if (gl) {
            if (dragon && visible) {
                const S = s * R;
                const hx = head.x * R, hy = head.y * R;
                const [ax, ay] = SPINE.anchor;
                dragon.bend(angles, steps, tint, [ax - hx / S, ay - hy / S, flesh.width / S, flesh.height / S], born, 0, r);
            } else {
                gl.clearColor(0, 0, 0, 0);
                gl.clear(gl.COLOR_BUFFER_BIT);
            }
        }
        // Crête (sous le corps, sur le calque du sol) et tête (au-dessus, sur le calque de l'air).
        a.setTransform(1, 0, 0, 1, 0, 0);
        a.clearRect(0, 0, air.width, air.height);
        a.setTransform(R, 0, 0, R, 0, 0);
        if (visible) {
            // Sans WebGL, même colonne vertébrale, même crinière et même cavalier.
            const spine = dragon?.spine ?? brush;
            if (!dragon) {
                a.save();
                a.strokeStyle = css(tint);
                a.globalAlpha = born;
                a.lineCap = 'round';
                for (let i = 0; i <= SEGMENTS; i++) {
                    brush[i * 2] = SPINE.anchor[0] + (spineX[i] - head.x) / s;
                    brush[i * 2 + 1] = SPINE.anchor[1] + (spineY[i] - head.y) / s;
                    if (!i) continue;
                    a.lineWidth = (4 + 26 * (1 - (i / SEGMENTS) ** 3)) * s;
                    a.beginPath();
                    a.moveTo(spineX[i - 1], spineY[i - 1]);
                    a.lineTo(spineX[i], spineY[i]);
                    a.stroke();
                }
                a.restore();
            }
            g.save();
            g.translate(head.x, head.y);
            g.scale(s, s);
            g.globalAlpha = 0.9 * born;
            g.fillStyle = css(tint);
            crest(g, spine, clock, r);
            g.restore();
            a.save();
            a.translate(head.x, head.y);
            a.scale(s, s);
            a.globalAlpha = born;
            a.fillStyle = css(tint);
            const turn = angles[HEAD_SEGMENTS];
            a.rotate(turn);
            a.scale(1, r);
            a.rotate(-turn);
            const flash = clock - flight.goldenEaten < 900 ? 4310 + (clock - flight.goldenEaten) : 500 + (clock % 3000);
            face(a, spine, clock, 1, night > 0.5, 0, flash);
            a.restore();
            gilding.scales(a,seen,skyName,born,reduced.matches);
            pip.paint(a, seen, { bank, born, tint, still: !beat });
            if (spirit) {
                // Halo doré autour de la tête.
                const glow = a.createRadialGradient(head.x, head.y, 0, head.x, head.y, 80 * s + 30);
                glow.addColorStop(0, `rgba(255,205,110,${0.35 * spiritFade * flicker})`);
                glow.addColorStop(1, 'rgba(255,205,110,0)');
                a.fillStyle = glow;
                a.fillRect(head.x - 120, head.y - 120, 240, 240);
            }
            if (!flight.stroll && !finale) gilding.cloak(a,seen,reduced.matches);
        }
        // L'esprit doré traverse la roche : lui seul reste toujours devant.
        if (visible && !spirit && !finale) country.paintFront(a, lens, flight.spineX, flight.spineY, night);
        rockWarning(a,flight,peaks,lens);
        paintParticles(a, seeDrops(drops, lens), flies.map(fly => ({ ...fly, ...lens.see(fly.x, fly.y) })), beat, night, inkTone, lens);
        paintBolts(a, lens, flight, reduced.matches);
        country.paintAir(a, look, R, dpr, beat, night);
        // Lumière : vignette chaude au crépuscule, froide la nuit.
        a.setTransform(1, 0, 0, 1, 0, 0);
        const W = air.width, H = air.height;
        const dusk = Math.max(0, 1 - Math.abs(n - 0.5) * 3);
        a.drawImage(vignette(W, H, night > 0.5 ? `rgba(4,6,18,${(0.5 * night).toFixed(3)})` : `rgba(${Math.round(120 + 80 * dusk)},${Math.round(60 + 20 * dusk)},40,${(0.12 + 0.18 * dusk).toFixed(3)})`), 0, 0, W, H);

        // Une perle et deux traits de pinceau indiquent la cible la plus proche hors champ.
        if (!flight.stroll && (state === 'flying' || state === 'reforming')) {
            a.setTransform(dpr, 0, 0, dpr, 0, 0);
            pointToPearl(a, seen.pearls, head, { x: 0, y: 0 }, zoom, vw, vh, inkTone);
            const stick = controls.stick();
            if (stick) paintStick(a, stick, inkTone);
        }
    }

    // --- Boucle ---
    let frame = 0;
    let ready = false;
    let generation = 0;
    let last = 0;
    let lastHud = 0;
    let helpBelow = false;
    function publish() {
        const { eaten: pearls, lives, playTime: time, spiritUntil, clock } = flight;
        // Sur téléphone, ne déplacer l'aide que si le dragon change franchement de moitié.
        if (!pearls && time < 4000) {
            const y = lens.see(flight.head.x,flight.head.y).y / lens.h;
            helpBelow = y < (helpBelow ? .55 : .43);
        }
        const { arcade, score, combo, comboUntil, grazes, grazeUntil, goldenEaten } = flight;
        options.onHud({
            arcade, score, combo, comboLeft: combo ? (comboUntil - clock) / COMBO_MS : 0,
            grazes, grazeLeft: grazes ? (grazeUntil - clock) / GRAZE_MS : 0,
            pearls, lives, helpBelow, time, night: cycle(),
            spirit: flight.spirit() ? (spiritUntil - clock) / (spiritUntil - goldenEaten) : 0,
        });
    }
    const over = () => flight.state === 'lost' || (flight.state === 'won' && (reduced.matches || flight.clock - flight.stateAt >= FINALE_MS));
    function tick(now: number) {
        // La fermeture du rouleau suit le temps réel, même si le navigateur saute des images.
        const dt = Math.min(flight.state === 'won' ? 180 : 50, Math.max(0, now - (last || now)));
        last = now;
        const target = wanted();
        // Le bouton Start vient peut-être d'arrêter le temps.
        if (paused) return;
        drops = dry(drops, dt);
        flight.step(dt, target);
        render(dt);
        if (now - lastHud > 120) {
            lastHud = now;
            publish();
        }
        if (!over()) run();
    }
    function run() {
        cancelAnimationFrame(frame);
        if (!paused && ready) frame = requestAnimationFrame(tick);
    }
    /** Hors de la boucle, une image à la fois. */
    function redraw() {
        if (ready && (paused || over())) render();
    }

    const onResize = () => {
        measure();
        frameDragon();
        redraw();
    };
    window.addEventListener('resize', onResize);

    function rebuild() {
        measure();
        build();
        frameDragon();
        last = 0;
        publish();
    }

    return {
        async start(sky) {
            const id = ++generation;
            ready = false;
            cancelAnimationFrame(frame);
            await loadArt();
            if (generation !== id) return;
            skyName = sky;
            rebuild();
            ready = true;
            render();
            run();
        },
        play(sky, nextMode, arcade) {
            const fresh = flight.stroll && sky === skyName && nextMode === mode;
            skyName = sky;
            mode = nextMode;
            if (!fresh) rebuild();
            flight.begin(arcade);
            publish();
            paused = false;
            controls.arm(true);
            last = 0;
            run();
        },
        pause(on) {
            if (paused === on) return;
            paused = on;
            // À la reprise, le joueur tient peut-être déjà son cap depuis le compte à rebours.
            if (on) controls.arm(false);
            last = 0;
            cancelAnimationFrame(frame);
            run();
        },
        ready: () => controls.arm(true),
        spawnPoint: toScreen,
        destroy() {
            generation++;
            ready = false;
            paused = true;
            cancelAnimationFrame(frame);
            controls.destroy();
            if (process.env.NODE_ENV !== 'production') delete (window as unknown as { __celestial?: object }).__celestial;
            window.removeEventListener('resize', onResize);
            flesh.removeEventListener('webglcontextlost', onLost);
            flesh.removeEventListener('webglcontextrestored', onRestored);
        },
    };
}
