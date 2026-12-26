import type { PEAKS } from './peaks-atlas.ts';

/** Les trois ciels du dragon : leurs couleurs, leurs montagnes, et le danger que chacun ajoute aux crêtes. */
export const SKY_NAMES = ['moon', 'wind', 'storm'] as const;
export type SkyName = (typeof SKY_NAMES)[number];

type Light = {
    /** Le creux de la vallée, la brume qui le couvre, les nuages posés dessus. */
    deep: string; mist: string; cloud: string;
    /** Le lavis passé sur les montagnes, et sa force. */
    glaze: string; strength: number;
};
export type Sky = {
    danger: 'none' | 'wind' | 'storm';
    weather: 'motes' | 'petals' | 'rain';
    peaks: (keyof typeof PEAKS)[];
    /** Le dessin qui le représente dans le menu. */
    emblem: keyof typeof PEAKS;
    /** Un sanctuaire posé sur le plus grand massif de l'intérieur. */
    shrine: boolean;
    day: Light; night: Light;
};

export const SKIES: Record<SkyName, Sky> = {
    moon: {
        danger: 'none', weather: 'motes', emblem: 'snow', shrine: false,
        peaks: ['snow', 'pine', 'cliff', 'ridge', 'glacier', 'snow', 'tower'],
        day: { deep: '#c4a873', mist: '#efdfba', cloud: '#fff8e6', glaze: '#d9b36b', strength: .1 },
        night: { deep: '#0a1734', mist: '#27457a', cloud: '#a5bfea', glaze: '#1d3b78', strength: .3 },
    },
    wind: {
        danger: 'wind', weather: 'petals', emblem: 'pagoda', shrine: true,
        peaks: ['tower', 'dome', 'pine', 'cliff', 'rock', 'dome'],
        day: { deep: '#7fae9c', mist: '#dfe8cd', cloud: '#fdfdec', glaze: '#4f9077', strength: .2 },
        night: { deep: '#072730', mist: '#1d5a63', cloud: '#96d6ca', glaze: '#0c4650', strength: .3 },
    },
    storm: {
        danger: 'storm', weather: 'rain', emblem: 'needle', shrine: false,
        peaks: ['needle', 'cliff', 'needle', 'ridge', 'pine', 'needle'],
        day: { deep: '#777a92', mist: '#c5c0cd', cloud: '#f1ecf3', glaze: '#544e70', strength: .24 },
        night: { deep: '#120f27', mist: '#37325f', cloud: '#aca3d8', glaze: '#6f63b0', strength: .3 },
    },
};
