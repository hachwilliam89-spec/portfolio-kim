/**
 * Images de Batman et leur enchaînement. Batman à l'encre : planches de 6 poses peintes par Kim, découpées par
 * scripts/batman-encre.py dans public/pip-ink/batman-encre/<pose>/. Les anciens sprites restent dans batman-v2.
 */
export type BatmanPose =
    | 'idle' | 'walk' | 'box' | 'laptop' | 'beer' | 'cheese' | 'laugh' | 'yawn' | 'nap'
    | 'stretch' | 'wink' | 'sulk' | 'startle';

export const batmanFrames: Record<BatmanPose, number[]> = {
    // 0 blasé, 1 cligne, 2 oreille tournée, 3 queue qui fouette, 4 yeux au ciel, 5 regard en coin
    idle: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 2, 2, 2, 2, 0, 0, 0, 0, 1, 0, 0, 3, 3, 3, 0, 0, 0, 0, 4, 4, 4, 4, 0, 0, 0, 1, 0, 0, 5, 5, 5, 5, 5, 0],
    walk: [0, 1, 2, 3, 4, 5],
    // 0 content, 1 cligne, 2 se cache, 3 ressort curieux
    box: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 2, 2, 2, 2, 2, 3, 3, 3, 0, 0, 0, 0, 1, 0, 0, 0],
    // 0 tape, 1 patte levée, 2 tape vite (sourire), 3 sceptique, 4 langue tirée, 5 fier
    laptop: [0, 1, 0, 2, 0, 1, 2, 1, 0, 1, 2, 0, 3, 3, 3, 3, 3, 0, 1, 2, 0, 4, 4, 4, 4, 0, 1, 0, 2, 5, 5, 5, 5, 5, 0],
    // 0 tient la chope, 1 boit, 2 chope vide, ventre rond
    beer: [0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2],
    // 0 yeux qui brillent, 1 croque, 2 mâche, ravi
    cheese: [0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, 2, 2, 2, 2, 0, 0],
    laugh: [0, 1],
    // 0 blasé, 3 somnole, 1 bâille, 2 se frotte l'œil
    yawn: [0, 3, 3, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2],
    // 0 menton sur le carton, 1 dort avec une bulle
    nap: [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    stretch: [0],
    wink: [0],
    sulk: [0],
    startle: [0],
};

export const batmanFrameDelay: Record<BatmanPose, number> = {
    idle: 160, walk: 140, box: 170, laptop: 170, beer: 170, cheese: 160, laugh: 150, yawn: 110, nap: 320,
    stretch: 1000, wink: 1000, sulk: 1000, startle: 1000,
};

export const batmanPoses = Object.keys(batmanFrames) as BatmanPose[];

/** `phone` : copie demi-taille de public/pip-ink/m (voir lib/sprite-root.ts). */
export const batmanSprite = (pose: BatmanPose, frame: number, phone = false) =>
    `/pip-ink${phone ? '/m' : ''}/batman-encre/${pose}/${String(frame).padStart(2, '0')}.webp`;
