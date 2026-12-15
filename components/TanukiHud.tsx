'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowRight, Eye, Hourglass, Leaf, RotateCcw, Wind } from 'lucide-react';
import { DURATION, GOAL, HINTS, PENALTY, type Tell } from './tanuki-game';
import type { TanukiGame } from './useTanukiGame';
import type { Translations } from '@/lib/i18n/fr';

type Words = Translations['notFound']['game'];

const tellIcons = { tail: Wind, leaf: Leaf, blink: Eye, breath: Wind } satisfies Record<Tell, typeof Leaf>;

const seconds = (ms: number, words: Words, lang: string) =>
    (ms / 1000).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' ' + words.seconds;

export default function TanukiHud({ game, words, lang, back }: {
    game: TanukiGame;
    words: Words;
    lang: string;
    back: ReactNode;
}) {
    const { phase, mode } = game;
    const playing = phase === 'leaf' || phase === 'hunt' || phase === 'caught';
    const timed = mode === 'timed';
    const result = useRef<HTMLParagraphElement>(null);

    useEffect(() => {
        if (phase === 'hunt' && document.activeElement === result.current) {
            const objects = document.querySelectorAll<SVGGElement>('.ink-hide[role="button"]');
            [...objects].find(object => object.getClientRects().length > 0)?.focus({ preventScroll: true });
        } else if (phase !== 'idle' && document.activeElement === document.body) {
            result.current?.focus({ preventScroll: true });
        }
    }, [phase]);

    if (phase === 'idle') {
        return (
            <div className="ink-game-entry">
                <p>{words.rules}</p>
                <div className="ink-game-actions">
                    <button type="button" className="ink-game-button ink-game-primary" onClick={() => game.start('timed')}>
                        <Hourglass size={17} aria-hidden="true" />{words.play}<ArrowRight size={17} aria-hidden="true" />
                    </button>
                    <button type="button" className="ink-game-button" onClick={() => game.start('relaxed')}>{words.relaxed}</button>
                </div>
                {back}
            </div>
        );
    }

    const remaining = Math.ceil(game.left / 1000);
    const share = Math.max(0, Math.min(1, game.left / DURATION));
    return (
        <div className="ink-game-hud" data-phase={phase}>
            <div className="ink-game-metrics">
                <div className="ink-game-metric">
                    <span>{words.caught}</span>
                    <strong>{game.caught}<small>/{GOAL}</small></strong>
                </div>
                <div className="ink-game-metric">
                    <span className="ink-game-score-label">
                        {words.score}
                        {game.streak > 1 && <span className="ink-game-chain" aria-label={words.chain}>×{Math.min(game.streak, 4)}</span>}
                    </span>
                    <strong>{game.score.toLocaleString(lang)}</strong>
                </div>
                {timed && playing && (
                    <div className="ink-game-metric ink-game-timer" data-low={remaining < 10 || undefined}>
                        <span>{words.time}</span>
                        <strong role="timer">{remaining}<small> {words.seconds}</small></strong>
                    </div>
                )}
            </div>
            {timed && playing && (
                <div className="ink-game-sand" aria-hidden="true" data-low={remaining < 10 || undefined}>
                    <span style={{ transform: 'scaleX(' + share.toFixed(3) + ')' }} />
                </div>
            )}

            <div className="ink-game-feedback">
                {phase === 'won' && <span className="ink-game-seal" aria-hidden="true">{words.found}</span>}
                <p className="ink-game-status" aria-live="polite" tabIndex={-1} ref={result}>
                    {phase === 'leaf' && words.transforming}
                    {phase === 'hunt' && (game.hintedId !== null ? words.hintUsed : game.round === GOAL - 1 ? words.finale : words.watch)}
                    {phase === 'caught' && <strong>{words.caughtOne} <span key={game.caught} className="ink-game-points">+{game.lastPoints}</span></strong>}
                    {phase === 'won' && <>
                        <strong>{words.won}</strong>
                        {timed && <span>{words.wonIn} {seconds(game.time, words, lang)}</span>}
                        {game.newBest && <strong className="ink-game-chain">{words.newBest}</strong>}
                        {timed && !game.newBest && game.best > 0 && <span>{words.record} {seconds(game.best, words, lang)}</span>}
                    </>}
                    {phase === 'lost' && <strong>{words.lost}</strong>}
                </p>
            </div>
            {playing && (
                <div className="ink-game-dossier">
                    <ul className="ink-game-signs" aria-hidden={phase !== 'hunt' || undefined}>
                        {game.tells.map(tell => {
                            const Icon = tellIcons[tell];
                            return <li key={tell}><Icon size={16} aria-hidden="true" />{words.clues[tell]}</li>;
                        })}
                    </ul>
                    <div className="ink-game-controls">
                        <button type="button" className="ink-game-button ink-game-hint"
                            disabled={phase !== 'hunt' || game.hintedId !== null || game.hintsLeft === 0} onClick={game.hint}
                            title={timed ? words.hintRule : undefined}>
                            <Leaf size={16} aria-hidden="true" />{words.hint}<span>{game.hintsLeft}/{HINTS}</span>
                        </button>
                        {game.errors > 0 && (
                            <span className="ink-game-errors" aria-live="polite">
                                {game.errors} × {words.miss}{timed && ' · −' + game.errors * PENALTY / 1000 + ' ' + words.seconds}
                            </span>
                        )}
                    </div>
                </div>
            )}

            {!playing && (
                <div className="ink-game-result">
                    <p>
                        {game.errors === 0 ? words.perfect : game.errors + ' × ' + words.miss}
                        {timed && game.hintsLeft < HINTS && ' · ' + words.assisted}
                    </p>
                    <div className="ink-game-actions">
                        <button type="button" className="ink-game-button ink-game-primary" onClick={() => game.start()}>
                            <RotateCcw size={16} aria-hidden="true" />{words.replay}
                        </button>
                        <button type="button" className="ink-game-button" onClick={() => game.start(timed ? 'relaxed' : 'timed')}>
                            {timed ? words.relaxed : words.play}
                        </button>
                    </div>
                </div>
            )}
            {back}
        </div>
    );
}
