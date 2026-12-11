/**
 * Les répliques de Batman, le chat d'un ami : râleur (surtout le matin), paresseux, très fort en code.
 * Il adore C#, PHP, le backend et LeetCode ; il déteste Java et JavaScript ; le front l'ennuie.
 * Il s'adoucit dès qu'il mange. Et il a une lubie : « Dumbledore ».
 *
 * `tone` dit à Pip comment réagir : une pique (sursaut), un compliment arraché (Pip fête ça).
 */
export type Lang = 'fr' | 'en';
export type Line = { fr: string; en: string; tone?: 'jab' | 'nice' };
export type Mood = 'morning' | 'day' | 'evening';
export type Activity = 'laptop' | 'box' | 'beer' | 'cheese';
export type CardTopic = 'java' | 'javascript' | 'php' | 'backend' | 'front';

const l = (fr: string, en: string, tone?: Line['tone']): Line => ({ fr, en, tone });

/** Matin : 5 h – 11 h ; journée : 11 h – 18 h ; soir et nuit : le reste. Heure locale du visiteur. */
export function moodAt(date: Date): Mood {
    const hour = date.getHours();
    if (hour >= 5 && hour < 11) return 'morning';
    if (hour >= 11 && hour < 18) return 'day';
    return 'evening';
}

/** Ce qu'il fait pendant sa visite, selon l'heure : carton le matin, code l'après-midi, à table le soir. */
export const activityWeights: Record<Mood, Record<Activity, number>> = {
    morning: { box: 5, laptop: 3.5, cheese: 1.5, beer: 0 },
    day: { laptop: 5, box: 2, cheese: 1.5, beer: 1.5 },
    evening: { cheese: 3.5, beer: 3.5, laptop: 1.5, box: 1.5 },
};

/** Deux répliques par visite : une entrée en matière, puis la pique (ou, à table, la douceur). */
export const visitLines: Record<Mood, Partial<Record<Activity, [Line, Line][]>>> = {
    morning: {
        laptop: [
            [l('Pas avant mon café.', 'Not before my coffee.'),
                l('Ton JavaScript m’a réveillé.\nMerci bien.', 'Your JavaScript woke me up.\nThanks a lot.', 'jab')],
            [l('Qui code à cette heure-ci ?\nPas moi.', 'Who codes at this hour?\nNot me.'),
                l('Ton front charge encore ?\nMoi aussi, je charge.', 'Front end still loading?\nSo am I.', 'jab')],
        ],
        box: [
            [l('Je suis en réunion.\nAvec mon carton.', 'I’m in a meeting.\nWith my box.'),
                l('Reviens après midi.\nPeut-être.', 'Come back after noon.\nMaybe.')],
            [l('Chut. Je compile.', 'Shh. I’m compiling.'),
                l('Ton CSS fait trop de bruit\npour un matin.', 'Your CSS is way too loud\nfor a morning.', 'jab')],
        ],
    },
    day: {
        laptop: [
            [l('O(n²) ? Sérieusement ?', 'O(n²)? Seriously?'),
                l('En C#, c’est O(n).\nLes yeux fermés.', 'In C#, it’s O(n).\nEyes closed.', 'jab')],
            [l('J’ai fini le back.\nTu choisis encore ta police ?', 'Back end’s done.\nStill picking a font?', 'jab'),
                l('Une LeetCode hard\navant le goûter. Facile.', 'A LeetCode hard\nbefore snack time. Easy.')],
            [l('Java ? C# fait pareil.\nEn mieux.', 'Java? C# does the same.\nBut better.', 'jab'),
                l('Bon… ton Java tient.\nNe le répète pas.', 'Fine… your Java holds up.\nDon’t tell anyone.', 'nice')],
            [l('PHP fait le boulot.\nSans drame.', 'PHP gets it done.\nNo drama.'),
                l('JavaScript, lui,\nfait surtout du bruit.', 'JavaScript, though,\nmostly makes noise.', 'jab')],
        ],
        box: [
            [l('Ce carton plante moins\nque ton JavaScript.', 'This box crashes less\nthan your JavaScript.', 'jab'),
                l('Zéro CSS.\nEt ça tient debout.', 'Zero CSS.\nStill standing.')],
            [l('Pause stratégique.', 'Strategic break.'),
                l('Ne m’appelle pas.\nJe t’appellerai.', 'Don’t call me.\nI’ll call you.')],
        ],
    },
    evening: {
        laptop: [
            [l('Je débogue en dormant.\nEfficace.', 'I debug in my sleep.\nEfficient.'),
                l('Ton bug ? Réglé.\nJe ne dirai pas comment.', 'Your bug? Fixed.\nNot saying how.', 'nice')],
        ],
        box: [
            [l('Fermé pour la nuit.', 'Closed for the night.'),
                l('Les tickets, c’est demain.\nOu jamais.', 'Tickets are for tomorrow.\nOr never.')],
        ],
    },
};

/** À table, il oublie de râler, quelle que soit l'heure. */
export const foodLines: Record<'beer' | 'cheese', [Line, Line][]> = {
    cheese: [
        [l('Laisse-moi, je mange.\nTout va bien.', 'Let me eat.\nAll is well.'),
            l('Ton front est… acceptable.\nC’est le fromage qui parle.', 'Your front end is… fine.\nThat’s the cheese talking.', 'nice')],
        [l('Fromage et backend.\nLe bonheur.', 'Cheese and back end.\nBliss.'),
            l('Même ton CSS\nme paraît joli, là.', 'Even your CSS\nlooks nice right now.', 'nice')],
    ],
    beer: [
        [l('Santé. Au backend.', 'Cheers. To the back end.'),
            l('Allez, ton Java…\nil n’est pas si mal.', 'Alright, your Java…\nit’s not that bad.', 'nice')],
        [l('Une bière, un PHP propre.\nLa vie est simple.', 'A beer, clean PHP.\nLife is simple.'),
            l('Rien de méchant ce soir.\nProfite.', 'Nothing mean tonight.\nEnjoy it.', 'nice')],
    ],
};

/** Rappelé trop vite après sa dernière visite. */
export const againLines: Line[] = [
    l('Encore toi ?\nJe facture à l’heure.', 'You again?\nI bill by the hour.', 'jab'),
    l('Deux fois en une minute ?\nJe suis en pause.', 'Twice in a minute?\nI’m on a break.', 'jab'),
];

export const themeLines = {
    toDark: l('Qui a éteint ?', 'Who turned off the lights?'),
    toLight: l('Qui a rallumé ?\nJe dormais.', 'Who turned the lights on?\nI was asleep.'),
};
export const leafLine = l('Même la nature\nme dérange.', 'Even nature\nbothers me.');
export const fireflyLine = l('Une luciole.\nPas la peine de bouger.', 'A firefly.\nNot worth getting up.');
export const dumbledoreLine = l('Dumbledore.', 'Dumbledore.');
export const dumbledoreShout = l('DUMBLEDORE !', 'DUMBLEDORE!');

/** Survol d'une carte projet : il réagit à la techno. */
export const cardLines: Record<CardTopic, Line[]> = {
    java: [
        l('Spring Boot… Tout ça\npour trois lignes de C#.', 'Spring Boot… All that\nfor three lines of C#.', 'jab'),
        l('Du Java et du front ?\nTu aimes souffrir.', 'Java and front end?\nYou like pain.', 'jab'),
    ],
    javascript: [
        l('JavaScript ? Ça marche…\naprès trois refresh.', 'JavaScript? It works…\nafter three refreshes.', 'jab'),
        l('undefined is not\na function. Classique.', 'undefined is not\na function. Classic.', 'jab'),
    ],
    php: [
        l('Ah, du PHP.\nOn parle entre adultes.', 'Ah, PHP.\nNow we’re talking.', 'nice'),
        l('Enfin un projet sérieux.', 'Finally, a serious project.', 'nice'),
    ],
    backend: [
        l('Enfin du backend.\nPas mal. Ne le répète pas.', 'Finally, a back end.\nNot bad. Don’t repeat it.', 'nice'),
        l('Une vraie base de données.\nJ’approuve.', 'A real database.\nApproved.', 'nice'),
    ],
    front: [
        l('Encore du front.\nRéveille-moi au backend.', 'More front end.\nWake me at the back end.', 'jab'),
        l('Joli bouton.\nEt derrière, ça tourne ?', 'Nice button.\nDoes anything run behind it?', 'jab'),
    ],
};
export const cardPose: Record<CardTopic, Activity> = { java: 'laptop', javascript: 'box', php: 'beer', backend: 'laptop', front: 'box' };

/** Le sujet qui le fait le plus réagir dans la pile d'un projet. */
export function cardTopic(tech: string[]): CardTopic | null {
    const has = (...names: string[]) => tech.some(item => names.some(name => item.toLowerCase() === name.toLowerCase()));
    if (has('PHP')) return 'php';
    if (has('Java', 'Spring Boot')) return 'java';
    if (has('Javascript', 'JavaScript')) return 'javascript';
    const back = has('NestJS', 'PostgreSQL', 'MariaDB', 'MongoDB', 'Node.js', 'API REST', 'RabbitMQ', 'Prisma', 'Prisma ORM');
    const front = has('Angular', 'React', 'React Native', 'Next.js', 'Tailwind CSS');
    if (back && front) return Math.random() < .5 ? 'backend' : 'front';
    if (back) return 'backend';
    if (front) return 'front';
    return null;
}

export function pick<T>(items: readonly T[]): T {
    return items[Math.floor(Math.random() * items.length)];
}

export function pickWeighted<K extends string>(weights: Record<K, number>): K {
    const entries = Object.entries(weights) as [K, number][];
    let roll = Math.random() * entries.reduce((sum, [, weight]) => sum + weight, 0);
    for (const [key, weight] of entries) {
        roll -= weight;
        if (roll < 0) return key;
    }
    return entries[0][0];
}

/** Prévient Pip de ce que dit Batman (Pip réagit dans PipCompanion). */
export type BatmanTone = 'arrive' | 'jab' | 'nice' | 'dumbledore' | 'leave';
export function tellPip(tone: BatmanTone) {
    window.dispatchEvent(new CustomEvent('batman:say', { detail: tone }));
}
