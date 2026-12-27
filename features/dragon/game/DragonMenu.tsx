import { useSyncExternalStore } from 'react';
import { GameTitle } from '@/components/game-menu/MenuArt';
import { GameMenu, type Action, type Page } from '@/components/game-menu/GameMenu';
import { Choices } from '@/components/game-menu/Choices';
import type { SumiProgress } from '@/features/sumi/progress';
import type { Translations } from '@/lib/i18n/fr';
import { cycleSoundMode, getServerSoundMode, getSoundMode, subscribeSound } from '@/lib/sound';
import type { DragonHud } from './celestial-dragon';
import { DRAGON_GOAL, type Honour } from './useDragon';
import { bestIn, isOpen, MODES, type FlightLog } from './rules';
import { PEAKS, SHEET } from './peaks-atlas';
import { SKIES, SKY_NAMES, type SkyName } from './skies';
import { saveFlightChoice } from './storage';
import { WORDS } from './words';
import './menu.css';

export type MenuStage = 'title' | 'paused' | 'lost' | 'won';
type Props = {
    stage: MenuStage; lang: 'fr' | 'en'; words: Translations['notFound']; progress: SumiProgress;
    log: FlightLog; flown: FlightLog; hud: DragonHud; seconds: (ms: number) => string; honour: Honour | null;
    play: (sky?: SkyName, arcade?: boolean) => void; resume: () => void; quit: () => void;
};

/** L'écran titre, la pause et les deux fins : le même menu, avec d'autres premiers choix. */
export function DragonMenu({ stage, lang, words, progress, log, flown, hud, seconds, honour, play, resume, quit }: Props) {
    const w = WORDS[lang], d = words.dragon;
    const sound = useSyncExternalStore(subscribeSound, getSoundMode, getServerSoundMode) !== 'off';
    const best = progress.seals.dragon;
    const mains: Record<MenuStage, Action> = {
        title: { label: w.play, note: w.sky[log.sky][0], run: () => play() },
        paused: { label: d.resume, run: resume },
        lost: { label: d.replay, note: hud.arcade ? d.arcade : w.sky[log.sky][0], run: () => play(flown.sky, hud.arcade) },
        won: { label: w.claim, run: quit },
    };
    const sealed = best !== undefined;
    const next = SKY_NAMES[SKY_NAMES.indexOf(log.sky) + 1];
    const pages: Page[] = [
        { name: 'skies', label: w.skies, note: `${SKY_NAMES.filter(sky => isOpen(log, sky, sealed)).length}/${SKY_NAMES.length}`, content: <Skies {...{ lang, log, sealed, seconds, play }} /> },
        { name: 'mode', label: w.mode, note: w.modes[log.mode][0], content: <>
            <Choices world="dragon" legend={w.mode} name="dragon-mode" value={log.mode} onChange={mode => saveFlightChoice({ mode })}
                options={MODES.map(mode => [mode, w.modes[mode][0]] as const)} hint={w.modes[log.mode][1]} />
            {stage === 'paused' && <p className="game-menu-tip">{w.later}</p>}
        </> },
        { name: 'controls', label: w.controls, content: <Controls lang={lang} goal={d.goal(DRAGON_GOAL)} /> },
        { name: 'arcade', label: d.arcade, note: w.endless, content: <>
            <p className="game-menu-tip">{w.chase}</p>
            <p>{w.scoring}</p>
            <p>{w.continue}</p>
            <Skies {...{ lang, log, sealed, seconds, play }} arcade />
        </> },
        { name: 'feats', label: w.feats, note: best === undefined ? '—' : seconds(best), content: <Feats lang={lang} progress={progress} seconds={seconds} /> },
    ];
    const more: Action[] = [{ label: w.sound, note: sound ? w.on : w.off, on: sound, run: cycleSoundMode }];
    if (stage === 'paused') more.push({ label: w.restart, run: () => play(flown.sky, hud.arcade) });
    if (stage === 'won' && next) more.push({ label: w.next, note: w.sky[next][0], run: () => play(next) });
    // Après une victoire, la page passe d'abord : le premier choix ramène déjà chez Sumi.
    more.push(stage === 'won' ? { label: d.replay, run: () => play() } : { label: w.home, icon: 'home', run: quit });
    return <GameMenu world="dragon" captions={stage === 'title' ? { ...w.captions, main: d.goal(DRAGON_GOAL), arcade: w.chase } : undefined} key={stage} words={w.menu} main={mains[stage]} pages={pages} more={more}
        paused={stage === 'paused'} leave={stage === 'paused' ? resume : quit}>
        <Heading {...{ stage, lang, words, hud, seconds, honour, best, flown, log }} />
    </GameMenu>;
}

function Heading({ stage, lang, words, hud, seconds, honour, best, flown, log }: Pick<Props, 'stage' | 'lang' | 'words' | 'hud' | 'seconds' | 'honour' | 'flown' | 'log'> & { best?: number }) {
    const w = WORDS[lang], d = words.dragon;
    const name = words.sumi.defis.dragon;
    const pearls = <>{d.pearls} <b>{hud.pearls}/{DRAGON_GOAL}</b></>;
    if (stage === 'title') return <>
        <GameTitle name={name} subtitle={w.subtitle} seal="龍" />
    </>;
    if (hud.arcade && (stage === 'paused' || stage === 'lost')) {
        const { sky, mode } = flown;
        const high = log.scores?.[sky]?.[mode] ?? 0;
        const record = hud.score > (flown.scores?.[sky]?.[mode] ?? 0) && hud.score === high;
        return <>
            <p className="game-menu-kicker">{d.arcade} · {w.sky[sky][0]} · {w.modes[mode][0]}</p>
            <h1>{stage === 'paused' && d.pause + ' · '}{hud.score.toLocaleString(lang)} pts</h1>
            <p className="game-menu-tip">{record ? '✦ ' + w.record : w.high} · {high.toLocaleString(lang)} pts</p>
            <p className="game-menu-score">{d.pearls} <b>{hud.pearls}</b> · {w.time} <b>{seconds(hud.time)}</b></p>
        </>;
    }
    if (stage === 'paused') return <>
        <p className="game-menu-kicker">{name}</p>
        <h1>{d.pause}</h1>
        <p className="game-menu-score">{pearls} · {d.lives} <b>{hud.lives}</b> · {w.time} <b>{seconds(hud.time)}</b></p>
    </>;
    if (stage === 'lost') return <>
        <p className="game-menu-kicker">{name}</p>
        <h1>{w.lost}</h1>
        <p>{d.lost}</p>
        <p className="game-menu-score">{pearls} · {w.time} <b>{seconds(hud.time)}</b></p>
    </>;
    return <>
        <span className="game-menu-seal" aria-hidden="true">龍</span>
        <h1>{w.won}</h1>
        <p>{d.won}</p>
        {honour?.firstSeal && <strong className="game-menu-tip">✦ {w.firstSeal}</strong>}
        {honour?.record && <strong className="game-menu-tip">✦ {w.record}</strong>}
        <p className="game-menu-score">{w.time} <b>{seconds(hud.time)}</b>{best !== undefined && <> · {w.best} <b>{seconds(best)}</b></>}</p>
    </>;
}

/** Une montagne de la planche du jeu, ramenée à la taille de la carte. */
function Emblem({ sky }: { sky: SkyName }) {
    const [x, y, w, h] = PEAKS[SKIES[sky].emblem];
    const k = Math.min(1, 118 / h);
    return <i aria-hidden="true" style={{ width: w * k, height: h * k, backgroundPosition: `${-x * k}px ${-y * k}px`, backgroundSize: `${SHEET[0] * k}px ${SHEET[1] * k}px` }} />;
}

/** Trois tableaux : le ciel, son danger et le meilleur temps. Le choix lance le vol. */
function Skies({ lang, log, sealed, seconds, play, arcade = false }: Pick<Props, 'lang' | 'log' | 'seconds' | 'play'> & { sealed: boolean; arcade?: boolean }) {
    const w = WORDS[lang];
    return <>
        <p className="game-menu-tip">{arcade && w.modes[log.mode][0] + ' · '}{w.pick}</p>
        <ul className="dragon-skies">{SKY_NAMES.map((sky, i) => {
            const open = isOpen(log, sky, sealed), best = bestIn(log, sky);
            const score = log.scores?.[sky]?.[log.mode];
            return <li key={sky}>
                <button type="button" data-sky={sky} data-start={sky === log.sky || undefined} disabled={!open} onClick={() => play(sky, arcade)}>
                    <Emblem sky={sky} />
                    <strong>{w.sky[sky][0]}</strong>
                    <span>{open ? (arcade && sky === 'moon' ? w.endless : w.sky[sky][1]) : w.closed(w.sky[SKY_NAMES[i - 1]][0])}</span>
                    {arcade && open && <small>{w.high} · {score ? score.toLocaleString(lang) + ' pts' : '—'}</small>}
                    {!arcade && best !== undefined && <small>{w.best} {seconds(best)}</small>}
                </button>
            </li>;
        })}</ul>
    </>;
}

function Controls({ lang, goal }: { lang: 'fr' | 'en'; goal: string }) {
    const w = WORDS[lang];
    return <>
        <p className="game-menu-tip">{goal}</p>
        <dl className="game-menu-keys">{w.keys.map(([key, what]) => <div key={key}><dt>{key}</dt><dd>{what}</dd></div>)}</dl>
        <p className="game-menu-thumbs">{w.touch}</p>
        <p>{w.pad}</p>
        {w.tips.map(tip => <p key={tip}>{tip}</p>)}
    </>;
}

function Feats({ lang, progress, seconds }: Pick<Props, 'lang' | 'progress' | 'seconds'>) {
    const w = WORDS[lang];
    const best = progress.seals.dragon;
    const flights = progress.ledger.filter(entry => entry.defi === 'dragon');
    const day = (at: number) => new Date(at).toLocaleDateString(lang, { day: 'numeric', month: 'long' });
    return <>
        <p className="game-menu-score">{w.best} <b>{best === undefined ? '—' : seconds(best)}</b></p>
        <h2>{w.treasure}</h2>
        <p>{best === undefined ? w.locked : w.unlocked}</p>
        <h2>{w.flights}</h2>
        {flights.length === 0 ? <p>{w.none}</p> : <dl className="dragon-flights">
            {flights.map(({ at, score }) => <div key={at}><dt>{day(at)}</dt><dd>{seconds(score)}</dd></div>)}
        </dl>}
    </>;
}
