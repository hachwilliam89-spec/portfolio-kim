/**
 * Le décor (paysage du hero, bosquets, branches, vent, parallaxe) reste immobile quand le visiteur demande
 * moins d'animations, et sur téléphone (moins de 768 px) : seuls Pip et la grue du pin y bougent,
 * à la demande de Kim, pour que la page reste fluide. Même règle côté CSS : voir la fin de ink-landscape.css.
 */
export const DECOR_STILL_QUERY = '(prefers-reduced-motion: reduce), (max-width: 767px)';

export const decorStill = () => window.matchMedia(DECOR_STILL_QUERY);
