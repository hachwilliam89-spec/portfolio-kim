'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import SoundToggle from '@/components/ui/SoundToggle';
import BrushFill from '@/components/ui/BrushFill';
import { emitScene, DIVE_EVENT, type DiveDetail } from '@/lib/scene-events';
import type { DragonEvent, DragonGame, DragonHud } from './celestial-dragon';
import type { Phase } from '@/features/sumi/games/useTanukiGame';
import type { Translations } from '@/lib/i18n/fr';
import { useLanguage } from '@/lib/i18n';
import { finishDragonMusic, pauseDragonMusic, sfx } from '@/lib/sound';

/**
 * « Le Dragon céleste », cinquième défi de Sumi. Au choix du défi, le dragon gardien de la 404 plonge vers
 * l'écran (GuardianDragon), l'encre couvre tout, puis se retire depuis le point où le dragon renaît : le paysage
 * devient le terrain de jeu (celestial-dragon.ts). Sumi regarde depuis une crête et commente.
 */

export const DRAGON_GOAL = 12;
export const DRAGON_LIVES = 3;

export type Dragon = {
    phase: Phase;
    /** Temps de la partie gagnée (ms). */
    time: number;
    open: boolean;
    start: () => void;
    reset: () => void;
    /** Appelés par le jeu. */
    finish: (won: boolean, time: number) => void;
    close: () => void;
};

export function useDragon(onWin?: (time: number) => void): Dragon {
    const [phase, setPhase] = useState<Phase>('idle');
    const [time, setTime] = useState(0);
    const [open, setOpen] = useState(false);
    const result = useRef<{ won: boolean; time: number } | null>(null);
    const start = useCallback(() => {
        result.current = null;
        setPhase('play');
        setTime(0);
        setOpen(true);
    }, []);
    const reset = useCallback(() => {
        result.current = null;
        setPhase('idle');
        setOpen(false);
    }, []);
    // La victoire ne compte (sceau, grue de papier) qu'une fois le jeu refermé, de retour sous le torii.
    const finish = useCallback((won: boolean, ms: number) => {
        result.current = { won, time: ms };
        if (!won) {
            setTime(ms);
            setPhase('lost');
        }
    }, []);
    const close = useCallback(() => {
        setOpen(false);
        const done = result.current;
        result.current = null;
        if (!done?.won) return;
        setTime(done.time);
        setPhase('won');
        onWin?.(done.time);
    }, [onWin]);
    return { phase, time, open, start, reset, finish, close };
}

type Words = Translations['notFound'];
type Line = keyof Words['dragon']['sumi'];

/** Les mines de Sumi sur ses planches (6 colonnes de 340 × 360) : planche, colonne, rangée. */
const MOODS: Record<string, [string, number, number]> = {
    watch: ['tanuki-expressions', 0, 0],
    start: ['tanuki-malices', 5, 0],
    cheer: ['tanuki-malices', 5, 0],
    wow: ['tanuki-tour', 2, 1],
    fright: ['tanuki-tour', 2, 1],
    shock: ['tanuki-final', 2, 1],
    laugh: ['tanuki-final', 3, 0],
    smug: ['tanuki-final', 3, 1],
    calm: ['tanuki-expressions', 3, 0],
};
const MOOD_OF: Record<Line, keyof typeof MOODS> = {
    start: 'start', pearl: 'cheer', goldenPearl: 'wow', gold: 'wow', spiritEnd: 'fright', close: 'fright',
    crash: 'shock', tail: 'laugh', reform: 'calm', night: 'calm', dawn: 'calm', won: 'cheer', lost: 'smug',
};
const LINE_OF: Partial<Record<DragonEvent, Line>> = {
    pearl: 'pearl', 'golden-pearl': 'goldenPearl', gold: 'gold', 'spirit-end': 'spiritEnd', 'close-call': 'close',
    crash: 'crash', tail: 'tail', reform: 'reform', won: 'won', lost: 'lost',
};

/** L'encre qui couvre l'écran, puis se retire : des taches qui s'étalent depuis un point, au bord déchiré. */
function inkSplash(canvas: HTMLCanvasElement, from: { x: number; y: number }, mode: 'cover' | 'reveal', duration: number, color: string) {
    const p = canvas.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    const W = window.innerWidth, H = window.innerHeight;
    const far = Math.hypot(Math.max(from.x, W - from.x), Math.max(from.y, H - from.y)) * 1.15;
    const blots = Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
        return { angle, reach: 0.25 + Math.random() * 0.5, size: 0.3 + Math.random() * 0.35, delay: Math.random() * 0.35 };
    });
    const drops = Array.from({ length: 50 }, () => ({ angle: Math.random() * Math.PI * 2, reach: 0.2 + Math.random() * 0.9, r: 2 + Math.random() * 9, delay: Math.random() * 0.5 }));
    const wobble = Array.from({ length: 48 }, () => 0.86 + Math.random() * 0.22);
    const ragged = (x: number, y: number, r: number) => {
        p.beginPath();
        for (let k = 0; k <= wobble.length; k++) {
            const t = (k / wobble.length) * Math.PI * 2;
            const rr = r * wobble[k % wobble.length];
            if (k === 0) p.moveTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr);
            else p.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr);
        }
        p.closePath();
    };
    return new Promise<void>(resolve => {
        const begin = performance.now();
        const step = (now: number) => {
            const t = Math.min(1, (now - begin) / duration);
            p.setTransform(dpr, 0, 0, dpr, 0, 0);
            p.clearRect(0, 0, W, H);
            p.fillStyle = color;
            if (mode === 'cover') {
                const grow = (k: number) => Math.min(1, Math.max(0, k)) ** 1.6;
                ragged(from.x, from.y, far * grow(t * 1.15));
                p.fill();
                for (const b of blots) {
                    const k = grow((t - b.delay) / (1 - b.delay));
                    if (k <= 0) continue;
                    ragged(from.x + Math.cos(b.angle) * far * b.reach * k, from.y + Math.sin(b.angle) * far * b.reach * k, far * b.size * k);
                    p.fill();
                }
                for (const d of drops) {
                    const k = Math.min(1, Math.max(0, (t - d.delay) / 0.3));
                    if (k <= 0) continue;
                    p.beginPath();
                    p.arc(from.x + Math.cos(d.angle) * far * d.reach * k, from.y + Math.sin(d.angle) * far * d.reach * k, d.r * (0.5 + k), 0, Math.PI * 2);
                    p.fill();
                }
            } else {
                // L'encre se retire : un trou au bord déchiré s'ouvre depuis le dragon, et l'encre pâlit.
                p.fillRect(0, 0, W, H);
                p.globalCompositeOperation = 'destination-out';
                ragged(from.x, from.y, far * (t ** 1.3) * 1.05);
                p.fill();
                for (const b of blots) {
                    const k = Math.min(1, Math.max(0, (t - b.delay * 0.6) / 0.8)) ** 1.4;
                    if (k <= 0) continue;
                    ragged(from.x + Math.cos(b.angle) * far * b.reach * k, from.y + Math.sin(b.angle) * far * b.reach * k, far * b.size * k);
                    p.fill();
                }
                p.globalCompositeOperation = 'source-over';
            }
            if (t < 1 && canvas.isConnected) requestAnimationFrame(step);
            else resolve();
        };
        requestAnimationFrame(step);
    });
}

export default function CelestialDragon({ game, words, onQuit }: { game: Dragon; words: Words; onQuit: () => void }) {
    const d = words.dragon;
    const { lang } = useLanguage();
    const dialog = useRef<HTMLDialogElement>(null);
    const leaving = useRef(false);
    const [paused, setPaused] = useState(false);
    const ground = useRef<HTMLCanvasElement>(null);
    const flesh = useRef<HTMLCanvasElement>(null);
    const air = useRef<HTMLCanvasElement>(null);
    const veil = useRef<HTMLCanvasElement>(null);
    const engine = useRef<DragonGame | null>(null);
    const [hud, setHud] = useState<DragonHud>({ pearls: 0, lives: DRAGON_LIVES, spirit: 0, time: 0, night: 0 });
    const [stage, setStage] = useState<'intro' | 'reveal' | 'play' | 'over' | 'outro'>('intro');
    const [ended, setEnded] = useState<'won' | 'lost' | null>(null);
    const [say, setSay] = useState<{ text: string; mood: keyof typeof MOODS; at: number }>({ text: '', mood: 'watch', at: 0 });
    const hudRef = useRef(hud);
    const nightSaid = useRef(false);
    const lastSay = useRef(0);
    const wordsRef = useRef(words);
    const gameRef = useRef(game);
    useEffect(() => {
        wordsRef.current = words;
        gameRef.current = game;
    });

    const speak = useCallback((line: Line, force = false) => {
        const now = performance.now();
        if (!force && now - lastSay.current < 1600) return;
        lastSay.current = now;
        const lines = wordsRef.current.dragon.sumi[line];
        setSay({ text: lines[Math.floor(Math.random() * lines.length)], mood: MOOD_OF[line], at: now });
    }, []);

    const inkColor = () => getComputedStyle(document.documentElement).getPropertyValue('--color-ink').trim() === '#f0ede8' ? '#0b0a09' : '#14110e';

    // Ouverture : plongeon du gardien, l'encre couvre, la partie se prépare dessous, l'encre se retire.
    useEffect(() => {
        if (!game.open) return;
        leaving.current = false;
        const modal = dialog.current!;
        modal.showModal();
        const layers = { ground: ground.current!, flesh: flesh.current!, air: air.current! };
        const cover = veil.current!;
        let alive = true;
        const dark = document.documentElement.classList.contains('dark');
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const detail: DiveDetail = {};
        emitScene(DIVE_EVENT, detail);
        const origin = detail.origin ?? { x: window.innerWidth / 2, y: window.innerHeight * 0.4 };
        const color = inkColor();
        const run = async () => {
            const loadingEngine = import('./celestial-dragon').catch(() => null);
            setPaused(false);
            setStage('intro');
            setEnded(null);
            if (!still) await new Promise(resolve => window.setTimeout(resolve, detail.origin ? 560 : 120));
            if (!alive || leaving.current) return;
            await inkSplash(cover, origin, 'cover', still ? 1 : 760, color);
            if (!alive || leaving.current) return;
            const engineModule = await loadingEngine;
            if (!alive || leaving.current) return;
            if (!engineModule) {
                gameRef.current.reset();
                return;
            }
            const created = engine.current ?? engineModule.celestialDragon(layers, {
                dark, goal: DRAGON_GOAL, lives: DRAGON_LIVES,
                onHud: next => {
                    const before = hudRef.current;
                    hudRef.current = next;
                    setHud(next);
                    if (!nightSaid.current && Math.abs(next.night - before.night) < 0.2 && ((dark && next.night < 0.5) || (!dark && next.night > 0.5))) {
                        nightSaid.current = true;
                        speak(dark ? 'dawn' : 'night');
                    }
                },
                onEvent: event => {
                    // Une note de koto qui monte à chaque perle, accord clair pour la perle dorée, souffle grave au choc.
                    if (event === 'pearl') sfx('pearl', hudRef.current.pearls / DRAGON_GOAL);
                    else if (event === 'gold') sfx('golden');
                    else if (event === 'golden-pearl') sfx('bell');
                    else if (event === 'crash' || event === 'tail') sfx('hit');
                    else if (event === 'lost') sfx('lose');
                    else if (event === 'won') finishDragonMusic();
                    const line = LINE_OF[event];
                    if (line) speak(line, event === 'won' || event === 'lost' || event === 'crash' || event === 'tail' || event === 'gold');
                    if (event === 'won' || event === 'lost') {
                        setEnded(event);
                        setStage('over');
                        gameRef.current.finish(event === 'won', hudRef.current.time);
                    }
                },
            });
            engine.current = created;
            nightSaid.current = false;
            created.pause(true);
            await created.start();
            if (!alive || leaving.current) return;
            setStage('reveal');
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            if (!alive || leaving.current) return;
            await inkSplash(cover, created.spawnPoint(), 'reveal', still ? 1 : 900, color);
            if (!alive || leaving.current) return;
            const p = cover.getContext('2d');
            p?.clearRect(0, 0, cover.width, cover.height);
            setStage('play');
            speak('start', true);
            setPaused(document.hidden);
            created.pause(document.hidden);
            pauseDragonMusic(document.hidden);
            air.current?.focus({ preventScroll: true });
        };
        run();
        return () => {
            alive = false;
            modal.close();
            engine.current?.destroy();
            engine.current = null;
        };
    }, [game.open, speak]);

    // Fin : on laisse savourer, puis l'encre referme le jeu (victoire), ou l'on propose de rejouer.
    const leave = useCallback(async (then: () => void) => {
        if (leaving.current) return;
        leaving.current = true;
        const cover = veil.current;
        setStage('outro');
        engine.current?.pause(true);
        if (cover && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            await inkSplash(cover, engine.current?.spawnPoint() ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 }, 'cover', 650, inkColor());
        }
        engine.current?.destroy();
        engine.current = null;
        then();
    }, []);
    useEffect(() => {
        if (!game.open || ended !== 'won') return;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const timer = window.setTimeout(() => leave(() => gameRef.current.close()), still ? 1500 : 3600);
        return () => window.clearTimeout(timer);
    }, [ended, game.open, leave]);

    const freeze = useCallback((on: boolean) => {
        if (stage !== 'play' || leaving.current) return;
        engine.current?.pause(on);
        pauseDragonMusic(on);
        setPaused(on);
        if (!on) air.current?.focus({ preventScroll: true });
    }, [stage]);

    useEffect(() => {
        if (!game.open || stage !== 'play') return;
        const key = (event: KeyboardEvent) => {
            if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
            if (event.code === 'Space' && event.target instanceof HTMLButtonElement) return;
            if (event.code !== 'Space' && event.key.toLowerCase() !== 'p') return;
            event.preventDefault();
            freeze(!paused);
        };
        const blur = () => freeze(true);
        const visibility = () => { if (document.hidden) blur(); };
        window.addEventListener('keydown', key);
        window.addEventListener('blur', blur);
        document.addEventListener('visibilitychange', visibility);
        return () => {
            window.removeEventListener('keydown', key);
            window.removeEventListener('blur', blur);
            document.removeEventListener('visibilitychange', visibility);
        };
    }, [game.open, stage, freeze, paused]);

    const quit = () => {
        if (stage === 'intro' || stage === 'reveal') {
            leaving.current = true;
            onQuit();
            return;
        }
        leave(ended === 'won' ? gameRef.current.close : onQuit);
    };

    const replay = () => {
        if (leaving.current) return;
        setEnded(null);
        setStage('play');
        gameRef.current.start();
        hudRef.current = { ...hudRef.current, pearls: 0, lives: DRAGON_LIVES, time: 0 };
        nightSaid.current = false;
        void engine.current?.start();
        air.current?.focus({ preventScroll: true });
        speak('start', true);
    };

    if (!game.open) return null;
    const [sheet, col, row] = MOODS[say.mood];
    const rows = sheet === 'tanuki-tour' || sheet === 'tanuki-final' ? 2 : 1;
    const nightUi = hud.night > 0.64;
    const time = (hud.time / 1000).toFixed(1);
    const clock = lang === 'fr' ? time.replace('.', ',') : time;
    return createPortal(
        <dialog ref={dialog} onCancel={event => { event.preventDefault(); quit(); }} className="dragon-game" data-stage={stage} data-night={nightUi || undefined} aria-label={words.sumi.defis.dragon}>
            <canvas ref={ground} className="dragon-layer" aria-hidden="true" />
            <canvas ref={flesh} className="dragon-layer" aria-hidden="true" />
            <canvas ref={air} className="dragon-layer dragon-air" tabIndex={-1} aria-label={d.controls} />
            <div className="dragon-hud">
                <div className="dragon-title">
                    <span className="sumi-seal sumi-seal-small dragon-seal" aria-hidden="true">龍</span>
                    <span><strong className="font-display">{words.sumi.defis.dragon}</strong><small>{d.arcade}</small></span>
                </div>
                <div className="dragon-pearls" aria-label={`${d.pearls} ${hud.pearls}/${DRAGON_GOAL}`}>
                    {Array.from({ length: DRAGON_GOAL }, (_, i) => <span key={i} data-on={i < hud.pearls || undefined} />)}
                </div>
                <div className="dragon-lives" aria-label={`${d.lives} ${hud.lives}/${DRAGON_LIVES}`}>
                    {Array.from({ length: DRAGON_LIVES }, (_, i) => <span key={i} data-on={i < hud.lives || undefined} aria-hidden="true">息</span>)}
                </div>
                {hud.spirit > 0 && <div className="dragon-spirit" aria-label={d.spirit}><span style={{ transform: `scaleX(${hud.spirit})` }} /></div>}
                <span className="dragon-time" aria-hidden="true">{clock} s</span>
                <div className="dragon-tools">
                    <SoundToggle />
                    {stage === 'play' && <button type="button" className="dragon-quit" onClick={() => freeze(!paused)}
                        aria-label={paused ? d.resume : d.pause} title={paused ? d.resume : d.pause}>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                            <path d={paused ? 'M6 3L21 12L6 21Z' : 'M5 4H10V20H5ZM14 4H19V20H14Z'} />
                        </svg>
                    </button>}
                    <button type="button" className="dragon-quit" aria-label={d.quit} title={d.quit} onClick={quit}>✕</button>
                </div>
            </div>
            {stage === 'play' && !paused && hud.time < 4000 && hud.pearls === 0 && (
                <p className="dragon-help">{d.goal(DRAGON_GOAL)}
                    <small className="dragon-pointer">{d.steer}</small>
                    <small className="dragon-touch">{d.glide}</small>
                </p>
            )}
            {paused && stage === 'play' && (
                <div className="dragon-end dragon-break">
                    <h2 className="font-display text-2xl font-bold">{d.pause}</h2>
                    <p>{d.goal(DRAGON_GOAL)}<br /><small>{d.controls}</small></p>
                    <button type="button" className="ink-game-button brush-action" onClick={() => freeze(false)}><BrushFill />{d.resume}</button>
                </div>
            )}
            {/* Sumi, sur sa crête, regarde la partie. */}
            <div className="dragon-sumi" hidden={paused} aria-hidden="true">
                {say.text && <p key={say.at} className="dragon-bubble">{say.text}</p>}
                <svg className="dragon-sumi-face" viewBox={`${340 * col} ${360 * row} 340 360`} overflow="hidden">
                    <image href={`/yokai/${sheet}.webp`} width="2040" height={360 * rows} />
                </svg>
                <svg className="dragon-ridge" viewBox="0 0 300 90" preserveAspectRatio="none">
                    <path d="M0 90L0 62Q30 50 55 40Q80 22 110 30Q140 8 165 18Q190 30 215 22Q250 12 300 46L300 90Z" />
                    <path className="dragon-ridge-line" d="M8 60Q34 48 56 40Q82 24 110 31Q140 10 165 19Q192 32 216 23Q252 14 294 46" />
                </svg>
            </div>
            {stage === 'over' && ended && (
                <div className="dragon-end" data-ended={ended}>
                    {ended === 'won' ? (
                        <p><span className="ink-game-seal" aria-hidden="true">龍</span>{d.won}<br /><small>{clock} s</small></p>
                    ) : (
                        <>
                            <p><strong className="font-display text-xl">{hud.pearls} / {DRAGON_GOAL} · {d.pearls}</strong><br />{d.lost}</p>
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <button type="button" className="ink-game-button brush-action" onClick={replay}><BrushFill />{d.replay}</button>
                                <button type="button" className="sumi-legend-link" onClick={() => leave(onQuit)}>{words.sumi.choose}</button>
                            </div>
                        </>
                    )}
                </div>
            )}
            <canvas ref={veil} className="dragon-veil" aria-hidden="true" />
        </dialog>,
        document.body,
    );
}
