'use client';

import BrushFill from '@/components/ui/BrushFill';

import { DURATION, GOAL, PENALTY } from './tanuki-game';
import type { TanukiGame } from './useTanukiGame';
import type { ReactNode } from 'react';
import type { Translations } from '@/lib/i18n/fr';

/**
 * Tableau du cache-cache, sous le texte de la 404 : prises en points d'encre (vermillon une fois attrapé),
 * sablier en trait de pinceau qui raccourcit, l'indice de la manche ; à la fin, un cachet vermillon.
 */
type Words = Translations['notFound']['game'];

const seconds = (ms: number, words: Words, lang: string) =>
    `${(ms / 1000).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${words.seconds}`;

export default function TanukiHud({ game, words, trick, lang, back, locked, extra }: { game: TanukiGame; words: Words; trick: string; lang: string; back: ReactNode; locked: boolean; extra?: ReactNode }) {
    const { phase } = game;
    const playing = phase === 'leaf' || phase === 'hunt' || phase === 'caught';
    const done = phase === 'won' || phase === 'lost';

    if (phase === 'idle') {
        return (
            <div className="mt-1">
                <p className="text-ink/60 text-sm italic">{trick} <span className="max-sm:hidden">{words.invite}</span></p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 md:mt-5">
                    <button type="button" onClick={game.start} className="ink-game-button brush-action"><BrushFill />{words.play}</button>
                    {back}
                </div>
            </div>
        );
    }

    const share = Math.max(0, Math.min(1, game.left / DURATION));
    return (
        <div className="ink-game-hud mt-3" data-phase={phase}>
            <div className="flex items-center gap-4">
                <ol className="flex gap-1.5" aria-label={`${words.caught} ${game.caught}/${GOAL}`}>
                    {Array.from({ length: GOAL }, (_, index) => (
                        <li key={index} className="ink-game-dot" data-on={index < game.caught || undefined}>
                            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                <path d="M3 15Q3 12 7 9Q10 6 13 9Q17 12 17 15C17 20 13 18 10 18S3 20 3 15Z" />
                                <ellipse cx="3" cy="8" rx="2" ry="2.7" /><ellipse cx="7.5" cy="4" rx="2" ry="2.8" />
                                <ellipse cx="12.5" cy="4" rx="2" ry="2.8" /><ellipse cx="17" cy="8" rx="2" ry="2.7" />
                            </svg>
                        </li>
                    ))}
                </ol>
                {playing && (
                    <div className="ink-game-sand" aria-hidden="true" data-low={game.left < 10_000 || undefined}>
                        <span style={{ transform: `scaleX(${share.toFixed(3)})` }} />
                    </div>
                )}
                {playing && <span className="sumi-clock" data-low={game.left < 10_000 || undefined}>
                    {Math.ceil(game.left / 1000)} {words.seconds}
                </span>}
            </div>
            {phase === 'hunt' && game.shaking.length > 0 && (
                <span key={game.misses} className="ink-game-miss" role="status">
                    <svg width="32" height="34" viewBox={`${[2, 5, 3][(game.misses - 1) % 3] * 340} 0 340 360`} overflow="hidden" aria-hidden="true">
                        <image href="/yokai/tanuki-malices.webp" width="2040" height="360" />
                    </svg>
                    −{PENALTY / 1000} {words.seconds}
                </span>
            )}
            <p className="mt-2 min-h-[2.5rem] text-sm text-ink/70" aria-live="polite">
                {phase === 'caught' ? <strong className="text-vermillon dark:text-[#e98c70]">{words.caughtOne}</strong> : playing ? words.hints[game.tell] : null}
                {phase === 'won' && (
                    <span className="flex items-center gap-3">
                        <span className="ink-game-seal" aria-hidden="true">{words.found}</span>
                        <span>
                            {words.won}<br />
                            <span className="text-ink/55">{words.wonIn} {seconds(game.time, words, lang)}
                                {game.best > 0 && game.best < game.time ? ` · ${words.record} ${seconds(game.best, words, lang)}` : ''}</span>
                        </span>
                    </span>
                )}
                {phase === 'lost' && <span>{words.lost} <span className="text-ink/55">{game.caught}/{GOAL} {words.lostScore}</span></span>}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 md:mt-3">
                {done && <button type="button" disabled={locked} onClick={game.start} className="ink-game-button brush-action"><BrushFill />{words.replay}</button>}
                {done && extra}
                {back}
            </div>
        </div>
    );
}
