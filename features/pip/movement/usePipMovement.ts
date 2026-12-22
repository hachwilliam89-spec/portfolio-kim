import { createFrameTrack } from '../animation/frame-track';
import { usePipSequence } from '@/features/pip/animation/usePipSequence';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAnimationControls } from 'framer-motion';
import {
    type Pose, travelRollFrames, climbLand,
    edgeIndex, delayFor, playTime, stretchDuration, laptopStowDuration,
    hurryDuration, digestDuration,
} from '@/features/pip/animation/poses';
import { gripCycle } from './climbing';
import { clamp, spriteRatio, travelEase, pageScale, petSize, pipAnchors, type Spot } from './anchors';

type Phase = 'unplaced' | 'home' | 'leaving' | 'corner' | 'returning' | 'scene' | 'fleeing';
type SceneDecoration = { kind: 'leaf' | 'star'; x: number; y: number; endX: number; endY: number };
/** Une ou deux culbutes d'élan, puis il court. */
const maxTurns = 2;
/** Longueur d'une culbute, en largeurs de corps (comme à l'origine). */
const turnSpan = 2;
/** Vitesse de course, en px/s à l'échelle 1440 : un peu plus vive que la culbute (~170 px/s). */
const runSpeed = 260;

export type Heading = 'left' | 'right' | 'up' | 'down';

export function usePipMovement(width: number, reducedMotion: boolean, theme: 'light' | 'dark') {
    const controls = useAnimationControls();
    const [action, setAction] = useState<Pose | null>(null);
    const [rollMirror, setRollMirror] = useState(false);
    const [stowingLaptop, setStowingLaptop] = useState(false);
    const [dust, setDust] = useState(0);
    const [hurrying, setHurrying] = useState(false);
    const [hurryLook, setHurryLook] = useState<number | null>(null);
    const [heading, setHeading] = useState<Heading>('down');
    const [startle, setStartle] = useState(0);
    const [track] = useState(createFrameTrack);
    const { setFrame } = track;
    const [offset, setOffset] = useState(0);
    const [placement, setPlacement] = useState<Spot | null>(null);
    const [movingPose, setMovingPose] = useState<Pose | null>(null);
    const [atCorner, setAtCorner] = useState(false);
    const [facingLeftEdge, setFacingLeftEdge] = useState(false);
    const [scene, setScene] = useState<'bamboo' | 'moon' | null>(null);
    const [decoration, setDecoration] = useState<SceneDecoration | null>(null);
    const actionRef = useRef<Pose | null>(null);
    const actionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const returnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const phaseRef = useRef<Phase>('unplaced');
    const sideRef = useRef<'left' | 'right'>('left');
    const routeRef = useRef(0);
    const habitTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
    const habitRunning = useRef(false);
    const sceneCooldown = useRef(0);
    const delayScenes = useCallback((duration: number) => {
        sceneCooldown.current = Date.now() + duration;
    }, []);
    const setTemporaryAction = useCallback((pose: Pose, duration: number) => {
        if (actionTimer.current) clearTimeout(actionTimer.current);
        actionRef.current = pose;
        setFrame({ pose, index: 0 });
        setAction(pose);
        actionTimer.current = setTimeout(() => {
            actionRef.current = null;
            setAction(null);
            actionTimer.current = null;
        }, duration);
    }, [setFrame]);

    const cancelHabit = useCallback(() => {
        habitTimers.current.forEach(clearTimeout);
        habitTimers.current = [];
        if (!habitRunning.current) return;
        habitRunning.current = false;
        if (actionTimer.current) clearTimeout(actionTimer.current);
        actionRef.current = null;
        setAction(null);
        setOffset(0);
    }, []);

    const { schedule, cancelSequence, playSequence } = usePipSequence(setTemporaryAction);
    const cancelNight = useCallback(() => {
        if (!cancelSequence()) return;
        setStowingLaptop(false);
        if (actionTimer.current) clearTimeout(actionTimer.current);
        actionRef.current = null;
        setAction(null);
    }, [cancelSequence]);

    useEffect(() => () => {
        if (actionTimer.current) clearTimeout(actionTimer.current);
        if (returnTimer.current) clearTimeout(returnTimer.current);
        if (finishTimer.current) clearTimeout(finishTimer.current);
    }, []);
    useEffect(() => {
        if (width === 0) return;
        let scrollFrame = 0;
        let sceneDue = Date.now() + 22_000 + Math.random() * 8000;
        let sceneHasTravel = false;
        let pauseTimer: ReturnType<typeof setTimeout> | undefined;
        let resolvePause: (() => void) | undefined;
        const clearScene = () => {
            clearTimeout(pauseTimer);
            resolvePause?.();
            resolvePause = undefined;
            setScene(null);
            setDecoration(null);
        };
        const pause = (ms: number) => new Promise<void>(resolve => {
            resolvePause = resolve;
            pauseTimer = setTimeout(() => { resolvePause = undefined; resolve(); }, ms);
        });
        const routeToken = routeRef;
        // Sur bureau, distances et vitesses suivent l'échelle de la page : mêmes trajets et mêmes durées partout.
        const u = pageScale(width);
        // Les vitesses suivent aussi la hauteur de l'écran : en 4K la page plafonne mais le trajet reste à la même durée.
        const pace = Math.max(u, window.innerHeight / 900);
        const homeSize = petSize(width);
        const { homeSpot, homeVisible, edgeSpot } = pipAnchors(width, u, homeSize, () => sideRef.current);
        const currentSpot = (): Spot => {
            const rect = buttonRef.current?.getBoundingClientRect();
            return rect ? { x: rect.left, y: rect.top, size: rect.width } : homeSpot() ?? edgeSpot();
        };
        const place = (spot: Spot) => {
            controls.set({ x: spot.x, y: spot.y, width: spot.size, height: spot.size * spriteRatio });
            if (!buttonRef.current) setPlacement(spot);
        };
        const durationFor = (distance: number, speed: number) => clamp(distance / speed, 0.5, 4);
        let lastScrollY = window.scrollY;
        let lastScrollTime = performance.now();
        let scrollSpeed = 0;
        let cancelRouteAnimation: (() => void) | undefined;
        // Signed: positive while the page goes down, negative while it goes back up.
        const scrollMomentum = (time: number) => scrollSpeed * Math.exp(-Math.max(0, time - lastScrollTime) / 420);
        const beginGripCycle = (size: number, descending = false, grab = false) => {
            const grip = gripCycle(size, descending, grab);
            setFrame({ pose: 'edge', index: edgeIndex(grip.first) });
            return (travelled: number, time: number, goingDown = descending) => {
                if (reducedMotion) return;
                const sprite = grip.advance(travelled, time, goingDown);
                if (sprite !== null) setFrame({ pose: 'edge', index: edgeIndex(sprite) });
            };
        };
        /** Pied à terre au bas du bord : les deux pattes arrière retrouvent l'appui, le corps se redresse. */
        const land = async (route: number) => {
            if (reducedMotion) return route === routeRef.current;
            setFrame({ pose: 'edge', index: edgeIndex(climbLand) });
            await new Promise(resolve => setTimeout(resolve, 260));
            return route === routeRef.current;
        };
        // A single clock drives both the sprite and its position. Each turn
        // covers roughly two body widths, with time to crouch and settle.
        // Scrolling changes the tempo, but never leaves him frozen mid-route.
        /** Course rapide en ligne droite, ordinateur sous le bras, pour les longs trajets (grands écrans). */
        const dashTo = async (target: Spot, route: number, hurry: boolean, brakeAtEnd = true): Promise<boolean> => {
            const start = currentSpot();
            const left = target.x < start.x;
            setHeading(left ? 'left' : 'right');
            if (hurry) {
                setStartle(count => count + 1);
                setMovingPose('hurry');
                await new Promise(resolve => setTimeout(resolve, hurryDuration));
                if (route !== routeRef.current) return false;
            }
            const side = left ? 'left' : 'right';
            const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
            // Off the mark: crouched for two frames, then the first step and a little hop as he gets going.
            if (!reducedMotion) {
                setMovingPose(`start-${side}`);
                await wait(2 * delayFor('start-left'));
                if (route !== routeRef.current) return false;
            }
            const distance = Math.hypot(target.x - start.x, target.y - start.y);
            const duration = Math.max(distance / (runSpeed * pace), .3);
            const running = controls.start({ x: target.x, y: target.y, width: target.size, height: target.size * spriteRatio,
                transition: { duration, ease: [0.4, 0, 0.35, 1] } });
            let braking: ReturnType<typeof setTimeout> | undefined;
            if (!reducedMotion) {
                await wait(2 * delayFor('start-left'));
                if (route !== routeRef.current) return false;
                setMovingPose(`dash-${side}`);
                // He plants his front foot while the run is slowing down, not once he has already stopped.
                if (brakeAtEnd) braking = setTimeout(() => {
                    if (route === routeRef.current) setMovingPose(`stop-${side}`);
                }, Math.max(0, duration * 1000 - 2 * delayFor('start-left') - 185));
            } else setMovingPose(left ? 'run-left' : 'run-right');
            await running;
            if (route !== routeRef.current) { clearTimeout(braking); return false; }
            if (brakeAtEnd && !reducedMotion) {
                setMovingPose(`stop-${side}`);
                setDust(count => count + 1);
                await wait(120);
            }
            return route === routeRef.current;
        };
        /** Trajet : une ou deux culbutes pour prendre de l'élan, puis il court le reste du chemin. */
        const rollTo = async (target: Spot, route: number,
            options: { destinationFor?: () => Spot; stashLaptop?: boolean; scrollPaced?: boolean; hurry?: boolean; brake?: boolean } = {}): Promise<boolean> => {
            const start = currentSpot();
            const total = Math.abs(target.x - start.x);
            const turnLength = target.size * turnSpan;
            const rolls = total > turnLength * 3 ? maxTurns : 1;
            if (reducedMotion || total <= turnLength * rolls + target.size * .8) return tumbleTo(target, route, options);
            const share = turnLength * rolls / total;
            const momentum = { ...target, x: start.x + (target.x - start.x) * share, y: start.y + (target.y - start.y) * share };
            if (!await tumbleTo(momentum, route, { ...options, destinationFor: undefined })) return false;
            return dashTo(options.destinationFor?.() ?? target, route, false, options.brake ?? true);
        };
        const tumbleTo = async (target: Spot, route: number,
            { destinationFor, stashLaptop = false, scrollPaced = false, hurry = stashLaptop }:
                { destinationFor?: () => Spot; stashLaptop?: boolean; scrollPaced?: boolean; hurry?: boolean } = {}): Promise<boolean> => {
            cancelRouteAnimation?.();
            const start = currentSpot();
            if (reducedMotion || Math.hypot(target.x - start.x, target.y - start.y) < 6) {
                place(target);
                return route === routeRef.current;
            }
            const distance = Math.abs(target.x - start.x);
            const length = Math.hypot(target.x - start.x, target.y - start.y);
            const anticipation = hurry ? hurryDuration : 0;
            setHurryLook(null);
            setHeading(target.x < start.x ? 'left' : 'right');
            if (anticipation) setStartle(count => count + 1);
            setStowingLaptop(false);
            setRollMirror(target.x < start.x);
            setMovingPose(anticipation ? 'hurry' : 'travel-roll');
            setFrame({ pose: anticipation ? 'hurry' : 'travel-roll', index: 0 });
            const turns = clamp(Math.round((scrollPaced ? length : distance) / (target.size * turnSpan)), 1, maxTurns);
            const duration = turns * clamp(distance / turns / (230 * pace) + .24, .56, .96) * 1000;
            // Scrolling about 1.3 times the path keeps him rolling all the way.
            const scrollStart = window.scrollY;
            const scrollRange = Math.max(length * 1.3, window.innerHeight * .6);
            return new Promise(resolve => {
                let animationFrame = 0;
                let started: number | undefined;
                let previousIndex = -1;
                let previousTime: number | undefined;
                // Tumbles done so far, and their tempo in tumbles per second.
                let rolled = 0;
                let tempo = 1.15;
                let scrolledTurns = 0;
                // Momentum decays smoothly after a scroll burst. Brake during the
                // last tumble, while retaining enough speed to complete the pose.
                const followScroll = (time: number) => {
                    const dt = Math.min((time - (previousTime ?? time)) / 1000, .05);
                    previousTime = time;
                    scrolledTurns = Math.max(scrolledTurns, clamp((window.scrollY - scrollStart) / scrollRange, 0, 1) * turns);
                    const ahead = Math.max(0, scrolledTurns - rolled);
                    const momentum = Math.max(0, scrollMomentum(time));
                    const urgency = clamp(momentum / 1800 + ahead * .2, 0, 1);
                    const arrival = clamp((turns - rolled) / .7, 0, 1);
                    const wanted = 1.15 + (.3 + urgency * 1.05) * arrival;
                    tempo += (wanted - tempo) * (1 - Math.exp(-dt * 7));
                    rolled = Math.min(rolled + tempo * dt, turns);
                    return rolled / turns;
                };
                const preparation = anticipation + (stashLaptop ? laptopStowDuration : 0);
                let stowStarted = !stashLaptop;
                let stashed = !stashLaptop;
                const finish = (completed: boolean) => {
                    cancelAnimationFrame(animationFrame);
                    cancelRouteAnimation = undefined;
                    setStowingLaptop(false);
                    resolve(completed);
                };
                cancelRouteAnimation = () => finish(false);
                const tick = (time: number) => {
                    if (route !== routeRef.current) { finish(false); return; }
                    const destination = destinationFor?.() ?? target;
                    started ??= time;
                    const elapsed = time - started;
                    if (elapsed < anticipation) {
                        animationFrame = requestAnimationFrame(tick);
                        return;
                    }
                    if (!stowStarted) {
                        stowStarted = true;
                        setStowingLaptop(true);
                        setMovingPose('travel-roll');
                        setFrame({ pose: 'travel-roll', index: 0 });
                    }
                    if (elapsed < preparation) {
                        animationFrame = requestAnimationFrame(tick);
                        return;
                    }
                    if (!stashed) { stashed = true; setStowingLaptop(false); }
                    const progress = scrollPaced ? followScroll(time) : Math.min((elapsed - preparation) / duration, 1);
                    const turn = Math.min(Math.floor(progress * turns), turns - 1);
                    const local = progress === 1 ? 1 : progress * turns - turn;
                    // Travel during the tumble; hold position for the takeoff and landing.
                    const tumble = clamp((local - 1 / travelRollFrames.length) / (1 - 2 / travelRollFrames.length), 0, 1);
                    const eased = tumble * tumble * (3 - 2 * tumble);
                    const travel = (turn + eased) / turns;
                    controls.set({
                        x: start.x + (destination.x - start.x) * travel,
                        y: start.y + (destination.y - start.y) * travel,
                        width: target.size, height: target.size * spriteRatio,
                    });
                    const index = Math.min(Math.floor(local * travelRollFrames.length), travelRollFrames.length - 1);
                    if (index !== previousIndex) {
                        previousIndex = index;
                        setFrame({ pose: 'travel-roll', index });
                    }
                    if (progress === 1) finish(true);
                    else animationFrame = requestAnimationFrame(tick);
                };
                animationFrame = requestAnimationFrame(tick);
            });
        };
        // One path along the edge for both directions: the destination is measured again on every
        // frame, so he can turn back mid-climb without restarting his grip cycle.
        const moveAlongEdge = (route: number, destinationFor: () => Spot | null, grab = false): Promise<boolean> => {
            let position = currentSpot();
            const first = destinationFor();
            const updateGrip = beginGripCycle(position.size, !!first && first.y > position.y, grab);
            return new Promise(resolve => {
                let animationFrame = 0;
                let previousTime: number | undefined;
                let speed = 140 * pace;
                const finish = (completed: boolean) => {
                    cancelAnimationFrame(animationFrame);
                    cancelRouteAnimation = undefined;
                    resolve(completed);
                };
                cancelRouteAnimation = () => finish(false);
                const tick = (time: number) => {
                    const target = destinationFor();
                    if (route !== routeRef.current || !target) { finish(false); return; }
                    const dx = target.x - position.x;
                    const dy = target.y - position.y;
                    const distance = Math.hypot(dx, dy);
                    if (reducedMotion || distance <= 1) { place(target); finish(true); return; }
                    const dt = Math.min((time - (previousTime ?? time)) / 1000, .05);
                    previousTime = time;
                    const descending = dy > 0;
                    const momentum = scrollMomentum(time) * (descending ? 1 : -1);
                    const wanted = ((descending ? 290 : 265) + clamp(momentum / 1500, 0, 1) * 150) * pace;
                    speed = Math.min(wanted, speed + 1100 * pace * dt, Math.sqrt(1900 * pace * distance));
                    const fraction = Math.min(speed * dt / distance, 1);
                    position = { x: position.x + dx * fraction, y: position.y + dy * fraction, size: target.size };
                    updateGrip(Math.abs(dy * fraction), time, descending);
                    place(position);
                    animationFrame = requestAnimationFrame(tick);
                };
                animationFrame = requestAnimationFrame(tick);
            });
        };
        const climbHome = async (route: number): Promise<Spot | null> => {
            const edge = edgeSpot();
            // The title moves during smooth scroll. Meet it on its current line.
            const reached = await moveAlongEdge(route, () => {
                const home = homeSpot();
                return home && { ...edge, y: clamp(home.y, Math.min(96 * u, edge.y), edge.y) };
            }, true);
            if (!reached || route !== routeRef.current) return null;
            if (!reducedMotion) {
                // Il reprend son souffle au bord du titre avant de repartir vers son siège.
                setMovingPose('winded');
                await new Promise(resolve => setTimeout(resolve, playTime('winded')));
                if (route !== routeRef.current) return null;
            }
            return homeSpot();
        };
        const skidPast = reducedMotion ? 0 : 7;
        const brake = async (x: number) => {
            if (reducedMotion) return;
            setDust(count => count + 1);
            await controls.start({ x, transition: { duration: .24, ease: 'easeOut' } });
        };

        const beginTravel = (phase: 'leaving' | 'returning' | 'fleeing') => {
            cancelNight();
            clearScene();
            cancelHabit();
            const route = ++routeRef.current;
            cancelRouteAnimation?.();
            controls.stop();
            if (returnTimer.current) clearTimeout(returnTimer.current);
            if (finishTimer.current) clearTimeout(finishTimer.current);
            if (actionTimer.current) clearTimeout(actionTimer.current);
            actionRef.current = null;
            setAction(null);
            setOffset(0);
            setHurryLook(null);
            phaseRef.current = phase;
            setAtCorner(false);
            setHurrying(true);
            return route;
        };
        const restAtCorner = () => {
            phaseRef.current = 'corner';
            setHurrying(false);
            setMovingPose(null);
            setAtCorner(true);
            place(edgeSpot());
        };
        const leaveHome = async () => {
            const stashLaptop = phaseRef.current === 'home';
            const route = beginTravel('leaving');
            // At the visitor's scrolling pace he tumbles down a gentle slope to
            // the side of the page, then lets himself down along the edge.
            const start = currentSpot();
            const edge = edgeSpot();
            if (reducedMotion) { restAtCorner(); return; }
            const edgeY = clamp(start.y, Math.min(96 * u, edge.y), edge.y);
            const slopeEnd = { ...edge, y: edgeY + (edge.y - edgeY) * .15 };
            if (stashLaptop) {
                if (!await rollTo(slopeEnd, route, { stashLaptop: true, scrollPaced: true, brake: false })) return;
            } else if (Math.abs(start.x - edge.x) > edge.size * .15) {
                // Turned back halfway up: a short dash to the edge, no second roll.
                if (!await dashTo({ ...edge, y: edgeY }, route, false)) return;
            }
            if (route !== routeRef.current) return;
            setHeading('down');
            setMovingPose('edge');
            if (!await moveAlongEdge(route, edgeSpot, true)) return;
            if (!await land(route)) return;
            restAtCorner();
        };

        const returnHome = async () => {
            const previousPhase = phaseRef.current;
            const route = beginTravel('returning');
            const home = homeSpot();
            if (!home) { restAtCorner(); return; }
            if (!reducedMotion) {
                const start = currentSpot();
                const edge = edgeSpot();
                // During takeoff he may still be beside the title. Turn back directly.
                const nearHome = previousPhase === 'leaving' && Math.abs(start.x - home.x) < Math.abs(start.x - edge.x);
                if (previousPhase === 'corner') {
                    // "Oh, the page is going back up!": a quick look toward the hero first.
                    setHurryLook(sideRef.current === 'left' ? 7 : 5);
                    setHeading('up');
                    setStartle(count => count + 1);
                    setMovingPose('hurry');
                    await new Promise(resolve => setTimeout(resolve, hurryDuration));
                    if (route !== routeRef.current) return;
                    setHurryLook(null);
                }
                if (!nearHome) {
                    setHeading('up');
                    setMovingPose('edge');
                }
                const latestHome = nearHome ? home : await climbHome(route);
                if (route !== routeRef.current) return;
                if (!latestHome) { restAtCorner(); return; }
                if (!await rollTo(latestHome, route, { destinationFor: () => homeSpot() ?? latestHome })) return;
            }
            if (route !== routeRef.current) return;
            const destination = homeSpot();
            if (!destination) { restAtCorner(); return; }
            if (!homeVisible(destination)) { void leaveHome(); return; }
            place(destination);
            phaseRef.current = 'home';
            setHurrying(false);
            setMovingPose(null);
            window.dispatchEvent(new Event('pip:home'));
        };

        // Le tigre gronde : Pip sursaute, grimpe le long du bord de la fenêtre, et la page remonte avec lui
        // (la caméra le suit) jusqu'au hero, où il regagne sa place. Un « retour en haut » caché.
        const scrollUpWithPip = (perch: Spot, route: number): Promise<boolean> => new Promise(resolve => {
            let animationFrame = 0;
            let previousTime: number | undefined;
            let speed = 0;
            let y = window.scrollY;
            const updateGrip = beginGripCycle(perch.size);
            const stop = () => finish(false);
            const finish = (completed: boolean) => {
                cancelAnimationFrame(animationFrame);
                cancelRouteAnimation = undefined;
                window.removeEventListener('wheel', stop);
                window.removeEventListener('touchstart', stop);
                window.removeEventListener('keydown', stop);
                resolve(completed);
            };
            cancelRouteAnimation = () => finish(false);
            // Le visiteur reprend la main (molette, doigt, clavier) : Pip s'arrête là où il est.
            window.addEventListener('wheel', stop, { passive: true });
            window.addEventListener('touchstart', stop, { passive: true });
            window.addEventListener('keydown', stop);
            const tick = (time: number) => {
                if (route !== routeRef.current) { finish(false); return; }
                // Pas plafonné à 0,1 s : même sur un écran lent, la montée garde sa durée.
                const dt = Math.min((time - (previousTime ?? time)) / 1000, .1);
                previousTime = time;
                speed = Math.min(2600 * pace, speed + 2600 * pace * dt, Math.sqrt(2 * 2200 * pace * Math.max(y, 0)) + 40);
                const travelled = Math.min(y, speed * dt);
                y -= travelled;
                updateGrip(travelled, time);
                window.scrollTo({ top: y, behavior: 'instant' });
                if (y <= 0) { finish(true); return; }
                animationFrame = requestAnimationFrame(tick);
            };
            animationFrame = requestAnimationFrame(tick);
        });
        const fleeFromTiger = async () => {
            if (reducedMotion || phaseRef.current === 'home' || phaseRef.current === 'unplaced') return;
            const route = beginTravel('fleeing');
            setStartle(count => count + 1);
            setHeading('up');
            setMovingPose('scared');
            await new Promise(resolve => setTimeout(resolve, playTime('scared')));
            if (route !== routeRef.current) return;
            setMovingPose('edge');
            const edge = edgeSpot();
            const perch = { ...edge, y: Math.max(96 * u, window.innerHeight * .4) };
            const arrived = await moveAlongEdge(route, () => perch, true) && await scrollUpWithPip(perch, route);
            if (route !== routeRef.current) return;
            if (!arrived) {
                phaseRef.current = 'corner';
                setHurrying(false);
                setMovingPose(null);
                updatePosition();
                return;
            }
            phaseRef.current = 'returning';
            const latestHome = await climbHome(route);
            if (!latestHome || route !== routeRef.current) return;
            if (!await rollTo(latestHome, route, { destinationFor: () => homeSpot() ?? latestHome })) return;
            if (route !== routeRef.current) return;
            phaseRef.current = 'home';
            setHurrying(false);
            setMovingPose(null);
            updatePosition();
            // Back home, still shaken: he hides behind his laptop for a moment.
            setTemporaryAction('hide', playTime('hide'));
            window.dispatchEvent(new Event('pip:home'));
        };
        const onTigerRoar = (event: Event) => {
            if (reducedMotion || phaseRef.current === 'home' || phaseRef.current === 'unplaced') return;
            event.preventDefault();
            void fleeFromTiger();
        };

        const updatePosition = () => {
            if (phaseRef.current === 'fleeing') return;
            const home = homeSpot();
            const phase = phaseRef.current;
            const onHero = homeVisible(home, phase === 'corner' || phase === 'leaving');
            if (phase === 'unplaced') {
                sideRef.current = home && home.x + home.size / 2 > window.innerWidth / 2 ? 'right' : 'left';
                if (!home && width < 1024 && document.querySelector('.ink-404-title')) sideRef.current = 'right';
                setFacingLeftEdge(sideRef.current === 'left');
                phaseRef.current = onHero ? 'home' : 'corner';
                setAtCorner(!onHero);
                place(onHero && home ? home : edgeSpot());
                return;
            }
            if (phaseRef.current === 'home') {
                if (onHero && home) place(home);
                else void leaveHome();
            } else if (phaseRef.current === 'corner') {
                if (onHero) void returnHome();
                else place(edgeSpot());
            } else if (phaseRef.current === 'leaving' && onHero) {
                void returnHome();
            } else if (phaseRef.current === 'returning' && !onHero) {
                void leaveHome();
            } else if (phaseRef.current === 'scene') {
                if (onHero && home && !sceneHasTravel) {
                    ++routeRef.current;
                    clearScene();
                    setMovingPose(null);
                    phaseRef.current = 'home';
                    place(home);
                } else if (onHero) void returnHome();
                else void leaveHome();
            }
        };
        const onScroll = () => {
            const time = performance.now();
            const delta = window.scrollY - lastScrollY;
            const dt = Math.max((time - lastScrollTime) / 1000, 1 / 120);
            if (delta !== 0) {
                const previousSpeed = scrollMomentum(time);
                scrollSpeed = Math.sign(previousSpeed) === Math.sign(delta) ? previousSpeed * .4 : 0;
                scrollSpeed += clamp(delta / dt, -4000, 4000) * .6;
                lastScrollTime = time;
                lastScrollY = window.scrollY;
            }
            cancelNight();
            sceneDue = Date.now() + 22_000 + Math.random() * 8000;
            cancelAnimationFrame(scrollFrame);
            scrollFrame = requestAnimationFrame(updatePosition);
        };
        const onActivity = () => {
            sceneDue = Date.now() + 22_000 + Math.random() * 8000;
            // A click or a key ends a scene played at his spot (the moon), but not his trip down to the
            // bamboo for a meal: clicking the sun, the moon or the dragon must not cut his snack short.
            // Scrolling the hero away still sends him back.
            if (phaseRef.current === 'scene' && !sceneHasTravel) updatePosition();
        };
        const onPointerMove = () => {
            // A cursor moving over the page postpones a scene, without chasing it.
            if (phaseRef.current !== 'scene') sceneDue = Date.now() + 25_000;
        };
        const point = (selector: string) => {
            const rect = document.querySelector(selector)?.getBoundingClientRect();
            return rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null;
        };
        const playScene = async () => {
            if (reducedMotion || document.hidden || width < 1100 || window.innerHeight < 600
                || phaseRef.current !== 'home' || actionRef.current) return;
            const home = homeSpot();
            const content = document.querySelector('.hero-content')?.getBoundingClientRect();
            if (!homeVisible(home) || !home || !content) return;
            const rest = point('[data-pip-bamboo-rest]');
            const leaf = point('[data-pip-leaf-start]');
            const moon = document.querySelector('[data-pip-moon]')?.getBoundingClientRect();
            const target = rest ? { x: rest.x - homeSize / 2, y: rest.y - homeSize * spriteRatio } : null;
            // Use measured landscape anchors, and only a clear side column.
            if (theme === 'light' && (!target || !leaf || target.x < 12
                || target.x + homeSize > content.left - 16 || rest!.y > window.innerHeight - 16
                || target.y < home.y)) return;
            if (theme === 'dark' && (!moon || moon.width === 0 || moon.top < 90
                || moon.right > window.innerWidth - 16 || moon.bottom > window.innerHeight - 20)) return;
            cancelHabit();
            const route = ++routeRef.current;
            const active = () => route === routeRef.current;
            sceneCooldown.current = Date.now() + 90_000 + Math.random() * 30_000;
            phaseRef.current = 'scene';
            sceneHasTravel = theme === 'light';
            setScene(theme === 'dark' ? 'moon' : 'bamboo');
            setMovingPose(theme === 'dark' ? 'moon-look' : 'look');
            if (theme === 'dark' && moon) {
                setDecoration({ kind: 'star', x: moon.right + 3, y: moon.top + 8, endX: moon.right + 3, endY: moon.top + 8 });
                await pause(2600);
                if (!active()) return;
                setMovingPose('stretch');
                await pause(stretchDuration);
                if (!active()) return;
                clearScene();
                setMovingPose(null);
                phaseRef.current = 'home';
                return;
            }
            if (!target || !leaf || !rest) return;
            setDecoration({ kind: 'leaf', x: leaf.x, y: leaf.y, endX: rest.x, endY: rest.y - 8 });
            await pause(1000);
            if (!active()) return;
            const laneX = 6;
            const move = async (x: number, y: number, pose: Pose, skid = false) => {
                const start = currentSpot();
                const side = x < start.x ? 'left' : 'right';
                let gripClock: ReturnType<typeof setInterval> | undefined;
                if (pose === 'edge') {
                    // Takes a low hold, then changes grip as he goes (Kim's transitions between run and climb).
                    setMovingPose('edge');
                    const grip = beginGripCycle(homeSize, y > start.y, true);
                    gripClock = setInterval(() => grip(homeSize * .2, performance.now()), 110);
                } else if (pose === 'run-left' || pose === 'run-right') {
                    // Crouched for an instant before setting off.
                    setMovingPose(`start-${side}`);
                    await new Promise(resolve => setTimeout(resolve, 2 * delayFor('start-left')));
                    if (!active()) return;
                    setMovingPose(pose);
                } else setMovingPose(pose);
                const past = skid ? Math.sign(x - start.x) * skidPast : 0;
                await controls.start({ x: x + past, y, transition: {
                    duration: durationFor(Math.hypot(start.x - x, start.y - y), 200 * pace), ease: travelEase,
                } });
                clearInterval(gripClock);
                if (pose === 'edge' && y > start.y && !await land(route)) return;
                if (skid) {
                    setMovingPose(`stop-${side}`);
                    await brake(x);
                }
            };
            await move(laneX, home.y, 'run-left');
            if (!active()) return;
            await move(laneX, target.y, 'edge');
            if (!active()) return;
            await move(target.x, target.y, 'run-right', true);
            if (!active()) return;
            setDecoration(null);
            // The whole meal, bite after bite while his tummy grows, then he pats it and burps.
            setMovingPose('eat');
            await pause(playTime('eat'));
            if (!active()) return;
            setMovingPose('digest');
            await pause(digestDuration);
            if (!active()) return;
            await move(laneX, target.y, 'run-left');
            if (!active()) return;
            void returnHome();
        };
        // Une feuille de la forêt tombe : parfois, il part l'attraper (la scène du goûter).
        const onLeaf = () => {
            if (theme !== 'light' || phaseRef.current !== 'home' || Date.now() < sceneCooldown.current || Math.random() > .22) return;
            sceneDue = Date.now() + 25_000;
            window.setTimeout(() => void playScene(), 700);
        };
        window.addEventListener('ink:leaf', onLeaf);
        const sceneClock = window.setInterval(() => {
            if (Date.now() >= Math.max(sceneDue, sceneCooldown.current)) {
                sceneDue = Date.now() + 25_000;
                void playScene();
            }
        }, 1000);
        const onVisibility = () => {
            if (document.hidden) {
                ++routeRef.current;
                cancelRouteAnimation?.();
                controls.stop();
                clearScene();
                cancelHabit();
                cancelNight();
                setHurrying(false);
                setMovingPose(null);
                phaseRef.current = 'unplaced';
            } else {
                sceneDue = Date.now() + 25_000;
                updatePosition();
            }
        };
        phaseRef.current = 'unplaced';
        updatePosition();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('ink:tiger-roar', onTigerRoar);
        window.addEventListener('resize', onScroll);
        window.addEventListener('pointerdown', onActivity);
        window.addEventListener('keydown', onActivity);
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            ++routeToken.current;
            cancelRouteAnimation?.();
            controls.stop();
            cancelAnimationFrame(scrollFrame);
            clearInterval(sceneClock);
            window.removeEventListener('ink:leaf', onLeaf);
            clearScene();
            cancelNight();
            setHurrying(false);
            setMovingPose(null);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('ink:tiger-roar', onTigerRoar);
            window.removeEventListener('resize', onScroll);
            window.removeEventListener('pointerdown', onActivity);
            window.removeEventListener('keydown', onActivity);
            window.removeEventListener('pointermove', onPointerMove);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [cancelHabit, cancelNight, controls, reducedMotion, setFrame, setTemporaryAction, theme, width]);

    return {
        controls, action, setAction, rollMirror, setRollMirror, stowingLaptop,
        setStowingLaptop, dust, setDust, hurrying, hurryLook, heading,
        startle, setStartle, track, setFrame, offset, setOffset,
        placement, movingPose, atCorner, facingLeftEdge, scene, decoration,
        actionRef, actionTimer, returnTimer, finishTimer, buttonRef, phaseRef,
        sideRef, habitTimers, habitRunning, schedule, playSequence, delayScenes,
        setTemporaryAction, cancelHabit, cancelNight,
    };
}
