/**
 * Les oiseaux à l'encre de Kim (scripts/oiseaux-kim.py) : détourés en noir sur fond transparent, ils servent
 * de masque et prennent la couleur de l'encre du thème (noire le jour, claire la nuit).
 *
 * - SKY_BIRDS : les trois du ciel de l'accueil, dans le viewBox du calque du ciel (astre en 1180, 230) :
 *   le proche plane, le moyen a les ailes hautes, le lointain pique près de l'astre.
 * - CRANE : la grue de Kim posée sur le pin, en bande de six poses de même cadre (scripts/grue-kim.py).
 */
export type SkyBird = { src: string; x: number; y: number; width: number; height: number; rotate: number; opacity: number };

const sky = (src: string, [w, h]: [number, number], [cx, cy]: [number, number], width: number, rotate: number, opacity: number): SkyBird => {
    const height = width * h / w;
    return { src, x: cx - width / 2, y: cy - height / 2, width, height, rotate, opacity };
};

export const SKY_BIRDS: SkyBird[] = [
    sky('/birds/ciel-plane.webp', [300, 289], [1046, 378], 82, -4, 0.85),
    sky('/birds/ciel-ailes-hautes.webp', [300, 343], [1100, 288], 46, 6, 0.55),
    sky('/birds/ciel-pique.webp', [300, 293], [1104, 240], 30, -10, 0.4),
];

export const CRANE = {
    src: '/birds/grue.webp',
    /** Silhouette pleine de chaque pose, peinte couleur papier sous le trait. */
    fill: '/birds/grue-fond.webp',
    /** Une pose : 360 × 320, le corps en (180, 165). */
    frame: [360, 320] as const,
    anchor: [180, 165] as const,
    /** 0 posée, 1 ailes qui s'ouvrent, 2 envol, 3 ailes basses, 4 ailes hautes, 5 à mi-course. */
    poses: 6,
    /** Sur le pin (repère 440 × 280) : coin haut gauche et échelle de la grue posée sur la branche. */
    perch: { x: 202, y: -26, scale: 0.4 },
};
