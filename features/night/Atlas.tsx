import { useWardrobe } from '@/features/pip/Outfit';
import { CHARMS, type Charm } from './game/arts';
import { trials, NAMES, type Trial, type Journal } from './game/journey';
import type { Mode } from './game/mode';
import { WORDS } from './words';
import { PAGES, type NightProgress } from './progress';

const labels = {
    fr: {
        map: 'Carte et défis', charms: 'Talismans', ghost: 'Suivre mon meilleur parcours',
        records: 'Records sur cet appareil',
        trials: ['Aventure','Ruée des boss','Sans dégâts','Nuit +'],
        guide: ['Cherche trois perles dans la forêt, trois au village et trois sur les cimes. Les détours ajoutent des pages au carnet.',
            'Départ devant le torii. Enchaîne les gardiens avec Chapitre suivant.',
            'Au premier dégât, tu repars du début de la région.', 'Les taches résistent à un coup de plus. Les gardiens changent leur première attaque.'],
        names: ['Aile · double saut','Griffe · dernier souffle renforcé','Bambou · soin en six touches','Lune · croissant puissant','Feuille · double du trait d’or','Fromage · encre pleine en quatre touches'],
        two: 'Choisis jusqu’à deux talismans. Les réglages s’appliquent au prochain départ.',
        travel: 'Voyage rapide en aventure. Les régions quittées restent en mémoire pendant la session.',
    },
    en: {
        map: 'Map and challenges', charms: 'Charms', ghost: 'Follow my best run',
        records: 'Records on this device',
        trials: ['Story','Boss rush','No damage','Night +'],
        guide: ['Find three pearls in the forest, three in the village and three in the peaks. Side paths add pages to the notebook.',
            'Start at the gate. Choose Next chapter to chain guardians.', 'Taking damage restarts the region.',
            'Blots take an extra hit. Guardians change their opening attack.'],
        names: ['Wing · double jump','Claw · last breath power','Bamboo · heal in six hits','Moon · stronger crescent','Leaf · gold echo','Cheese · full ink in four hits'],
        two: 'Choose up to two charms. Changes apply on your next start.',
        travel: 'Fast travel in Story. Regions stay in memory during this session.',
    },
};

export function Atlas({ lang, mode, trial, chooseTrial, charms, equip, journal, travel, open, ghost, toggleGhost, pearls }: {
    lang: 'fr' | 'en'; mode: Mode; trial: Trial; chooseTrial: (t: Trial) => void; charms: Charm[];
    equip: (c: Charm[]) => void; journal: Journal; travel?: (i: number) => void; open: boolean;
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
            return <button type="button" key={i} disabled={!travel} onClick={() => travel?.(i)}>
                <span>{i >= 4 ? '↳ ' : '◆ '}{NAMES[lang][i]}</span>
                <small>{best ? `${best.wounds === 0 ? '✦ ' : ''}${best.seconds.toFixed(2)} s` : '—'}</small>
            </button>;
        })}</div>
        <Notebook lang={lang} pearls={pearls} open={open} />
    </details>;
}

function Notebook({ lang, pearls, open }: { lang: 'fr' | 'en'; pearls: NightProgress; open: boolean }) {
    const words = WORDS[lang];
    const { wins, earned } = useWardrobe();
    const pages = PAGES.flatMap((page, route) => {
        if (route === 3 && !open) return [];
        const found = pearls[page];
        const won = wins.includes(route);
        return won || found.length ? [{ page, route, found, won }] : [];
    });
    if (!pages.length) return null;
    return <>
        <h2>{words.notebook}</h2>
        {pages.map(({ page, route, found, won }) => {
            const scene = words.scenes[route];
            return <details key={page} className="night-notebook">
                <summary>{NAMES[lang][route]} · {found.length}/3</summary>
                {found.map(i => <p key={i}>✧ {scene.echoes[i]}</p>)}
                {won && <>
                    <h3>{scene.won}</h3>
                    <p className="night-story">{scene.text}</p>
                </>}
            </details>;
        })}
        {earned && open && <details className="night-notebook">
            <summary>{words.afterword}</summary>
            <p className="night-story">{words.lastPage}</p>
        </details>}
    </>;
}
