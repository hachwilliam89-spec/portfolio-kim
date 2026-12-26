import type { Boss } from './game/level';

/** Textes du jeu. Ils restent ici pour ne pas alourdir le dictionnaire chargé par toutes les pages. */
export const WORDS = {
    fr: {
        title: 'La nuit du pinceau', choose: 'Choisir un chapitre', next: 'Chapitre suivant', secret: 'Encore fermé', hint: 'Il s’ouvrira avec les neuf perles de lune.', unlocked: 'Un carton vient de s’ouvrir quelque part…',
        intro: 'Quelqu’un a volé le reflet de la lune. Efface les trois taches du torii et aide Pip à suivre la piste des neuf perles.',
        hints: {
            tiger: 'Quand le tigre rugit, saute puis frappe vers le bas. Tu rebondiras sur son onde et ton pinceau se chargera.',
            sumi: 'Le chapeau de Sumi bloque les coups. Fauche ses feuilles en vol et profite de son fou rire.',
            dragon: 'Frappe vers le haut pour parer la pluie. Quand le dragon pique, écarte-toi puis vise sa tête.',
            batman: 'Roule à travers le carton. À l’heure du goûter, fauche le fromage et frappe pendant que le chat mâche.',
        },
        controls: 'Commandes et parades', gold: 'Trait d’or',
        tip: 'Touche deux fois ou roule au dernier instant. Ton prochain coup doré porte plus loin et frappe deux fois plus fort.',
        echoes: {
            tiger: ['Dans la perle, une patte a laissé quatre petits points.', 'Un grelot tinte. Le tigre n’en porte pas.', 'Un bout de carton flotte sur l’eau.'],
            sumi: ['Un plan de la forêt, plié en quatre. Destination… le frigo.', 'Sumi a dessiné des moustaches au voleur.', 'Au dos de la feuille, une commande de fromage.'],
            dragon: ['Le dragon compte ses perles. Il en manque neuf.', 'Une griffe a rayé la lune de bas en haut.', 'Un ronronnement fait vibrer la perle.'],
            batman: ['Sur le carton, une consigne. « Ne pas éteindre. »', 'Sous la couverture, neuf ronds de lumière.', 'Un tout petit mot. « J’ai peur du noir. »'],
        },
        play: 'Jouer', loading: 'L’encre sèche…', failed: 'Le jeu n’a pas pu se charger. Recharge la page.',
        pause: 'Pause', resume: 'Reprendre', restart: 'Recommencer', quit: 'Retour chez Sumi', sound: 'Son',
        lives: 'Souffles', pearls: 'Perles de lune', blots: 'Taches restantes',
        keys: [['← →', 'courir'], ['Espace', 'sauter (tenir : plus haut)'], ['X', 'maintenir pour enchaîner les coups'], ['C ou Maj', 'roulade, qui traverse les taches'], ['E', 'manger un bambou, sans bouger'], ['↑ ↓', 'grimper au grand bambou'], ['↑ ↓ + X', 'frapper en haut, ou dessous en l’air pour rebondir'], ['↑ + X', 'parer la pluie du dragon et charger le trait d’or'], ['P', 'pause']],
        touch: 'Glisse le pouce à gauche pour bouger. Les boutons sautent, frappent et font la roulade. Un quatrième apparaît quand Pip peut manger un bambou. Maintiens le pinceau pour enchaîner. Frappe vers le haut pour parer la pluie du dragon. En l’air, tire le pouce vers le bas en frappant pour rebondir.',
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
                won: 'Le tigre est apaisé', text: 'Le tigre recrache une feuille. Sumi y a dessiné une lune avec des oreilles. Au loin, quelqu’un pouffe.',
            },
            sumi: {
                faint: 'Sumi rit encore. Reprends ton souffle devant le torii.', wake: 'Sumi\u00a0? C’était lui\u00a0!',
                rage: 'Sumi ne rit plus. Un bambou est tombé\u00a0!', beaten: 'D’accord, d’accord, tu as gagné…',
                won: 'Sumi se rend', text: '« Les passerelles, c’était moi. La lune, promis, j’y suis pour rien. » Une goutte noire tombe sur son chapeau. Le dragon pleure.',
            },
            dragon: {
                faint: 'Le dragon est remonté. Reprends ton souffle devant le torii.', wake: 'Le dragon descend du ciel\u00a0!',
                rage: 'Le ciel gronde. Un bambou est tombé\u00a0!', beaten: 'Ses écailles retrouvent la lune…',
                won: 'Le dragon est libre', text: 'Pip repeint le reflet avec les larmes du dragon. Pour retrouver le voleur, il faudra réunir les neuf perles. Un carton éternue.',
            },
            batman: {
                faint: 'Batman est retourné dans son carton. Reprends ton souffle.', wake: '« Dangereux, moi\u00a0? »',
                rage: 'Batman a posé son fromage. Un bambou est tombé\u00a0!', beaten: '« Bon. Tu peux garder la perle. »',
                won: 'Batman retourne au carton', text: '« Vous dormez tous loin. » Pip peint une petite lune au plafond du carton. Ce soir, les copains se serrent pour tenir dedans. Merci d’avoir joué\u00a0!',
            },
        },
        time: 'Temps', falls: 'Réveils',
        boss: { tiger: 'Le tigre', sumi: 'Sumi', dragon: 'Le dragon', batman: 'Batman' } satisfies Record<Boss, string>,
    },
    en: {
        title: 'The Night of the Brush', choose: 'Choose a chapter', next: 'Next chapter', secret: 'Still closed', hint: 'It will open with all nine moon pearls.', unlocked: 'Somewhere, a box has just opened…',
        intro: 'Someone stole the moon’s reflection. Clear the three blots from the torii and help Pip follow the trail of nine pearls.',
        hints: {
            tiger: 'When the tiger roars, jump and strike down. Bounce off the wave to charge your brush.',
            sumi: 'Sumi’s hat blocks strikes. Cut the leaves out of the air and catch him laughing.',
            dragon: 'Strike up to parry the rain. When the dragon dives, step aside then aim for its head.',
            batman: 'Roll through the box. At snack time, swat the cheese away and strike while the cat chews.',
        },
        controls: 'Controls and parries', gold: 'Gold stroke',
        tip: 'Land two hits or roll at the last instant. Your next stroke glows gold, reaches farther and deals double damage.',
        echoes: {
            tiger: ['Four tiny dots of a paw print inside the pearl.', 'A collar bell rings. The tiger wears none.', 'A scrap of cardboard floats by.'],
            sumi: ['A folded forest map. Destination… the fridge.', 'Sumi drew whiskers on the thief.', 'On the back of the leaf, an order for cheese.'],
            dragon: ['The dragon counts its pearls. Nine are missing.', 'A claw scratched the moon from below.', 'A low purr makes the pearl tremble.'],
            batman: ['Written on the box in ink. “Leave the light on.”', 'Nine pools of light under a blanket.', 'A tiny note. “I’m scared of the dark.”'],
        },
        play: 'Play', loading: 'The ink is drying…', failed: 'The game could not load. Please reload the page.',
        pause: 'Pause', resume: 'Resume', restart: 'Start over', quit: 'Quit', sound: 'Sound',
        lives: 'Breaths', pearls: 'Moon pearls', blots: 'Blots left',
        keys: [['← →', 'run'], ['Space', 'jump (hold: higher)'], ['X', 'hold to chain brush strokes'], ['C or Shift', 'roll, straight through blots'], ['E', 'eat a bamboo shoot, standing still'], ['↑ ↓', 'climb the tall bamboo'], ['↑ ↓ + X', 'strike up, or below you in the air to bounce'], ['↑ + X', 'parry dragon rain to charge a gold stroke'], ['P', 'pause']],
        touch: 'Slide your left thumb to move. The buttons jump, strike and roll. A fourth appears when Pip can eat a bamboo shoot. Hold the brush to chain strikes. Strike up to parry dragon rain. In the air, pull your thumb down while striking to bounce.',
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
                won: 'The tiger is at peace', text: 'The tiger spits out a leaf. Sumi drew a moon with ears on it. Somewhere in the distance, someone snickers.',
            },
            sumi: {
                faint: 'Sumi is still laughing. Catch your breath by the torii.', wake: 'Sumi? It was him all along!',
                rage: 'Sumi has stopped laughing. A bamboo shoot fell!', beaten: 'All right, all right, you win…',
                won: 'Sumi gives up', text: '“The walkways were me. The moon? I swear it wasn’t.” A black drop lands on his hat. The dragon is crying.',
            },
            dragon: {
                faint: 'The dragon flew back up. Catch your breath by the torii.', wake: 'The dragon is coming down!',
                rage: 'The sky rumbles. A bamboo shoot fell!', beaten: 'Its scales find the moon again…',
                won: 'The dragon is free', text: 'Pip paints the reflection back with the dragon’s tears. All nine pearls will reveal the thief. A cardboard box sneezes.',
            },
            batman: {
                faint: 'Batman went back to his box. Catch your breath.', wake: '“Dangerous? Me?”',
                rage: 'Batman has put down his cheese. A bamboo shoot fell!', beaten: '“Fine. You can keep the pearl.”',
                won: 'Batman returns to his box', text: '“You all sleep so far away.” Pip paints a tiny moon on the ceiling of the box. Tonight the whole gang squeezes inside. Thanks for playing!',
            },
        },
        time: 'Time', falls: 'Wake-ups',
        boss: { tiger: 'The tiger', sumi: 'Sumi', dragon: 'The dragon', batman: 'Batman' } satisfies Record<Boss, string>,
    },
} as const;
export type NightWords = (typeof WORDS)['fr' | 'en'];
