import { useState } from 'react';
import { trials, NAMES, type Trial, type Journal } from '../game/journey';
import { CHAPTERS } from '../game/level';
import type { Mode } from '../game/mode';
import { PAGES, pearlCount, ALL_PEARLS, secretOpen, type NightProgress } from '../progress';
import type { NightWords } from '../words';

const labels = {
    fr: {
        trial: 'Façon de jouer', regions: 'Régions', ghost: 'Suivre mon meilleur parcours',
        trials: ['Aventure', 'Ruée des boss', 'Sans dégâts', 'Nuit +'],
        guide: ['Trois perles se cachent dans la forêt, trois au village et trois sur les cimes. Les détours ajoutent des pages au carnet.',
            'Départ devant le torii. Enchaîne les gardiens avec Chapitre suivant.',
            'Au premier dégât, tu repars du début de la région.', 'Les taches résistent à un coup de plus. Les gardiens changent leur première attaque.'],
        travel: 'Les régions quittées restent en mémoire pendant la session.', best: 'Record', detour: 'Détour',
    },
    en: {
        trial: 'Way to play', regions: 'Regions', ghost: 'Follow my best run',
        trials: ['Story', 'Boss rush', 'No damage', 'Night +'],
        guide: ['Three pearls are hidden in the forest, three in the village and three in the peaks. Side paths add pages to the notebook.',
            'Start at the gate. Choose Next chapter to chain guardians.', 'Taking damage restarts the region.',
            'Blots take an extra hit. Guardians change their opening attack.'],
        travel: 'Regions you leave stay in memory during this session.', best: 'Best', detour: 'Side path',
    },
};
/** Chaque détour suit la région dont il part. */
const ORDER = [0, 4, 1, 5, 2, 6, 3];
export const trialName = (lang: 'fr' | 'en', trial: Trial) => labels[lang].trials[trials.indexOf(trial)];

export type MapProps = {
    lang: 'fr' | 'en'; words: NightWords; mode: Mode; trial: Trial; chooseTrial: (trial: Trial) => void; journal: Journal; pearls: NightProgress;
    chapter: number; travel?: (route: number) => void; ghost: boolean; toggleGhost: () => void;
};

/** Toutes les régions. Le secret garde son nom caché tant qu'il manque des perles. */
export function RegionMap({ lang, words, mode, trial, chooseTrial, journal, pearls, chapter, travel, ghost, toggleGhost }: MapProps) {
    const l = labels[lang];
    const [asked, setAsked] = useState(false);
    const open = secretOpen(pearls);
    return <>
        <h2>{l.trial}</h2>
        <div className="night-grid" role="group" aria-label={l.trial}>{trials.map((name, i) =>
            <button type="button" key={name} aria-pressed={name === trial} onClick={() => chooseTrial(name)}>{l.trials[i]}</button>)}</div>
        <p>{l.guide[trials.indexOf(trial)]}</p>
        <h2>{l.regions}</h2>
        <ol className="night-routes">{ORDER.map(route => {
            const closed = route === 3 && !open && route !== chapter;
            const best = journal[`${route}-${trial}-${mode}`];
            const detour = route >= 4;
            return <li key={route} data-detour={detour || undefined}>
                <button type="button" disabled={!travel} data-start={route === chapter || undefined} data-closed={closed || undefined} aria-current={route === chapter || undefined}
                    onClick={() => closed ? setAsked(true) : travel?.(route)}>
                    <b aria-hidden="true">{closed ? '？' : detour ? '夢' : CHAPTERS[route].seal}</b>
                    <span>
                        {closed ? words.secret : NAMES[lang][route]}
                        {!closed && <small>{detour ? l.detour : words.boss[CHAPTERS[route].boss]}{best && ` · ${l.best} ${best.wounds === 0 ? '✦ ' : ''}${best.seconds.toFixed(2)} s`}</small>}
                    </span>
                    {!closed && <span className="night-ranks" role="img" aria-label={`${words.pearls} ${pearls[PAGES[route]].length}/3`}>
                        {[0, 1, 2].map(rank => <i key={rank} data-lit={pearls[PAGES[route]].includes(rank) || undefined} />)}
                    </span>}
                </button>
            </li>;
        })}</ol>
        <p className="night-found" role="status">
            <i className="night-pearl" aria-hidden="true" />
            <span>{words.pearls} {pearlCount(pearls)}/{ALL_PEARLS}</span>
            {(open || asked) && <span>{open ? words.unlocked : words.hint}</span>}
        </p>
        <label className="night-check"><input type="checkbox" checked={ghost} onChange={toggleGhost} /> {l.ghost}</label>
        {trial === 'story' && <p>{l.travel}</p>}
    </>;
}
