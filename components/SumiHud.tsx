'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import BrushFill from './BrushFill';
import { MISSES, WINS, type Bonneteau } from './useBonneteau';
import { GRIMACE_MISSES, GRIMACE_ROUNDS, type Grimaces } from './useGrimaces';
import { PAS_CATCHES, type Pas } from './usePas';
import { DEFIS, SEAL_KANJI, type Defi, type SumiProgress } from '@/lib/sumi';
import type { Translations } from '@/lib/i18n/fr';

/**
 * Sous le texte de la 404 : le rouleau d'accueil de Sumi (« Choisis ton défi »), le tableau du bonneteau,
 * et la grue de papier qui rapporte la page au visiteur quand il gagne.
 */
type NotFoundWords = Translations['notFound'];

/** Petit sceau d'un défi : vermillon une fois gagné, à l'encre sinon. */
function DefiSeal({ defi, won }: { defi: Defi; won: boolean }) {
    return <span className="sumi-seal sumi-seal-small" data-won={won || undefined} aria-hidden="true">{SEAL_KANJI[defi]}</span>;
}

export function SumiMenu({ words, trick, progress, onPick, onLegend, back }: {
    words: NotFoundWords; trick: string; progress: SumiProgress; onPick: (defi: Defi) => void; onLegend: () => void; back: ReactNode;
}) {
    const { sumi } = words;
    return (
        <div className="mt-1">
            <p className="text-ink/60 text-sm italic">{trick} <span className="max-sm:hidden">{sumi.intro}</span></p>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[.18em] text-ink/55 md:mt-4">{sumi.choose}</p>
            <div className="mt-2 flex flex-wrap gap-2">
                {DEFIS.map(defi => (
                    <button key={defi} type="button" onClick={() => onPick(defi)} className="ink-game-button brush-action sumi-defi" title={sumi.defiHints[defi]}>
                        <BrushFill />
                        <DefiSeal defi={defi} won={progress.seals[defi] !== undefined} />
                        <span className="max-sm:hidden">{sumi.defis[defi]}</span>
                        <span className="sm:hidden">{sumi.defisShort[defi]}</span>
                    </button>
                ))}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                <button type="button" onClick={onLegend} className="sumi-legend-link">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h12a2 2 0 0 1 0 4H7M5 4a2 2 0 0 0 0 4h2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 0-4h-2V8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    {sumi.legend} {progress.fragments.length}/8
                </button>
                {back}
            </div>
        </div>
    );
}

export function BonneteauHud({ game, words, back, extra }: { game: Bonneteau; words: NotFoundWords; back: ReactNode; extra: ReactNode }) {
    const { phase, stage } = game;
    const b = words.bonneteau;
    const done = phase === 'won' || phase === 'lost';
    const status = phase === 'caught' ? <strong className="text-vermillon dark:text-[#e98c70]">{b.right}</strong>
        : phase === 'peek' ? b.wrong
            : stage === 'guess' ? <strong>{b.guess}</strong>
                : phase === 'leaf' || stage === 'shuffle' ? b.watch : null;
    return (
        <div className="ink-game-hud mt-3" data-phase={phase}>
            <div className="flex items-center gap-5 text-xs text-ink/60">
                <span className="flex items-center gap-1.5" aria-label={`${b.wins} ${game.wins}/${WINS}`}>
                    {Array.from({ length: WINS }, (_, index) => (
                        <span key={index} className="ink-game-dot" data-on={index < game.wins || undefined}>
                            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                <path d="M3 15Q3 12 7 9Q10 6 13 9Q17 12 17 15C17 20 13 18 10 18S3 20 3 15Z" />
                                <ellipse cx="3" cy="8" rx="2" ry="2.7" /><ellipse cx="7.5" cy="4" rx="2" ry="2.8" />
                                <ellipse cx="12.5" cy="4" rx="2" ry="2.8" /><ellipse cx="17" cy="8" rx="2" ry="2.7" />
                            </svg>
                        </span>
                    ))}
                </span>
                <span className="flex items-center gap-1.5" aria-label={`${b.misses} ${game.missed}/${MISSES}`}>
                    {Array.from({ length: MISSES }, (_, index) => <span key={index} className="sumi-miss" data-on={index < game.missed || undefined} aria-hidden="true">✕</span>)}
                </span>
            </div>
            <p className="mt-2 min-h-[2.5rem] text-sm text-ink/70" aria-live="polite">
                {!done && status}
                {phase === 'won' && (
                    <span className="flex items-center gap-3">
                        <span className="ink-game-seal" aria-hidden="true">{words.game.found}</span>
                        <span>{b.won}<br /><span className="text-ink/55">{words.sumi.errors(game.missed)}</span></span>
                    </span>
                )}
                {phase === 'lost' && b.lost}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 md:mt-3">
                {done && <button type="button" onClick={game.start} className="ink-game-button brush-action"><BrushFill />{words.game.replay}</button>}
                {done && extra}
                {back}
            </div>
        </div>
    );
}

/** Croix des ratés (ou des fois où il nous a vus). */
function Misses({ count, max, label }: { count: number; max: number; label: string }) {
    return (
        <span className="flex items-center gap-1.5" aria-label={`${label} ${count}/${max}`}>
            {Array.from({ length: max }, (_, index) => <span key={index} className="sumi-miss" data-on={index < count || undefined} aria-hidden="true">✕</span>)}
        </span>
    );
}

/** Fin de partie commune aux défis : le sceau gagné et le score, ou le mot de Sumi quand il garde la page. */
function Outcome({ game, words, won, lost, score }: { game: { phase: string }; words: NotFoundWords; won: string; lost: string; score: string }) {
    if (game.phase === 'won') return (
        <span className="flex items-center gap-3">
            <span className="ink-game-seal" aria-hidden="true">{words.game.found}</span>
            <span>{won}<br /><span className="text-ink/55">{score}</span></span>
        </span>
    );
    return game.phase === 'lost' ? <>{lost}</> : null;
}

/** Miroir des grimaces : manches, ratés, et les six vignettes pour refaire ses grimaces. */
export function GrimacesHud({ game, words, back, extra }: { game: Grimaces; words: NotFoundWords; back: ReactNode; extra: ReactNode }) {
    const { phase, stage } = game;
    const g = words.grimaces;
    const done = phase === 'won' || phase === 'lost';
    const status = stage === 'right' ? <strong className="text-vermillon dark:text-[#e98c70]">{g.right}</strong>
        : stage === 'wrong' ? g.wrong
            : stage === 'repeat' ? <strong>{g.repeat}</strong>
                : stage === 'show' ? g.watch : null;
    return (
        <div className="ink-game-hud mt-3" data-phase={phase}>
            <div className="flex items-center gap-5 text-xs text-ink/60">
                <span className="flex items-center gap-1.5" aria-label={`${g.round} ${Math.min(game.round + 1, GRIMACE_ROUNDS)}/${GRIMACE_ROUNDS}`}>
                    {Array.from({ length: GRIMACE_ROUNDS }, (_, index) => (
                        <span key={index} className="sumi-round" data-on={index < game.round || phase === 'won' || undefined} aria-hidden="true">{SEAL_KANJI.grimaces}</span>
                    ))}
                </span>
                <Misses count={game.missed} max={GRIMACE_MISSES} label={g.misses} />
            </div>
            <p className="mt-2 min-h-[2.5rem] text-sm text-ink/70" aria-live="polite">
                {done ? <Outcome game={game} words={words} won={g.won} lost={g.lost} score={words.sumi.errors(game.missed)} /> : status}
            </p>
            {!done && (
                <>
                    <div className="sumi-mirror" data-stage={stage ?? undefined}>
                        {g.faces.map((name, index) => (
                            <button key={name} type="button" className="sumi-mirror-face" onClick={() => game.press(index)} disabled={stage !== 'repeat'}
                                data-lit={game.lit === index || undefined} aria-label={name} title={name}
                                style={{ '--face': index } as CSSProperties} />
                        ))}
                    </div>
                    <span className="sumi-mirror-count" aria-hidden="true">
                        {Array.from({ length: game.length }, (_, index) => <span key={index} data-on={index < game.typed || undefined} />)}
                    </span>
                </>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 md:mt-3">
                {done && <button type="button" onClick={game.start} className="ink-game-button brush-action"><BrushFill />{words.game.replay}</button>}
                {done && extra}
                {back}
            </div>
        </div>
    );
}

/** « Un, deux, trois… tanuki ! » : le bouton à maintenir pour monter, et ce que fait Sumi. */
export function PasHud({ game, words, back, extra, score }: { game: Pas; words: NotFoundWords; back: ReactNode; extra: ReactNode; score: string }) {
    const { phase, stage } = game;
    const p = words.pas;
    const done = phase === 'won' || phase === 'lost';
    const status = stage === 'caught' ? <strong className="text-vermillon dark:text-[#e98c70]">{p.caught}</strong>
        : stage === 'watch' ? <strong className="sumi-pas-turn">{p.turn}</strong>
            : stage ? <span className="sumi-pas-count">{p.back}</span> : null;
    const release = () => game.hold(false);
    return (
        <div className="ink-game-hud mt-3" data-phase={phase}>
            <div className="flex items-center gap-5 text-xs text-ink/60">
                <span className="sumi-pas-path" aria-hidden="true"><span style={{ width: `${(game.progress * 100).toFixed(1)}%` }} /></span>
                <Misses count={game.caughtTimes} max={PAS_CATCHES} label={p.catches} />
            </div>
            <p className="mt-2 min-h-[2.5rem] text-sm text-ink/70" aria-live="polite">
                {done ? <Outcome game={game} words={words} won={p.won} lost={p.lost} score={score} /> : status}
            </p>
            {!done && (
                <button type="button" className="ink-game-button brush-action sumi-pas-climb" data-moving={game.moving || undefined}
                    onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); game.hold(true); }}
                    onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
                    onContextMenu={event => event.preventDefault()} aria-describedby="sumi-pas-hint">
                    <BrushFill />{p.climb}
                </button>
            )}
            {!done && <p id="sumi-pas-hint" className="mt-1 text-xs text-ink/50 max-sm:hidden">{p.hold}</p>}
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 md:mt-3">
                {done && <button type="button" onClick={game.start} className="ink-game-button brush-action"><BrushFill />{words.game.replay}</button>}
                {done && extra}
                {back}
            </div>
        </div>
    );
}

/**
 * La grue de papier : Sumi arrache la page de son carnet, la plie et la laisse s'envoler, du tanuki jusqu'au
 * lien de retour. Une seule image animée, sans filtre ; rien en mouvement réduit.
 */
export function PaperCrane({ run }: { run: number }) {
    const node = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const crane = node.current;
        if (!run || !crane || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const visible = (selector: string) => [...document.querySelectorAll(selector)].find(item => item.getBoundingClientRect().width > 0)?.getBoundingClientRect();
        const from = visible('[data-tanuki]');
        const to = visible('.ink-404-back');
        if (!from || !to) return;
        const start = { x: from.left + from.width * 0.55, y: from.top + from.height * 0.35 };
        const end = { x: to.left + 6, y: to.top + to.height / 2 - 14 };
        const duration = 2600;
        const begin = performance.now();
        let frame = 0;
        crane.style.opacity = '1';
        const tick = () => {
            const t = Math.min(1, (performance.now() - begin) / duration);
            const u = t * t * (3 - 2 * t);
            // En arc au-dessus de la page, avec un léger roulis.
            const x = start.x + (end.x - start.x) * u;
            const y = start.y + (end.y - start.y) * u - Math.sin(u * Math.PI) * 160;
            const roll = Math.sin(t * Math.PI * 3) * 8;
            const size = 1.15 - 0.45 * u;
            crane.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${roll.toFixed(1)}deg) scale(${size.toFixed(3)}) scaleX(${end.x < start.x ? -1 : 1})`;
            if (t > 0.88) crane.style.opacity = String(Math.max(0, (1 - t) / 0.12));
            if (t < 1) frame = requestAnimationFrame(tick);
            else document.querySelector('.ink-404-back')?.animate?.([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [run]);
    return (
        <div ref={node} className="sumi-crane" aria-hidden="true">
            <svg viewBox="-40 -30 80 50" width="104" height="65">
                {/* Papier plié : la page rendue, un petit cachet vermillon sur l'aile. */}
                <g className="sumi-crane-wing sumi-crane-wing-far"><path d="M-2 -2L-20 -26L6 -6Z" /></g>
                <path className="sumi-crane-body" d="M-34 -8L-22 -4L-6 2L12 4L30 -18L24 0L34 -4L18 8L-4 10L-18 4Z" />
                <path className="sumi-crane-fold" d="M-6 2L18 8M12 4L24 0" />
                <g className="sumi-crane-wing"><path d="M-4 0L14 -28L8 2Z" /><rect x="6" y="-14" width="4" height="4" className="sumi-crane-seal" /></g>
            </svg>
        </div>
    );
}
