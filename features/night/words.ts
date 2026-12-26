import type { Boss } from './game/level';

/** Textes du prototype. À déplacer dans lib/i18n si le jeu rejoint le site. */
export const WORDS = {
    fr: {
        title: 'La nuit du pinceau', chapter: 'Prototype, quatre chapitres', choose: 'Choisir un chapitre', next: 'Chapitre suivant', secret: 'Encore fermé', hint: 'Il s’ouvrira avec les neuf perles de lune.', unlocked: 'Un carton vient de s’ouvrir quelque part…',
        intro: 'Des taches d’encre ont noué le torii de la forêt. Efface\u2011les, et la voie s’ouvrira.',
        play: 'Jouer', loading: 'L’encre sèche…', failed: 'Le jeu n’a pas pu se charger. Recharge la page.',
        pause: 'Pause', resume: 'Reprendre', restart: 'Recommencer', quit: 'Quitter', sound: 'Son',
        lives: 'Souffles', pearls: 'Perles de lune', blots: 'Taches restantes',
        keys: [['← →', 'courir'], ['Espace', 'sauter (tenir : plus haut)'], ['X', 'coup de pinceau'], ['C ou Maj', 'roulade, qui traverse les taches'], ['E', 'manger un bambou, sans bouger'], ['↑ ↓', 'grimper au grand bambou'], ['↑ ↓ + X', 'frapper en haut, ou dessous en l’air pour rebondir'], ['P', 'pause']],
        touch: 'Glisse le pouce à gauche pour bouger. Les boutons sautent, frappent et font la roulade. Un quatrième apparaît quand Pip peut manger un bambou. En l’air, tire le pouce vers le bas en frappant pour rebondir.',
        jump: 'Sauter', roll: 'Roulade', strike: 'Pinceau', eat: 'Manger', snacks: 'Bambous', stick: 'Se déplacer',
        host: {
            tiger: 'Trois taches, un torii noué. Suis le papillon, il sait où aller\u00a0!',
            sumi: 'Mmh… Méfie-toi des feuilles. Une passerelle qui en porte une est un tour de Sumi.',
            dragon: 'Sans rancune\u00a0? Là-haut, le vent souffle par rafales. Attends l’accalmie pour sauter.',
            batman: 'Neuf perles\u00a0! Tu as remarqué qui était toujours là, à chaque étape\u00a0? Dans son carton\u00a0?',
        },
        mode: 'Difficulté',
        modes: {
            easy: ['Facile', 'Cinq souffles et des gardiens plus lents.'],
            normal: ['Normal', 'Trois souffles et des gardiens à leur rythme.'],
            hard: ['Difficile', 'Trois souffles et des gardiens plus vifs.'],
        },
        crane: 'La grue t’attend. Monte sur son dos.',
        batman: 'Repose-toi. Je ne bouge pas de mon carton. Moi, dangereux\u00a0? Quelle idée.',
        tiger: 'Rrr… Le chat n’est pas dans son carton ce soir. Repose-toi contre moi.', faintTiger: 'Le tigre t’a ramené au chaud.',
        open: 'Le torii est ouvert\u00a0!', faint: 'Batman t’a ramené au chaud.', kept: 'Tes coups comptent toujours.', faintStart: 'Sumi t’a ramené au départ.',
        foe: {
            tiger: {
                faint: 'Le tigre s’est rendormi. Reprends ton souffle devant le torii.', wake: 'Le tigre s’éveille\u00a0!',
                rage: 'L’encre le rend furieux. Un bambou est tombé\u00a0!', beaten: 'L’encre s’en va…',
                won: 'Le tigre est apaisé', text: 'Débarrassé de son encre, il ne voulait que dormir. Sumi, lui, a disparu avec un drôle de sourire…',
            },
            sumi: {
                faint: 'Sumi rit encore. Reprends ton souffle devant le torii.', wake: 'Sumi\u00a0? C’était lui\u00a0!',
                rage: 'Sumi ne rit plus. Un bambou est tombé\u00a0!', beaten: 'D’accord, d’accord, tu as gagné…',
                won: 'Sumi se rend', text: 'Ce n’était qu’une farce… mais l’encre, elle, vient de plus haut. Quelque chose ondule devant la lune.',
            },
            dragon: {
                faint: 'Le dragon est remonté. Reprends ton souffle devant le torii.', wake: 'Le dragon descend du ciel\u00a0!',
                rage: 'Le ciel gronde. Un bambou est tombé\u00a0!', beaten: 'Ses écailles retrouvent la lune…',
                won: 'Le dragon est libre', text: 'L’encre venait d’une perle volée. Au chaud dans son carton, Batman a ouvert un œil…',
            },
            batman: {
                faint: 'Batman est retourné dans son carton. Reprends ton souffle.', wake: '« Dangereux, moi\u00a0? »',
                rage: 'Batman a posé son fromage. Un bambou est tombé\u00a0!', beaten: '« Bon. Tu peux garder la perle. »',
                won: 'Batman retourne au carton', text: 'Il voulait seulement une veilleuse pour sa sieste. Le dragon lui en prête une, et la nuit redevient calme. Merci d’avoir joué\u00a0!',
            },
        },
        time: 'Temps', falls: 'Réveils',
        boss: { tiger: 'Le tigre', sumi: 'Sumi', dragon: 'Le dragon', batman: 'Batman' } satisfies Record<Boss, string>,
    },
    en: {
        title: 'Night of the brush', chapter: 'Prototype, four chapters', choose: 'Choose a chapter', next: 'Next chapter', secret: 'Still closed', hint: 'It will open with all nine moon pearls.', unlocked: 'Somewhere, a box has just opened…',
        intro: 'Ink blots have knotted the forest torii shut. Wipe them out and the way will open.',
        play: 'Play', loading: 'The ink is drying…', failed: 'The game could not load. Please reload the page.',
        pause: 'Pause', resume: 'Resume', restart: 'Start over', quit: 'Quit', sound: 'Sound',
        lives: 'Breaths', pearls: 'Moon pearls', blots: 'Blots left',
        keys: [['← →', 'run'], ['Space', 'jump (hold: higher)'], ['X', 'brush strike'], ['C or Shift', 'roll, straight through blots'], ['E', 'eat a bamboo shoot, standing still'], ['↑ ↓', 'climb the tall bamboo'], ['↑ ↓ + X', 'strike up, or below you in the air to bounce'], ['P', 'pause']],
        touch: 'Slide your left thumb to move. The buttons jump, strike and roll. A fourth appears when Pip can eat a bamboo shoot. In the air, pull your thumb down while striking to bounce.',
        jump: 'Jump', roll: 'Roll', strike: 'Brush', eat: 'Eat', snacks: 'Bamboo shoots', stick: 'Move',
        host: {
            tiger: 'Three blots, one knotted torii. Follow the butterfly, it knows the way!',
            sumi: 'Mmh… Beware of leaves. A walkway wearing one is a trick of Sumi’s.',
            dragon: 'No hard feelings? Up there the wind comes in gusts. Wait for a lull before you jump.',
            batman: 'Nine pearls! Did you notice who was there at every single stop? In his box?',
        },
        mode: 'Difficulty',
        modes: {
            easy: ['Easy', 'Five breaths and slower guardians.'],
            normal: ['Normal', 'Three breaths and guardians at their own pace.'],
            hard: ['Hard', 'Three breaths and quicker guardians.'],
        },
        crane: 'The crane is waiting. Hop on its back.',
        batman: 'Have a rest. I’m staying in my box. Me, dangerous? What an idea.',
        tiger: 'Rrr… The cat is not in his box tonight. Rest against me.', faintTiger: 'The tiger carried you back to safety.',
        open: 'The torii is open!', faint: 'Batman carried you back to safety.', kept: 'Your hits still count.', faintStart: 'Sumi carried you back to the start.',
        foe: {
            tiger: {
                faint: 'The tiger went back to sleep. Catch your breath by the torii.', wake: 'The tiger is waking up!',
                rage: 'The ink drives it wild. A bamboo shoot fell!', beaten: 'The ink is washing away…',
                won: 'The tiger is at peace', text: 'Free of its ink, it only wanted to sleep. Sumi, however, slipped away with a funny smile…',
            },
            sumi: {
                faint: 'Sumi is still laughing. Catch your breath by the torii.', wake: 'Sumi? It was him all along!',
                rage: 'Sumi has stopped laughing. A bamboo shoot fell!', beaten: 'All right, all right, you win…',
                won: 'Sumi gives up', text: 'It was only a prank… but the ink comes from higher up. Something is rippling across the moon.',
            },
            dragon: {
                faint: 'The dragon flew back up. Catch your breath by the torii.', wake: 'The dragon is coming down!',
                rage: 'The sky rumbles. A bamboo shoot fell!', beaten: 'Its scales find the moon again…',
                won: 'The dragon is free', text: 'The ink came from a stolen pearl. Snug in his box, Batman has opened one eye…',
            },
            batman: {
                faint: 'Batman went back to his box. Catch your breath.', wake: '“Dangerous? Me?”',
                rage: 'Batman has put down his cheese. A bamboo shoot fell!', beaten: '“Fine. You can keep the pearl.”',
                won: 'Batman returns to his box', text: 'All he wanted was a night light for his nap. The dragon lends him one, and the night is calm again. Thanks for playing!',
            },
        },
        time: 'Time', falls: 'Wake-ups',
        boss: { tiger: 'The tiger', sumi: 'Sumi', dragon: 'The dragon', batman: 'Batman' } satisfies Record<Boss, string>,
    },
} as const;
export type NightWords = (typeof WORDS)['fr' | 'en'];
