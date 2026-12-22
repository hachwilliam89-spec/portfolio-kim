export type Spot = { x: number; y: number; size: number };
export const spriteRatio = 208 / 192;
export const travelEase = [0.42, 0, 0.25, 1] as const;

export function clamp(value: number, minimum: number, maximum: number) {
    return Math.max(minimum, Math.min(maximum, value));
}

/** Échelle de la page sur bureau (taille du texte racine / 16, voir globals.css) ; 1 sur mobile et tablette. */
export function pageScale(viewportWidth: number) {
    if (typeof window === 'undefined' || viewportWidth < 1024) return 1;
    return parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
}

/** Sa taille suit la page, comme son emplacement dans le titre (clamp(3.25rem, 5.5vw, 4.75rem) dans Hero). */
export function petSize(viewportWidth: number) {
    const scale = pageScale(viewportWidth);
    return clamp(viewportWidth * 0.055, 52 * scale, 76 * scale);
}

export function pipAnchors(width: number, u: number, homeSize: number, side: () => 'left' | 'right') {
    const cornerSize = homeSize;
    const homeSpot = (): Spot | null => {
        const anchor = document.querySelector<HTMLElement>('[data-pip-home]');
        if (!anchor) return null;
        const rect = anchor.getBoundingClientRect();
        return {
            x: clamp(rect.left, 4, window.innerWidth - homeSize - 4),
            y: rect.top,
            size: homeSize,
        };
    };
    const homeVisible = (home: Spot | null, returning = false) => {
        if (!home) return false;
        const top = 90 * u;
        const bottom = window.innerHeight - home.size * spriteRatio - 24 * u;
        // Une marge évite les allers-retours quand le titre frôle le haut de l’écran.
        const inset = returning ? clamp((bottom - top) / 5, 0, 36 * u) : 0;
        return home.y > top + inset && home.y < bottom - inset;
    };
    const edgeSpot = (): Spot => {
        // En colonne étroite, Pip dépasse du cadre pour laisser le texte accessible.
        // Quand la marge est assez large, il se range contre le bord du contenu (72rem de large), pas au bord
        // de l'écran : sur un grand écran il ne traverse plus tout le papier vide.
        const content = Math.min(window.innerWidth, 1152 * u);
        const margin = (window.innerWidth - content) / 2;
        const y = window.innerHeight - cornerSize * spriteRatio - 20 * u;
        // Sur la 404, laisser toutes les marches libres, même sur téléphone.
        const title = document.querySelector('.ink-404-title');
        if (title && width < 1024) {
            const box = title.getBoundingClientRect();
            // Le texte de la manche change de largeur. Pip reste au même endroit.
            const right = Math.min(window.innerWidth - box.left, box.left + 448);
            return { x: right - cornerSize, y: box.bottom - cornerSize * spriteRatio, size: cornerSize };
        }
        if (margin >= cornerSize + 12 * u) {
            return { x: side() === 'left' ? margin - cornerSize - 6 * u : window.innerWidth - margin + 6 * u, y, size: cornerSize };
        }
        if (title) return { x: 16 * u, y, size: cornerSize };
        const gutter = margin + 16 * u;
        const visiblePart = clamp(gutter + 12 * u, 42, cornerSize);
        return {
            x: side() === 'left' ? visiblePart - cornerSize : window.innerWidth - visiblePart,
            y,
            size: cornerSize,
        };
    };
    return { homeSpot, homeVisible, edgeSpot };
}
