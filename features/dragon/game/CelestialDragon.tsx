'use client';

import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { SumiProgress } from '@/features/sumi/progress';
import { emitScene, DIVE_EVENT, type DiveDetail } from '@/lib/scene-events';
import { restScene } from '@/lib/scene-rest';
import type { Translations } from '@/lib/i18n/fr';
import { useLanguage } from '@/lib/i18n';
import { finishDragonMusic, pauseDragonMusic, restartDragonMusic, sfx } from '@/lib/sound';
import type { DragonEvent, DragonGame, DragonHud as Hud } from './celestial-dragon';
import { DragonHud } from './DragonHud';
import { DragonMenu, type MenuStage } from './DragonMenu';
import { inkSplash, veilInk } from './ink-splash';
import { LINE_OF, Spectator, useSpectator } from './Spectator';
import { DRAGON_GOAL, type Dragon, type Honour } from './useDragon';
import { FLIGHT_RULES } from './rules';
import type { SkyName } from './skies';
import { readFlights, recordFlight, recordScore, saveFlightChoice, useFlights } from './storage';
import { WORDS } from './words';

/**
 * « Le Dragon céleste », cinquième défi de Sumi. Au choix du défi, le dragon gardien de la 404 plonge vers
 * l'écran (GuardianDragon), l'encre couvre tout, puis se retire depuis le point où le dragon renaît : le paysage
 * devient l'écran titre, où il se promène, puis le terrain de jeu (celestial-dragon.ts).
 */
type Stage = MenuStage | 'intro' | 'reveal' | 'play' | 'count' | 'finale' | 'outro';
const MENUS: readonly Stage[] = ['title', 'paused', 'lost', 'won'];
const isMenu = (stage: Stage): stage is MenuStage => MENUS.includes(stage);
const COUNT = 3;
const COUNT_MS = 550;
/** Le temps de savourer la spirale avant le menu de victoire. */
const FINALE_MS = 3600;
const EMPTY_HUD: Hud = {
    arcade: false, score: 0, combo: 0, comboLeft: 0, grazes: 0, grazeLeft: 0,
    pearls: 0, lives: 0, spirit: 0, time: 0, night: 0, helpBelow: false,
};
const isStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms));

type Props = { game: Dragon; words: Translations['notFound']; progress: SumiProgress; onQuit: () => void };

export default function CelestialDragon({ game, words, progress, onQuit }: Props) {
    const d = words.dragon;
    const { lang } = useLanguage();
    const dialog = useRef<HTMLDialogElement>(null);
    const ground = useRef<HTMLCanvasElement>(null);
    const flesh = useRef<HTMLCanvasElement>(null);
    const air = useRef<HTMLCanvasElement>(null);
    const veil = useRef<HTMLCanvasElement>(null);
    const engine = useRef<DragonGame | null>(null);
    const leaving = useRef(false);
    const [stage, setStage] = useState<Stage>('intro');
    const [count, setCount] = useState(COUNT);
    const [hud, setHud] = useState<Hud>(EMPTY_HUD);
    const hudRef = useRef(hud);
    const nightSaid = useRef(false);
    const log = useFlights();
    /** Le ciel et la difficulté du vol en cours : le menu peut déjà préparer le suivant. */
    const [flown, setFlown] = useState(log);
    const [honour, setHonour] = useState<Honour | null>(null);
    const { remark, speak } = useSpectator(d.sumi);

    const onHud = useEffectEvent((next: Hud) => {
        const before = hudRef.current;
        hudRef.current = next;
        setHud(next);
        // La partie va du jour vers la nuit, ou de la nuit vers l'aube selon le thème du site.
        const crossed = (before.night - 0.5) * (next.night - 0.5) < 0;
        if (stage !== 'play' || nightSaid.current || !crossed) return;
        nightSaid.current = true;
        speak(next.night > 0.5 ? 'night' : 'dawn');
    });
    const onEvent = useEffectEvent((event: DragonEvent) => {
        // Une note de koto qui monte à chaque perle, accord clair pour la perle dorée, souffle grave au choc.
        const { arcade, score, pearls } = hudRef.current;
        if (arcade && (event === 'pearl' || event === 'close-call' || event === 'gold')) recordScore(score, flown);
        if (event === 'pearl') sfx('pearl', (arcade ? (pearls - 1) % DRAGON_GOAL + 1 : pearls) / DRAGON_GOAL);
        else if (event === 'gold') sfx('golden');
        else if (event === 'golden-pearl') sfx('bell');
        else if (event === 'omen') sfx('turn');
        else if (event === 'bolt') sfx('gong');
        else if (event === 'crash' || event === 'tail') sfx('hit');
        else if (event === 'lost') sfx('lose');
        const line = LINE_OF[event];
        if (line) speak(line, ['won', 'lost', 'crash', 'tail', 'gold'].includes(event));
        if (event === 'lost') {
            pauseDragonMusic(true);
            setStage('lost');
        }
        if (event === 'won') {
            finishDragonMusic();
            recordFlight(hudRef.current.time, flown);
            setHonour(game.win(hudRef.current.time));
            setStage('finale');
        }
    });

    // Dès que le pays couvre l'écran, la page dessous s'endort ; elle se réveille sous l'encre de sortie.
    const covered = game.open && stage !== 'intro' && stage !== 'outro';
    useEffect(() => {
        restScene(covered);
        return () => restScene(false);
    }, [covered]);

    const pause = useCallback(() => {
        engine.current?.pause(true);
        pauseDragonMusic(true);
        setStage('paused');
    }, []);
    const onPadPause = useEffectEvent(() => { if (stage === 'play') pause(); });
    const onBroken = useEffectEvent(onQuit);

    // Ouverture : plongeon du gardien, l'encre couvre, le pays se peint dessous, l'encre se retire.
    useEffect(() => {
        if (!game.open) return;
        leaving.current = false;
        const modal = dialog.current!;
        modal.showModal();
        const layers = { ground: ground.current!, flesh: flesh.current!, air: air.current! };
        const cover = veil.current!;
        let alive = true;
        const gone = () => !alive || leaving.current;
        const still = isStill();
        const detail: DiveDetail = {};
        emitScene(DIVE_EVENT, detail);
        const origin = detail.origin ?? { x: window.innerWidth / 2, y: window.innerHeight * 0.4 };
        const run = async () => {
            const loading = import('./celestial-dragon').catch(() => null);
            setStage('intro');
            pauseDragonMusic(true);
            if (!still) await wait(detail.origin ? 560 : 120);
            if (gone()) return;
            await inkSplash(cover, origin, 'cover', still ? 1 : 760, veilInk());
            const engineModule = await loading;
            if (gone()) return;
            if (!engineModule) return onBroken();
            const created = engineModule.celestialDragon(layers, {
                dark: document.documentElement.classList.contains('dark'),
                goal: DRAGON_GOAL, onHud, onEvent, onPause: onPadPause,
            });
            engine.current = created;
            await created.start(readFlights().sky);
            if (gone()) return;
            setStage('reveal');
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            if (gone()) return;
            await inkSplash(cover, created.spawnPoint(), 'reveal', still ? 1 : 900, veilInk());
            if (gone()) return;
            cover.getContext('2d')?.clearRect(0, 0, cover.width, cover.height);
            setStage('title');
            // Le dragon se promène derrière le titre, sauf en mouvement réduit.
            created.pause(still);
        };
        run();
        return () => {
            alive = false;
            modal.close();
            engine.current?.destroy();
            engine.current = null;
        };
    }, [game.open]);

    const play = (sky: SkyName = log.sky, arcade = false) => {
        if (leaving.current || !engine.current) return;
        nightSaid.current = false;
        setHonour(null);
        setStage('play');
        if (sky !== log.sky) saveFlightChoice({ sky });
        const choice = readFlights();
        setFlown(choice);
        engine.current.play(sky, choice.mode, arcade);
        restartDragonMusic();
        air.current?.focus({ preventScroll: true });
        speak('start', true);
    };
    const resume = () => {
        setCount(COUNT);
        setStage('count');
        engine.current?.ready();
        air.current?.focus({ preventScroll: true });
    };
    useEffect(() => {
        if (stage !== 'count') return;
        const timer = window.setTimeout(() => {
            if (count > 1) return setCount(count - 1);
            engine.current?.pause(false);
            pauseDragonMusic(false);
            setStage('play');
        }, COUNT_MS);
        return () => window.clearTimeout(timer);
    }, [stage, count]);
    useEffect(() => {
        if (stage !== 'finale') return;
        const timer = window.setTimeout(() => setStage('won'), isStill() ? 1500 : FINALE_MS);
        return () => window.clearTimeout(timer);
    }, [stage]);

    /** L'encre referme le jeu, puis rend la page si elle est gagnée. */
    const quit = async () => {
        if (leaving.current) return;
        leaving.current = true;
        const cover = veil.current;
        if (engine.current && cover) {
            setStage('outro');
            engine.current.pause(true);
            if (!isStill()) await inkSplash(cover, engine.current.spawnPoint(), 'cover', 650, veilInk());
        }
        if (!game.leave()) onQuit();
    };

    // Les menus gèrent eux-mêmes leurs touches (useMenuInput).
    const onKey = useEffectEvent((event: KeyboardEvent) => {
        if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
        const letter = event.key.toLowerCase();
        const escape = event.key === 'Escape';
        if (stage === 'paused' && letter === 'p') return resume();
        if (stage === 'finale' && escape) return setStage('won');
        if ((stage === 'intro' || stage === 'reveal') && escape) return void quit();
        if (stage !== 'play' && stage !== 'count') return;
        // Sur un bouton du bandeau, Espace garde son rôle habituel.
        const space = event.code === 'Space' && !(event.target instanceof HTMLButtonElement);
        if (!escape && letter !== 'p' && !space) return;
        event.preventDefault();
        pause();
    });
    const onAway = useEffectEvent(() => { if (stage === 'play' || stage === 'count') pause(); });
    useEffect(() => {
        if (!game.open) return;
        const key = (event: KeyboardEvent) => onKey(event);
        const blur = () => onAway();
        const visibility = () => { if (document.hidden) onAway(); };
        window.addEventListener('keydown', key);
        window.addEventListener('blur', blur);
        document.addEventListener('visibilitychange', visibility);
        return () => {
            window.removeEventListener('keydown', key);
            window.removeEventListener('blur', blur);
            document.removeEventListener('visibilitychange', visibility);
        };
    }, [game.open]);

    if (!game.open) return null;
    const seconds = (ms: number) => `${(ms / 1000).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
    const flying = stage === 'play' || stage === 'count' || stage === 'finale';
    return createPortal(
        <dialog ref={dialog} className="dragon-game" data-stage={stage} data-night={hud.night > 0.64 || undefined} aria-label={words.sumi.defis.dragon}
            // Échap passe par le menu ou la pause : le navigateur ne doit jamais refermer le jeu lui-même.
            onKeyDown={event => { if (event.key === 'Escape') event.preventDefault(); }}
            // Le geste « retour » d'Android arrive ici sans touche : il vaut Échap.
            onCancel={event => { event.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); }}>
            <canvas ref={ground} className="dragon-layer" aria-hidden="true" />
            <canvas ref={flesh} className="dragon-layer" aria-hidden="true" />
            <canvas ref={air} className="dragon-layer dragon-air" tabIndex={-1} aria-label={d.controls} />
            {flying && <DragonHud hud={hud} lang={lang} breaths={FLIGHT_RULES[flown.mode].lives} clock={seconds(hud.time)} title={words.sumi.defis.dragon} words={d} onPause={stage === 'play' ? pause : undefined} />}
            {stage === 'play' && hud.time < 4000 && hud.pearls === 0 && (
                <p className="dragon-help" data-below={hud.helpBelow || undefined}>{hud.arcade ? WORDS[lang].chase : flown.sky === 'moon' ? d.goal(DRAGON_GOAL) : WORDS[lang].sky[flown.sky][1]}
                    <small className="dragon-pointer">{d.steer}</small>
                    <small className="dragon-touch">{d.glide}</small>
                </p>
            )}
            {stage === 'count' && <p key={count} className="dragon-count" role="status" aria-label={WORDS[lang].ready(count)}>{count}</p>}
            {flying && <Spectator remark={remark} />}
            {stage === 'finale' && <div className="dragon-end">
                <p><span className="ink-game-seal" aria-hidden="true">龍</span>{d.won}<br /><small>{seconds(hud.time)}</small></p>
            </div>}
            {isMenu(stage) && <DragonMenu {...{ stage, lang, words, progress, log, flown, hud, seconds, honour, play, resume, quit }} />}
            <canvas ref={veil} className="dragon-veil" aria-hidden="true" />
        </dialog>,
        document.body,
    );
}
