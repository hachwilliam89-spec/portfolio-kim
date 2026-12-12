/**
 * Les oiseaux à l'encre de Kim (scripts/oiseaux-kim.py) : détourés en noir sur fond transparent, ils servent
 * de masque et prennent la couleur de l'encre du thème (noire le jour, claire la nuit).
 *
 * - SKY_BIRDS : les trois du ciel de l'accueil (le proche plane, le moyen a les ailes hautes, le lointain pique),
 *   et FAR_BIRD, un quatrième tout petit au-dessus d'une crête.
 * - CRANE : la grue de Kim posée sur le pin, en bande de six poses de même cadre (scripts/grue-kim.py).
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

/**
 * Le ciel (repère du calque du ciel, astre en 1180, 230, rayon ~95 avec son halo). Sur ordinateur : le plus grand
 * plane à droite du texte, au-dessus des montagnes ; les deux petits à droite de l'astre, à des hauteurs
 * différentes, avec au moins ~40 unités de ciel libre entre leurs ailes et le halo, parallaxe comprise
 * (les oiseaux et l'astre glissent l'un par rapport à l'autre d'environ ±17 px).
 * Sur tablette, le ciel se loge en petit dans le coin haut droit : les trois se resserrent sous l'astre et à sa
 * droite, loin du nom.
 */
export const SKY_BIRDS: { wide: SkyBird; narrow: SkyBird }[] = [
    { wide: bird('plane', [1075, 440], 82, -4, 0.85), narrow: bird('plane', [1150, 445], 74, -4, 0.85) },
    { wide: bird('hautes', [1340, 338], 42, 6, 0.6), narrow: bird('hautes', [1350, 372], 40, 6, 0.6) },
    { wide: bird('pique', [1322, 138], 26, -10, 0.45), narrow: bird('pique', [1375, 205], 26, -10, 0.45) },
];

/** Le quatrième, très loin : juste au-dessus de la crête de droite (repère du calque des montagnes). */
export const FAR_BIRD = bird('plane', [1300, 484], 17, -2, 0.3);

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
    // Pattes posées au même endroit de la branche (262, 91) ; un peu plus grande à la demande de Kim.
    perch: { x: 191.5, y: -46.4, scale: 0.47 },
};
