/**
 * Images de Batman et leur enchaînement. Les dossiers « -v2 » sont des images intermédiaires tirées de
 * ses propres poses (scripts/batman-anime.py) : clignements, queue qui bat, oreille, bâillement,
 * mastication, pattes sur le clavier. Aucune nouvelle pose dessinée.
 */
export type BatmanPose = 'idle' | 'walk' | 'box' | 'laptop' | 'beer' | 'cheese' | 'laugh' | 'yawn' | 'nap';

export const batmanFrames: Record<BatmanPose, number[]> = {
    idle: [1, 1, 1, 1, 0, 0, 0, 1, 1, 2, 2, 2, 1, 1, 3, 4, 3, 1, 1, 1, 0, 0, 1, 1, 5, 1, 1, 2, 2, 1],
    walk: [0, 1],
    box: [0, 0, 0, 0, 1, 1, 2, 2, 0, 0, 0, 3, 0, 0, 8, 0, 0, 1, 2, 0, 6, 6, 6, 7, 7, 6, 0, 0],
    laptop: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 6, 6, 4, 5, 4, 0, 1, 2, 3, 0, 1, 2, 3],
    beer: [0, 0, 1, 1, 1, 0, 0, 2, 2, 2, 0, 0, 3, 4, 4, 3, 0, 0, 5, 5, 6, 6, 5, 5, 0, 0, 7, 0, 1, 1],
    cheese: [1, 1, 2, 2, 2, 1, 1, 0, 0, 0, 1, 1, 3, 4, 4, 3, 1, 1, 2, 2, 5, 5, 6, 7, 6, 5, 6, 7, 6, 5, 8, 8, 6, 5, 1, 1, 0, 0],
    laugh: [0, 1],
    yawn: [1, 6, 7, 7, 7, 7, 7, 7, 6, 4, 1],
    nap: [3, 4, 4, 4, 5, 5, 4, 4, 4, 4, 5, 5],
};

export const batmanFrameDelay: Record<BatmanPose, number> = {
    idle: 150, walk: 320, box: 160, laptop: 170, beer: 160, cheese: 150, laugh: 150, yawn: 140, nap: 320,
};

const folders: Partial<Record<BatmanPose, string>> = {
    idle: 'idle-v2', box: 'box-v2', laptop: 'laptop-v2', beer: 'beer-v2', cheese: 'cheese-v2', yawn: 'idle-v2', nap: 'box-v2',
};

export const batmanSprite = (pose: BatmanPose, frame: number) =>
    `/pip-ink/batman-v2/${folders[pose] ?? pose}/${String(frame).padStart(2, '0')}.webp`;
