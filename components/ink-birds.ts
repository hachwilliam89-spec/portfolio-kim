/**
 * Les oiseaux à l'encre de Kim (scripts/oiseaux-kim.py) : détourés en noir sur fond transparent, ils servent
 * de masque et prennent la couleur de l'encre du thème (noire le jour, claire la nuit).
 *
 * - SKY_BIRDS : les trois du ciel de l'accueil, dans le viewBox du calque du ciel (astre en 1180, 230) :
 *   le proche plane, le moyen a les ailes hautes, le lointain pique près de l'astre.
 * - FLYER : l'oiseau qui s'envole du pin, en trois calques de même cadre (aile lointaine, corps, aile proche),
 *   avec le point d'attache de chaque aile (en % du cadre) pour les faire battre.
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

export const FLYER = {
    /** Cadre commun des trois calques (360 × 411). */
    ratio: 411 / 360,
    farWing: { src: '/birds/vol-aile-loin.webp', pivot: [41.7, 64.7] as const },
    body: { src: '/birds/vol-corps.webp' },
    nearWing: { src: '/birds/vol-aile-proche.webp', pivot: [48.1, 68.9] as const },
    /** Le corps, là où passe la trajectoire. */
    centre: [41, 77] as const,
};
