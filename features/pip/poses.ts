export type Pose = 'idle' | 'sleep' | 'eat' | 'roll' | 'wave' | 'edge' | 'run-left' | 'run-right' | 'look' | 'groom' | 'work'
    | 'travel-roll' | 'hurry' | 'stretch' | 'moon-look' | 'wake' | 'yawn' | 'doze' | 'dizzy' | 'roll-dizzy' | 'digest' | 'think' | 'work-tired' | 'rise'
    | 'laugh' | 'hide' | 'scared' | 'stow' | 'unstow' | 'suspicious' | 'portal-look' | 'winded'
    | 'dash-left' | 'dash-right' | 'start-left' | 'start-right' | 'stop-left' | 'stop-right' | 'grimace' | 'mirror';
// Kim's roll (kim-roulade-miroir): crouch, tuck, upside down, on his back, sitting up with the laptop.
const rollFrames = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 1, 1, 2, 2, 3, 3, 4, 4, 4];
// Keep consecutive tumbles moving, without the crouch or the landing.
export const travelRollFrames = [1, 1, 2, 2, 3, 3, 1, 1, 2, 2, 3, 3, 1, 2, 3];
const hold = (frame: number, count: number) => Array<number>(count).fill(frame);
export const grimaceHold = 6;
// Climbing (kim-escalade-miroir; 13 to 16 come from Kim's transitions sheet, scripts/pip-transitions.py):
// going up, a grip, the other paw opens above (14), reaches high, then pulls up; going down, he looks
// for a lower hold with one foot (15). 13 takes the first low grip coming from a run, 16 lands at the bottom.
export const climbUp = [4, 14, 12, 8, 2, 9, 10];
export const climbDown = [8, 15, 4, 10, 15, 2];
export const climbGrab = 13;
export const climbLand = 16;
const edgeFrames = [...new Set([...climbUp, ...climbDown, climbGrab, climbLand])];
export const edgeIndex = (sprite: number) => edgeFrames.indexOf(sprite);
export const stride = Array.from({ length: 12 }, (_, i) => i);
export const frames: Record<Pose, number[]> = {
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
export const delayFor = (pose: Pose) => frameDelays[pose] ?? 180;
// One-shot animations end just before their sequence would loop to its first frame.
export const playTime = (pose: Pose) => frames[pose].length * delayFor(pose) - 40;
export const wakeDuration = playTime('wake');
export const yawnDuration = playTime('yawn');
export const stretchDuration = playTime('stretch');
export const rollDuration = playTime('roll');
export const rollCrouch = 2 * delayFor('roll');
export const laptopStowDuration = 320;
export const hurryDuration = 190;
export const digestDuration = playTime('digest');
export const thinkDuration = playTime('think');
export const riseDuration = playTime('rise');
export const dizzyDuration = 1500;
// Every pose is one of Kim's ink drawings (public/pip-ink/kim-*, scripts/pip-kim.py), in WebP.
export const spriteDirectories: Partial<Record<Pose, string>> = {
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
export const gazeSheet: ReadonlyArray<readonly [string, number]> = [
    ['kim-regards', 0], ['kim-expr2', 1], ['kim-expr2', 0], ['kim-regards', 5],
    ['kim-regards', 4], ['kim-regards', 3], ['kim-regards', 2], ['kim-regards', 1],
];
