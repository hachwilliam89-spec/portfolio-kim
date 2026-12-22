import { spriteRoot } from '@/lib/sprite-root';
import { spriteDirectories, gazeSheet, type Pose } from './poses';


// Where his eyes are (left x, y, right x, y, in the 192 × 208 frame) on every sprite where he wears his
// glasses: typing and thinking (kim-travail), closing and reopening the laptop (kim-ordi). The frames
// change discretely, and so do the glasses: tweening them would make them slide across the face.
type EyeAnchor = readonly [number, number, number, number];
export const eyeAnchors: Record<string, EyeAnchor> = {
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
export const screenLitSprites = new Set(['kim-travail/0', 'kim-travail/1', 'kim-travail/2', 'kim-travail/3', 'kim-travail/4', 'kim-travail/5',
    'kim-travail/6', 'kim-travail/7', 'kim-travail/8', 'kim-travail/9', 'kim-travail/10', 'kim-travail/11',
    'kim-travail/12', 'kim-travail/13', 'kim-travail/14', 'kim-travail/15', 'kim-travail/16', 'kim-travail/17',
    'kim-ordi/0', 'kim-ordi/5', 'kim-ordi/11', 'kim-expr3/1', 'kim-expr3/2', 'kim-expr3/6',
    'kim-expr3/14', 'kim-expr3/15', 'kim-expr3/16']);

export function glassesTransform([leftX, leftY, rightX, rightY]: EyeAnchor) {
    const a = (rightX - leftX) / 60;
    const b = (rightY - leftY) / 60;
    // The untransformed lens centers are (65.5, 87.5) and (125.5, 87.5).
    return `matrix(${a} ${b} ${-b} ${a} ${leftX - a * 65.5 + b * 87.5} ${leftY - b * 65.5 - a * 87.5})`;
}

export function spriteFile(directory: string, frame: number) {
    return `${spriteRoot()}/${directory}/${String(frame).padStart(2, '0')}.webp`;
}

export function gazeFile(direction: number) {
    const [directory, index] = gazeSheet[direction];
    return spriteFile(directory, index);
}

export function spriteSource(pose: Pose, frame: number) {
    // Les indices 30 et suivants du réveil prolongent les poses de la planche de nuit.
    if (pose === 'wake' && frame >= 30) return spriteFile('kim-elan', frame - 30);
    return spriteFile(spriteDirectories[pose] ?? pose, frame);
}
