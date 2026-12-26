/** Les trois difficultés. Le tracé, les attaques et leur ordre restent les mêmes : seuls changent le rythme et le droit à l'erreur.
 * Aucun mode ne fait guérir le gardien après une défaite : à l'essai, cela rendait trois combats sur quatre sans issue. */
export const MODES = ['easy', 'normal', 'hard'] as const;
export type Mode = (typeof MODES)[number];

export const RULES: Record<Mode, {
    lives: number;
    /** Vitesse du temps pour le gardien : ses attaques, mais aussi la durée de ses ouvertures. */
    pace: number;
}> = {
    easy: { lives: 5, pace: 0.8 },
    normal: { lives: 3, pace: 1 },
    hard: { lives: 3, pace: 1.12 },
};

/** Une valeur absente ou abîmée ramène au mode normal. */
export const parseMode = (raw: string | null): Mode => MODES.find(mode => mode === raw) ?? 'normal';
