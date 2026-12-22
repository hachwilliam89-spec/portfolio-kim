'use client';

import { announceFlight } from '@/lib/scene-events';
import { useEffect, useId, useRef } from 'react';
import { useLanguage } from '@/lib/i18n';
import { decorStill } from '@/lib/decor-motion';
import type { Point } from '@/lib/ink/ink-brush';
import { P, SPOTS, dream, driftPetal, pickScene, sheets, stretch, strideProgress, walkCycle, type Pose, type Spot, type Step } from './red-panda-life';
import { climbAt, climbEnd, prepareLeap } from './red-panda-climb';
import { cabriole } from './red-panda-jump';
import { pandaGaps } from '@/features/landscape/ink-paper';
import { curve } from '@/features/landscape/branches/ink-plum';

/**
 * Les planches de promenade et de sommeil prolongent les poses de Kim.
 * La cabriole au clic garde ses propres dessins et sa propre cadence.
 * Les deux masques d'une pose portent l'encre et le papier qui cache la branche derrière le corps.
 *
 * Le jour, il explore la branche puis grimpe jusqu'aux fleurs du tronc. Au clic, il poursuit une feuille, tombe sur le dos et la rattrape.
 * La nuit, il dort à la fourche. Une luciole le réveille juste le temps de bâiller.
 *
 * Immobile avec « réduire les animations » ; masqué sur téléphone, où le prunier n'est qu'un coin en
 * filigrane sous la carte (ink-landscape.css).
 *
 * Du bout de la patte avant au milieu du corps, en unités du prunier : au demi-tour, le panda pivote sur
 * lui-même (le repère du dessin passe d'un côté du corps à l'autre).
 */
const HALF_BODY = 17;

/** Le dessus de la branche de droite, depuis la fourche (mêmes points que ink-plum.ts). */
const LIMB = curve([[150, 510], [196, 520], [238, 540], [280, 538], [320, 560], [372, 566]], 2);
const limbWidth = (t: number) => 22 - 12 * t;
/** Le dessus de la branche à l'abscisse curviligne s. */
function feetAt(s: number): Point {
    const at = Math.max(0, Math.min(LIMB.length, s));
    let i = LIMB.s.findIndex(v => v >= at);
    if (i < 1) i = 1;
    const [a, b] = [LIMB.pts[i - 1], LIMB.pts[i]];
    const k = (at - LIMB.s[i - 1]) / ((LIMB.s[i] - LIMB.s[i - 1]) || 1);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tx = (b[0] - a[0]) / len, ty = (b[1] - a[1]) / len;
    const lift = limbWidth(at / LIMB.length) / 2 * 0.86;
    return [a[0] + (b[0] - a[0]) * k + ty * lift, a[1] + (b[1] - a[1]) * k - tx * lift];
}
const sAtX = (x: number) => { let s = 0; while (s < LIMB.length && feetAt(s)[0] < x) s += 0.5; return s; };
const SPOT_S = Object.fromEntries(Object.entries(SPOTS).map(([name, spot]) => [name, sAtX(spot.x)])) as Record<Spot, number>;

/** Fondu entre deux poses (ms) ; la respiration du sommeil passe d'une pose à l'autre bien plus lentement. */
const FADE = 220;

// Les premières planches ont plus d'encre dans le même cadre. Caler chaque calque
// sur la patte avant pour garder l'appui pendant les fondus, sans réduire la zone de clic.
const poseTransform = (sheet: Pose[0], index: number) => {
    // Sur les dessins assis, la queue dépasse de 27 px sous les pattes dans le cadre de 423 px.
    const seated = 'translate(-2%, 6.4%) scale(.96)';
    switch (sheet) {
        case 'repos': return 'scale(.76)';
        // Les deux dessins d'impulsion regardent à gauche. Les retourner autour du centre du corps.
        case 'foulees': return index === 13 || index === 14 ? 'translateX(-25%) scaleX(-1)' : '';
        case 'gestes': return index < 4 ? seated : 'scale(.96)';
        case 'sommeil':
            if (index === P.drowsy[1]) return seated;
            if (index === P.lie[1]) return '';
            return index === P.breathe[1] ? 'translateY(4%) scale(.96)' : 'translateY(4%)';
        default: return '';
    }
};

const between = (low: number, high: number) => low + Math.random() * (high - low);
const url = (sheet: Pose[0], fill: boolean) => `url(/panda-roux/${sheet}${fill ? '-fond' : ''}.webp)`;

export function RedPanda() {
    const clips = useId();
    const ref = useRef<HTMLDivElement>(null);
    const { lang } = useLanguage();

    useEffect(() => {
        const root = ref.current;
        if (!root) return;
        const panda = root.querySelector<HTMLElement>('.ink-panda')!;
        const layers = [...root.querySelectorAll<HTMLElement>('.ink-panda-pose')];
        const leaf = root.querySelector<SVGSVGElement>('.ink-panda-leaf')!;
        const petal = root.querySelector<SVGSVGElement>('.ink-panda-petal')!;
        const button = root.querySelector<HTMLButtonElement>('.ink-animal-hit')!;
        const plum = root.parentElement?.querySelector<SVGSVGElement>('.ink-plum') ?? null;
        const motion = decorStill();
        const night = () => document.documentElement.classList.contains('dark');

        let front = 0;
        let current: Pose | null = null;
        // Une planche par calque pendant les cycles alternés. Seule la position du masque change à chaque pas.
        const loaded: (Pose[0] | undefined)[] = [];
        const paint = (slot: number, [sheet, index]: Pose) => {
            const layer = layers[slot];
            const changed = loaded[slot] !== sheet;
            const position = `${index % 6 * 20}% ${Math.floor(index / 6) * 50}%`;
            if (changed) {
                layer.classList.toggle('ink-panda-jump', sheet === 'cabriole');
                layer.classList.toggle('ink-panda-triple', ['balade', 'instants', 'grimpe', 'foulees', 'prises'].includes(sheet));
                loaded[slot] = sheet;
            }
            layer.style.transform = poseTransform(sheet, index);
            for (const part of layer.children as HTMLCollectionOf<HTMLElement>) {
                const paper = part.classList.contains('ink-panda-paper');
                if (paper) {
                    const pose = `${sheet}${index}`;
                    const key = pandaGaps[pose] ? pose : sheet;
                    part.style.clipPath = pandaGaps[key] ? `url("#${clips}-${key}")` : '';
                }
                if (changed) {
                    const image = url(sheet, paper);
                    part.style.maskImage = image;
                    part.style.setProperty('-webkit-mask-image', image);
                }
                part.style.maskPosition = position;
                part.style.setProperty('-webkit-mask-position', position);
            }
        };
        const show = (pose: Pose, fade = FADE) => {
            if (current && current[0] === pose[0] && current[1] === pose[1]) return;
            current = pose;
            const next = !fade && loaded[front] === pose[0] ? front : 1 - front;
            paint(next, pose);
            layers[next].style.transitionDuration = layers[1 - next].style.transitionDuration = `${fade}ms`;
            layers[next].style.opacity = '1';
            layers[1 - next].style.opacity = '0';
            front = next;
        };

        // Où il est : le milieu de son corps (abscisse le long de la branche) et le sens où il regarde (1 = droite).
        let body = SPOT_S.middle;
        let facing: 1 | -1 = 1;
        let spot: Spot | null = 'middle';
        // En vol, relier les deux appuis par une parabole sans suivre les bosses de la branche.
        const support = (s: number) => {
            const toe = s + facing * HALF_BODY;
            const heel = s - facing * HALF_BODY;
            const [lx, ly] = feetAt(Math.min(toe, heel));
            const [rx, ry] = feetAt(Math.max(toe, heel));
            return { x: facing > 0 ? rx : lx, y: facing > 0 ? ry : ly, slope: Math.atan2(ry - ly, rx - lx) * 180 / Math.PI };
        };
        let climb: ReturnType<typeof climbAt> | null = null;
        let climbTime = 0;
        let jump: ReturnType<typeof cabriole> | null = null;
        let flightPath: [ReturnType<typeof support>, ReturnType<typeof support>] | null = null;
        // La taille du prunier ne change pas pendant une foulée.
        let unit = root.clientWidth / 360;
        const place = () => {
            if (climb) {
                // Sur le tronc, le repère est au milieu des quatre appuis, et non au bout de la patte.
                const { x, y, angle } = climb;
                panda.style.transform = `translate3d(${x * unit}px, ${y * unit}px, 0) rotate(${angle}deg) translate(12.5%, 18.2%)`;
                return;
            }
            let { x, y, slope } = support(body);
            if (flightPath && jump && jump.flight < 1) {
                const [a, b] = flightPath;
                x = a.x + (b.x - a.x) * jump.flight;
                y = a.y + (b.y - a.y) * jump.flight;
                slope = a.slope + (b.slope - a.slope) * jump.flight;
            }
            const angle = slope * (1 - (jump?.air ?? 0)) + facing * (jump?.pitch ?? 0);
            const press = jump?.press ?? 1;
            panda.style.transform = `translate3d(${(x * unit).toFixed(1)}px, ${((y - (jump?.lift ?? 0)) * unit).toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg) scale(${(facing / Math.sqrt(press)).toFixed(3)}, ${press.toFixed(3)})`;
            const pt = jump?.leaf;
            if (pt) {
                leaf.style.opacity = String(pt.opacity);
                leaf.style.transform = `translate(-50%, -50%) translate(${pt.x * unit}px, ${pt.y * unit}px) rotate(${pt.angle}deg)`;
            } else if (jump) leaf.style.opacity = '0';
        };

        let timer = 0;
        let frame = 0;
        let visible = false;
        let hovering = false;
        let reacting = false;
        const setReacting = (value: boolean) => {
            reacting = value;
            button.setAttribute('aria-busy', String(value));
        };
        let mode: 'walk' | 'rest' | 'night' | 'scene' | 'climb' = 'rest';
        const later = (fn: () => void, ms: number) => { window.clearTimeout(timer); timer = window.setTimeout(fn, ms); };
        let leafFlight: Animation | undefined;
        let petalFlight: Animation | undefined;
        const stop = (keepGrip = false) => {
            if (!keepGrip) climb = null;
            window.clearTimeout(timer);
            cancelAnimationFrame(frame);
            leafFlight?.cancel();
            petalFlight?.cancel();
            jump = null;
            flightPath = null;
            leaf.style.opacity = '';
            leaf.style.transform = '';
            place();
        };
        const wakeFirefly = () => {
            leaf.setAttribute('data-firefly', '');
            leafFlight = leaf.animate([
                { opacity: 0, transform: 'translate(0, -160%)' },
                { opacity: 1, transform: 'translate(75%, -310%)', offset: .26 },
                { opacity: 1, transform: 'translate(125%, -200%)', offset: .68 },
                { opacity: 0, transform: 'translate(180%, -440%)' },
            ], { duration: 1540 });
        };
        const play = (steps: Step[], done: () => void, at = 0) => {
            if (at >= steps.length) { done(); return; }
            const [pose, ms] = steps[at];
            // Des raccords brefs pour que deux silhouettes ne restent pas superposées.
            show(pose, ms <= 95 ? 0 : Math.min(reacting ? FADE : 80, ms * .22));
            later(() => play(steps, done, at + 1), ms);
        };

        let scenesLeft = 0;
        let destination: 'fork' | 'tip' = 'fork';
        let firstOuting = true;
        let previous: ReturnType<typeof pickScene> | undefined;
        const settleAt = (name: Spot) => {
            spot = name;
            // Au premier passage, l'exploration démarre après une courte pause.
            scenesLeft = name === 'middle' && firstOuting ? 0 : 1;
            idle();
        };
        const idle = () => {
            mode = 'rest';
            show(hovering ? P.look : P.stand, 105);
            later(next, scenesLeft ? between(1800, 3100) : between(1050, 1950));
        };
        const next = () => {
            if (hovering) { later(next, 750); return; }
            if (scenesLeft-- > 0 && spot) {
                mode = 'scene';
                previous = pickScene(spot, previous);
                if (previous.petal) petalFlight = driftPetal(petal, previous.petal);
                play(previous.steps, idle);
                return;
            }
            // Alterner les deux extrémités, avec au plus une halte entre les deux.
            // Le bout des pattes rejoint la fourche, le museau reste en deçà du bord droit.
            let target: Spot = destination;
            if (spot === 'fork' || spot === 'tip') {
                destination = spot === 'fork' ? 'tip' : 'fork';
                target = Math.random() < .52 ? (Math.random() < .5 ? 'flowers' : 'middle') : destination;
            }
            firstOuting = false;
            walkTo(SPOT_S[target], () => {
                if (target === 'fork') exploreTrunk();
                else settleAt(target);
            });
        };
        const nearest = () => (Object.keys(SPOT_S) as Spot[]).reduce((a, b) => Math.abs(SPOT_S[a] - body) < Math.abs(SPOT_S[b] - body) ? a : b);

        const walkTo = (to: number, done: () => void) => {
            stop();
            spot = null;
            mode = 'walk';
            const direction = to >= body ? 1 : -1;
            const start = body;
            const distance = Math.abs(to - start);
            const trot = distance > 55 && Math.random() < .4;
            const speed = trot ? between(45, 50) : between(29, 35);
            // Les pas suivent la distance parcourue. Le départ et le freinage occupent chacun une fraction du trajet.
            const ramp = Math.min(.25, 10 / Math.max(distance, 1));
            const duration = distance / (speed * (1 - ramp));
            // Finir sur un appui plutôt que d'arrêter la patte en plein geste.
            const halfStrides = Math.max(1, Math.round(distance / (trot ? 21 : 18)));
            let elapsed = 0;
            let last = 0;
            const tick = (now: number) => {
                if (last) elapsed += Math.min(.065, (now - last) / 1000);
                last = now;
                if (elapsed >= duration) {
                    body = to;
                    place();
                    show(P.pause, 55);
                    later(done, 180);
                    return;
                }
                const t = elapsed / duration;
                const travelled = distance * strideProgress(t, ramp);
                body = start + direction * travelled;
                const phase = travelled / distance * halfStrides / 2;
                const step = Math.floor(phase * walkCycle.length) % walkCycle.length;
                show(walkCycle[step], 0);
                place();
                frame = requestAnimationFrame(tick);
            };
            const depart = () => { frame = requestAnimationFrame(tick); };
            if (direction === facing) {
                play([[P.pause, 175]], depart);
                return;
            }
            // Le museau mène, la queue se replie derrière lui. On inverse le repère sur la seule pose symétrique.
            play([[P.perk, 115], [P.look, 175], [P.pivot, 95], [P.front, 85], [P.sweep, 85], [P.center, 125]], () => {
                facing = direction;
                place();
                play([[P.center, 65], [P.sweep, 85], [P.front, 80], [P.pivot, 90], [P.look, 95], [P.perk, 110], [P.pause, 130]], depart);
            });
        };

        const shed = (at: Point, count: number) => plum?.dispatchEvent(new CustomEvent('ink:shed', { detail: { at, count } }));
        const exploreTrunk = (from = 0) => {
            mode = 'climb';
            spot = 'fork';
            climbTime = from;
            let last = 0;
            const tick = (now: number) => {
                const before = climbTime;
                if (last) climbTime += Math.min(65, now - last);
                last = now;
                if (climbTime >= climbEnd) {
                    climb = null;
                    facing = 1;
                    place();
                    play([[P.stalk, 205], [P.pause, 220]], () => {
                        if (night()) fallAsleep();
                        else settleAt('fork');
                    });
                    return;
                }
                climb = climbAt(climbTime);
                if (before < 4900 && climbTime >= 4900) shed([climb.x, climb.y], 3);
                const resting = climb.pose[0] === 'grimpe' && climb.pose[1] >= 6 && climb.pose[1] <= 8;
                show(climb.pose, before === 0 || resting ? 70 : 0);
                place();
                frame = requestAnimationFrame(tick);
            };
            const go = () => { frame = requestAnimationFrame(tick); };
            if (from) go();
            else play([[P.stand, 190], [P.flowers, 350], [P.nose, 145], [P.reach, 105]], go);
        };

        // Entre deux rêves, plusieurs respirations tranquilles. Même au premier affichage en mode nuit.
        let dreamAt = 0;
        const breathe = () => {
            if (performance.now() >= dreamAt) {
                dreamAt = performance.now() + between(29000, 51000);
                play(dream, breathe);
                return;
            }
            const twitch = current !== P.ear && Math.random() < .12;
            const slow = current === P.curl || current === P.breathe;
            const inhale = current === P.curl;
            const breathMs = inhale ? between(1050, 1300) : between(1380, 1660);
            show(twitch ? P.ear : inhale ? P.breathe : P.curl, twitch || !slow ? 120 : breathMs);
            later(breathe, twitch ? 260 : breathMs + between(160, 370));
        };
        const fallAsleep = () => {
            mode = 'night';
            spot = 'fork';
            dreamAt = performance.now() + between(15000, 23000);
            play([[P.drowsy, 970], [P.chin, 260], [P.gape, 680], [P.chin, 240], [P.seated, 360],
                [P.perk, 220], [P.lie, 460], [P.sleepy, 530], [P.doze, 580], [P.tuck, 880]], breathe);
        };
        const goToSleep = () => { if (spot === 'fork') fallAsleep(); else walkTo(SPOT_S.fork, fallAsleep); };

        const begin = () => {
            stop(!motion.matches);
            setReacting(false);
            hovering = false;
            if (motion.matches) { show(night() ? P.curl : P.stand, 0); return; }
            if (!visible || document.hidden) return;
            unit = root.clientWidth / 360;
            place();
            if (climb) {
                // Finir la grimpe et le demi-tour même si la nuit tombe en chemin.
                exploreTrunk(climbTime);
                return;
            }
            if (night()) {
                if (mode === 'night' && spot === 'fork') {
                    dreamAt = performance.now() + between(8500, 14000);
                    show(P.curl, 0);
                    later(breathe, 2100);
                } else goToSleep();
            } else if (mode === 'night') {
                mode = 'scene';
                play([[P.sleepy, 430], [P.lie, 510], [P.perk, 245], [P.drowsy, 390], ...stretch], () => settleAt('fork'));
            } else if (spot) settleAt(spot);
            else {
                const target = nearest();
                walkTo(SPOT_S[target], () => settleAt(target));
            }
        };

        // Un clic peut aussi le surprendre en chemin. Il reprend ensuite sa promenade.
        const onEnter = (event: PointerEvent) => {
            if (!visible || document.hidden || reacting || event.pointerType === 'touch' || motion.matches || mode !== 'rest') return;
            hovering = true;
            play([[P.perk, 145], [P.look, 320], [P.pivot, 130], [P.front, 125], [P.tilt, 710]], () => {
                show(P.front, 75);
            });
        };
        const onLeave = () => {
            if (!hovering) return;
            hovering = false;
            if (current === P.perk || current === P.look) idle();
            else play([[P.front, 115], [P.pivot, 120], [P.look, 180], [P.perk, 120]], idle);
        };
        const onClick = () => {
            if (motion.matches || reacting || document.hidden) return;
            const launch = climb;
            stop(Boolean(launch));
            setReacting(true);
            hovering = false;
            if (night() && !launch) {
                // Il entrouvre un œil, bâille, puis ramène sa queue sur le museau.
                wakeFirefly();
                play([[P.ear, 180], [P.sleepy, 250], [P.doze, 170], [P.perk, 145], [P.drowsy, 280],
                    [P.chin, 150], [P.yawn, 610], [P.chin, 175], [P.drowsy, 240], [P.perk, 190],
                    [P.lie, 310], [P.sleepy, 260], [P.doze, 245], [P.curl, 520]], () => {
                    setReacting(false);
                    if (spot === 'fork') {
                        dreamAt = performance.now() + between(10000, 17000);
                        breathe();
                    } else goToSleep();
                });
                return;
            }
            // La feuille l'invite à changer de coin. On écarte les poses masquées par la carte.
            const bounds = root.getBoundingClientRect();
            const card = document.querySelector('#contact .paper-panel:last-child')?.getBoundingClientRect();
            const scale = bounds.width / 360;
            const choices = (Object.keys(SPOT_S) as Spot[]).filter(name => {
                const [x, y] = feetAt(SPOT_S[name]);
                const screenX = bounds.left + x * scale;
                const screenY = bounds.top + (y - 23) * scale;
                return !card || screenY > card.bottom + 5 || screenX > card.right + 21;
            });
            const others = choices.filter(name => Math.abs(SPOT_S[name] - body) > 24);
            // Depuis le tronc, viser une réception dégagée avec de la place pour la feuille.
            const nextSpot = launch
                ? (launch.x > 260 ? 'middle' : 'flowers')
                : others.sort((a, b) => Math.abs(SPOT_S[b] - body) - Math.abs(SPOT_S[a] - body))[0];
            const target = nextSpot ? SPOT_S[nextSpot] : body;
            const direction: 1 | -1 = launch ? (SPOTS[nextSpot].x > launch.x ? 1 : -1)
                : target === body ? facing : target > body ? 1 : -1;
            leaf.removeAttribute('data-firefly');
            const start = body;
            const run = launch ? 0 : Math.min(20, Math.abs(target - start) * .17);
            const takeoff = start + direction * run;
            const ready: Step[] = launch
                ? prepareLeap(launch)
                : [[P.viewer, direction === facing ? 190 : 320]];
            play(ready, () => {
                climb = null;
                facing = direction;
                spot = null;
                const origin = launch
                    ? { x: launch.x + direction * HALF_BODY, y: launch.y + 19, slope: direction * (launch.down ? 22 : -16) }
                    : support(takeoff);
                const landing = support(target);
                flightPath = [origin, landing];
                const drop = launch ? Math.max(0, landing.y - origin.y) : 0;
                const flightMs = 760 + drop * 1.65;
                announceFlight({ source: 'red-panda', bird: button, duration: flightMs + 1250 });
                const startTime = performance.now();
                let landed = false;
                const chase = (now: number) => {
                    const elapsed = Math.max(0, now - startTime) - (launch ? 0 : 445);
                    // Seul le temps en l'air s'allonge avec la hauteur. Même rebond et même jeu au sol.
                    const ms = elapsed < flightMs ? elapsed * 760 / flightMs : 760 + elapsed - flightMs;
                    jump = cabriole(ms, Math.abs(target - takeoff));
                    if (launch && ms < 760) {
                        const t = jump.flight;
                        // La chute accélère. Les pattes passent devant le museau avant de toucher la branche.
                        jump.lift = (drop + 108) * t * (1 - t);
                        jump.pitch += 26 * jump.air * t;
                    }
                    if (launch && ms < 196) {
                        show(['foulees', ms < 82 ? 13 : 14], 0);
                    } else if (ms < -165) {
                        // Élan bref puis flexion des pattes avant le bond.
                        const t = (ms + 445) / 280;
                        body = start + direction * run * t * (2 - t);
                        if (run > 0) show(walkCycle[Math.floor(t * 12)], 0);
                    } else {
                        body = takeoff + (target - takeoff) * jump.flight;
                        show(['cabriole', jump.pose], 0);
                    }
                    if (!landed && ms >= 760) {
                        landed = true;
                        shed(feetAt(target), 4);
                    }
                    place();
                    if (ms < 3310) {
                        frame = requestAnimationFrame(chase);
                        return;
                    }
                    jump = null;
                    flightPath = null;
                    place();
                    play([[P.sit, 380], [P.content, 620]], () => {
                        setReacting(false);
                        if (night()) goToSleep();
                        else settleAt(nextSpot ?? nearest());
                    });
                };
                shed(launch ? [launch.x, launch.y] : feetAt(start), 3);
                frame = requestAnimationFrame(chase);
            });
        };
        // Un fort coup de vent dans le prunier (branch-wind.ts) : il s'assoit et attend que ça passe. Pas à chaque
        // rafale (il y en a souvent) : une fois de temps en temps, et jamais en pleine scène.
        let calmUntil = 0;
        const wind = plum ? new MutationObserver(() => {
            if (!plum.hasAttribute('data-gust') || reacting || night() || mode !== 'rest' || hovering || !visible || document.hidden || motion.matches) return;
            const now = performance.now();
            if (now < calmUntil || Math.random() > 0.3) return;
            calmUntil = now + 40000;
            stop();
            mode = 'scene';
            play([[P.sit, 2800], [P.stand, 500]], idle);
        }) : null;
        if (plum && wind) wind.observe(plum, { attributes: true, attributeFilter: ['data-gust'] });

        // Jour ↔ nuit : il se réveille, ou va se coucher.
        let wasNight = night();
        const theme = new MutationObserver(() => {
            if (night() === wasNight) return;
            wasNight = night();
            if (!climb) begin();
        });
        theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        const observer = new IntersectionObserver(([entry]) => {
            if (visible === entry.isIntersecting) return;
            visible = entry.isIntersecting;
            begin();
        }, { threshold: 0.2 });
        observer.observe(root);
        const preload = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            preload.disconnect();
            if (motion.matches) return;
            sheets.forEach(sheet => {
                [false, true].forEach(fill => { new Image().src = `/panda-roux/${sheet}${fill ? '-fond' : ''}.webp`; });
            });
        }, { rootMargin: '60% 0px' });
        preload.observe(root);
        const onResize = () => {
            unit = root.clientWidth / 360;
            place();
        };
        motion.addEventListener('change', begin);
        document.addEventListener('visibilitychange', begin);
        button.addEventListener('pointerenter', onEnter);
        button.addEventListener('pointerleave', onLeave);
        button.addEventListener('click', onClick);
        window.addEventListener('resize', onResize, { passive: true });

        // Avant d'être vu : endormi à la fourche la nuit, debout au milieu de la branche le jour.
        if (night()) {
            body = SPOT_S.fork; facing = -1; spot = 'fork';
            show(P.curl, 0);
            mode = 'night';
        } else show(P.stand, 0);
        place();
        return () => {
            stop();
            theme.disconnect();
            wind?.disconnect();
            observer.disconnect();
            preload.disconnect();
            motion.removeEventListener('change', begin);
            document.removeEventListener('visibilitychange', begin);
            button.removeEventListener('pointerenter', onEnter);
            button.removeEventListener('pointerleave', onLeave);
            button.removeEventListener('click', onClick);
            window.removeEventListener('resize', onResize);
        };
    }, [clips]);

    return (
        <div ref={ref} className="ink-plum-perch">
            {/* Les découpes suivent la taille de la branche et les deux calques du fondu. */}
            <svg aria-hidden="true" width="0" height="0" className="absolute" focusable="false">
                <defs>
                    {Object.entries(pandaGaps).map(([key, gap]) => (
                        <clipPath key={key} id={`${clips}-${key}`} clipPathUnits="objectBoundingBox">
                            <path clipRule="evenodd" transform={`scale(${1 / 495} ${1 / 423})`} d={`M0 0H495V423H0Z ${gap}`} />
                        </clipPath>
                    ))}
                </defs>
            </svg>
            <div className="ink-panda">
                {[0, 1].map(k => (
                    <div key={k} aria-hidden="true" className="ink-panda-pose" style={{ opacity: k === 0 ? 1 : 0 }}>
                        <div className="ink-panda-layer ink-panda-paper" />
                        <div className="ink-panda-layer" />
                    </div>
                ))}
                <svg className="ink-panda-petal" viewBox="0 0 20 20" focusable="false" aria-hidden="true">
                    <path fill="#d55c65" d="M4 3Q9 0 11 5Q15 1 18 7C19 13 13 16 6 18Q0 9 4 3Z" />
                    <path fill="#f3a5a2" d="M5 4Q10 3 10 8L15 5Q16 10 7 15Z" />
                </svg>
                <svg className="ink-panda-leaf" viewBox="0 0 24 24" focusable="false" aria-hidden="true">
                    <circle className="ink-panda-firefly" cx="12" cy="12" r="3" />
                    <path d="M3 19C2 12 7 6 13 5L21 3L19 10C18 17 10 21 3 19Z" fill="#b26e37" />
                    <path d="M3 19C9 9 15 10 21 3C13 13 15 17 6 19Z" fill="#e0b26a" />
                    <path d="M2 22Q9 11 19 5M8 14l-1-4m5 1 4 1" stroke="#67422e" strokeWidth="1" fill="none" strokeLinecap="round" />
                </svg>
                <button type="button" className="ink-animal-hit ink-panda-hit" aria-busy="false"
                    onPointerDown={event => { event.currentTarget.dataset.pointer = ''; }}
                    onKeyDown={event => { delete event.currentTarget.dataset.pointer; }}
                    onBlur={event => { delete event.currentTarget.dataset.pointer; }}
                    aria-label={lang === 'fr' ? 'Faire réagir le panda roux' : 'Interact with the red panda'} />
            </div>
        </div>
    );
}
