import { CHARMS, type Charm } from './game/arts';
import { trials, NAMES, type Trial, type Journal } from './game/journey';
import type { Mode } from './game/mode';
import { WORDS } from './words';
import type { NightProgress } from './progress';

const labels = {
    fr: {
        map: 'Carte et défis', charms: 'Talismans', ghost: 'Suivre mon meilleur parcours',
        routes: 'Chemins de traverse', records: 'Records sur cet appareil', memories: 'Souvenirs',
        trials: ['Aventure','Ruée des boss','Sans dégâts','Nuit +'],
        guide: ['Explore les sept régions. Les chemins de traverse ne comptent pas pour les neuf perles.',
            'Départ devant le torii. Enchaîne les gardiens avec Chapitre suivant.',
            'Au premier dégât, tu repars du début de la région.', 'Les taches résistent à un coup de plus. Les gardiens changent leur première attaque.'],
        names: ['Aile · double saut','Griffe · dernier souffle renforcé','Bambou · soin en six touches','Lune · croissant puissant','Feuille · double du trait d’or','Fromage · encre pleine en quatre touches'],
        two: 'Choisis jusqu’à deux talismans. Les réglages s’appliquent au prochain départ.',
        travel: 'Voyage rapide en aventure. Les régions quittées restent en mémoire pendant la session.',
    },
    en: {
        map: 'Map and challenges', charms: 'Charms', ghost: 'Follow my best run',
        routes: 'Side paths', records: 'Records on this device', memories: 'Memories',
        trials: ['Story','Boss rush','No damage','Night +'],
        guide: ['Explore seven regions. Side paths do not count towards the nine pearls.',
            'Start at the gate. Choose Next chapter to chain guardians.', 'Taking damage restarts the region.',
            'Blots take an extra hit. Guardians change their opening attack.'],
        names: ['Wing · double jump','Claw · last breath power','Bamboo · heal in six hits','Moon · stronger crescent','Leaf · gold echo','Cheese · full ink in four hits'],
        two: 'Choose up to two charms. Changes apply on your next start.',
        travel: 'Fast travel in Story. Regions stay in memory during this session.',
    },
};

export function Atlas({ lang, mode, trial, chooseTrial, charms, equip, journal, travel, open, ghost, toggleGhost, pearls }: {
    lang: 'fr' | 'en'; mode: Mode; trial: Trial; chooseTrial: (t: Trial) => void; charms: Charm[];
    equip: (c: Charm[]) => void; journal: Journal; travel: (i: number) => void; open: boolean;
    ghost: boolean; toggleGhost: () => void; pearls: NightProgress;
}) {
    const l = labels[lang];
    return <details className="night-guide night-atlas">
        <summary>{l.map} · {l.charms}</summary>
        <div className="night-grid">{trials.map((name,i) =>
            <button type="button" key={name} aria-pressed={name === trial} onClick={() => chooseTrial(name)}>{l.trials[i]}</button>)}</div>
        <p>{l.guide[trials.indexOf(trial)]}</p>
        <h2>{l.charms}</h2><p>{l.two}</p>
        <div className="night-grid">{CHARMS.map((name,i) => {
            const on = charms.includes(name);
            return <button type="button" key={name} aria-pressed={on}
                onClick={() => equip(on ? charms.filter(c => c !== name) : [...charms.slice(-1),name])}>{l.names[i]}</button>;
        })}</div>
        <label><input type="checkbox" checked={ghost} onChange={toggleGhost} /> {l.ghost}</label>
        <h2>{l.records}</h2>
        {trial === 'story' && <p>{l.travel}</p>}
        <div className="night-routes">{[0,4,1,5,2,6,3].map(i => {
            if (i === 3 && !open) return null;
            const best = journal[`${i}-${trial}-${mode}`];
            return <button type="button" key={i} onClick={() => travel(i)}>
                <span>{i >= 4 ? '↳ ' : '◆ '}{NAMES[lang][i]}</span>
                <small>{best ? `${best.wounds === 0 ? '✦ ' : ''}${best.seconds.toFixed(2)} s` : '—'}</small>
            </button>;
        })}</div>
        <h2>{l.memories}</h2>
        {(['tiger','sumi','dragon'] as const).map(boss => pearls[boss].map(i =>
            <p key={boss+i}>{WORDS[lang].echoes[boss][i]}</p>))}
    </details>;
}
