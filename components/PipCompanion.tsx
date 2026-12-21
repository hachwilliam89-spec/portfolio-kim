'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { useTheme } from './ThemeProvider';
import { takePipCrossing } from './TanukiReturn';
import { languageEvent, useLanguage } from '@/lib/i18n';
import { saveData, spriteRoot } from '@/lib/sprite-root';
import { pipFraming } from './pip-framing';
import { landPip, TOUCHDOWN_MS, type Landing } from './pip-landing';
import { transformLeaf } from './ink-hideouts';
import { FRIENDSHIP, useSumi } from '@/lib/sumi';
import { MIRROR_EVENT } from './useGrimaces';
import SumiNightVisit from './SumiNightVisit';
import PipTreasures from './PipTreasures';
import './pip-relief.css';

/** La feuille de Sumi (le tanuki de la 404), même dessin que dans le cache-cache. */
const SUMI_LEAF = transformLeaf(0, [0, 0]);

type Pose = 'idle' | 'sleep' | 'eat' | 'roll' | 'wave' | 'edge' | 'run-left' | 'run-right' | 'look' | 'groom' | 'work'
    | 'travel-roll' | 'hurry' | 'stretch' | 'moon-look' | 'wake' | 'yawn' | 'doze' | 'dizzy' | 'roll-dizzy' | 'digest' | 'think' | 'work-tired' | 'rise'
    | 'laugh' | 'hide' | 'scared' | 'stow' | 'unstow' | 'suspicious' | 'portal-look' | 'winded'
    | 'dash-left' | 'dash-right' | 'start-left' | 'start-right' | 'stop-left' | 'stop-right' | 'grimace' | 'mirror';
type Spot = { x: number; y: number; size: number };
type Phase = 'unplaced' | 'home' | 'leaving' | 'corner' | 'returning' | 'scene' | 'fleeing';
type SceneDecoration = { kind: 'leaf' | 'star'; x: number; y: number; endX: number; endY: number };
/** Ce qui vient se poser sur lui : une luciole sur le nez, une aiguille de pin ou un pétale sur la tête. */
type Visitor = { kind: 'firefly' | 'needle' | 'petal'; id: number; from: { x: number; y: number }; to: { x: number; y: number } };
const visitorTiming = { firefly: { travel: 2.6, stay: 3.2 }, needle: { travel: 3.4, stay: 1.6 }, petal: { travel: 3.8, stay: 1.8 } } as const;
const spriteRatio = 208 / 192;
const travelEase = [0.42, 0, 0.25, 1] as const;

function clamp(value: number, minimum: number, maximum: number) {
    return Math.max(minimum, Math.min(maximum, value));
}

/** Échelle de la page sur bureau (taille du texte racine / 16, voir globals.css) ; 1 sur mobile et tablette. */
function pageScale(viewportWidth: number) {
    if (typeof window === 'undefined' || viewportWidth < 1024) return 1;
    return parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
}

/** Sa taille suit la page, comme son emplacement dans le titre (clamp(3.25rem, 5.5vw, 4.75rem) dans Hero). */
function petSize(viewportWidth: number) {
    const scale = pageScale(viewportWidth);
    return clamp(viewportWidth * 0.055, 52 * scale, 76 * scale);
}

/** Une ou deux culbutes d'élan, puis il court. */
const maxTurns = 2;
/** Longueur d'une culbute, en largeurs de corps (comme à l'origine). */
const turnSpan = 2;
/** Vitesse de course, en px/s à l'échelle 1440 : un peu plus vive que la culbute (~170 px/s). */
const runSpeed = 260;

// Kim's roll (kim-roulade-miroir): crouch, tuck, upside down, on his back, sitting up with the laptop.
const rollFrames = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 1, 1, 2, 2, 3, 3, 4, 4, 4];
// Keep consecutive tumbles moving, without the crouch or the landing.
const travelRollFrames = [1, 1, 2, 2, 3, 3, 1, 1, 2, 2, 3, 3, 1, 2, 3];
const hold = (frame: number, count: number) => Array<number>(count).fill(frame);
const grimaceHold = 6;
// Climbing (kim-escalade-miroir; 13 to 16 come from Kim's transitions sheet, scripts/pip-transitions.py):
// going up, a grip, the other paw opens above (14), reaches high, then pulls up; going down, he looks
// for a lower hold with one foot (15). 13 takes the first low grip coming from a run, 16 lands at the bottom.
const climbUp = [4, 14, 12, 8, 2, 9, 10];
const climbDown = [8, 15, 4, 10, 15, 2];
const climbGrab = 13;
const climbLand = 16;
const edgeFrames = [...new Set([...climbUp, ...climbDown, climbGrab, climbLand])];
const edgeIndex = (sprite: number) => edgeFrames.indexOf(sprite);
const stride = Array.from({ length: 12 }, (_, i) => i);
const frames: Record<Pose, number[]> = {
    // Resting (kim, scripts/pip-kim.py, Kim's ink drawing): one pose held still, quick blinks,
    // a double blink, a sly glance left, a surprised look right; reads ~13 s before looping.
    idle: [
        ...hold(0, 26), 6, 7, 8, 1, ...hold(0, 24), ...hold(2, 18), ...hold(0, 20),
        1, 0, 0, 1, 1, ...hold(0, 26), ...hold(3, 18), ...hold(0, 12),
    ],
    // Respiration sur le portable fermé, puis Pip se tourne sur le côté et ronfle par intermittence.
    sleep: [
        ...hold(2, 6), 11, 12, 14, 15, 3, 3, ...hold(2, 5), 17,
        19, 20, ...hold(21, 4), 22, 26, ...hold(21, 3), 27, 28, 27, ...hold(28, 2), 27, 20, 19, ...hold(2, 5),
    ],
    // Pip croque, mâche des deux côtés et avale avant les dernières bouchées, le ventre plein.
    eat: [
        0, 12, 13, 14, 15, 14, 15, 16, 17,
        ...Array.from({ length: 3 }, () => [18, 19, 20, 21, 20, 21, 16, 17]).flat(),
        ...Array.from({ length: 4 }, () => [...hold(2, 3), ...hold(3, 5)]).flat(),
        ...hold(3, 10),
    ],
    // Crouch, a forward roll with a little hop, then a landing in a puff of dust.
    roll: rollFrames,
    'travel-roll': travelRollFrames,
    hurry: [0],
    // Paw half up, then high to say hello, two waggles, then back down instead of snapping to rest.
    wave: [0, 9, 4, 5, 10, 5, 10, 11, 4, 0],
    // Every climbing sprite; beginGripCycle picks them in order (climbUp, climbDown).
    edge: edgeFrames,
    'run-left': stride,
    'run-right': stride,
    // Même foulée en accéléré. Une seule série à décoder pour les deux sens.
    'dash-left': stride,
    'dash-right': stride,
    // Même main sur l'ordinateur du premier appui jusqu'au dérapage.
    'start-left': [0, 1, 2, 3],
    'start-right': [0, 1, 2, 3],
    'stop-left': [4, 5, 6, 6, 7],
    'stop-right': [4, 5, 6, 6, 7],
    winded: [6, 7, 7, 7, 0],
    // A look over each shoulder (kim-etire).
    look: [4, 4, 6, 7, 8, 5, 5, 8, 7, 6, 4],
    // Licks a paw, rubs an ear (kim-etire).
    groom: [2, 9, 10, 11, 3, 11, 10, 11, 3, 11, 9],
    // Typing with the tongue out, fast, a paw lifted between two keys (kim-travail).
    work: [0, 6, 7, 8, 2, 7, 6, 1, 8, 7, 0],
    // Heavy eyelids, still typing.
    'work-tired': [3, 3, 9, 9, 10, 10, 11, 11, 9, 3, 3],
    // Paw under the chin, eyes up, then he has it: paw up, bright eyes.
    think: [4, 12, 13, ...hold(14, 7), 15, 16, 5, 17],
    // Laptop set aside, both arms up in a big contented stretch (kim-etire).
    stretch: [0, ...hold(12, 5), ...hold(13, 8), ...hold(1, 8), ...hold(14, 6), 0],
    // Wide-eyed wonder at the moon (kim-bonus).
    'moon-look': [1, 6, 6, 7, 7, 7, 8, 8],
    // Laugh, catch his breath, then laugh again, with happy tears.
    laugh: [3, 11, 12, 4, 7, 13, 11, 12, 7, 13, 5, 5, 5, 5, 5, 5],
    // Ducks below the lid, then peeks to the side before sitting up.
    hide: [14, 15, 1, ...hold(6, 5), 1, ...hold(2, 4), 16, 15, 14],
    // Fur on end, wide eyes, paws up: the tiger just roared (kim-expr3).
    scared: [8, 8, 0, 9, 10],
    // Les six dessins sont préchargés ici et joués par la trajectoire du torii.
    'portal-look': [2, 1, 0, 3, 4, 5],
    // Closes the laptop and sets it down beside him, then picks it back up and opens it (kim-ordi).
    // Narrowed eyes, one brow up: he does not trust what Batman just said (kim-expr2).
    suspicious: [5, 6, 6, ...hold(7, 5), 8, 8, 5, 5],
    stow: [0, 6, 7, 8, 2],
    unstow: [2, 9, 10, 11, 5],
    // Il se redresse sur l'ordinateur, se frotte l'œil, étire ses bras et cherche du regard.
    wake: [...hold(2, 3), 18, 8, 9, 10, ...hold(38, 3), ...hold(39, 4), ...hold(40, 5), ...hold(41, 4), 0, 0],
    // Falling asleep: eyelids grow heavy, a big yawn, heavy eyes again, then he lies down on the laptop.
    doze: [...hold(0, 22), ...hold(5, 8), ...hold(23, 3), 25, ...hold(24, 9), ...hold(25, 3), ...hold(6, 8), ...hold(7, 5), ...hold(2, 5)],
    // Day mode while asleep: he sits back up at his laptop.
    rise: [2, 18, 8, 9, 6, 5, ...hold(0, 7)],
    // After waking: a big yawn, paw in front of the mouth, then heavy eyes.
    yawn: [0, 5, ...hold(23, 5), ...hold(25, 2), ...hold(24, 20), ...hold(25, 5), 23, 5, ...hold(0, 8)],
    // L'étourdissement alterne les inclinaisons avant que Pip retrouve son équilibre.
    dizzy: [...hold(5, 3), 6, 6, 7, 7, 6, 7, ...hold(8, 9)],
    'roll-dizzy': [...hold(5, 3), 6, 6, 7, 7, 6, 7, ...hold(8, 9)],
    // After a meal: pats his round tummy, a little burp (kim-ventre).
    digest: [4, 6, 7, 8, 8, 7, 9, 9, 8, 7, 9, 10, 10, 5, 5, ...hold(11, 7)],
    // Les grimaces de Sumi (kim-grimace), apprises au miroir de la 404 : chacune tenue un instant,
    // il en fait deux d'affilée, à partir d'une grimace tirée au hasard.
    grimace: [0, 1, 2, 3, 4, 5].flatMap(face => hold(face, grimaceHold)),
    // Miroir des grimaces (404) : ordi posé, il refait la grimace que le visiteur vient de choisir (kim-grimace-libre).
    mirror: [0, 1, 2, 3, 4, 5],
};
const frameDelays: Partial<Record<Pose, number>> = {
    'run-left': 45, 'run-right': 45, 'dash-left': 36, 'dash-right': 36, 'start-left': 75, 'start-right': 75,
    'stop-left': 60, 'stop-right': 60, winded: 100, scared: 105, stow: 110, unstow: 110, laugh: 120, idle: 85, wave: 130, sleep: 520, look: 280, 'moon-look': 280,
    work: 180, 'work-tired': 200, groom: 220, wake: 90, yawn: 90, stretch: 100, doze: 90, roll: 54,
    dizzy: 90, 'roll-dizzy': 90, digest: 140, think: 200, rise: 110, mirror: 600_000,
};
const delayFor = (pose: Pose) => frameDelays[pose] ?? 180;
// One-shot animations end just before their sequence would loop to its first frame.
const playTime = (pose: Pose) => frames[pose].length * delayFor(pose) - 40;
const wakeDuration = playTime('wake');
const yawnDuration = playTime('yawn');
const stretchDuration = playTime('stretch');
const dozeDuration = playTime('doze');
const rollDuration = playTime('roll');
const rollCrouch = 2 * delayFor('roll');
const laptopStowDuration = 320;
const hurryDuration = 190;
const digestDuration = playTime('digest');
const thinkDuration = playTime('think');
const riseDuration = playTime('rise');
const dizzyDuration = 1500;
// Every pose is one of Kim's ink drawings (public/pip-ink/kim-*, scripts/pip-kim.py), in WebP.
const spriteDirectories: Partial<Record<Pose, string>> = {
    idle: 'kim', wave: 'kim', sleep: 'kim-nuit', doze: 'kim-nuit', rise: 'kim-nuit', wake: 'kim-nuit', yawn: 'kim-nuit',
    work: 'kim-travail', 'work-tired': 'kim-travail', think: 'kim-travail', grimace: 'kim-grimace', mirror: 'kim-grimace-libre',
    look: 'kim-etire', groom: 'kim-etire', stretch: 'kim-etire', eat: 'kim-ventre', digest: 'kim-ventre', stow: 'kim-ordi', unstow: 'kim-ordi',
    // His roll is drawn heading left: the mirrored set heads right, like the run and the climb.
    roll: 'kim-roulade-miroir', 'travel-roll': 'kim-roulade-miroir', 'roll-dizzy': 'kim-roulade-miroir',
    'run-left': 'kim-foulee', 'run-right': 'kim-foulee', edge: 'kim-escalade-miroir',
    'dash-left': 'kim-foulee', 'dash-right': 'kim-foulee',
    'start-left': 'kim-elan', 'start-right': 'kim-elan', 'stop-left': 'kim-elan', 'stop-right': 'kim-elan', winded: 'kim-elan',
    'portal-look': 'kim-torii', dizzy: 'kim-roulade-miroir', 'moon-look': 'kim-bonus', laugh: 'kim-expr3', suspicious: 'kim-expr2', hide: 'kim-expr3', scared: 'kim-expr3', hurry: 'kim-regards',
};
// Gaze directions (0 = right, clockwise on screen: 1 = down-right, 2 = down…) on Kim's sheets of looks:
// kim-regards (right, up-right, up, up-left, left, down-left) and kim-expr2 (down, down-right).
const gazeSheet: ReadonlyArray<readonly [string, number]> = [
    ['kim-regards', 0], ['kim-expr2', 1], ['kim-expr2', 0], ['kim-regards', 5],
    ['kim-regards', 4], ['kim-regards', 3], ['kim-regards', 2], ['kim-regards', 1],
];
// Poses with the laptop on his lap, and poses with it set down beside him: between the two
// he closes it and puts it down, or picks it back up, instead of the laptop jumping.
const lapPoses = new Set<Pose>(['idle', 'yawn', 'wave', 'work', 'work-tired', 'think', 'laugh', 'hide', 'scared', 'suspicious', 'dizzy', 'grimace']);
const asidePoses = new Set<Pose>(['eat', 'digest', 'stretch', 'look', 'groom', 'moon-look', 'mirror']);

// Where his eyes are (left x, y, right x, y, in the 192 × 208 frame) on every sprite where he wears his
// glasses: typing and thinking (kim-travail), closing and reopening the laptop (kim-ordi). The frames
// change discretely, and so do the glasses: tweening them would make them slide across the face.
type EyeAnchor = readonly [number, number, number, number];
const eyeAnchors: Record<string, EyeAnchor> = {
    'kim-travail/6': [66, 94, 112, 92],
    'kim-travail/7': [65, 94, 112, 91],
    'kim-travail/8': [65, 94, 113, 91],
    'kim-travail/9': [65, 94, 113, 91],
    'kim-travail/10': [70, 104, 116, 102],
    'kim-travail/11': [68, 91, 113, 89],
    'kim-travail/12': [77, 81, 122, 80],
    'kim-travail/13': [77, 71, 120, 70],
    'kim-travail/14': [74, 70, 116, 79],
    'kim-travail/15': [66, 72, 110, 73],
    'kim-travail/16': [76, 71, 120, 72],
    'kim-travail/17': [68, 83, 111, 84],
    'kim-travail/0': [61, 86, 116.2, 83.5],
    'kim-travail/1': [61.7, 83.4, 116.3, 82.2],
    'kim-travail/2': [61, 82.3, 115.4, 81.3],
    'kim-travail/3': [62.8, 84.8, 117.3, 83.6],
    'kim-travail/4': [66, 67.6, 119.2, 72.5],
    'kim-travail/5': [70.9, 70, 124.3, 73.8],
    'kim-ordi/6': [69, 94, 109, 94],
    'kim-ordi/7': [67, 94, 107, 94],
    'kim-ordi/8': [67, 102, 106, 99],
    'kim-ordi/9': [65, 104, 105, 101],
    'kim-ordi/10': [65, 86, 104, 86],
    'kim-ordi/11': [66, 83, 107, 83],
    'kim-ordi/0': [63.8, 91.5, 112.9, 90],
    'kim-ordi/1': [63.7, 80, 113.9, 81],
    'kim-ordi/4': [59.4, 87.5, 106.8, 89.8],
    'kim-ordi/5': [62.6, 76.3, 114.2, 80.4],
};
// Sprites where the open screen faces him and lights his face: typing, closing the lid, the lid back up,
// and hiding behind it (kim-expr3).
const screenLitSprites = new Set(['kim-travail/0', 'kim-travail/1', 'kim-travail/2', 'kim-travail/3', 'kim-travail/4', 'kim-travail/5',
    'kim-travail/6', 'kim-travail/7', 'kim-travail/8', 'kim-travail/9', 'kim-travail/10', 'kim-travail/11',
    'kim-travail/12', 'kim-travail/13', 'kim-travail/14', 'kim-travail/15', 'kim-travail/16', 'kim-travail/17',
    'kim-ordi/0', 'kim-ordi/5', 'kim-ordi/11', 'kim-expr3/1', 'kim-expr3/2', 'kim-expr3/6',
    'kim-expr3/14', 'kim-expr3/15', 'kim-expr3/16']);

function glassesTransform([leftX, leftY, rightX, rightY]: EyeAnchor) {
    const a = (rightX - leftX) / 60;
    const b = (rightY - leftY) / 60;
    // The untransformed lens centers are (65.5, 87.5) and (125.5, 87.5).
    return `matrix(${a} ${b} ${-b} ${a} ${leftX - a * 65.5 + b * 87.5} ${leftY - b * 65.5 - a * 87.5})`;
}

function spriteFile(directory: string, frame: number) {
    return `${spriteRoot()}/${directory}/${String(frame).padStart(2, '0')}.webp`;
}

function gazeFile(direction: number) {
    const [directory, index] = gazeSheet[direction];
    return spriteFile(directory, index);
}

function spriteSource(pose: Pose, frame: number) {
    // Les indices 30 et suivants du réveil prolongent les poses de la planche de nuit.
    if (pose === 'wake' && frame >= 30) return spriteFile('kim-elan', frame - 30);
    return spriteFile(spriteDirectories[pose] ?? pose, frame);
}

// Minutes from midnight, using the visitor's local clock.
const meals = [
    [7 * 60, 9 * 60],
    [12 * 60, 13 * 60],
    [16 * 60, 17 * 60],
    [19 * 60, 20 * 60],
];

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
type Heading = 'left' | 'right' | 'up' | 'down';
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

function inMealWindow(now: number) {
    const date = new Date(now);
    const minutes = date.getHours() * 60 + date.getMinutes();
    return meals.some(([start, end]) => minutes >= start && minutes < end);
}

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
    const controls = useAnimationControls();
    const { theme } = useTheme();
    const sumi = useSumi();
    const { lang } = useLanguage();
    const [now, setNow] = useState<number | null>(null);
    const [idleSince, setIdleSince] = useState(0);
    const [width, setWidth] = useState(0);
    const [action, setAction] = useState<Pose | null>(null);
    const [workPhase, setWorkPhase] = useState(false);
    const [rollMirror, setRollMirror] = useState(false);
    const [gaze, setGaze] = useState<number | null>(null);
    const [stowingLaptop, setStowingLaptop] = useState(false);
    const [dust, setDust] = useState(0);
    const [bubble, setBubble] = useState<{ id: number; message: BubbleMessage } | null>(null);
    const [hurrying, setHurrying] = useState(false);
    const [hurryLook, setHurryLook] = useState<number | null>(null);
    const [heading, setHeading] = useState<Heading>('down');
    const [startle, setStartle] = useState(0);
    const [cardGaze, setCardGaze] = useState(false);
    const [frame, setFrame] = useState({ pose: 'idle' as Pose, index: 0 });
    // Dessin du miroir des grimaces : choisi par le visiteur, pas par la boucle d'images (l'ordi posé la remet à zéro).
    const [mirrorFace, setMirrorFace] = useState(0);
    const [offset, setOffset] = useState(0);
    const [placement, setPlacement] = useState<Spot | null>(null);
    const [movingPose, setMovingPose] = useState<Pose | null>(null);
    const [atCorner, setAtCorner] = useState(false);
    const [facingLeftEdge, setFacingLeftEdge] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(false);
    const [visible, setVisible] = useState(true);
    const [scene, setScene] = useState<'bamboo' | 'moon' | null>(null);
    const [decoration, setDecoration] = useState<SceneDecoration | null>(null);
    const [visitor, setVisitor] = useState<Visitor | null>(null);
    const actionRef = useRef<Pose | null>(null);
    const actionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const returnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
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
    }, [readyForCrossing]);

    const phaseRef = useRef<Phase>('unplaced');
    const sideRef = useRef<'left' | 'right'>('left');
    const routeRef = useRef(0);
    const habitTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
    const habitRunning = useRef(false);
    const clickCount = useRef(0);
    const nightCount = useRef(0);
    const nightTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
    const nightRunning = useRef(false);
    const sceneCooldown = useRef(0);
    const pressedWhileSleeping = useRef(false);
    const recentClicks = useRef<number[]>([]);
    const workSessions = useRef(0);
    const poseRef = useRef<Pose>('idle');
    const riseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const previousVisit = useRef<number | null | undefined>(undefined);

    const say = useCallback((message: BubbleMessage) => {
        setBubble(previous => ({ id: (previous?.id ?? 0) + 1, message }));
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
    }, []);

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

    const cancelNight = useCallback(() => {
        nightTimers.current.forEach(clearTimeout);
        nightTimers.current = [];
        if (!nightRunning.current) return;
        nightRunning.current = false;
        setStowingLaptop(false);
        if (actionTimer.current) clearTimeout(actionTimer.current);
        actionRef.current = null;
        setAction(null);
    }, []);

    useEffect(() => {
        // Decode the common frames a few at a time. Rare gestures load when they begin.
        // En mode économie de données, chaque image arrive seulement quand Pip en a besoin.
        if (saveData()) return;
        const commonPoses: Pose[] = ['idle', 'work', 'sleep', 'wave', 'eat', 'doze', 'travel-roll', 'edge',
            'dash-left', 'dash-right', 'start-left', 'start-right', 'stop-left', 'stop-right'];
        const sources = [...new Set([
            '/pip-ink/laptop.svg',
            ...commonPoses.flatMap(pose => frames[pose].map(index => spriteSource(pose, index))),
            ...gazeSheet.map(([directory, index]) => spriteFile(directory, index)),
        ])];
        const images: HTMLImageElement[] = [];
        const canIdle = typeof window.requestIdleCallback === 'function';
        let next = 0;
        let handle = 0;
        const later = (run: () => void) => canIdle
            ? window.requestIdleCallback(run, { timeout: 1200 }) : window.setTimeout(run, 120);
        const load = () => {
            sources.slice(next, next + 10).forEach(source => {
                const image = new window.Image();
                image.decoding = 'async';
                image.src = source;
                void image.decode().catch(() => {});
                images.push(image);
            });
            next += 10;
            if (next < sources.length) handle = later(load);
        };
        handle = later(load);
        return () => {
            if (canIdle) window.cancelIdleCallback(handle);
            else window.clearTimeout(handle);
            images.forEach(image => { image.src = ''; });
        };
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
        const cornerSize = homeSize;
        const homeSpot = (): Spot | null => {
            const anchor = document.querySelector<HTMLElement>('[data-pip-home]');
            if (!anchor) return null;
            const rect = anchor.getBoundingClientRect();
            return {
                x: clamp(rect.left, 4, window.innerWidth - homeSize - 4),
                y: rect.top,
                size: homeSize,
            };
        };
        const homeVisible = (home: Spot | null, returning = false) => {
            if (!home) return false;
            const top = 90 * u;
            const bottom = window.innerHeight - home.size * spriteRatio - 24 * u;
            // Keep the current destination while scrolling through this margin.
            const inset = returning ? clamp((bottom - top) / 5, 0, 36 * u) : 0;
            return home.y > top + inset && home.y < bottom - inset;
        };
        const edgeSpot = (): Spot => {
            // Narrow layouts have no empty column beside the cards. Pip peeks
            // in from the frame instead of covering their text and controls.
            // Quand la marge est assez large, il se range contre le bord du contenu (72rem de large), pas au bord
            // de l'écran : sur un grand écran il ne traverse plus tout le papier vide.
            const content = Math.min(window.innerWidth, 1152 * u);
            const margin = (window.innerWidth - content) / 2;
            const y = window.innerHeight - cornerSize * spriteRatio - 20 * u;
            // Sur la 404, laisser toutes les marches libres, même sur téléphone.
            const title = document.querySelector('.ink-404-title');
            if (title && width < 1024) {
                const box = title.getBoundingClientRect();
                // Le texte de la manche change de largeur. Pip reste au même endroit.
                const right = Math.min(window.innerWidth - box.left, box.left + 448);
                return { x: right - cornerSize, y: box.bottom - cornerSize * spriteRatio, size: cornerSize };
            }
            if (margin >= cornerSize + 12 * u) {
                return { x: sideRef.current === 'left' ? margin - cornerSize - 6 * u : window.innerWidth - margin + 6 * u, y, size: cornerSize };
            }
            if (title) return { x: 16 * u, y, size: cornerSize };
            const gutter = margin + 16 * u;
            const visiblePart = clamp(gutter + 12 * u, 42, cornerSize);
            return {
                x: sideRef.current === 'left' ? visiblePart - cornerSize : window.innerWidth - visiblePart,
                y,
                size: cornerSize,
            };
        };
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
        // A paw changes grip after travelling part of a body length. The
        // minimum hold keeps each grip readable when the page scrolls fast.
        // grab: he first takes a low hold (Kim's transition sprite), held a little longer.
        // The direction can change on the way (the visitor scrolls back): he keeps his current grip
        // and simply carries on with the other cycle.
        const beginGripCycle = (size: number, descending = false, grab = false) => {
            let step = grab ? -1 : 0;
            let distance = 0;
            let lastGripTime: number | undefined;
            setFrame({ pose: 'edge', index: edgeIndex(grab ? climbGrab : (descending ? climbDown : climbUp)[0]) });
            return (travelled: number, time: number, goingDown = descending) => {
                if (reducedMotion) return;
                const cycle = goingDown ? climbDown : climbUp;
                lastGripTime ??= time;
                distance += travelled;
                if (distance < size * .2 || time - lastGripTime < (step < 0 ? 170 : 85)) return;
                distance = 0;
                lastGripTime = time;
                step = (step + 1) % cycle.length;
                setFrame({ pose: 'edge', index: edgeIndex(cycle[step]) });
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
    }, [cancelHabit, cancelNight, controls, reducedMotion, setTemporaryAction, theme, width]);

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
        const onCelebrate = (event: Event) => {
            cancelHabit();
            setTemporaryAction('wave', 1400);
            if ((event as CustomEvent<string>).detail === 'message-sent') say('sent');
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
        const onBatman = (event: Event) => {
            const tone = (event as CustomEvent<string>).detail;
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
    }, [cancelHabit, reducedMotion, setTemporaryAction]);

    const mealtime = now !== null && inMealWindow(now);
    const awake = now !== null && now - idleSince < 60_000;
    const takingBite = mealtime && Math.floor(now / 1000) % 55 < 18;
    const dayWorkAllowed = now !== null && theme === 'light' && awake && !mealtime
        && visible && !reducedMotion && movingPose === null;
    const daytimeWorking = dayWorkAllowed && workPhase;
    const restingPose: Pose = theme === 'dark' ? 'sleep'
        : takingBite || (mealtime && !awake) ? 'eat'
            : !awake ? 'sleep' : daytimeWorking ? 'work' : 'idle';
    // Au clair de lune il se rassoit avant de somnoler, même au retour du passage.
    const basePose: Pose = landing ? 'portal-look' : movingPose ?? action ?? restingPose;
    // Whatever Pip was doing (resting, working, a night routine, the moon), he
    // nods off before the sleep loop instead of popping into it. Being carried
    // along the page is ignored, so a Pip who was already asleep stays asleep.
    // A visitor coming back during the doze sees his eyelids lift again.
    const travelling = basePose === 'winded' || basePose === 'hurry' || basePose === 'travel-roll' || basePose === 'edge'
        || basePose.startsWith('run-') || basePose.startsWith('dash-') || basePose.startsWith('start-') || basePose.startsWith('stop-');
    const [settledPose, setSettledPose] = useState<Pose>(basePose);
    const [napping, setNapping] = useState(false);
    const [rousing, setRousing] = useState(false);
    // After a meal he pats his round tummy before getting back to his laptop.
    const [digesting, setDigesting] = useState(false);
    const resting = basePose === 'idle' || basePose === 'work';
    if (travelling && napping) setNapping(false);
    if (!travelling && basePose !== settledPose) {
        setSettledPose(basePose);
        setNapping(basePose === 'sleep' && settledPose !== 'sleep' && !reducedMotion && visible);
        setRousing(napping && settledPose === 'sleep' && resting);
        setDigesting(settledPose === 'eat' && resting && !reducedMotion && visible);
    }
    const livePose: Pose = napping && basePose === 'sleep' ? 'doze'
        : rousing && resting ? 'wake' : digesting && resting ? 'digest' : basePose;
    const [laptopTrip, setLaptopTrip] = useState<'stow' | 'unstow' | null>(null);
    const [previousLivePose, setPreviousLivePose] = useState<Pose>(livePose);
    if (livePose !== previousLivePose) {
        setPreviousLivePose(livePose);
        setLaptopTrip(reducedMotion || !visible ? null
            : lapPoses.has(previousLivePose) && asidePoses.has(livePose) ? 'stow'
                : asidePoses.has(previousLivePose) && lapPoses.has(livePose) ? 'unstow' : null);
    }
    const pose: Pose = laptopTrip ?? livePose;

    useEffect(() => {
        if (!laptopTrip) return;
        const timer = setTimeout(() => setLaptopTrip(null), playTime(laptopTrip));
        return () => clearTimeout(timer);
    }, [laptopTrip]);

    useEffect(() => {
        if (!napping) return;
        const timer = setTimeout(() => setNapping(false), dozeDuration);
        return () => clearTimeout(timer);
    }, [napping]);

    useEffect(() => {
        if (!rousing) return;
        const timer = setTimeout(() => setRousing(false), wakeDuration);
        return () => clearTimeout(timer);
    }, [rousing]);

    useEffect(() => {
        if (!digesting) return;
        const timer = setTimeout(() => setDigesting(false), digestDuration);
        return () => clearTimeout(timer);
    }, [digesting]);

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
    }, [reducedMotion, say, setTemporaryAction]);

    useEffect(() => {
        if (!startle) return;
        const timer = setTimeout(() => setStartle(0), 420);
        return () => clearTimeout(timer);
    }, [startle]);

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
    }, [say, setTemporaryAction]);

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
    }, [cancelHabit, reducedMotion, setTemporaryAction]);

    useEffect(() => {
        // Day mode button while Pip sleeps: he sits up, rubs his eyes and wakes up.
        // Own timer: switching theme resets the night routine queue.
        const onThemeSwitch = (event: Event) => {
            if (reducedMotion) return;
            const night = (event as CustomEvent<'light' | 'dark'>).detail === 'dark';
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
    }, [reducedMotion, setTemporaryAction]);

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
    }, [daytimeWorking, setTemporaryAction]);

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
        const onDrop = (event: Event) => {
            const { x, y, duration } = (event as CustomEvent<{ x: number; y: number; duration: number }>).detail;
            const rect = pip();
            if (!onScreen(rect)) return;
            const reach = Math.hypot(rect.left + rect.width / 2 - x, rect.top + rect.height / 2 - y) / Math.hypot(window.innerWidth, window.innerHeight);
            timers.push(setTimeout(() => setStartle(count => count + 1), duration * (.22 + .55 * reach)));
        };
        const onGust = (event: Event) => {
            const { kind, from } = (event as CustomEvent<{ kind: 'pine' | 'plum' | 'sakura'; from: { x: number; y: number } }>).detail;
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
    }, [reducedMotion]);

    useEffect(() => {
        // His eyes follow a cursor moving nearby while he rests.
        if (reducedMotion) return;
        let frameId = 0;
        let current: number | null = null;
        let calm: ReturnType<typeof setTimeout> | undefined;
        let attention: ReturnType<typeof setTimeout> | undefined;
        let release: ReturnType<typeof setTimeout> | undefined;
        let watchedCard: Element | null = null;
        let watchingCard = false;
        const look = (next: number | null) => {
            if (next === current) return;
            current = next;
            setGaze(next);
        };
        const watchCard = (watching: boolean) => {
            if (watching === watchingCard) return;
            watchingCard = watching;
            setCardGaze(watching);
        };
        const direction = (dx: number, dy: number) => (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8;
        const reset = () => {
            cancelAnimationFrame(frameId);
            clearTimeout(attention);
            clearTimeout(release);
            clearTimeout(calm);
            watchedCard = null;
            release = undefined;
            look(null);
            watchCard(false);
        };
        const attendTo = (card: Element) => {
            clearTimeout(release);
            release = undefined;
            if (card === watchedCard) return;
            clearTimeout(attention);
            watchedCard = card;
            // A brief dwell prevents his head flicking when the pointer merely
            // crosses a card; measure the target when the glance starts.
            attention = setTimeout(() => {
                const rect = buttonRef.current?.getBoundingClientRect();
                if (!rect || !card.isConnected) return;
                const box = card.getBoundingClientRect();
                look(direction(box.left + box.width / 2 - rect.left - rect.width / 2,
                    box.top + box.height / 2 - rect.top - rect.height * .38));
                watchCard(true);
                clearTimeout(calm);
                calm = setTimeout(reset, 4500);
            }, 140);
        };
        const releaseCard = () => {
            clearTimeout(attention);
            watchedCard = null;
            if (!release && watchingCard) release = setTimeout(() => {
                release = undefined;
                look(null);
                watchCard(false);
            }, 220);
        };
        // Ses yeux suivent une feuille qui tombe près de lui, ou une luciole qui passe la nuit.
        let following = 0;
        const follow = (target: Element, duration: number) => {
            if (watchingCard || following) return;
            const until = performance.now() + duration;
            const step = (time: number) => {
                const rect = buttonRef.current?.getBoundingClientRect();
                if (time > until || !target.isConnected || !rect) {
                    following = 0;
                    look(null);
                    return;
                }
                const box = target.getBoundingClientRect();
                look(direction(box.left + box.width / 2 - rect.left - rect.width / 2, box.top + box.height / 2 - rect.top - rect.height * .38));
                following = requestAnimationFrame(step);
            };
            following = requestAnimationFrame(step);
        };
        const near = (target: Element, reach: number) => {
            const rect = buttonRef.current?.getBoundingClientRect();
            const box = target.getBoundingClientRect();
            return !!rect && box.width > 0 && Math.hypot(box.left - rect.left, box.top - rect.top) < reach;
        };
        const onLeafFalling = (event: Event) => {
            const leaf = (event as CustomEvent<{ leaf: Element }>).detail.leaf;
            // Mesurée une fois la chute commencée, quand la feuille a pris sa place à l'écran.
            window.setTimeout(() => { if (near(leaf, 560)) follow(leaf, 3200); }, 250);
        };
        const fireflyWatch = window.setInterval(() => {
            if (!document.documentElement.classList.contains('dark') || document.hidden || Math.random() < .5) return;
            const candidates = [...document.querySelectorAll('.ink-firefly')].filter(fly => near(fly, 640));
            if (candidates.length) follow(candidates[Math.floor(Math.random() * candidates.length)], 4200);
        }, 9000);
        window.addEventListener('ink:leaf', onLeafFalling);
        // Batman arrive : Pip le regarde venir.
        const onBatman = (event: Event) => {
            if ((event as CustomEvent<string>).detail !== 'arrive') return;
            window.setTimeout(() => {
                const batman = document.querySelector('[data-batman-phase]');
                if (batman && near(batman, 420)) follow(batman, 2600);
            }, 200);
        };
        window.addEventListener('batman:say', onBatman);
        // Un bond ou un envol attire son regard. Le papillon ne le fait pas sursauter.
        let surprise: number | undefined;
        let pursuit: number | undefined;
        const onBirdFlight = (event: Event) => {
            const { bird, duration, quiet } = (event as CustomEvent<{ bird: Element; duration: number; quiet?: boolean }>).detail;
            const rect = buttonRef.current?.getBoundingClientRect();
            if (!rect || rect.width === 0 || rect.bottom < 0 || rect.top > window.innerHeight) return;
            clearTimeout(surprise);
            clearTimeout(pursuit);
            if (!quiet) surprise = window.setTimeout(() => setStartle(count => count + 1), 140);
            clearTimeout(attention);
            watchedCard = null;
            watchCard(false);
            cancelAnimationFrame(following);
            following = 0;
            pursuit = window.setTimeout(() => follow(bird, duration), 200);
        };
        window.addEventListener('ink:bird-flight', onBirdFlight);
        // Le tigre gronde : la fuite de Pip (grimper le long du bord, la page remonte avec lui) se joue plus haut.
        const onTigerRoar = () => {
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setStartle(count => count + 1);
        };
        window.addEventListener('ink:tiger-roar', onTigerRoar);

        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch' || following) return;
            cancelAnimationFrame(frameId);
            frameId = requestAnimationFrame(() => {
                const rect = buttonRef.current?.getBoundingClientRect();
                if (!rect) return;
                const eyes = { x: rect.left + rect.width / 2, y: rect.top + rect.height * .38 };
                // A hovered project card catches his eye from anywhere on the page.
                const card = event.target instanceof Element ? event.target.closest('[data-pip-project]') : null;
                if (card) {
                    attendTo(card);
                    return;
                }
                releaseCard();
                if (watchingCard) return;
                const dx = event.clientX - eyes.x;
                const dy = event.clientY - eyes.y;
                const distance = Math.hypot(dx, dy);
                look(distance > 380 || distance < rect.width * .25 ? null : direction(dx, dy));
                clearTimeout(calm);
                calm = setTimeout(() => look(null), 2500);
            });
        };
        const onFocus = (event: FocusEvent) => {
            const card = event.target instanceof Element ? event.target.closest('[data-pip-project]') : null;
            if (card) attendTo(card);
            else releaseCard();
        };
        const onPointerOut = (event: PointerEvent) => { if (event.relatedTarget === null) reset(); };
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('focusin', onFocus);
        window.addEventListener('pointerout', onPointerOut);
        window.addEventListener('scroll', reset, { passive: true });
        window.addEventListener('blur', reset);
        return () => {
            reset();
            cancelAnimationFrame(following);
            clearTimeout(surprise);
            clearTimeout(pursuit);
            clearInterval(fireflyWatch);
            window.removeEventListener('ink:leaf', onLeafFalling);
            window.removeEventListener('batman:say', onBatman);
            window.removeEventListener('ink:bird-flight', onBirdFlight);
            window.removeEventListener('ink:tiger-roar', onTigerRoar);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('focusin', onFocus);
            window.removeEventListener('pointerout', onPointerOut);
            window.removeEventListener('scroll', reset);
            window.removeEventListener('blur', reset);
        };
    }, [reducedMotion]);

    useEffect(() => {
        // Resume with a quiet pause after travel, meals or a hidden tab.
        const reset = requestAnimationFrame(() => setWorkPhase(false));
        if (!dayWorkAllowed) return () => cancelAnimationFrame(reset);
        let timer: ReturnType<typeof setTimeout>;
        const alternate = (working: boolean) => {
            timer = setTimeout(() => {
                setWorkPhase(working);
                alternate(!working);
            }, working ? 20_000 : 22_000);
        };
        alternate(true);
        return () => {
            cancelAnimationFrame(reset);
            clearTimeout(timer);
        };
    }, [dayWorkAllowed]);

    useEffect(() => {
        if (reducedMotion || !visible || saveData()) return;
        const sprites = [...new Set(frames[pose])].map(index => {
            const image = new window.Image();
            image.src = spriteSource(pose, index);
            void image.decode().catch(() => {});
            return image;
        });
        return () => { sprites.forEach(image => { image.src = ''; }); };
    }, [pose, reducedMotion, visible]);

    useEffect(() => {
        if (reducedMotion || !visible || pose === 'travel-roll' || pose === 'edge' || pose === 'portal-look') return;
        const delay = delayFor(pose);
        const transition = pose === 'stow' || pose === 'unstow' || pose === 'wake' || pose === 'winded' || pose.startsWith('start-') || pose.startsWith('stop-');
        const firstStep = transition || pose.startsWith('run-') || pose.startsWith('dash-') ? 1 : 0;
        const interval = window.setInterval(() => setFrame(previous => {
            const step = previous.pose === pose ? previous.index + 1 : firstStep;
            const count = frames[pose].length;
            if (transition && step >= count) return previous;
            return { pose, index: step % count };
        }), delay);
        return () => clearInterval(interval);
    }, [pose, reducedMotion, visible]);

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
    }, [awake, cancelHabit, daytimeWorking, mealtime, reducedMotion, setTemporaryAction, theme, visible, width]);

    // Miroir des grimaces (404) : chaque grimace choisie par le visiteur, Pip la refait, son ordi posé à côté.
    // Grimaces de Sumi (useGrimaces) → dessins de Pip : narquois, clin d'œil langue, langue, rire, joues, rire.
    useEffect(() => {
        if (reducedMotion) return;
        const faces = [2, 0, 4, 3, 1, 3];
        for (let face = 0; face < 6; face++) new Image().src = spriteSource('mirror', face);
        const onMirror = (event: Event) => {
            const grimace = (event as CustomEvent<number>).detail;
            if (actionRef.current && actionRef.current !== 'mirror') return;
            if (poseRef.current !== 'mirror' && !lapPoses.has(poseRef.current) && !asidePoses.has(poseRef.current)) return;
            cancelHabit();
            setTemporaryAction('mirror', 4500);
            setMirrorFace(grimace < 0 ? 5 : faces[grimace]);
        };
        window.addEventListener(MIRROR_EVENT, onMirror);
        return () => window.removeEventListener(MIRROR_EVENT, onMirror);
    }, [cancelHabit, reducedMotion, setTemporaryAction]);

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
    }, [grimaceWon, reducedMotion, setTemporaryAction, theme, visible]);

    useEffect(() => () => {
        if (actionTimer.current) clearTimeout(actionTimer.current);
        if (returnTimer.current) clearTimeout(returnTimer.current);
        if (finishTimer.current) clearTimeout(finishTimer.current);
        nightTimers.current.forEach(clearTimeout);
    }, []);

    const onClick = () => {
        const wasSleeping = pressedWhileSleeping.current || pose === 'sleep' || pose === 'doze';
        pressedWhileSleeping.current = false;
        if (movingPose && scene !== 'moon') return;
        cancelHabit();
        cancelNight();
        if (returnTimer.current) clearTimeout(returnTimer.current);
        if (finishTimer.current) clearTimeout(finishTimer.current);
        if (theme === 'light' && wasSleeping) {
            sceneCooldown.current = Date.now() + 35_000;
            if (reducedMotion) {
                setTemporaryAction('idle', 3000);
                return;
            }
            // Use the cancellable wake queue so scrolling cannot leave delayed
            // yawns or stretches playing while Pip is climbing the window.
            nightRunning.current = true;
            setTemporaryAction('wake', wakeDuration);
            nightTimers.current.push(setTimeout(() => setTemporaryAction('yawn', yawnDuration), wakeDuration));
            nightTimers.current.push(setTimeout(() => setTemporaryAction('stretch', stretchDuration), wakeDuration + yawnDuration));
            nightTimers.current.push(setTimeout(() => { nightRunning.current = false; }, wakeDuration + yawnDuration + stretchDuration));
            return;
        }
        if (theme === 'dark') {
            sceneCooldown.current = Date.now() + 90_000;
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
            const sequence = variants[nightCount.current++ % variants.length];
            nightRunning.current = true;
            let elapsed = 0;
            sequence.forEach(([nextPose, duration], index) => {
                const play = () => setTemporaryAction(nextPose, duration);
                if (index === 0) play();
                else nightTimers.current.push(setTimeout(play, elapsed));
                elapsed += duration;
            });
            nightTimers.current.push(setTimeout(() => { nightRunning.current = false; }, elapsed));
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
        const later = (ms: number, run: () => void) => nightTimers.current.push(setTimeout(run, laptopStowDuration + ms));
        nightRunning.current = true;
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
        later(rollDuration * 2 + dizzyDuration + 720, () => { nightRunning.current = false; });
    };

    // Quand il se pose près de la forêt, les éventails voisins frissonnent (ink-wind.ts).
    useEffect(() => {
        if (dust === 0) return;
        const box = buttonRef.current?.getBoundingClientRect();
        if (box) window.dispatchEvent(new CustomEvent('ink:rustle', { detail: { x: box.left + box.width / 2, y: box.bottom } }));
    }, [dust]);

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
    const sumiVisits = theme === 'dark' && restingPose === 'sleep' && movingPose === null && !landing && FRIENDSHIP.every(defi => sumi.seals[defi] !== undefined);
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
