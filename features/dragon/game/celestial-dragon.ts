import { burst, dry, paintBank, paintParticles, paintPearls, paintStick, paintTrail, pointToPearl, type Cloud, type Drop } from './effects';
import { body, SPINE, type DragonBody } from '@/features/dragon/dragon-mesh';
import { crest, face } from '@/features/dragon/guardian-ink';
import { seeded } from '@/lib/ink/ink-brush';
import { WORLD_W, WORLD_H, TURN, smooth, lay, flightSpeed, type Mountain, type Random } from './simulation';
import { createFlight, HEAD_SEGMENTS, REFORM_MS, SEGMENTS, SPIRIT_MS, type DragonEvent, type Flight } from './flight';
import { autopilot } from './pilot';
import { flightControls } from './controls';
import { FINALE_MS, paintFinale } from './finale';
import { rider } from './rider';
import { mix, mixInk, css, paperAt, paintLand, paintCloud, victoryArt } from './landscape';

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
export type DragonHud = { pearls: number; lives: number; spirit: number; time: number; night: number };
export type DragonOptions = {
    /** Le thème du site : la partie part du jour vers la nuit, ou de la nuit vers l'aube. */
    dark: boolean;
    goal: number;
    lives: number;
    onEvent: (event: DragonEvent) => void;
    onHud: (hud: DragonHud) => void;
    /** Le bouton Start de la manette, en plein vol. */
    onPause: () => void;
};
export type DragonGame = {
    /** Peint un pays neuf : le dragon s'y promène en attendant la partie. */
    start: () => Promise<void>;
    /** Donne les commandes au joueur ; après une partie, dans un pays neuf. */
    play: () => void;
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
    let art: Promise<void> | null = null;
    const embody = () => { dragon = gl && drawing && !gl.isContextLost() ? body(gl, drawing) : null; };
    const loadArt = () => art ??= (async () => {
        pip.load();
        const image = new Image();
        image.src = '/yokai/dragon-vol.webp';
        await image.decode();
        drawing = image;
        embody();
    })();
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
    let vw = 0, vh = 0, dpr = 1, zoom = 1, landScale = 1;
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
    let dayLand: HTMLCanvasElement | null = null;
    let nightLand: HTMLCanvasElement | null = null;
    let clouds: (Cloud & { art: HTMLCanvasElement })[] = [];
    let drops: Drop[] = [];
    let flies: { x: number; y: number; phase: number }[] = [];
    let paused = true;

    function emit(event: DragonEvent) {
        pip.react(event, flight.clock);
        if (event === 'crash' || event === 'tail') drops.push(...burst(flight, flightSpeed(flight.eaten), random));
        // Le compteur précède l'événement : la note de koto suit le nombre de perles affiché.
        publish();
        options.onEvent(event);
    }

    function build() {
        random = seeded((Date.now() & 0xffff) + 7);
        peaks = lay(random);
        landScale = Math.min(1.25, zoom * dpr);
        dayLand = paintLand(peaks, DAY_INK, false, landScale, seeded(11));
        nightLand = paintLand(peaks, NIGHT_INK, true, landScale, seeded(11));
        clouds = Array.from({ length: 7 }, (_, i) => {
            const w = 360 + random() * 380, h = 150 + random() * 120;
            return { x: random() * WORLD_W, y: random() * WORLD_H, w, h, drift: 6 + random() * 10, seed: i * 31 + 5, art: paintCloud(Math.round(w / 2), Math.round(h / 2), i * 31 + 5) };
        });
        flies = Array.from({ length: 26 }, () => ({ x: random() * WORLD_W, y: random() * WORLD_H, phase: random() * 100 }));
        drops = [];
        pip.settle();
        flight = createFlight({ goal: options.goal, lives: options.lives, peaks, random, emit, still: () => reduced.matches });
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
        return flight.stroll || piloted ? autopilot(flight, peaks) : heading;
    }

    // --- Caméra ---
    const cam = { x: 0, y: 0 };
    const clampTo = (value: number, view: number, world: number) => view >= world ? (world - view) / 2 : Math.max(0, Math.min(world - view, value));
    const clampX = (x: number) => clampTo(x, vw / zoom, WORLD_W);
    const clampY = (y: number) => clampTo(y, vh / zoom, WORLD_H);
    /** Où se tient le dragon à l'écran : pendant la promenade, le menu lui laisse la gauche (ou le haut en portrait). */
    const place = () => {
        if (!flight.stroll) return { x: 0.5, y: 0.5 };
        return vw > 760 && vw > vh ? { x: 0.3, y: 0.5 } : { x: 0.5, y: 0.36 };
    };
    function frameDragon() {
        const at = place();
        cam.x = clampX(flight.head.x - vw / zoom * at.x);
        cam.y = clampY(flight.head.y - vh / zoom * at.y);
    }
    function toScreen() {
        const rect = air.getBoundingClientRect();
        return { x: rect.left + (flight.head.x - cam.x) * zoom, y: rect.top + (flight.head.y - cam.y) * zoom };
    }
    /** En avance sur le dragon, bornée au pays ; à la victoire, elle rejoint l'astre. */
    function follow(dt: number, center: number) {
        const { head, heading, orbit } = flight;
        const viewW = vw / zoom, viewH = vh / zoom;
        const at = place();
        const lead = 90;
        const speed = 1 - 0.92 ** (dt * 0.06);
        const goalX = clampX(head.x + Math.cos(heading) * lead - viewW * at.x);
        const goalY = clampY(head.y + Math.sin(heading) * lead - viewH * at.y);
        cam.x += (mix(goalX, orbit.x - viewW / 2, center) - cam.x) * speed;
        cam.y += (mix(goalY, orbit.y - viewH / 2, center) - cam.y) * speed;
    }

    // --- Rendu ---
    function cycle() {
        const t = smooth(flight.eaten / options.goal + (flight.state === 'won' ? smooth((flight.clock - flight.stateAt) / 1500) * 0.05 : 0));
        return options.dark ? 1 - t * 0.72 : t;
    }

    function render(dt = 0) {
        const { clock, state, head, spin, roll, angles, steps, spineX, spineY } = flight;
        const n = cycle();
        const night = smooth((n - 0.45) / 0.4);
        const paper = paperAt(n);
        const inkTone = mixInk(DAY_INK, NIGHT_INK, night);
        const spirit = flight.spirit();
        const spiritFade = spirit ? Math.min(1, (flight.spiritUntil - clock) / 900) : 0;
        const flicker = spirit && flight.spiritUntil - clock < 1400 ? 0.5 + 0.5 * Math.cos(clock / 60) : 1;
        const finale = state === 'won' && !reduced.matches;
        const age = clock - flight.stateAt;
        const center = finale ? smooth(age / 850) : 0;
        follow(dt, center);
        const viewW = vw / zoom, viewH = vh / zoom;
        const R = zoom * dpr;

        // Sol.
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = css(paper);
        g.fillRect(0, 0, ground.width, ground.height);
        if (dayLand && nightLand) {
            // En fin de partie la caméra suit l’astre, mais le papier reste dans le cadre du rouleau.
            const sx = clampX(cam.x) * landScale, sy = clampY(cam.y) * landScale;
            const sw = viewW * landScale, sh = viewH * landScale;
            const contrast = 1 - .52 * center;
            if (night < 1) {
                g.globalAlpha = (1 - night) * contrast;
                g.drawImage(dayLand, sx, sy, sw, sh, 0, 0, ground.width, ground.height);
            }
            if (night > 0) {
                g.globalAlpha = night * contrast;
                g.drawImage(nightLand, sx, sy, sw, sh, 0, 0, ground.width, ground.height);
            }
            g.globalAlpha = 1;
        }
        g.setTransform(R, 0, 0, R, -cam.x * R, -cam.y * R);
        const s = flight.scale();
        // De face, le corps garde un peu d'épaisseur au lieu de disparaître.
        const r = roll < 0 ? Math.min(-0.12, roll) : Math.max(0.12, roll);
        const visible = state !== 'scattered' && state !== 'lost';
        const born = state === 'reforming' ? smooth(age / REFORM_MS) : finale ? 1 - smooth((age - 2520) / 760) : 1;
        const bank = !reduced.matches && state === 'flying' ? smooth((Math.abs(spin) / TURN - .36) / .56) : 0;
        if (finale) paintFinale(g, flight, victory, age, night);
        paintBank(g, flight, bank, inkTone);
        paintTrail(g, flight, inkTone);
        paintPearls(g, flight.pearls, clock, night, inkTone);
        // Ombre portée du dragon : on le voit voler au-dessus du pays.
        if (visible && born > 0.2) {
            g.save();
            g.translate(24, 46);
            g.strokeStyle = css(inkTone.map(v => v * 0.4), 0.13 * born);
            g.lineCap = 'round';
            g.lineJoin = 'round';
            g.lineWidth = 15 * s * 1.6;
            g.beginPath();
            g.moveTo(spineX[0], spineY[0]);
            for (let i = 1; i < SEGMENTS - 4; i++) g.lineTo(spineX[i], spineY[i]);
            g.stroke();
            g.restore();
        }

        // Corps (WebGL) : un seul dessin plié le long de la colonne.
        const tint = spirit ? mixInk(inkTone, GOLD_INK, 0.75 * spiritFade * flicker) : inkTone;
        if (gl) {
            if (dragon && visible) {
                const S = s * R;
                const hx = (head.x - cam.x) * R, hy = (head.y - cam.y) * R;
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
        a.setTransform(R, 0, 0, R, -cam.x * R, -cam.y * R);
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
            pip.paint(a, flight, { bank, born, tint, still: reduced.matches });
            if (spirit) {
                // Halo doré autour de la tête.
                const glow = a.createRadialGradient(head.x, head.y, 0, head.x, head.y, 80 * s + 30);
                glow.addColorStop(0, `rgba(255,205,110,${0.35 * spiritFade * flicker})`);
                glow.addColorStop(1, 'rgba(255,205,110,0)');
                a.fillStyle = glow;
                a.fillRect(head.x - 120, head.y - 120, 240, 240);
            }
            if (!flight.stroll && state === 'flying' && !spirit && flight.sheltered()) {
                a.globalAlpha = 0.25 + 0.2 * Math.sin(clock / 80);
                a.strokeStyle = css(inkTone);
                a.lineWidth = 1.2;
                a.beginPath();
                a.arc(head.x, head.y, 26, 0, Math.PI * 2);
                a.stroke();
                a.globalAlpha = 1;
            }
        }
        paintParticles(a, drops, flies, clock, night, inkTone);
        // Brumes qui passent au-dessus du dragon (plus proches de l'œil : elles glissent plus vite).
        a.setTransform(R, 0, 0, R, -cam.x * R * 1.25, -cam.y * R * 1.25);
        for (const cloud of clouds) {
            const x = ((cloud.x + clock / 1000 * cloud.drift) % (WORLD_W * 1.25 + cloud.w)) - cloud.w;
            a.globalAlpha = 0.7 - night * 0.5;
            a.drawImage(cloud.art, x, cloud.y, cloud.w, cloud.h);
        }
        a.globalAlpha = 1;
        // Lumière : vignette chaude au crépuscule, froide la nuit.
        a.setTransform(1, 0, 0, 1, 0, 0);
        const W = air.width, H = air.height;
        const light = a.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6);
        const dusk = Math.max(0, 1 - Math.abs(n - 0.5) * 3);
        light.addColorStop(0, 'rgba(0,0,0,0)');
        light.addColorStop(1, night > 0.5 ? `rgba(4,6,18,${0.5 * night})` : `rgba(${Math.round(120 + 80 * dusk)},${Math.round(60 + 20 * dusk)},40,${0.12 + 0.18 * dusk})`);
        a.fillStyle = light;
        a.fillRect(0, 0, W, H);

        // Une perle et deux traits de pinceau indiquent la cible la plus proche hors champ.
        if (!flight.stroll && (state === 'flying' || state === 'reforming')) {
            a.setTransform(dpr, 0, 0, dpr, 0, 0);
            pointToPearl(a, flight.pearls, head, cam, zoom, vw, vh, inkTone);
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
    function publish() {
        const { eaten: pearls, lives, playTime: time, spiritUntil, clock } = flight;
        options.onHud({ pearls, lives, spirit: Math.max(0, (spiritUntil - clock) / SPIRIT_MS), time, night: cycle() });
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
        async start() {
            const id = ++generation;
            ready = false;
            cancelAnimationFrame(frame);
            rebuild();
            // Sans son dessin, le dragon se trace au pinceau.
            await loadArt().catch(() => {});
            if (generation !== id) return;
            ready = true;
            render();
            run();
        },
        play() {
            if (!flight.stroll) rebuild();
            flight.begin();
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
