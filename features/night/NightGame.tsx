'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react';
import { cycleSoundMode, setMusicScene, getServerSoundMode, getSoundMode, sfx, subscribeSound, type Sfx } from '@/lib/sound';
import type { Hud, NightEngine } from './game/engine';
import { Atlas } from './Atlas';
import { NAMES, ROUTES, parseJournal, type Journal, type Trial } from './game/journey';
import type { Charm } from './game/arts';
import { CHAPTERS, LEVELS } from './game/level';
import { MODES, type Mode } from './game/mode';
import type { GameEvent } from './game/simulation';
import { ALL_PEARLS, pearlCount, secretOpen } from './progress';
import { saveMode, savePearl, useNightMode, useNightProgress } from './storage';
import { WORDS } from './words';
import './night.css';

type Stage = 'loading' | 'failed' | 'intro' | 'play' | 'paused' | 'won';

const SOUND_OF: Partial<Record<GameEvent['type'], Sfx>> = {
    bloom: 'golden', paint: 'wings', seal: 'gong', flutter: 'wings', ready: 'bell', gold: 'wings', jump: 'leaves', land: 'wood', roll: 'wings', strike: 'miss', hit: 'found', splash: 'hit', alert: 'step',
    pearl: 'pearl', hurt: 'turn', fall: 'turn', faint: 'lose', rest: 'bell', open: 'gong', won: 'victory', board: 'crane',
    pick: 'leaves', eat: 'wood', healed: 'golden',
    wake: 'gong', growl: 'step', pound: 'wood', roar: 'gong', claw: 'found', rage: 'gong', beaten: 'hit',
    clink: 'clink', poof: 'wings', throw: 'miss', pluck: 'leaves', drip: 'step', sink: 'wings', spring: 'hit',
};
const HELD: Record<string, 'left' | 'right' | 'up' | 'down' | 'jump' | 'strike'> = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'jump', KeyX: 'strike', KeyJ: 'strike',
};
const TAPPED: Record<string, 'jump' | 'roll' | 'strike' | 'eat' | 'paint'> = {
    Space: 'jump', KeyC: 'roll', ShiftLeft: 'roll', ShiftRight: 'roll', KeyX: 'strike', KeyJ: 'strike', KeyK: 'roll', KeyE: 'eat', KeyF: 'paint',
};

/** Le jeu en plein écran : textes, compteurs et commandes. Le jeu lui-même vit dans game/engine.ts. */
export default function NightGame({ lang, root = '', home }: { lang: 'fr' | 'en'; root?: string; home?: string }) {
    const words = WORDS[lang];
    const canvas = useRef<HTMLCanvasElement>(null);
    const engine = useRef<NightEngine | null>(null);
    const [stage, setStage] = useState<Stage>('loading');
    const [hud, setHud] = useState<Hud>({ portal: null, ready: true, ink: 0, wounds: 0, charge: 0, lives: 3, most: 3, snacks: 0, pearls: 0, blots: 3, time: 0, faints: 0, foe: null });
    const mode = useNightMode();
    const [chapter, setChapter] = useState(0);
    const level = ROUTES[chapter];
    const [trial, setTrial] = useState<Trial>('story');
    const [charms, equip] = useState<Charm[]>(['wing','moon']);
    const [ghost, setGhost] = useState(false);
    const [journal, setJournal] = useState<Journal>({});
    const run = useRef({ chapter: 0, trial: 'story' as Trial, mode, ranked: true });
    const inBattle = hud.foe !== null;
    useEffect(() => { setMusicScene(inBattle ? 'duel' : 'forest'); }, [inBattle]);
    useEffect(() => () => setMusicScene('garden'), []);
    const tale = words.foe[level.boss];
    // Les annonces du moteur lisent le chapitre en cours sans relancer le jeu.
    const current = useRef({ level, tale });
    useEffect(() => { current.current = { level, tale }; }, [level, tale]);
    const [notice, setNotice] = useState('');
    const [rush, setRush] = useState(0);
    const sound = useSyncExternalStore(subscribeSound, getSoundMode, getServerSoundMode);
    const pearls = useNightProgress();
    // Le chapitre suivant existe toujours, mais le dernier demande les neuf perles.
    const following = chapter + 1 < LEVELS.length && (!CHAPTERS[chapter + 1].secret || secretOpen(pearls)) ? chapter + 1 : null;
    const gate = useRef<HTMLButtonElement>(null);
    const main = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        let alive = true;
        const read = () => {
            try { return parseJournal(localStorage.getItem('night-records')); } catch { return {}; }
        };
        const book = read();
        let noticeTimer = 0;
        const say = (text: string) => {
            window.clearTimeout(noticeTimer);
            setNotice(text);
            noticeTimer = window.setTimeout(() => setNotice(''), 3200);
        };
        import('./game/engine').then(({ nightEngine }) => nightEngine(canvas.current!, {
            root, still: window.matchMedia('(prefers-reduced-motion: reduce)').matches, lines: words,
            onToggle: () => {
                engine.current?.pause(true);
                if (engine.current) Object.assign(engine.current.held, { x: 0, y: 0, jump: false, strike: false });
                setStage('paused');
            },
            onHud: next => { if (alive) setHud(next); },
            onEvent: event => {
                const name = SOUND_OF[event.type];
                if (name) sfx(name, 'index' in event ? event.index / 3 : 0);
                if ((event.type === 'fall' || event.type === 'hurt') && run.current.trial === 'flawless') say(words.retry);
                if (event.type === 'bloom') say(words.bloom);
                if (event.type === 'open') say(words.open);
                if (event.type === 'pearl') {
                    const { boss } = current.current.level;
                    if (run.current.chapter < 3) savePearl(boss, event.index);
                    say(words.echoes[boss][event.index]);
                }
                if (event.type === 'wake') say(current.current.tale.wake);
                if (event.type === 'rage') say(current.current.tale.rage);
                if (event.type === 'beaten') say(current.current.tale.beaten);
                // L'endroit du réveil dit qui a ramené Pip.
                if (event.type === 'faint') {
                    const { batman, boss } = current.current.level;
                    say(event.x > batman.x ? `${current.current.tale.faint} ${words.kept}` : event.x === batman.x ? (boss === 'batman' ? words.faintTiger : words.faint) : words.faintStart);
                }
                if (event.type === 'won') {
                    const { chapter, trial, mode, ranked } = run.current;
                    const key = `${chapter}-${trial}-${mode}`;
                    const result = engine.current?.result();
                    if (ranked && result && (!book[key] || result.seconds < book[key].seconds)) {
                        book[key] = result;
                        setJournal({ ...book });
                        try { localStorage.setItem('night-records', JSON.stringify(book)); } catch { /* Partie conservée en mémoire. */ }
                    }
                    setStage('won');
                }
            },
        })).then(created => {
            if (!alive) return created.destroy();
            engine.current = created;
            setJournal({ ...book });
            setStage('intro');
        }).catch(() => { if (alive) setStage('failed'); });
        return () => {
            alive = false;
            window.clearTimeout(noticeTimer);
            engine.current?.destroy();
            engine.current = null;
        };
    }, [root, words]);

    // Le moteur arrive après le premier rendu : `stage` relance l'effet quand il est prêt.
    useEffect(() => { if (mode !== run.current.mode) run.current.ranked = false; engine.current?.setMode(mode); }, [mode, stage]);

    const release = () => { if (engine.current) Object.assign(engine.current.held, { x: 0, y: 0, jump: false, strike: false }); };
    const go = useCallback((next: Stage) => {
        engine.current?.pause(next !== 'play');
        if (next !== 'play') release();
        setStage(next);
    }, []);
    // Le bouton principal prend le focus à l'ouverture d'un panneau : Entrée suffit pour jouer.
    useEffect(() => {
        if (stage === 'won') engine.current?.pause(true);
        if (stage !== 'play') main.current?.focus({ preventScroll: true });
    }, [stage]);

    useEffect(() => {
        if (stage !== 'paused' && stage !== 'intro' && stage !== 'won') return;
        let released = false;
        const id = window.setInterval(() => {
            if (document.hidden) return;
            try {
                const pad = Array.from(navigator.getGamepads?.() ?? []).find(p => p?.mapping === 'standard');
                if (!pad) return;
                if (!pad.buttons[9]?.pressed) released = true;
                else if (released) main.current?.click();
            } catch { window.clearInterval(id); }
        }, 90);
        return () => window.clearInterval(id);
    }, [stage]);

    useEffect(() => {
        if (stage !== 'play' && stage !== 'paused') return;
        const down = new Set<string>();
        const sync = () => {
            const held = engine.current?.held;
            if (!held) return;
            const on = (name: string) => [...down].some(code => HELD[code] === name);
            held.x = (on('right') ? 1 : 0) - (on('left') ? 1 : 0);
            held.y = (on('down') ? 1 : 0) - (on('up') ? 1 : 0);
            held.jump = on('jump');
            held.strike = on('strike');
        };
        const press = (event: KeyboardEvent) => {
            if (event.ctrlKey || event.altKey || event.metaKey) return;
            if (stage === 'play' && event.code === 'Enter' && gate.current && !event.repeat) {
                event.preventDefault();
                gate.current.click();
                return;
            }
            if (event.code === 'Escape' || event.key.toLowerCase() === 'p') {
                if (!event.repeat) go(stage === 'play' ? 'paused' : 'play');
                return;
            }
            if (stage !== 'play' || (!HELD[event.code] && !TAPPED[event.code])) return;
            event.preventDefault();
            if (event.repeat) return;
            down.add(event.code);
            sync();
            if (TAPPED[event.code]) engine.current?.press(TAPPED[event.code]);
        };
        const lift = (event: KeyboardEvent) => {
            if (down.delete(event.code)) sync();
        };
        const away = () => { if (stage === 'play') go('paused'); };
        const hidden = () => { if (document.hidden) away(); };
        window.addEventListener('keydown', press);
        window.addEventListener('keyup', lift);
        window.addEventListener('blur', away);
        document.addEventListener('visibilitychange', hidden);
        return () => {
            window.removeEventListener('keydown', press);
            window.removeEventListener('keyup', lift);
            window.removeEventListener('blur', away);
            document.removeEventListener('visibilitychange', hidden);
        };
    }, [stage, go]);

    const restart = (next = chapter, travel = false, chain = false) => {
        setRush(chain && trial === 'rush' ? rush + hud.time : 0);
        setNotice('');
        release();
        setChapter(next);
        run.current = { chapter: next, trial, mode, ranked: !travel };
        const best = journal[`${next}-${trial}-${mode}`];
        engine.current?.restart(next, trial, charms, ghost && best ? best.ghost : [], travel);
        go('play');
    };
    const time = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;


    const atlas = <Atlas lang={lang} mode={mode} trial={trial} chooseTrial={setTrial} charms={charms} equip={equip}
        journal={journal} open={secretOpen(pearls)} ghost={ghost} toggleGhost={() => setGhost(!ghost)} pearls={pearls}
        travel={i => restart(i, stage === 'paused' && trial === 'story' && i !== chapter)} />;
    return (
        <main className="night-game" data-stage={stage}>
            <canvas ref={canvas} className="night-canvas" aria-label={words.title} role="img" />
            {(stage === 'play' || stage === 'paused') && <div className="night-hud">
                <p aria-label={`${words.lives} ${hud.lives}/${hud.most}`}>{Array.from({ length: hud.most }, (_, i) => <i key={i} className="night-life" data-on={i < hud.lives || undefined} />)}</p>
                <p aria-label={`${words.snacks} ${hud.snacks}/3`}><i className="night-shoot" />{hud.snacks}</p>
                <p aria-label={`${words.pearls} ${hud.pearls}/3`}><i className="night-pearl" />{hud.pearls}/3</p>
                <p aria-label={`${words.blots} ${hud.blots}`}><i className="night-blot" />{hud.blots}</p>
                <div className="night-charge" role="meter" aria-label={words.gold} aria-valuemin={0} aria-valuemax={2} aria-valuenow={hud.charge}>
                    <i data-lit={hud.charge >= 1 || undefined} /><i data-lit={hud.charge === 2 || undefined} />
                    <span className="night-ink" aria-label={`${words.ink} ${hud.ink}/3`}>{'◆'.repeat(hud.ink)}{'◇'.repeat(3-hud.ink)}</span>
                    {hud.charge === 2 && <strong>{words.gold}</strong>}
                </div>
                <span />
                <time>{time(hud.time + rush)}</time>
                <button type="button" className="night-tool ink-sound-toggle" aria-pressed={sound !== 'off'} aria-label={words.sound} onClick={cycleSoundMode}>音</button>
                <button type="button" className="night-tool" aria-label={stage === 'play' ? words.pause : words.resume} onClick={() => go(stage === 'play' ? 'paused' : 'play')}>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d={stage === 'play' ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'} /></svg>
                </button>
            </div>}
            {(stage === 'play' || stage === 'paused') && hud.foe !== null && <div className="night-foe">
                <span id="night-foe-name">{words.boss[level.boss]}</span>
                {chapter === 3 && <span className="night-nine" aria-hidden="true">{'◆'.repeat(Math.ceil(hud.foe*9))}</span>}
                <div role="meter" aria-labelledby="night-foe-name" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hud.foe * 100)}>
                    <i style={{ transform: `scaleX(${hud.foe})` }} />
                </div>
            </div>}
            {stage === 'play' && hud.portal !== null && <button className="night-portal" type="button" ref={gate}
                onClick={() => { if (hud.portal !== null) restart(hud.portal,true); }}>
                ↵ {NAMES[lang][hud.portal]}
            </button>}
            <p className="night-notice" role="status">{stage === 'play' ? notice : ''}</p>
            {stage === 'play' && <TouchPad ready={hud.ready} engine={engine} words={words} hungry={hud.snacks > 0 && hud.lives < hud.most} />}
            {stage !== 'play' && <section className="night-panel">
                {stage === 'won' ? <>
                    <span className="night-seal" aria-hidden="true">{CHAPTERS[chapter]?.seal ?? '夢'}</span>
                    <h1>{tale.won}</h1>
                    <p>{chapter >= 4 ? words.side[chapter-4] : tale.text}</p>
                    {chapter === 2 && !secretOpen(pearls) && <p className="night-tip">{pearlCount(pearls) === 0 ? words.dark : words.normal}</p>}
                    {hud.wounds === 0 && <strong>✦ {words.perfect}</strong>}
                    <p className="night-score">{words.time} <b>{time(hud.time + rush)}</b> · {words.pearls} <b>{hud.pearls}/3</b> · {words.falls} <b>{hud.faints}</b></p>
                    <ChapterList words={words} chapter={chapter} choose={restart} pearls={pearls} />
                    {atlas}
                    {following !== null && <button ref={main} type="button" onClick={() => restart(following, false, true)}>{words.next}</button>}
                    <button ref={following !== null ? undefined : main} type="button" className={following !== null ? 'night-quiet' : undefined} onClick={() => restart()}>{words.restart}</button>
                </> : <>
                    <div className="night-kicker">{stage === 'paused' ? NAMES[lang][chapter] : words.subtitle}</div>
                    <h1>{stage === 'paused' ? words.pause : words.title}</h1>
                    {stage !== 'paused' && <p>{words.intro}</p>}
                    <p className="night-tip">{stage === 'paused' && hud.foe !== null ? words.hints[level.boss] : words.tip}</p>
                    <details key={stage} className="night-guide">
                        <summary>{words.controls}</summary>
                        <dl className="night-keys">{words.keys.map(([key, what]) => <div key={key}><dt>{key}</dt><dd>{what}</dd></div>)}</dl>
                        <p>{words.pad}</p>
                        <p className="night-thumbs">{words.touch}</p>
                    </details>
                    {stage === 'loading' && <p role="status">{words.loading}</p>}
                    {stage === 'failed' && <p role="alert">{words.failed}</p>}
                    {stage === 'intro' && <button ref={main} type="button" onClick={() => restart()}>{words.play}</button>}
                    {(stage === 'intro' || stage === 'paused') && atlas}
                    {(stage === 'intro' || stage === 'paused') && <ModeChoice words={words} mode={mode} />}
                    {stage === 'intro' && <ChapterList words={words} chapter={chapter} choose={restart} pearls={pearls} />}
                    {stage === 'paused' && <>
                        <button ref={main} type="button" onClick={() => go('play')}>{words.resume}</button>
                        <button type="button" className="night-quiet" onClick={() => restart()}>{words.restart}</button>
                    </>}
                </>}
                {home && <a href={home}>{words.quit}</a>}
            </section>}
        </main>
    );
}

/** Changer de mode en pause s'applique tout de suite, sans perdre la partie. */
function ModeChoice({ words, mode }: { words: (typeof WORDS)['fr' | 'en']; mode: Mode }) {
    return <fieldset className="night-modes">
        <legend>{words.mode}</legend>
        {MODES.map(name => <label key={name}>
            <input type="radio" name="night-mode" value={name} checked={name === mode} onChange={() => saveMode(name)} />{words.modes[name][0]}
        </label>)}
        <p role="status">{words.modes[mode][1]}</p>
    </fieldset>;
}

/** Les quatre gardiens. Le secret garde son visage caché tant qu'il manque des perles. */
function ChapterList({ words, chapter, choose, pearls }: { words: (typeof WORDS)['fr' | 'en']; chapter: number; choose: (chapter: number) => void; pearls: ReturnType<typeof useNightProgress> }) {
    const [asked, setAsked] = useState(false);
    const found = pearlCount(pearls);
    const open = found === ALL_PEARLS;
    return <>
        <h2>{words.choose}</h2>
        <ol className="night-bosses">{CHAPTERS.map(({ boss, seal, secret }, i) => {
            const closed = secret && !open && i !== chapter;
            return <li key={boss}><button type="button" data-closed={closed || undefined} aria-current={i === chapter || undefined} onClick={() => closed ? setAsked(true) : choose(i)}>
                <b aria-hidden="true">{closed ? '？' : seal}</b>{closed ? words.secret : words.boss[boss]}
                {boss !== 'batman' && <span className="night-ranks" aria-hidden="true">
                    {[0, 1, 2].map(rank => <i key={rank} data-lit={pearls[boss].includes(rank) || undefined} />)}
                </span>}
            </button></li>;
        })}</ol>
        <p className="night-found"><i className="night-pearl" aria-hidden="true" />{words.pearls} {found}/{ALL_PEARLS}</p>
        <p role="status">{open ? words.unlocked : asked ? words.hint : ''}</p>
    </>;
}

/** Manche flottant à gauche, les boutons à droite ; affichés seulement sur un écran tactile (night.css). */
function TouchPad({ engine, words, hungry, ready }: { ready: boolean; hungry: boolean; engine: { current: NightEngine | null }; words: (typeof WORDS)['fr' | 'en'] }) {
    const origin = useRef<{ id: number; x: number; y: number } | null>(null);
    const knob = useRef<HTMLSpanElement>(null);
    const move = (event: PointerEvent) => {
        const from = origin.current, held = engine.current?.held;
        if (!from || from.id !== event.pointerId || !held) return;
        const dx = event.clientX - from.x, dy = event.clientY - from.y;
        // Zone morte, puis pleine vitesse : un manche analogique rendrait les sauts imprévisibles.
        held.x = Math.abs(dx) < 12 ? 0 : Math.sign(dx);
        held.y = Math.abs(dy) < 30 ? 0 : Math.sign(dy);
        const reach = Math.min(1, 38 / (Math.hypot(dx, dy) || 1));
        if (knob.current) knob.current.style.transform = `translate(${dx * reach}px, ${dy * reach}px)`;
    };
    const end = (event: PointerEvent) => {
        if (origin.current?.id !== event.pointerId) return;
        origin.current = null;
        if (engine.current) Object.assign(engine.current.held, { x: 0, y: 0 });
        if (knob.current) knob.current.style.transform = '';
    };
    const button = (action: 'jump' | 'roll' | 'strike' | 'eat' | 'paint', sign: string) => (
        <button type="button" className={`night-${action}`} aria-label={words[action]}
            onPointerDown={event => {
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                if ((action === 'jump' || action === 'strike') && engine.current) engine.current.held[action] = true;
                engine.current?.press(action);
            }}
            onPointerUp={() => { if ((action === 'jump' || action === 'strike') && engine.current) engine.current.held[action] = false; }}
            onPointerCancel={() => { if ((action === 'jump' || action === 'strike') && engine.current) engine.current.held[action] = false; }}>
            <b aria-hidden="true">{sign}</b><small aria-hidden="true">{words[action]}</small>
        </button>
    );
    return (
        <div className="night-pad" onContextMenu={event => event.preventDefault()}>
            <div className="night-stick" role="application" aria-label={words.stick}
                onPointerDown={event => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    origin.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
                }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
                <span className="night-ring"><span ref={knob} /></span>
            </div>
            <div className="night-buttons" data-ready={ready}>{button('paint','墨')}{button('strike', '筆')}{button('roll', '転')}{button('jump', '跳')}{hungry && button('eat', '竹')}</div>
        </div>
    );
}
