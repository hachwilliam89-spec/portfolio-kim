import type { Boss } from './game/level';

/** Textes du prototype. À déplacer dans lib/i18n si le jeu rejoint le site. */
export const WORDS = {
    fr: {
        title: 'La nuit du pinceau', chapter: 'Prototype, premier chapitre : le tigre',
        intro: 'Des taches d’encre ont noué le torii de la forêt. Efface\u2011les, et la voie s’ouvrira.',
        play: 'Jouer', loading: 'L’encre sèche…', failed: 'Le jeu n’a pas pu se charger. Recharge la page.',
        pause: 'Pause', resume: 'Reprendre', restart: 'Recommencer', quit: 'Quitter', sound: 'Son',
        lives: 'Souffles', pearls: 'Perles de lune', blots: 'Taches restantes',
        keys: [['← →', 'courir'], ['Espace', 'sauter (tenir : plus haut)'], ['X', 'coup de pinceau'], ['C ou Maj', 'roulade, qui traverse les taches'], ['E', 'manger un bambou, sans bouger'], ['↑ ↓', 'grimper au grand bambou'], ['↑ ↓ + X', 'frapper en haut, ou dessous en l’air pour rebondir'], ['P', 'pause']],
        touch: 'Glisse le pouce à gauche pour bouger. Les boutons sautent, frappent et font la roulade. Un quatrième apparaît quand Pip peut manger un bambou. En l’air, tire le pouce vers le bas en frappant pour rebondir.',
        jump: 'Sauter', roll: 'Roulade', strike: 'Pinceau', eat: 'Manger', snacks: 'Bambous', stick: 'Se déplacer',
        sumi: 'Trois taches, un torii noué. Suis le papillon, il sait où aller\u00a0!',
        crane: 'La grue t’attend. Monte sur son dos.',
        batman: 'Repose-toi. Je ne bouge pas de mon carton. Moi, dangereux\u00a0? Quelle idée.',
        open: 'Le torii est ouvert\u00a0!', faint: 'Batman t’a ramené au chaud.', faintStart: 'Sumi t’a ramené au départ.',
        faintTiger: 'Le tigre s’est rendormi. Reprends ton souffle devant le torii.',
        wake: 'Le tigre s’éveille\u00a0!', rage: 'L’encre le rend furieux. Un bambou est tombé\u00a0!', beaten: 'L’encre s’en va…',
        won: 'Le tigre est apaisé', wonText: 'Débarrassé de son encre, il ne voulait que dormir. Sumi, lui, a disparu avec un drôle de sourire…',
        time: 'Temps', falls: 'Réveils', bosses: 'Les gardiens',
        boss: { tiger: 'Le tigre', sumi: 'Sumi', dragon: 'Le dragon', batman: 'Secret' } satisfies Record<Boss, string>,
    },
    en: {
        title: 'Night of the brush', chapter: 'Prototype, chapter one: the tiger',
        intro: 'Ink blots have knotted the forest torii shut. Wipe them out and the way will open.',
        play: 'Play', loading: 'The ink is drying…', failed: 'The game could not load. Please reload the page.',
        pause: 'Pause', resume: 'Resume', restart: 'Start over', quit: 'Quit', sound: 'Sound',
        lives: 'Breaths', pearls: 'Moon pearls', blots: 'Blots left',
        keys: [['← →', 'run'], ['Space', 'jump (hold: higher)'], ['X', 'brush strike'], ['C or Shift', 'roll, straight through blots'], ['E', 'eat a bamboo shoot, standing still'], ['↑ ↓', 'climb the tall bamboo'], ['↑ ↓ + X', 'strike up, or below you in the air to bounce'], ['P', 'pause']],
        touch: 'Slide your left thumb to move. The buttons jump, strike and roll. A fourth appears when Pip can eat a bamboo shoot. In the air, pull your thumb down while striking to bounce.',
        jump: 'Jump', roll: 'Roll', strike: 'Brush', eat: 'Eat', snacks: 'Bamboo shoots', stick: 'Move',
        sumi: 'Three blots, one knotted torii. Follow the butterfly, it knows the way!',
        crane: 'The crane is waiting. Hop on its back.',
        batman: 'Have a rest. I’m staying in my box. Me, dangerous? What an idea.',
        open: 'The torii is open!', faint: 'Batman carried you back to safety.', faintStart: 'Sumi carried you back to the start.',
        faintTiger: 'The tiger went back to sleep. Catch your breath by the torii.',
        wake: 'The tiger is waking up!', rage: 'The ink drives it wild. A bamboo shoot fell!', beaten: 'The ink is washing away…',
        won: 'The tiger is at peace', wonText: 'Free of its ink, it only wanted to sleep. Sumi, however, slipped away with a funny smile…',
        time: 'Time', falls: 'Wake-ups', bosses: 'The guardians',
        boss: { tiger: 'The tiger', sumi: 'Sumi', dragon: 'The dragon', batman: 'Secret' } satisfies Record<Boss, string>,
    },
} as const;
export type NightWords = (typeof WORDS)['fr' | 'en'];
