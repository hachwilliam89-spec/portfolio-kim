/**
 * La salle du prototype : la forêt de bambous, la nuit. Unités du monde : Pip mesure 64 de haut, le sol est à y = 600
 * et y descend. Les appuis `oneWay` se traversent par-dessous.
 */
export type Solid = { x: number; y: number; w: number; h: number; oneWay?: boolean };
export type BlotSpot = { x: number; from: number; to: number };

export const GROUND = 600;

/** Les quatre chapitres prévus, chacun gardé par un boss. Batman est le boss secret : il faut toutes les perles. */
export type Boss = 'tiger' | 'sumi' | 'dragon' | 'batman';
export const CHAPTERS: { boss: Boss; seal: string; secret?: boolean }[] = [
    { boss: 'tiger', seal: '虎' }, { boss: 'sumi', seal: '狸' }, { boss: 'dragon', seal: '龍' }, { boss: 'batman', seal: '猫', secret: true },
];

type Spot = { x: number; y: number };
/** Une salle est une simple table : un nouveau niveau s'ajoute sans toucher aux règles ni au dessin. */
export type Level = {
    boss: Boss; width: number; abyss: number; start: Spot; solids: Solid[];
    /** Bambous à grimper : du sol jusqu'à `top`. */
    poles: { x: number; top: number }[];
    crane: { from: number; to: number; y: number; w: number };
    blots: BlotSpot[]; pearls: Spot[];
    /** Pousses de bambou à cueillir ; chaque tache effacée en laisse une de plus. */
    shoots: number[];
    sumi: { x: number }; batman: { x: number }; gate: { x: number }; lair: { x: number };
    /** Le combat du gardien, entre le torii et sa tanière ; `foe` est l'endroit où il dort. */
    arena: { from: number; to: number; foe: number };
};

export const FOREST: Level = {
    boss: 'tiger',
    width: 4240,
    /** Sous cette hauteur, Pip est tombé dans le ravin. */
    abyss: 900,
    start: { x: 120, y: GROUND },
    solids: [
        { x: -200, y: GROUND, w: 1380, h: 760 },
        { x: 1760, y: GROUND, w: 2700, h: 760 },
        // Le rocher du premier saut.
        { x: 560, y: GROUND - 62, w: 120, h: 62 },
        // Les bambous au-dessus du premier ennemi, vers la première perle.
        { x: 800, y: 482, w: 150, h: 18, oneWay: true },
        { x: 985, y: 372, w: 150, h: 18, oneWay: true },
        // Un seul bambou au milieu du ravin, plus haut que la grue.
        { x: 1395, y: 440, w: 130, h: 18, oneWay: true },
        // Tout en haut du grand bambou de l'autre rive.
        { x: 2130, y: 262, w: 150, h: 18, oneWay: true },
        // Dans l'arène : de quoi passer au-dessus d'une onde ou retomber sur le tigre.
        { x: 3290, y: 484, w: 130, h: 18, oneWay: true },
        { x: 3590, y: 484, w: 130, h: 18, oneWay: true },
    ],
    /** La grue attend au bord, traverse avec Pip sur le dos, puis revient le chercher. */
    crane: { from: 1240, to: 1690, y: 572, w: 120 },
    blots: [
        { x: 960, from: 740, to: 1120 },
        { x: 2180, from: 2040, to: 2330 },
        { x: 2600, from: 2430, to: 2790 },
    ],
    pearls: [{ x: 1060, y: 312 }, { x: 1460, y: 330 }, { x: 2170, y: 205 }],
    poles: [{ x: 2325, top: 270 }],
    shoots: [500, 1980, 2880],
    /** Sumi accueille Pip, Batman lui garde une place au chaud. */
    sumi: { x: 270 },
    batman: { x: 1870 },
    /** Le torii s'ouvre quand toutes les taches sont effacées ; le boss attend derrière. */
    gate: { x: 2960 },
    lair: { x: 4060 },
    arena: { from: 3060, to: 3950, foe: 3800 },
};
