'use client';

import { motion } from 'framer-motion';
import { lapPoses, asidePoses } from '@/features/pip/transitions';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useTheme } from './ThemeProvider';
import { takePipCrossing } from './TanukiReturn';
import { languageEvent, useLanguage } from '@/lib/i18n';
import { pipFraming } from './pip-framing';
import { landPip, TOUCHDOWN_MS, type Landing } from './pip-landing';
import { transformLeaf } from './ink-hideouts';
import { isFriend, useSumi } from '@/lib/sumi';
import { emitScene, MIRROR_EVENT } from '@/lib/scene-events';
import SumiNightVisit from './SumiNightVisit';
import PipTreasures from './PipTreasures';
import {
    type Pose, grimaceHold, stride, frames, delayFor, playTime,
    wakeDuration, yawnDuration, stretchDuration, rollDuration, rollCrouch, laptopStowDuration,
    hurryDuration, thinkDuration, riseDuration, dizzyDuration, spriteDirectories,
} from '@/features/pip/poses';
import {
    eyeAnchors, screenLitSprites, glassesTransform, gazeFile, spriteSource,
} from '@/features/pip/sprites';
import { spriteRatio, travelEase, clamp } from '@/features/pip/anchors';
import { type Heading, usePipMovement } from '@/features/pip/usePipMovement';
import { usePipPose } from '@/features/pip/usePipPose';
import { usePipFrames } from '@/features/pip/usePipFrames';
import { usePipGaze } from '@/features/pip/usePipGaze';
import './pip-relief.css';

/** La feuille de Sumi (le tanuki de la 404), même dessin que dans le cache-cache. */
const SUMI_LEAF = transformLeaf(0, [0, 0]);
/** Ce qui vient se poser sur lui : une luciole sur le nez, une aiguille de pin ou un pétale sur la tête. */
type Visitor = { kind: 'firefly' | 'needle' | 'petal'; id: number; from: { x: number; y: number }; to: { x: number; y: number } };
const visitorTiming = { firefly: { travel: 2.6, stay: 3.2 }, needle: { travel: 3.4, stay: 1.6 }, petal: { travel: 3.8, stay: 1.8 } } as const;
type BubbleMessage = 'hello' | 'sent' | 'welcome-back';
const bubbleTexts: Record<BubbleMessage, { fr: string; en: string }> = {
    hello: { fr: 'Bonjour !', en: 'Hello!' },
    sent: { fr: 'Message envoyé\nà Kim !', en: 'Message sent\nto Kim!' },
    'welcome-back': { fr: 'Re-bonjour !', en: 'Welcome back!' },
};
const bubbleDurations: Record<BubbleMessage, number> = { hello: 2300, sent: 3200, 'welcome-back': 2600 };
const reactionSounds = {
    laugh: { fr: 'Hi hi !', en: 'Hee hee!' },
    scared: { fr: 'Aah !', en: 'Eek!' },
    snore: { fr: 'Rrr…', en: 'Zzz…' },
} as const;
// The same browser is greeted again after half a day. Only this timestamp is
// kept, in the visitor's own browser; nothing is sent anywhere.
const lastVisitKey = 'pip-last-visit';
const welcomeBackAfter = 12 * 60 * 60 * 1000;
// Resting poses Pip leaves to type along while a visitor writes to Kim.
const typingAlong: Pose[] = ['idle', 'work', 'work-tired', 'think', 'look', 'groom'];
// Manga sweat (ase): drops fly off behind him, round end first, with a short
// motion trail pointing back at his head. Coordinates are in sprite pixels.
const sweatFlights: Record<Heading, { x: number; y: number; dx: number; dy: number }[]> = {
    left: [{ x: 148, y: 40, dx: 34, dy: -18 }, { x: 160, y: 74, dx: 40, dy: -4 }],
    right: [{ x: 44, y: 40, dx: -34, dy: -18 }, { x: 32, y: 74, dx: -40, dy: -4 }],
    down: [{ x: 58, y: 14, dx: -18, dy: -32 }, { x: 134, y: 14, dx: 18, dy: -32 }],
    up: [{ x: 36, y: 66, dx: -28, dy: 18 }, { x: 156, y: 66, dx: 28, dy: 18 }],
};
const sweatTilt = (dx: number, dy: number) => Math.atan2(-dx, dy) * 180 / Math.PI;
// Surprise lines around the head when he realizes the page is moving.
const startleLines = ['M34 30L16 14', 'M22 60L0 56', 'M158 30L176 14', 'M170 60L192 56'];
// Horizontal side of each gaze direction (0 = right, clockwise).
const gazeSide = [1, 1, 0, -1, -1, -1, 0, 1];
// The whole body turns a little in depth toward his gaze (degrees, same eight directions):
// to the right is a positive rotateY, looking up a positive rotateX around his feet.
const gazeTurn = Array.from({ length: 8 }, (_, direction) => {
    const angle = direction * Math.PI / 4;
    return { y: Math.round(Math.cos(angle) * 16) || 0, x: Math.round(-Math.sin(angle) * 10) || 0 };
});

// Gouttes d'encre qui giclent quand il se pose : côté, élan, taille, charge d'encre.
const inkSplash = [
    { side: -1, dx: -26, dy: -16, r: 3.2, ink: .55 }, { side: -1, dx: -40, dy: -6, r: 2, ink: .45 },
    { side: -1, dx: -14, dy: -24, r: 1.6, ink: .4 }, { side: -1, dx: -48, dy: 2, r: 1.2, ink: .35 },
    { side: 1, dx: 28, dy: -14, r: 3, ink: .55 }, { side: 1, dx: 44, dy: -4, r: 1.8, ink: .45 },
    { side: 1, dx: 16, dy: -22, r: 1.4, ink: .4 }, { side: 1, dx: 52, dy: 4, r: 1.1, ink: .35 },
];

/** Traînée d'encre derrière lui quand il roule : trois coups de pinceau effilés qui sèchent en s'éloignant. */
function InkTrail({ left }: { left: boolean }) {
    return (
        <g transform={left ? 'translate(192 0) scale(-1 1)' : undefined} style={{ color: 'var(--color-ink)' }}>
            {[[120, 46, 4.2], [150, 64, 5.4], [176, 38, 3.4]].map(([y, length, width], index) => (
                <g key={index} transform={`translate(34 ${y})`}>
                    <motion.path fill="currentColor"
                        d={`M0 ${-width}Q${-length * .45} ${-width * .8} ${-length} ${-width * .1}L${-length * .8} ${width * .25}Q${-length * .4} ${width * .9} 0 ${width}Z`}
                        initial={{ opacity: 0, x: 6, scaleX: .4 }} animate={{ opacity: [0, .5, 0], x: [6, -6, -18], scaleX: [.4, 1, 1.1] }}
                        style={{ transformOrigin: '0px 0px' }}
                        transition={{ duration: .42, repeat: Infinity, delay: index * .12, ease: 'easeOut' }} />
                </g>
            ))}
        </g>
    );
}

export default function PipCompanion() {
    const screenGlowId = useId();
    const { theme } = useTheme();
    const sumi = useSumi();
    const { lang } = useLanguage();
    const [now, setNow] = useState<number | null>(null);
    const [idleSince, setIdleSince] = useState(0);
    const [width, setWidth] = useState(0);
    const [bubble, setBubble] = useState<{ id: number; message: BubbleMessage } | null>(null);
    // Dessin du miroir des grimaces : choisi par le visiteur, pas par la boucle d'images (l'ordi posé la remet à zéro).
    const [mirrorFace, setMirrorFace] = useState(0);
    const [reducedMotion, setReducedMotion] = useState(false);
    const [visible, setVisible] = useState(true);
    const [visitor, setVisitor] = useState<Visitor | null>(null);
    const {
        controls, action, setAction, rollMirror, setRollMirror, stowingLaptop,
        setStowingLaptop, dust, setDust, hurrying, hurryLook, heading,
        startle, setStartle, frame, setFrame, offset, setOffset,
        placement, movingPose, atCorner, facingLeftEdge, scene, decoration,
        actionRef, actionTimer, returnTimer, finishTimer, buttonRef, phaseRef,
        sideRef, habitTimers, habitRunning, schedule, playSequence, delayScenes,
        setTemporaryAction, cancelHabit, cancelNight,
    } = usePipMovement(width, reducedMotion, theme);
    const { gaze, cardGaze } = usePipGaze(buttonRef, reducedMotion, setStartle);
    const [landing, setLanding] = useState<Landing | null>(null);
    const readyForCrossing = now !== null && placement !== null && visible && !reducedMotion;
    useEffect(() => {
        if (!readyForCrossing) return;
        let cancel: (() => void) | undefined;
        const frame = requestAnimationFrame(() => {
            if (!buttonRef.current || !takePipCrossing()) return;
            cancel = landPip(buttonRef.current, setLanding, () => setDust(count => count + 1));
        });
        return () => {
            cancelAnimationFrame(frame);
            cancel?.();
        };
    }, [readyForCrossing, buttonRef, setDust]);

    const clickCount = useRef(0);
    const nightCount = useRef(0);
    const pressedWhileSleeping = useRef(false);
    const recentClicks = useRef<number[]>([]);
    const workSessions = useRef(0);
    const poseRef = useRef<Pose>('idle');
    const riseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const previousVisit = useRef<number | null | undefined>(undefined);

    const say = useCallback((message: BubbleMessage) => {
        setBubble(previous => ({ id: (previous?.id ?? 0) + 1, message }));
    }, []);

    useEffect(() => {
        const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const update = () => setReducedMotion(motionPreference.matches);
        update();
        motionPreference.addEventListener('change', update);
        return () => motionPreference.removeEventListener('change', update);
    }, []);

    useEffect(() => {
        const updateWidth = () => setWidth(window.innerWidth);
        updateWidth();
        window.addEventListener('resize', updateWidth);
        return () => window.removeEventListener('resize', updateWidth);
    }, []);

    useEffect(() => {
        const start = Date.now();
        const initialFrame = requestAnimationFrame(() => {
            setNow(start);
            setIdleSince(start);
        });
        const tick = window.setInterval(() => setNow(Date.now()), 10_000);
        let lastActivity = 0;
        const onActivity = () => {
            const time = Date.now();
            if (time - lastActivity < 1000) return;
            lastActivity = time;
            setIdleSince(time);
            setNow(time);
        };
        const onVisibility = () => setVisible(!document.hidden);
        const onCelebrate = (event: WindowEventMap['pip:celebrate']) => {
            cancelHabit();
            setTemporaryAction('wave', 1400);
            if (event.detail === 'message-sent') say('sent');
        };
        window.addEventListener('pointerdown', onActivity);
        window.addEventListener('keydown', onActivity);
        window.addEventListener('scroll', onActivity, { passive: true });
        window.addEventListener('pip:celebrate', onCelebrate);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            cancelAnimationFrame(initialFrame);
            clearInterval(tick);
            window.removeEventListener('pointerdown', onActivity);
            window.removeEventListener('keydown', onActivity);
            window.removeEventListener('scroll', onActivity);
            window.removeEventListener('pip:celebrate', onCelebrate);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [cancelHabit, say, setTemporaryAction]);

    useEffect(() => {
        // Ce que dit Batman : une pique le fait sursauter, un compliment arraché le fait saluer,
        // « Dumbledore » le laisse perplexe… puis il finit par en sourire. Et une fois sur deux, au hasard,
        // il le regarde d'un œil méfiant ou part dans un fou rire.
        if (reducedMotion) return;
        const timers: ReturnType<typeof setTimeout>[] = [];
        const onBatman = (event: WindowEventMap['batman:say']) => {
            const tone = event.detail;
            if (tone === 'arrive' || tone === 'leave') return;
            const roll = Math.random();
            if (roll < .5) {
                const reaction: Pose = roll < .25 ? 'suspicious' : 'laugh';
                timers.push(setTimeout(() => { cancelHabit(); setTemporaryAction(reaction, playTime(reaction)); }, 450));
                return;
            }
            if (tone === 'jab') timers.push(setTimeout(() => setStartle(count => count + 1), 350));
            if (tone === 'nice') timers.push(setTimeout(() => { cancelHabit(); setTemporaryAction('wave', 1400); }, 400));
            if (tone === 'dumbledore') {
                cancelHabit();
                setTemporaryAction('think', 1900);
                timers.push(setTimeout(() => setTemporaryAction('wave', 1400), 2400));
            }
        };
        window.addEventListener('batman:say', onBatman);
        return () => {
            timers.forEach(clearTimeout);
            window.removeEventListener('batman:say', onBatman);
        };
    }, [cancelHabit, reducedMotion, setTemporaryAction, setStartle]);

    const { mealtime, awake, daytimeWorking, restingPose, pose } = usePipPose({
        now, idleSince, theme, visible, reducedMotion, movingPose, action, landing: !!landing,
    });
    usePipFrames(pose, visible, reducedMotion, setFrame);

    useEffect(() => {
        poseRef.current = pose;
    });

    useEffect(() => {
        // Language button: Pip says hello in the language just chosen, waving if he's up.
        const onLanguage = () => {
            say('hello');
            const current = poseRef.current;
            if (!reducedMotion && actionRef.current === null && (current === 'idle' || current === 'work')) {
                setTemporaryAction('wave', 1200);
            }
        };
        window.addEventListener(languageEvent, onLanguage);
        return () => window.removeEventListener(languageEvent, onLanguage);
    }, [reducedMotion, say, setTemporaryAction, actionRef]);

    useEffect(() => {
        if (!startle) return;
        const timer = setTimeout(() => setStartle(0), 420);
        return () => clearTimeout(timer);
    }, [startle, setStartle]);

    useEffect(() => {
        if (!bubble) return;
        const timer = setTimeout(() => setBubble(null), bubbleDurations[bubble.message] + 100);
        return () => clearTimeout(timer);
    }, [bubble]);

    useEffect(() => {
        // A browser that already came by at least half a day ago gets one
        // "welcome back". Read once: development remounts must not reset it.
        if (previousVisit.current === undefined) {
            previousVisit.current = null;
            try {
                const stored = Number(window.localStorage.getItem(lastVisitKey));
                if (stored > 0) previousVisit.current = stored;
                window.localStorage.setItem(lastVisitKey, String(Date.now()));
            } catch {
                // Storage can be blocked: Pip simply treats everyone as new.
            }
        }
        const previous = previousVisit.current;
        if (previous === null || Date.now() - previous < welcomeBackAfter) return;
        const timer = setTimeout(() => {
            previousVisit.current = null;
            say('welcome-back');
            const current = poseRef.current;
            if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches
                && actionRef.current === null && (current === 'idle' || current === 'work')) {
                setTemporaryAction('wave', 1200);
            }
        }, 1600);
        return () => clearTimeout(timer);
    }, [say, setTemporaryAction, actionRef]);

    useEffect(() => {
        // While a visitor writes to Kim, Pip types along on his laptop.
        if (reducedMotion) return;
        const onTyping = () => {
            const current = actionRef.current;
            if (current === 'work') {
                // Keep the typing loop running instead of restarting it on every key.
                if (actionTimer.current) clearTimeout(actionTimer.current);
                actionTimer.current = setTimeout(() => {
                    actionRef.current = null;
                    setAction(null);
                    actionTimer.current = null;
                }, 1600);
                return;
            }
            if ((current !== null && !typingAlong.includes(current)) || !typingAlong.includes(poseRef.current)) return;
            cancelHabit();
            setTemporaryAction('work', 1600);
        };
        window.addEventListener('pip:typing', onTyping);
        return () => window.removeEventListener('pip:typing', onTyping);
    }, [cancelHabit, reducedMotion, setTemporaryAction, actionRef, actionTimer, setAction]);

    useEffect(() => {
        // Day mode button while Pip sleeps: he sits up, rubs his eyes and wakes up.
        // Own timer: switching theme resets the night routine queue.
        const onThemeSwitch = (event: WindowEventMap['theme-switch']) => {
            if (reducedMotion) return;
            const night = event.detail === 'dark';
            // Un regard vers la lune ou un étirement au soleil, sans interrompre une action.
            if (!actionRef.current && (poseRef.current === 'idle' || poseRef.current === 'work')) {
                const greeting = night ? 'moon-look' : 'stretch';
                setTemporaryAction(greeting, playTime(greeting));
                return;
            }
            if (night || poseRef.current !== 'sleep') return;
            if (riseTimer.current) clearTimeout(riseTimer.current);
            setTemporaryAction('rise', riseDuration + 200);
            riseTimer.current = setTimeout(() => {
                // Scrolling away in the meantime cancels the rest.
                if (actionRef.current === 'rise') setTemporaryAction('wake', wakeDuration);
            }, riseDuration);
        };
        window.addEventListener('theme-switch', onThemeSwitch);
        return () => {
            window.removeEventListener('theme-switch', onThemeSwitch);
            if (riseTimer.current) clearTimeout(riseTimer.current);
        };
    }, [reducedMotion, setTemporaryAction, actionRef]);

    useEffect(() => {
        // During a daytime work session Pip sometimes stops to think, or after a
        // while his eyelids get heavy and he has to yawn before carrying on.
        if (!daytimeWorking) return;
        const session = workSessions.current++;
        const timers: ReturnType<typeof setTimeout>[] = [];
        const later = (ms: number, next: Pose, duration: number) => timers.push(setTimeout(() => {
            if (actionRef.current === null || actionRef.current === 'work-tired') setTemporaryAction(next, duration);
        }, ms));
        if (session % 2 === 0) later(4000 + Math.random() * 4000, 'think', thinkDuration);
        else {
            later(9000, 'work-tired', 4200);
            later(13_200, 'yawn', yawnDuration);
            // Il pose le portable après le bâillement, puis le reprend une fois les bras redescendus.
            later(13_300 + yawnDuration, 'stretch', stretchDuration + playTime('stow'));
        }
        return () => timers.forEach(clearTimeout);
    }, [daytimeWorking, setTemporaryAction, actionRef]);

    useEffect(() => {
        // Son monde agit sur lui : la goutte d'encre du jour/nuit le fait sursauter quand elle l'atteint ;
        // une luciole vient parfois se poser sur son nez la nuit ; dans le coin, une rafale lui apporte
        // une aiguille du pin ou un pétale du prunier, qui atterrit sur sa tête.
        if (reducedMotion) return;
        const timers: ReturnType<typeof setTimeout>[] = [];
        let busy = false;
        const pip = () => buttonRef.current?.getBoundingClientRect();
        const onScreen = (rect: DOMRect | undefined): rect is DOMRect => !!rect && rect.width > 0
            && rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
        const arrive = (next: Omit<Visitor, 'id'>, then?: () => void) => {
            busy = true;
            const id = Date.now();
            setVisitor({ ...next, id });
            const { travel, stay } = visitorTiming[next.kind];
            timers.push(setTimeout(() => then?.(), travel * 1000));
            timers.push(setTimeout(() => {
                busy = false;
                setVisitor(current => (current?.id === id ? null : current));
            }, (travel + stay) * 1000 + 900));
        };
        const onDrop = (event: WindowEventMap['ink:drop']) => {
            const { x, y, duration } = event.detail;
            const rect = pip();
            if (!onScreen(rect)) return;
            const reach = Math.hypot(rect.left + rect.width / 2 - x, rect.top + rect.height / 2 - y) / Math.hypot(window.innerWidth, window.innerHeight);
            timers.push(setTimeout(() => setStartle(count => count + 1), duration * (.22 + .55 * reach)));
        };
        const onGust = (event: WindowEventMap['ink:branch-gust']) => {
            const { kind, from } = event.detail;
            const rect = pip();
            if (busy || phaseRef.current !== 'corner' || !onScreen(rect) || Math.random() > .45) return;
            arrive({ kind: kind === 'pine' ? 'needle' : 'petal', from, to: { x: rect.left + rect.width * .52, y: rect.top + rect.height * .1 } },
                () => setStartle(count => count + 1));
        };
        const fireflies = setInterval(() => {
            const rect = pip();
            if (busy || document.hidden || !document.documentElement.classList.contains('dark') || !onScreen(rect) || Math.random() > .3) return;
            const pose = buttonRef.current?.dataset.pipPose ?? '';
            const lying = pose === 'sleep' || pose === 'doze' || pose === 'nap';
            const nose = { x: rect.left + rect.width * (lying ? .32 : .5), y: rect.top + rect.height * (lying ? .75 : .3) };
            const flies = [...document.querySelectorAll('.ink-firefly')].map(fly => fly.getBoundingClientRect()).filter(onScreen);
            const fly = flies.sort((a, b) => Math.hypot(a.left - nose.x, a.top - nose.y) - Math.hypot(b.left - nose.x, b.top - nose.y))[0];
            arrive({ kind: 'firefly', from: fly ? { x: fly.left + fly.width / 2, y: fly.top + fly.height / 2 } : { x: nose.x + 160, y: nose.y - 140 }, to: nose });
        }, 20_000);
        window.addEventListener('ink:drop', onDrop);
        window.addEventListener('ink:branch-gust', onGust);
        return () => {
            timers.forEach(clearTimeout);
            clearInterval(fireflies);
            window.removeEventListener('ink:drop', onDrop);
            window.removeEventListener('ink:branch-gust', onGust);
        };
    }, [reducedMotion, buttonRef, phaseRef, setStartle]);

    useEffect(() => {
        if (reducedMotion || !visible || theme === 'dark' || mealtime || !awake || daytimeWorking) return;
        let timer: ReturnType<typeof setTimeout>;
        let previousHabit = -1;
        const schedule = (first = false) => {
            timer = setTimeout(() => {
                if (!actionRef.current && (phaseRef.current === 'home' || phaseRef.current === 'corner')) {
                    habitRunning.current = true;
                    // Long, uneven pauses make these feel like habits rather than a loop.
                    let habit = Math.floor(Math.random() * 5);
                    if (habit === previousHabit) habit = (habit + 1) % 5;
                    previousHabit = habit;
                    if (habit === 4 && phaseRef.current === 'corner') {
                        const direction = sideRef.current === 'right' ? -1 : 1;
                        const distance = width > 1250 ? 24 : 8;
                        setTemporaryAction(direction === 1 ? 'run-right' : 'run-left', 850);
                        setOffset(direction * distance);
                        habitTimers.current.push(setTimeout(() => {
                            setTemporaryAction('look', 3000);
                            habitTimers.current.push(setTimeout(() => {
                                setTemporaryAction(direction === 1 ? 'run-left' : 'run-right', 850);
                                setOffset(0);
                            }, 3000));
                        }, 850));
                    } else {
                        const habitPose: Pose = ['look', 'groom', 'stretch', 'look', 'look'][habit] as Pose;
                        setTemporaryAction(habitPose, playTime('stow') + playTime(habitPose));
                    }
                }
                schedule();
            }, first ? 12_000 + Math.random() * 6000 : 22_000 + Math.random() * 18_000);
        };
        schedule(true);
        return () => {
            clearTimeout(timer);
            cancelHabit();
        };
    }, [awake, cancelHabit, daytimeWorking, mealtime, reducedMotion, setTemporaryAction, theme, visible, width, actionRef, habitRunning, habitTimers, phaseRef, setOffset, sideRef]);

    // Miroir des grimaces (404) : chaque grimace choisie par le visiteur, Pip la refait, son ordi posé à côté.
    // Grimaces de Sumi (useGrimaces) → dessins de Pip : narquois, clin d'œil langue, langue, rire, joues, rire.
    useEffect(() => {
        if (reducedMotion) return;
        const faces = [2, 0, 4, 3, 1, 3];
        for (let face = 0; face < 6; face++) new Image().src = spriteSource('mirror', face);
        const onMirror = (event: CustomEvent<number>) => {
            const grimace = event.detail;
            if (actionRef.current && actionRef.current !== 'mirror') return;
            if (poseRef.current !== 'mirror' && !lapPoses.has(poseRef.current) && !asidePoses.has(poseRef.current)) return;
            cancelHabit();
            setTemporaryAction('mirror', 4500);
            setMirrorFace(grimace < 0 ? 5 : faces[grimace]);
        };
        window.addEventListener(MIRROR_EVENT, onMirror);
        return () => window.removeEventListener(MIRROR_EVENT, onMirror);
    }, [cancelHabit, reducedMotion, setTemporaryAction, actionRef]);

    // Récompense du miroir des grimaces (404) : de temps en temps, au repos, il refait une grimace de Sumi.
    const grimaceWon = sumi.seals.grimaces !== undefined;
    useEffect(() => {
        if (!grimaceWon || reducedMotion || !visible || theme === 'dark') return;
        for (let face = 0; face < 6; face++) new Image().src = spriteSource('grimace', face);
        let timer: ReturnType<typeof setTimeout>;
        const schedule = (first = false) => {
            timer = setTimeout(() => {
                const current = poseRef.current;
                if (!actionRef.current && (current === 'idle' || current === 'work') && (phaseRef.current === 'home' || phaseRef.current === 'corner')) {
                    const face = Math.floor(Math.random() * 6);
                    setTemporaryAction('grimace', 2 * grimaceHold * delayFor('grimace'));
                    setFrame({ pose: 'grimace', index: face * grimaceHold });
                }
                schedule();
            }, first ? 9000 + Math.random() * 5000 : 30_000 + Math.random() * 25_000);
        };
        schedule(true);
        return () => clearTimeout(timer);
    }, [grimaceWon, reducedMotion, setTemporaryAction, theme, visible, actionRef, phaseRef, setFrame]);

    const onClick = () => {
        const wasSleeping = pressedWhileSleeping.current || pose === 'sleep' || pose === 'doze';
        pressedWhileSleeping.current = false;
        if (movingPose && scene !== 'moon') return;
        cancelHabit();
        cancelNight();
        if (returnTimer.current) clearTimeout(returnTimer.current);
        if (finishTimer.current) clearTimeout(finishTimer.current);
        if (theme === 'light' && wasSleeping) {
            delayScenes(35_000);
            if (reducedMotion) {
                setTemporaryAction('idle', 3000);
                return;
            }
            playSequence([['wake', wakeDuration], ['yawn', yawnDuration], ['stretch', stretchDuration]]);
            return;
        }
        if (theme === 'dark') {
            delayScenes(90_000);
            if (reducedMotion) {
                setTemporaryAction('idle', 3000);
                return;
            }
            const moonRect = document.querySelector('[data-pip-moon]')?.getBoundingClientRect();
            const bedtimePose: Pose = !atCorner && moonRect && moonRect.width > 0
                && moonRect.top >= 80 && moonRect.bottom <= window.innerHeight ? 'moon-look' : 'groom';
            // Two night routines, one click after the other. Pip nods off again at the end of each.
            const variants: [Pose, number][][] = [
                [['wake', wakeDuration], ['yawn', yawnDuration], ['work', 14_000], [bedtimePose, 2800]],
                [['wake', wakeDuration], ['work', 14_000]],
            ];
            playSequence(variants[nightCount.current++ % variants.length]);
            return;
        }
        if (reducedMotion || !atCorner) {
            // Clicking him again and again makes him dizzy.
            const time = Date.now();
            recentClicks.current = [...recentClicks.current.filter(click => time - click < 2500), time];
            if (!reducedMotion && recentClicks.current.length >= 4) {
                recentClicks.current = [];
                setTemporaryAction('dizzy', dizzyDuration);
                return;
            }
            const greetings = ['wave', 'laugh', 'look', 'stretch', 'groom', 'work'] as const;
            const greeting: Pose = reducedMotion ? 'wave' : greetings[clickCount.current++ % greetings.length];
            setTemporaryAction(greeting, greeting === 'wave' ? 1200 : greeting === 'stretch' ? stretchDuration
                : greeting === 'work' ? 4000 : greeting === 'laugh' ? playTime('laugh') : 3080);
            return;
        }
        // A forward roll away from the corner and one back, then a dizzy wobble and a wave.
        const distance = clamp(window.innerWidth * 0.18, 72, 140);
        const direction = sideRef.current === 'right' ? -1 : 1;
        const later = (ms: number, run: () => void) => schedule(laptopStowDuration + ms, run);
        setRollMirror(direction === -1);
        setStowingLaptop(true);
        setTemporaryAction('travel-roll', laptopStowDuration + 40);
        later(0, () => {
            setStowingLaptop(false);
            setTemporaryAction('roll', rollDuration);
        });
        later(rollCrouch, () => setOffset(direction * distance));
        later(rollDuration - 160, () => setDust(count => count + 1));
        later(rollDuration * 2 - 160, () => setDust(count => count + 1));
        later(rollDuration, () => {
            setRollMirror(direction === 1);
            setTemporaryAction('roll', rollDuration);
        });
        later(rollDuration + rollCrouch, () => setOffset(0));
        later(rollDuration * 2, () => setTemporaryAction('roll-dizzy', dizzyDuration));
        later(rollDuration * 2 + dizzyDuration, () => setTemporaryAction('wave', 720));
        later(rollDuration * 2 + dizzyDuration + 720, () => {});
    };

    // Quand il se pose près de la forêt, les éventails voisins frissonnent (ink-wind.ts).
    useEffect(() => {
        if (dust === 0) return;
        const box = buttonRef.current?.getBoundingClientRect();
        if (box) emitScene('ink:rustle', { x: box.left + box.width / 2, y: box.bottom });
    }, [dust, buttonRef]);

    if (now === null || placement === null) return null;
    const currentFrame = pose === 'mirror' ? mirrorFace : landing?.sprite ?? frames[pose][reducedMotion || !visible || frame.pose !== pose ? 0 : frame.index % frames[pose].length];
    const still = reducedMotion || !visible;
    const walking = pose.startsWith('run-') || pose.startsWith('dash-');
    const bodyMotion = still ? { y: 0, rotate: 0, scaleX: 1, scaleY: 1 }
        : pose === 'hurry' ? { y: [0, -placement.size * .055, 0],
            rotate: [0, facingLeftEdge ? 2 : -2, 0], scaleX: 1, scaleY: 1 }
        : pose === 'winded' ? { y: [0, -1, 0, -1, 0], rotate: 0, scaleX: 1, scaleY: [1, 1.035, .98, 1.022, 1] }
        : walking ? { y: [0, -1.2, 0], rotate: [0, .7, 0], scaleX: 1, scaleY: 1 }
        : pose === 'edge' ? { y: currentFrame === 12 || currentFrame === 10 ? -placement.size * .025 : 0,
            rotate: 0, scaleX: 1, scaleY: 1 }
                : { y: 0, rotate: 0, scaleX: 1, scaleY: pose === 'idle' ? [1, 1.014, 1] : 1 };
    const rolling = pose === 'roll' || pose === 'roll-dizzy';
    // He glances up from his laptop at a hovered project, otherwise only between idle moves.
    const gazing = !still && gaze !== null
        && ((pose === 'idle' && (currentFrame === 0 || cardGaze)) || (pose === 'work' && cardGaze));
    // A hovered project also makes him lean toward it, even with his mouth full.
    const leaning = !still && cardGaze && (pose === 'idle' || pose === 'work' || pose === 'eat');
    const lean = leaning && gaze !== null ? gazeSide[gaze] * 4 : 0;
    // While he attends to the cursor or a project, he also turns toward it in depth.
    const turn = !still && gaze !== null && (pose === 'idle' || (pose === 'work' && cardGaze)) ? gazeTurn[gaze] : null;
    // A contact shadow only when he sits still (not while tumbling, climbing or running).
    const grounded = !hurrying && movingPose === null && !rolling && pose !== 'travel-roll' && pose !== 'edge';
    const leanLift = leaning && gaze !== null && gaze >= 5 ? -placement.size * .03 : 0;
    // He wears his glasses whenever he deals with his laptop (typing, thinking over it, closing or
    // reopening it), and the screen lights his face whenever it faces him.
    const sheet = pose === 'hurry' || gazing ? null : spriteDirectories[pose] ?? pose;
    const shownSprite = sheet && `${sheet}/${currentFrame}`;
    const sumiLeaf = sumi.seals.cache !== undefined;
    // Tous les sceaux de Sumi : il vient dormir près de Pip, la nuit.
    // Il reste quand Pip regarde la lune ou s'étire, et repart quand Pip se déplace.
    const sumiVisits = theme === 'dark' && restingPose === 'sleep' && movingPose === null && !landing && isFriend(sumi);
    // Ses trophées se rangent du côté extérieur de la page (loin du texte du hero), sans sortir de l'écran.
    const treasureCenter = placement.x + placement.size / 2;
    const treasureSide = treasureCenter < width / 2
        ? (placement.x > placement.size * .6 ? 'left' : 'right')
        : (placement.x + placement.size * 1.6 < width ? 'right' : 'left');
    const glassesAnchor = shownSprite && (pose === 'work' || pose === 'work-tired' || pose === 'think' || pose === 'stow' || pose === 'unstow')
        ? eyeAnchors[shownSprite] : undefined;
    const screenLit = shownSprite !== null && screenLitSprites.has(shownSprite);
    const reactionPose = pose === 'sleep' && (currentFrame === 26 || currentFrame === 28) ? 'snore' : pose;
    const reaction = !still && pose === 'portal-look'
        ? landing?.home ? (lang === 'fr' ? 'Ouf !' : 'Phew!') : (lang === 'fr' ? 'Hein ?' : 'Huh?')
        : !still && (reactionPose === 'laugh' || reactionPose === 'scared' || reactionPose === 'snore')
        ? reactionSounds[reactionPose][lang] : null;
    const bubbleLines = bubble ? bubbleTexts[bubble.message][lang === 'fr' ? 'fr' : 'en'].split('\n') : [];
    const longestLine = Math.max(1, ...bubbleLines.map(line => line.length));
    const baseBubbleWidth = clamp(width * .09, 108, 128);
    // Longer lines get a wider balloon; the type never grows past the greeting size.
    const bubbleWidth = baseBubbleWidth * (bubbleLines.length > 1 || longestLine > 11 ? 1.4 : 1);
    const bubbleFont = Math.min(baseBubbleWidth * .12, bubbleWidth * .8 / (longestLine * .7),
        bubbleWidth * 82 / 144 * .43 / (bubbleLines.length * 1.12));
    const bubbleSeconds = bubble ? bubbleDurations[bubble.message] / 1000 : 0;
    const bubbleTail = atCorner ? (facingLeftEdge ? 30 : 110) : 72;
    const bubbleOutline = `M19 17C36 7 103 7 121 18C134 27 132 44 118 51
        Q112 55 ${bubbleTail + 8} 57Q${bubbleTail + 3} 65 ${bubbleTail - 5} 72
        Q${bubbleTail - 2} 64 ${bubbleTail - 5} 58C45 61 23 57 15 49C5 39 6 25 19 17Z`;

    return (
        <>
        {decoration && !still && (decoration.kind === 'leaf' ? (
            // La feuille du goûter est une feuille de la forêt : même forme, même encre, même chute en feuille morte.
            <motion.svg key="leaf" aria-hidden="true" viewBox="-15 -15 30 30"
                className="ink-pip-leaf pointer-events-none fixed left-0 top-0 z-20 h-6 w-6"
                initial={{ x: decoration.x - 12, y: decoration.y - 12, opacity: 0 }}
                animate={{
                    x: [0, .25, .5, .75, 1].map((t, i) => decoration.x - 12 + (decoration.endX - decoration.x) * t + (i % 2 ? 12 : -8) * (i < 4 ? 1 : 0)),
                    y: [0, .22, .48, .74, 1].map(t => decoration.y - 12 + (decoration.endY - decoration.y) * t),
                    rotate: [60, 22, 98, 30, 88],
                    opacity: [0, .72, .72, .72, .72] }}
                transition={{ duration: 3.4, ease: 'easeInOut' }}>
                <path fill="currentColor" d="M0 -13Q5 -3 1 12L0 14L-1 12Q-5 -3 0 -13Z" />
            </motion.svg>
        ) : (
            <motion.svg key={decoration.kind} aria-hidden="true" viewBox="0 0 24 24"
                className="pointer-events-none fixed left-0 top-0 z-20 h-5 w-5"
                style={{ color: '#e8dcc2' }}
                initial={{ x: decoration.x - 10, y: decoration.y - 10, opacity: 0 }}
                animate={{ x: [decoration.x - 10, decoration.endX + 8, decoration.endX - 10],
                    y: [decoration.y - 10, (decoration.y + decoration.endY) / 2, decoration.endY - 10],
                    rotate: [0, 12, 0], opacity: [0, .7, 0] }}
                transition={{ duration: 5.2, ease: 'easeInOut' }}>
                <path fill="currentColor" d="M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9Z" />
            </motion.svg>
        ))}
        {visitor && !still && (
            <PipVisitor key={visitor.id} visitor={visitor} />
        )}
        <motion.button
            ref={buttonRef}
            type="button"
            aria-label={lang === 'fr' ? 'Faire bouger Pip le panda' : 'Make Pip the panda move'}
            title="Pip"
            data-pip-pose={pose}
            data-pip-scene={scene ?? undefined}
            onPointerDown={() => { pressedWhileSleeping.current = pose === 'sleep' || pose === 'doze'; }}
            onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') pressedWhileSleeping.current = pose === 'sleep' || pose === 'doze';
            }}
            onClick={event => {
                if (event.detail < 2) onClick();
            }}
            onDoubleClick={() => {
                window.dispatchEvent(new Event('batman:visit'));
                if (atCorner) document.querySelector('#home')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
            }}
            className="fixed z-30 border-0 bg-transparent p-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-vermillon focus-visible:outline-offset-2"
            style={{ left: 0, top: 0, x: placement.x, y: placement.y, width: placement.size, height: placement.size * spriteRatio, touchAction: 'manipulation' }}
            initial={false}
            animate={controls}
        >
            {/* Les trophées de la 404 restent avec lui : la perle du dragon flotte à côté de sa tête, la bouilloire de Sumi fume quand il code. */}
            <PipTreasures side={treasureSide} height={placement.size * spriteRatio} settled={grounded && !landing}
                reaching={pose === 'stretch'} watching={pose === 'look'} coding={grounded && !landing && (pose === 'idle' || pose === 'work' || pose === 'work-tired' || pose === 'think')} />
            {sumiVisits && <SumiNightVisit side={placement.x + placement.size * 2 > window.innerWidth ? 'left' : 'right'} height={placement.size * spriteRatio * .78} />}
            {reaction && (!bubble || landing) && (
                <motion.span key={pose} aria-hidden="true" data-pip-reaction
                    className={`pointer-events-none absolute -top-3 z-40 whitespace-nowrap font-script text-sm font-semibold italic leading-none text-vermillon dark:text-[#e8b096] ${facingLeftEdge ? 'left-1/2' : 'right-1/2'}`}
                    style={{ textShadow: '0 1px 5px var(--color-washi)' }}
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: [0, 1, 1, 0], y: [3, -1, -3, -7] }}
                    transition={{ duration: pose === 'portal-look' ? 1.18 : pose === 'laugh' ? .95 : .42,
                        delay: pose === 'portal-look' ? 1.46 : 0, times: [0, .18, .64, 1], ease: 'easeOut' }}>
                    {reaction}
                </motion.span>
            )}
            {bubble && !landing && (
                // An ink-drawn manga balloon; only the tail moves toward the viewport edge.
                <span aria-hidden="true" data-pip-speech
                    className={`pointer-events-none absolute bottom-[86%] z-40 ${
                        atCorner ? (facingLeftEdge ? 'left-[40%]' : 'right-[40%]') : 'left-1/2 -translate-x-1/2'}`}
                    style={{ width: bubbleWidth, height: bubbleWidth * 82 / 144 }}>
                    <motion.span key={bubble.id} className="relative block h-full w-full"
                        style={{ transformOrigin: `${bubbleTail / 144 * 100}% 88%` }}
                        initial={{ opacity: 0, scale: still ? 1 : .7, rotate: 0 }}
                        animate={still ? { opacity: [1, 1, 0], scale: 1, rotate: 0 }
                            : { opacity: [0, 1, 1, 0], scale: [.7, 1.06, 1, .98], rotate: [-4, 1, -1, -1], y: [4, 0, 0, -3] }}
                        transition={{ duration: bubbleSeconds, times: still ? [0, .9, 1] : [0, .14, .85, 1], ease: 'easeOut' }}>
                        <svg viewBox="0 0 144 82" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
                            <path d={bubbleOutline} transform="translate(1 3)" fill="#192746" fillOpacity=".17" />
                            <path d={bubbleOutline} fill="#fffaf1" stroke="#26304b" strokeWidth="2.4" strokeLinejoin="round" />
                            <path d="M21 27Q27 20 39 19" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
                            <path d="M20 45L24 48M26 47L30 50M112 43L116 40" stroke="#7099b1" strokeOpacity=".4" strokeWidth="1.4" strokeLinecap="round" />
                            <path d="M126 7L129 2M133 13L140 10" stroke="#b65b40" strokeWidth="2.2" strokeLinecap="round" />
                            <path d="M7 15L4 11" stroke="#26304b" strokeWidth="1.8" strokeLinecap="round" />
                        </svg>
                        <span className="absolute inset-x-[10%] top-[19%] flex h-[43%] flex-col items-center justify-center whitespace-nowrap font-sans font-extrabold italic leading-[1.08] tracking-[.015em] text-[#26304b]"
                            style={{ fontSize: bubbleFont }}>
                            {bubbleLines.map(line => <span key={line}>{line}</span>)}
                        </span>
                    </motion.span>
                </span>
            )}
            {landing && !still && (
                <svg aria-hidden="true" viewBox="0 0 192 208" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible text-vermillon dark:text-[#ffd596]">
                    {/* Le sceau du passage se dissipe en deux traits de pinceau sous ses pattes. */}
                    <g transform="translate(96 196)">
                        {[0, 1].map(i => (
                            <motion.path key={i} fill="currentColor"
                                d="M-108 0Q-101 -14 -18 -14Q-94 -10 -105 1Q-94 15 35 12Q-86 24 -108 0M-65 13Q44 21 93 5Q126 -6 33 -13Q121 -11 109 1Q85 22 -65 13"
                                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                                initial={{ scale: .22, opacity: 0 }}
                                animate={{ scale: [.22, .74, 1.32 - i * .38], opacity: [0, .86, 0] }}
                                transition={{ duration: .48, delay: TOUCHDOWN_MS / 1000 + i * .315, times: [0, .18, 1], ease: 'easeOut' }} />
                        ))}
                    </g>
                </svg>
            )}
            {dust > 0 && !still && (
                // Il se pose : l'encre gicle de part et d'autre, en gouttes de tailles inégales, et retombe.
                <svg key={`dust-${dust}`} aria-hidden="true" viewBox="0 0 192 208" className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
                    style={{ color: 'var(--color-ink)' }}>
                    {inkSplash.map((drop, index) => (
                        <motion.ellipse key={index} cx={96 + drop.side * 30} cy={196} rx={drop.r * 1.25} ry={drop.r} fill="currentColor"
                            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                            initial={{ opacity: 0, x: 0, y: 0, scale: .4 }}
                            animate={{ opacity: [0, drop.ink, drop.ink, 0], x: [0, drop.dx * .6, drop.dx], y: [0, drop.dy, drop.dy * .2 + 10], scale: [.4, 1, .85] }}
                            transition={{ duration: .7, times: [0, .15, .7, 1], ease: 'easeOut' }} />
                    ))}
                    {[-1, 1].map(side => (
                        // Tache au sol, qui sèche en s'éclaircissant.
                        <motion.path key={side} fill="currentColor" d={`M${96 + side * 24} 198q${side * 10} -6 ${side * 22} -1q${side * 6} 4 ${-side * 4} 6q${-side * 12} 3 ${-side * 18} -5z`}
                            initial={{ opacity: 0 }} animate={{ opacity: [0, .3, 0] }} transition={{ duration: 1.4, times: [0, .12, 1], ease: 'easeOut' }} />
                    ))}
                </svg>
            )}
            {pose === 'roll' && !still && (
                <svg aria-hidden="true" viewBox="0 0 192 208" className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible">
                    <InkTrail left={rollMirror} />
                </svg>
            )}
            {hurrying && !still && (
                <svg aria-hidden="true" data-pip-sweat viewBox="0 0 192 208" className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible">
                    {pose === 'travel-roll' && !stowingLaptop && (heading === 'left' || heading === 'right') && (
                        <InkTrail left={heading === 'left'} />
                    )}
                    {/* The head rotates during a tumble; fixed drops would float
                        away from it. Reserve sweat for the upright poses. */}
                    {(pose === 'hurry' || pose === 'edge') && sweatFlights[heading].map((drop, index) => (
                        <g key={`${heading}-${index}`} transform={`translate(${drop.x} ${drop.y})`}>
                            <motion.g initial={{ x: 0, y: 0, opacity: 0, scale: .3 }}
                                animate={{ x: [0, drop.dx * .5, drop.dx], y: [0, drop.dy * .5 - 6, drop.dy + 4],
                                    opacity: [0, .85, .7, 0], scale: [.3, 1, .9, .75] }}
                                transition={{ duration: .48, repeat: Infinity, repeatDelay: .45, delay: index * .3, ease: 'easeOut' }}>
                                <g transform={`rotate(${sweatTilt(drop.dx, drop.dy)}) scale(.95)`}>
                                    <path d="M0 -15C3.5 -8 9 -2.5 9 3.5A9 9 0 0 1 -9 3.5C-9 -2.5 -3.5 -8 0 -15Z"
                                        fill="#cfeeff" stroke="#26304b" strokeWidth={2.4} strokeLinejoin="round" />
                                    <path d="M-5 4Q-5.5 -1 -2.5 -4.5" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />
                                    <path d="M-3.5 -19.5L-4.5 -25.5M3 -19L4 -24" stroke="#26304b" strokeOpacity={.75} strokeWidth={1.8} strokeLinecap="round" />
                                </g>
                            </motion.g>
                        </g>
                    ))}
                </svg>
            )}
            {startle > 0 && !still && (
                <svg key={`startle-${startle}`} aria-hidden="true" data-pip-startle viewBox="0 0 192 208" className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible">
                    {/* Beside the head, safely below the sticky navigation. */}
                    <g transform={`translate(${facingLeftEdge ? 76 : -76} 36)`}>
                    <motion.g style={{ transformOrigin: '96px 0px' }}
                        initial={{ opacity: 0, scale: .5, y: 8 }}
                        animate={{ opacity: [0, 1, 1, 0], scale: [.5, 1.15, 1, .95], y: [8, -3, -2, -6] }}
                        transition={{ duration: .38, times: [0, .2, .68, 1], ease: 'easeOut' }}>
                        <path d="M76 -40L88 -35L98 -44L108 -33L122 -35L117 -21L127 -12L112 -7L108 6L96 -1L83 5L81 -9L67 -17L79 -26Z"
                            fill="#fff6df" stroke="#26304b" strokeWidth={2.6} strokeLinejoin="round" />
                        <path d="M94 -32L100 -32L98 -13L94 -13Z" fill="#b65b40" stroke="#26304b" strokeWidth={1.4} strokeLinejoin="round" />
                        <circle cx="96" cy="-6" r="3.2" fill="#b65b40" stroke="#26304b" strokeWidth={1.3} />
                    </motion.g>
                    </g>
                    {startleLines.map((line, index) => (
                        <motion.path key={index} d={line} fill="none" stroke="#26304b" strokeWidth={4.5} strokeLinecap="round"
                            initial={{ pathLength: 0, opacity: 1 }} animate={{ pathLength: [0, 1, 1], opacity: [1, 1, 0] }}
                            transition={{ duration: .34, times: [0, .3, 1], delay: (index % 2) * .03, ease: 'easeOut' }} />
                    ))}
                </svg>
            )}
            {stowingLaptop && !still && (
                <motion.img src="/pip-ink/laptop.svg" alt="" aria-hidden="true" draggable={false} data-pip-stowing-laptop
                    className="pointer-events-none absolute bottom-[8%] left-[24%] z-20 h-[36%] w-[52%]"
                    style={{ transformOrigin: '50% 85%', filter: 'saturate(.88) sepia(.05)' }}
                    initial={{ y: 0, scaleX: 1, scaleY: 1, opacity: 1 }}
                    animate={{ y: [0, 0, -placement.size * .14, -placement.size * .17],
                        scaleX: [1, 1, .55, .3], scaleY: [1, .22, .16, .1], opacity: [1, 1, 1, 0] }}
                    transition={{ duration: laptopStowDuration / 1000, times: [0, .35, .75, 1], ease: 'easeInOut' }} />
            )}
            <span aria-hidden="true" data-pip-ground className={`pip-ground${grounded ? '' : ' pip-ground-off'}`} />
            {/* Transparent sprite frames; the button carries the accessible name. */}
            <motion.div data-pip-flight=""
                className="relative z-10 h-full w-full"
                style={{ scaleX: (pose === 'edge' && facingLeftEdge) || ((rolling || pose === 'travel-roll') && rollMirror) ? -1 : 1 }}
                animate={{ x: offset }}
                transition={{ duration: still ? 0 : pose === 'roll' ? .7 : .85, ease: travelEase }}
            >
            <motion.div className="relative z-10 h-full w-full" style={{ transformOrigin: '50% 92%', transformPerspective: 480 }}
                animate={{ rotate: lean, x: lean * placement.size * .004, y: leanLift, rotateY: turn?.y ?? 0, rotateX: turn?.x ?? 0 }}
                transition={{ type: 'spring', stiffness: 170, damping: 23 }}>
            <motion.div
                className="pip-body relative z-10 h-full w-full"
                style={{ transformOrigin: '50% 92%' }}
                animate={bodyMotion}
                transition={{ duration: still ? 0 : pose === 'winded' ? .46 : pose === 'hurry' ? hurryDuration / 1000 : walking ? delayFor(pose) * stride.length / 1000 : pose === 'edge' ? .09 : 4.8,
                    repeat: still || pose === 'winded' || pose === 'hurry' || pose === 'edge' ? 0 : Infinity, ease: 'easeInOut' }}
            >
                {/* Le reflet et les lunettes restent solidaires du dessin. */}
                <div className="pointer-events-none relative h-full w-full" style={sheet && !(pose === 'wake' && currentFrame >= 30) ? pipFraming(sheet, currentFrame) : undefined}>
                {/* Frames are already decoded; keep their URLs stable for sprite playback. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pose === 'hurry' ? gazeFile(hurryLook ?? (facingLeftEdge ? 4 : 0))
                    : gazing ? gazeFile(gaze) : spriteSource(pose, currentFrame)} alt=""
                    style={((walking || sheet === 'kim-elan') && (pose.endsWith('-right') || (pose === 'winded' && facingLeftEdge)))
                        || (pose === 'portal-look' && landing?.left && currentFrame < 3) ? { transform: 'scaleX(-1)' } : undefined}
                    draggable={false} className="block h-full w-full object-contain" />
                {(screenLit || glassesAnchor) && (
                    <svg data-pip-screen aria-hidden="true" viewBox="0 0 192 208" className="pointer-events-none absolute inset-0 h-full w-full">
                        <defs>
                            <radialGradient id={screenGlowId} cx="50%" cy="72%" r="66%">
                                <stop offset="0" stopColor="#a5dfff" stopOpacity=".65" />
                                <stop offset=".45" stopColor="#81caff" stopOpacity=".23" />
                                <stop offset="1" stopColor="#81caff" stopOpacity="0" />
                            </radialGradient>
                        </defs>
                        {/* The light comes from the screen, even when Pip looks up. */}
                        {screenLit && (
                            <g className="pip-screen-light">
                                <ellipse cx="91" cy="117" rx="58" ry="46" fill={`url(#${screenGlowId})`} />
                                {pose !== 'hide' && pose !== 'stow' && pose !== 'unstow' && (
                                    <path d="M43 136Q93 132 131 138" stroke="#bceaff" strokeWidth="2.4" strokeOpacity=".75" strokeLinecap="round" fill="none" />
                                )}
                            </g>
                        )}
                        {glassesAnchor && (
                            <g data-pip-glasses transform={glassesTransform(glassesAnchor)}>
                                {/* Souvenir du cache-cache gagné à la 404 : la feuille de Sumi, posée sur sa tête quand il code. */}
                                {sumiLeaf && (
                                    <g data-pip-sumi-leaf transform="translate(104 18) rotate(-16) scale(2.7)">
                                        <path d={SUMI_LEAF.shape} fill="#85ae40" stroke="#34491c" strokeWidth=".8" strokeLinejoin="round" />
                                        <path d={SUMI_LEAF.vein} fill="#294117" />
                                        <path d={SUMI_LEAF.light} fill="#fffdfa" fillOpacity=".45" />
                                    </g>
                                )}
                                <g fill="#dae9ed" fillOpacity=".12" stroke="#756354" strokeWidth="3.2" strokeLinejoin="round">
                                    <rect x="46" y="75" width="39" height="25" rx="4" />
                                    <rect x="106" y="75" width="39" height="25" rx="4" />
                                    <path d="M85 84Q95 79 106 84M39 80L46 82M145 82L152 80" fill="none" />
                                </g>
                                {/* The screen reflected in the lenses, only while it faces him. */}
                                {screenLit && <motion.g initial={false} animate={{ opacity: still ? .64 : [.56, .76, .64, .56] }}
                                    transition={{ duration: 3.6, repeat: still ? 0 : Infinity, ease: 'easeInOut' }}>
                                    <g fill="#8edcff">
                                        <rect x="49" y="78" width="33" height="19" rx="2" fillOpacity=".25" />
                                        <rect x="109" y="78" width="33" height="19" rx="2" fillOpacity=".25" />
                                        <path d="M50 94L65 79H72L54 97H50ZM110 94L125 79H132L114 97H110Z" fillOpacity=".65" />
                                    </g>
                                    <path d="M62 90H77M62 94H72M122 90H137M122 94H132" stroke="#cbf3ff" strokeWidth="1.5" strokeLinecap="round" />
                                </motion.g>}
                                <path d="M51 79H65M111 79H124" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" />
                            </g>
                        )}
                    </svg>
                )}
                </div>
            </motion.div>
            </motion.div>
            </motion.div>
        </motion.button>
        </>
    );
}

/** Une luciole, une aiguille ou un pétale qui vient se poser sur Pip, puis s'en va ou s'efface. */
function PipVisitor({ visitor }: { visitor: Visitor }) {
    const { kind, from, to } = visitor;
    const { travel, stay } = visitorTiming[kind];
    const total = travel + stay + .8;
    const arrive = travel / total;
    const leave = (travel + stay) / total;
    const size = kind === 'firefly' ? 16 : kind === 'needle' ? 17 : 11;
    const half = size / 2;
    const sway = kind === 'firefly' ? 18 : 26;
    // Trajet en feuille morte (aiguille, pétale) ou en vol hésitant (luciole), puis la pose sur Pip.
    const xs = [0, .3, .6, .85, 1].map((t, i) => from.x + (to.x - from.x) * t + (i === 4 ? 0 : (i % 2 ? sway : -sway) * (1 - t)) - half);
    const ys = [0, .3, .6, .85, 1].map(t => from.y + (to.y - from.y) * (kind === 'firefly' ? t : t * t * .4 + t * .6) - half);
    const times = [0, arrive * .3, arrive * .6, arrive * .85, arrive];
    const away = kind === 'firefly'
        ? { x: [...xs, xs[4], xs[4] + 70, xs[4] + 150], y: [...ys, ys[4], ys[4] - 80, ys[4] - 190], opacity: [0, .9, .9, .9, 1, 1, .8, 0] }
        : { x: [...xs, xs[4], xs[4] - 6, xs[4] - 10], y: [...ys, ys[4], ys[4] + 10, ys[4] + 22], opacity: [0, .9, .9, .9, .9, .9, .5, 0] };
    return (
        <motion.span aria-hidden="true" className={`pip-visitor pip-visitor-${kind} pointer-events-none fixed left-0 top-0 z-[31]`}
            style={{ width: size, height: size }}
            initial={{ x: xs[0], y: ys[0], opacity: 0 }}
            animate={{ ...away, rotate: kind === 'firefly' ? 0 : [70, 20, 110, 40, 85, 85, 100, 120] }}
            transition={{ duration: total, times: [...times, leave, leave + (1 - leave) * .4, 1], ease: 'easeInOut' }} />
    );
}
