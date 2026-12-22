/** Chaque case garde le même repère de patte avant, y compris au demi-tour. */
export const sheets = ['repos', 'gestes', 'sommeil', 'cabriole', 'balade', 'instants', 'raccords', 'grimpe', 'foulees', 'prises'] as const;
export type Pose = [typeof sheets[number], number];
export type Step = [pose: Pose, ms: number];
type Scene = { weight: number; steps: Step[]; petal?: 'nose' | 'paw' };

/** Vitesse constante entre deux courtes phases d'accélération et de freinage. */
export function strideProgress(t: number, ramp: number) {
    const distance = t < ramp ? t * t / (2 * ramp)
        : t > 1 - ramp ? 1 - ramp - (1 - t) ** 2 / (2 * ramp) : t - ramp / 2;
    return distance / (1 - ramp);
}

export const P = {
    stand: ['repos', 0], viewer: ['repos', 1], flowers: ['repos', 2], sniff: ['repos', 3], tail: ['repos', 4], content: ['repos', 5],
    sit: ['gestes', 0], yawn: ['gestes', 1], shake: ['gestes', 5],
    drowsy: ['sommeil', 0], lie: ['sommeil', 1], doze: ['sommeil', 2], curl: ['sommeil', 3], breathe: ['sommeil', 4], ear: ['sommeil', 5],
    perk: ['balade', 12], look: ['balade', 13], pivot: ['balade', 14], front: ['balade', 15],
    pause: ['balade', 16], stalk: ['balade', 17],
    reach: ['instants', 0], slip: ['instants', 1], nose: ['instants', 2], squint: ['instants', 3], inhale: ['instants', 4], sneeze: ['instants', 5],
    seated: ['instants', 6], lick: ['instants', 7], rub: ['instants', 8], paw: ['instants', 9], chin: ['instants', 10],
    gape: ['instants', 11], arch: ['instants', 12], stretch: ['instants', 13],
    tuck: ['instants', 14], side: ['instants', 15], belly: ['instants', 16], kick: ['instants', 17],
    sweep: ['raccords', 0], center: ['raccords', 1], tilt: ['raccords', 2],
    liftPaw: ['foulees', 15], wipe: ['foulees', 16], sleepy: ['foulees', 17],
    nest: ['raccords', 3], roll: ['raccords', 4], back: ['raccords', 5],
} satisfies Record<string, Pose>;

// Le pied avance avec la distance parcourue. Les deux séries ont la même ligne d'appui.
export const walkCycle: Pose[] = Array.from({ length: 24 }, (_, i) =>
    [i % 2 ? 'foulees' : 'balade', Math.floor(i / 2)]);

const wash: Step[] = [
    [P.perk, 220], [P.seated, 650], [P.paw, 115], [P.liftPaw, 130], [P.lick, 245],
    [P.wipe, 115], [P.rub, 245], [P.wipe, 115], [P.lick, 175], [P.liftPaw, 110],
    [P.lick, 130], [P.wipe, 105], [P.rub, 320], [P.wipe, 130], [P.liftPaw, 155],
    [P.paw, 145], [P.seated, 650], [P.perk, 230],
];
export const stretch: Step[] = [
    [P.seated, 530], [P.chin, 300], [P.gape, 810], [P.chin, 245], [P.seated, 390],
    [P.arch, 470], [P.stretch, 1050], [P.stalk, 240], [P.pause, 370],
];

export const dream: Step[] = [
    [P.sleepy, 360], [P.tuck, 820], [P.nest, 480], [P.side, 330], [P.roll, 260], [P.back, 380],
    [P.belly, 1350], [P.kick, 180], [P.belly, 310], [P.kick, 240], [P.belly, 1520],
    [P.back, 350], [P.roll, 285], [P.side, 490], [P.nest, 540], [P.tuck, 680], [P.sleepy, 330],
];

const sneeze: Scene = { weight: 2, petal: 'nose', steps: [
    [P.pause, 400], [P.nose, 690], [P.squint, 560], [P.inhale, 360],
    [P.sneeze, 190], [P.slip, 260], [P.stalk, 310], [P.pause, 430], [P.look, 790],
] };
const chase: Scene = { weight: 2, petal: 'paw', steps: [
    [P.pause, 470], [P.stalk, 560], [P.reach, 480], [P.stalk, 270], [P.pause, 510],
] };
const stumble: Scene = { weight: 1, steps: [
    [P.stalk, 580], [P.slip, 225], [P.stalk, 320], [P.perk, 210], [P.look, 870], [P.perk, 260],
] };

export type Spot = 'fork' | 'middle' | 'flowers' | 'tip';
/** Abscisse du milieu du corps dans le repère du prunier (360 × 640). */
export const SPOTS: Record<Spot, { x: number; scenes: Scene[] }> = {
    fork: { x: 172, scenes: [
        { weight: 4, steps: wash },
        { weight: 2, steps: stretch },
        { weight: 1, steps: [[P.perk, 270], [P.look, 570], [P.pivot, 175], [P.front, 180], [P.tilt, 920], [P.front, 250], [P.pivot, 195], [P.look, 410]] },
    ] },
    middle: { x: 230, scenes: [
        { weight: 2, steps: [[P.content, 1450], [P.sniff, 730]] },
        { weight: 2, steps: [[P.tail, 890], [P.shake, 350], [P.content, 620]] },
        { weight: 2, steps: stretch },
        chase, stumble,
    ] },
    flowers: { x: 282, scenes: [
        { weight: 3, steps: [[P.sniff, 700], [P.flowers, 1450], [P.tail, 840]] },
        sneeze, chase,
    ] },
    tip: { x: 315, scenes: [
        { weight: 3, steps: [[P.flowers, 1350], [P.stand, 390], [P.sniff, 880]] },
        sneeze, stumble,
    ] },
};

export function pickScene(spot: Spot, previous?: Scene) {
    const scenes = SPOTS[spot].scenes.filter(scene => scene !== previous && !(previous?.petal && scene.petal));
    let pick = Math.random() * scenes.reduce((sum, s) => sum + s.weight, 0);
    return scenes.find(s => (pick -= s.weight) < 0) ?? scenes[0];
}

/** Déplacements exprimés en largeurs de pétale, dans le repère du panda, même quand il regarde à gauche. */
export function driftPetal(petal: SVGSVGElement, target: 'nose' | 'paw') {
    const poses = target === 'nose' ? [
        [0, -180, -310, 0, 0], [460, 45, -210, 115], [1050, 0, 0, 210],
        [1640, -25, -12, 193], [2000, -25, -12, 189], [2200, 185, -52, 420], [2800, 310, 235, 560, 0],
    ] : [
        [0, -190, -270, 0, 0], [480, 32, -40, 100], [920, 160, 155, 195],
        [1100, 104, 151, 139], [1190, 100, 145, 130], [1320, 172, 49, 226],
        [1460, 205, 24, 288], [1630, 228, 62, 321], [1920, 184, 197, 390], [2240, 254, 370, 475, 0],
    ];
    const duration = poses[poses.length - 1][0];
    return petal.animate(poses.map(([ms, x, y, angle, opacity = 1]) => ({
        offset: ms / duration, opacity, transform: `translate(${x}%, ${y}%) rotate(${angle}deg)`,
    })), { duration });
}
