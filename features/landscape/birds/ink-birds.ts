import type { SkyFlightKind } from './sky-flight';

/**
 * Les oiseaux à l'encre de Kim (scripts/oiseaux-kim.py) : détourés en noir sur fond transparent, ils servent
 * de masque et prennent la couleur de l'encre du thème (noire le jour, claire la nuit).
 *
 * - SKY_BIRDS : les trois du ciel de l'accueil, chacun dans sa propre boucle,
 *   et FAR_BIRD, un quatrième tout petit au-dessus d'une crête.
 * - CRANE : la grue de Kim posée sur le pin, deux planches de douze poses de même cadre.
 */
export const SKY_WING_FRAMES = 6;
export type SkyBird = { src: string; wingAtlas: string; x: number; y: number; width: number; height: number; rotate: number; opacity: number };

const SOURCES = {
    plane: { src: '/birds/ciel-plane.webp', size: [300, 289] },
    hautes: { src: '/birds/ciel-ailes-hautes.webp', size: [300, 343] },
    pique: { src: '/birds/ciel-pique.webp', size: [300, 293] },
} as const;

const bird = (kind: keyof typeof SOURCES, [cx, cy]: [number, number], width: number, rotate: number, opacity: number): SkyBird => {
    const { src, size: [w, h] } = SOURCES[kind];
    const height = width * h / w;
    return { src, wingAtlas: `/birds/ciel-battements-${kind}.webp`, x: cx - width / 2, y: cy - height / 2, width, height, rotate, opacity };
};

/** Les trois couloirs du ciel restent entre l'astre et les crêtes, à droite du titre. */
export const SKY_BIRDS: { path: SkyFlightKind; wide: SkyBird; narrow: SkyBird }[] = [
    { path: 'near', wide: bird('plane', [1100, 420], 82, -4, 0.85), narrow: bird('plane', [1142, 430], 74, -4, 0.85) },
    { path: 'middle', wide: bird('hautes', [1320, 366], 42, 6, 0.6), narrow: bird('hautes', [1334, 373], 40, 6, 0.6) },
    { path: 'upper', wide: bird('pique', [1367, 267], 26, -10, 0.45), narrow: bird('pique', [1362, 268], 26, -10, 0.45) },
];

/** Le quatrième, très loin : juste au-dessus de la crête de droite (repère du calque des montagnes). */
export const FAR_BIRD = bird('plane', [1300, 484], 17, -2, 0.3);

export const CRANE = {
    src: '/birds/grue-v2.webp',
    gestures: '/birds/grue-gestes.webp',
    gesturesFill: '/birds/grue-gestes-fond.webp',
    /** Silhouette pleine de chaque pose, peinte couleur papier sous le trait. */
    fill: '/birds/grue-fond-v2.webp',
    /** Une pose : 360 × 320, le corps en (180, 165). */
    frame: [360, 320] as const,
    anchor: [180, 165] as const,
    /** 0 posée, 1 ailes qui s'ouvrent, 2 envol, 3 ailes basses, 4 ailes hautes, 5 à mi-course.
     * 6 accroupie, 7 impulsion, 8 à 10 battement articulé, 11 freinage pattes en avant. */
    scaleRuler: 100,
    poses: 12,
    /** Sur le pin (repère 440 × 280) : coin haut gauche et échelle de la grue posée sur la branche. */
    // Pattes posées au même endroit de la branche (262, 91) ; un peu plus grande à la demande de Kim.
    perch: { x: 191.5, y: -46.4, scale: 0.47 },
};
