import { useSyncExternalStore } from 'react';
import { GameMenu, type Action, type Page } from '@/components/game-menu/GameMenu';
import type { SumiProgress } from '@/features/sumi/progress';
import type { Translations } from '@/lib/i18n/fr';
import { cycleSoundMode, getServerSoundMode, getSoundMode, subscribeSound } from '@/lib/sound';
import type { DragonHud } from './celestial-dragon';
import { DRAGON_GOAL, type Honour } from './useDragon';
import { WORDS } from './words';

export type MenuStage = 'title' | 'paused' | 'lost' | 'won';
type Props = {
    stage: MenuStage; lang: 'fr' | 'en'; words: Translations['notFound']; progress: SumiProgress;
    hud: DragonHud; seconds: (ms: number) => string; honour: Honour | null;
    play: () => void; resume: () => void; quit: () => void;
};

/** L'écran titre, la pause et les deux fins : le même menu, avec d'autres premiers choix. */
export function DragonMenu({ stage, lang, words, progress, hud, seconds, honour, play, resume, quit }: Props) {
    const w = WORDS[lang], d = words.dragon;
    const sound = useSyncExternalStore(subscribeSound, getSoundMode, getServerSoundMode) !== 'off';
    const best = progress.seals.dragon;
    const mains: Record<MenuStage, Action> = {
        title: { label: w.play, run: play },
        paused: { label: d.resume, run: resume },
        lost: { label: d.replay, run: play },
        won: { label: w.claim, run: quit },
    };
    const pages: Page[] = [
        { name: 'controls', label: w.controls, content: <Controls lang={lang} goal={d.goal(DRAGON_GOAL)} /> },
        { name: 'feats', label: w.feats, note: best === undefined ? '—' : seconds(best), content: <Feats lang={lang} progress={progress} seconds={seconds} /> },
    ];
    const more: Action[] = [{ label: w.sound, note: sound ? w.on : w.off, on: sound, run: cycleSoundMode }];
    if (stage === 'paused') more.push({ label: w.restart, run: play });
    // Après une victoire, la page passe d'abord : le premier choix ramène déjà chez Sumi.
    more.push(stage === 'won' ? { label: d.replay, run: play } : { label: w.home, run: quit });
    return <GameMenu key={stage} words={w.menu} main={mains[stage]} pages={pages} more={more}
        paused={stage === 'paused'} leave={stage === 'paused' ? resume : quit}>
        <Heading {...{ stage, lang, words, hud, seconds, honour, best }} />
    </GameMenu>;
}

function Heading({ stage, lang, words, hud, seconds, honour, best }: Pick<Props, 'stage' | 'lang' | 'words' | 'hud' | 'seconds' | 'honour'> & { best?: number }) {
    const w = WORDS[lang], d = words.dragon;
    const name = words.sumi.defis.dragon;
    const pearls = <>{d.pearls} <b>{hud.pearls}/{DRAGON_GOAL}</b></>;
    if (stage === 'title') return <>
        <p className="game-menu-kicker">{w.subtitle}</p>
        <h1>{name}</h1>
        <p className="game-menu-pitch">{d.goal(DRAGON_GOAL)}</p>
    </>;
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
