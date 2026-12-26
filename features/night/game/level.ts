import type { Species } from './bestiary';
/**
 * Les salles du jeu, la nuit. Unités du monde : Pip mesure 64 de haut, le sol est à y = 600
 * et y descend. Les appuis `oneWay` se traversent par-dessous.
 */
export type Solid = { x: number; y: number; w: number; h: number; oneWay?: boolean; /** Piégée par Sumi : elle disparaît peu après que Pip s'y pose. */ trick?: boolean };
export type BlotSpot = { x: number; from: number; to: number };

export const GROUND = 600;

/** Les quatre chapitres prévus, chacun gardé par un boss. Batman est le boss secret : il faut toutes les perles. */
export type Boss = 'tiger' | 'sumi' | 'dragon' | 'batman';
export const CHAPTERS: { boss: Boss; seal: string; secret?: boolean }[] = [
    { boss: 'tiger', seal: '虎' }, { boss: 'sumi', seal: '狸' }, { boss: 'dragon', seal: '龍' }, { boss: 'batman', seal: '猫', secret: true },
];

/** Vent au-dessus d'un ravin : il pousse Pip tant qu'il est en l'air, par rafales. */
export type Wind = { x: number; w: number; force: number };

type Spot = { x: number; y: number };
/** Une salle est une simple table : un nouveau niveau s'ajoute sans toucher aux règles. */
export type Level = {
    boss: Boss; width: number; abyss: number; start: Spot; solids: Solid[];
    /** Bambous à grimper : du sol jusqu'à `top`. */
    poles: { x: number; top: number }[];
    crane: { from: number; to: number; y: number; w: number };
    detour?: boolean;
    species: [Species, Species, Species];
    blots: BlotSpot[]; pearls: Spot[]; winds?: Wind[];
    /** Pousses de bambou à cueillir ; chaque tache effacée en laisse une de plus. */
    shoots: number[];
    /** Qui accueille Pip : Sumi, puis le tigre une fois apaisé, puis Sumi de nouveau. */
    host: { x: number };
    /** Le repos : Batman dans son carton, sauf dans son propre chapitre, où le tigre le remplace. */
    batman: { x: number }; gate: { x: number }; lair: { x: number };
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
    species: ['drop', 'frog', 'drop'],
    blots: [
        { x: 960, from: 740, to: 1120 },
        { x: 2180, from: 2040, to: 2330 },
        { x: 2600, from: 2430, to: 2790 },
    ],
    pearls: [{ x: 1060, y: 312 }, { x: 1460, y: 330 }, { x: 2170, y: 205 }],
    poles: [{ x: 2325, top: 270 }],
    shoots: [500, 1980, 2880],
    /** Sumi accueille Pip, Batman lui garde une place au chaud. */
    host: { x: 270 },
    batman: { x: 1870 },
    /** Le torii s'ouvre quand toutes les taches sont effacées ; le boss attend derrière. */
    gate: { x: 2960 },
    lair: { x: 4060 },
    arena: { from: 3060, to: 3950, foe: 3800 },
};

/** Le chemin des farces : une passerelle sur deux est un tour de Sumi. */
export const CLEARING: Level = {
    boss: 'sumi',
    width: 4460,
    abyss: 900,
    start: { x: 120, y: GROUND },
    solids: [
        { x: -200, y: GROUND, w: 1100, h: 760 },
        { x: 1420, y: GROUND, w: 650, h: 760 },
        { x: 2580, y: GROUND, w: 2080, h: 760 },
        // Premier ravin : une fausse passerelle, une vraie pour souffler, une fausse.
        { x: 965, y: 560, w: 110, h: 18, oneWay: true, trick: true },
        { x: 1135, y: 510, w: 100, h: 18, oneWay: true },
        { x: 1290, y: 540, w: 100, h: 18, oneWay: true, trick: true },
        // Au-dessus de la passerelle du milieu, la perle se gagne vite ou pas du tout.
        { x: 1240, y: 390, w: 110, h: 18, oneWay: true, trick: true },
        // En haut du bambou.
        { x: 1700, y: 270, w: 150, h: 18, oneWay: true },
        // Au milieu du second ravin, plus haut que la grue.
        { x: 2265, y: 440, w: 120, h: 18, oneWay: true, trick: true },
        { x: 3490, y: 484, w: 120, h: 18, oneWay: true },
        { x: 3790, y: 484, w: 120, h: 18, oneWay: true },
    ],
    crane: { from: 2130, to: 2510, y: 572, w: 120 },
    species: ['lantern', 'drop', 'lantern'],
    blots: [{ x: 680, from: 520, to: 840 }, { x: 1800, from: 1690, to: 2000 }, { x: 2900, from: 2790, to: 3030 }],
    pearls: [{ x: 1295, y: 330 }, { x: 1790, y: 215 }, { x: 2325, y: 335 }],
    poles: [{ x: 1640, top: 280 }],
    shoots: [380, 1480, 3090],
    host: { x: 270 },
    batman: { x: 2680 },
    gate: { x: 3160 },
    lair: { x: 4160 },
    arena: { from: 3260, to: 4150, foe: 3980 },
};

/** Les hauteurs : le souffle du dragon balaie les ravins. */
export const SUMMIT: Level = {
    boss: 'dragon',
    width: 4580,
    abyss: 900,
    start: { x: 120, y: GROUND },
    solids: [
        { x: -200, y: GROUND, w: 960, h: 760 },
        { x: 1330, y: GROUND, w: 570, h: 760 },
        { x: 2620, y: GROUND, w: 2160, h: 760 },
        // Premier ravin : le vent porte, il faut retenir ses sauts.
        { x: 850, y: 530, w: 125, h: 18, oneWay: true },
        { x: 1085, y: 460, w: 125, h: 18, oneWay: true },
        // En haut du bambou.
        { x: 1540, y: 220, w: 150, h: 18, oneWay: true },
        // Second ravin : vent contraire au-dessus de la grue.
        { x: 2205, y: 440, w: 125, h: 18, oneWay: true },
        { x: 3520, y: 484, w: 130, h: 18, oneWay: true },
        { x: 3940, y: 484, w: 130, h: 18, oneWay: true },
    ],
    crane: { from: 1960, to: 2550, y: 572, w: 120 },
    species: ['kite', 'frog', 'kite'],
    blots: [{ x: 540, from: 420, to: 690 }, { x: 1740, from: 1600, to: 1830 }, { x: 2980, from: 2890, to: 3090 }],
    pearls: [{ x: 1147, y: 335 }, { x: 1620, y: 165 }, { x: 2267, y: 330 }],
    winds: [{ x: 780, w: 540, force: 85 }, { x: 1920, w: 680, force: -75 }],
    poles: [{ x: 1480, top: 230 }],
    shoots: [350, 1420, 3150],
    host: { x: 270 },
    batman: { x: 2740 },
    gate: { x: 3220 },
    lair: { x: 4390 },
    arena: { from: 3320, to: 4260, foe: 3790 },
};

/** La cachette : un court chemin où tout ce que Pip a appris revient, puis le gardien secret. */
export const HIDEOUT: Level = {
    boss: 'batman',
    width: 4000,
    abyss: 900,
    start: { x: 120, y: GROUND },
    solids: [
        { x: -200, y: GROUND, w: 900, h: 760 },
        { x: 1320, y: GROUND, w: 260, h: 760 },
        { x: 2080, y: GROUND, w: 2120, h: 760 },
        // Fausses passerelles et vent, ensemble.
        { x: 790, y: 540, w: 120, h: 18, oneWay: true, trick: true },
        { x: 1000, y: 470, w: 120, h: 18, oneWay: true, trick: true },
        { x: 1770, y: 440, w: 120, h: 18, oneWay: true, trick: true },
        // En haut du bambou.
        { x: 2350, y: 290, w: 140, h: 18, oneWay: true },
        { x: 2990, y: 484, w: 120, h: 18, oneWay: true },
        { x: 3310, y: 484, w: 120, h: 18, oneWay: true },
    ],
    crane: { from: 1640, to: 2020, y: 572, w: 120 },
    species: ['mouse', 'lantern', 'mouse'],
    blots: [{ x: 500, from: 380, to: 630 }, { x: 1460, from: 1380, to: 1520 }, { x: 2460, from: 2380, to: 2540 }],
    pearls: [{ x: 1060, y: 345 }, { x: 1830, y: 330 }, { x: 2420, y: 235 }],
    winds: [{ x: 720, w: 590, force: 60 }],
    poles: [{ x: 2290, top: 300 }],
    shoots: [320, 2610],
    host: { x: 250 },
    batman: { x: 2190 },
    gate: { x: 2680 },
    lair: { x: 3800 },
    arena: { from: 2780, to: 3680, foe: 3480 },
};

/** Les chapitres jouables, dans l'ordre ; le dernier est secret. */
export const LEVELS: Level[] = [FOREST, CLEARING, SUMMIT, HIDEOUT];
