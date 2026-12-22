'use client';

import { useEffect, useRef } from 'react';
import BrushFill from '@/components/ui/BrushFill';
import { DEFIS, FRAGMENTS, CHALLENGES, type Defi, type SumiProgress } from './progress';
import type { Translations } from '@/lib/i18n/fr';

/**
 * Le rouleau de Sumi (emakimono) : sa légende en huit fragments, ceux déjà gagnés écrits à l'encre, les autres
 * encore effacés ; les sceaux des défis gagnés ; et son carnet de dettes (les pages qu'il a rendues).
 * Une vraie boîte de dialogue (Échap la referme), qui se déroule depuis la baguette du haut.
 */
type Words = Translations['notFound']['sumi'];

const NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八'];

export default function SumiScroll({ open, onClose, progress, fresh, words, lang, score }: {
    open: boolean; onClose: () => void; progress: SumiProgress; fresh: number[]; words: Words; lang: string;
    score: (defi: Defi, value: number) => string;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const node = dialog.current;
        if (!node) return;
        if (open && !node.open) node.showModal();
        if (!open && node.open) node.close();
    }, [open]);

    const when = (at: number) => new Date(at).toLocaleString(lang, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    return (
        <dialog ref={dialog} className="sumi-scroll" aria-labelledby="sumi-scroll-title" onClose={onClose}
            onClick={event => { if (event.target === dialog.current) onClose(); }}>
            <div className="sumi-scroll-rod" aria-hidden="true" />
            <div className="sumi-scroll-paper">
                <h2 id="sumi-scroll-title" className="font-display text-xl font-bold text-ink">{words.legendTitle}</h2>
                <ol className="mt-4 space-y-3">
                    {Array.from({ length: FRAGMENTS }, (_, index) => {
                        const known = progress.fragments.includes(index);
                        return (
                            <li key={index} className="sumi-fragment" data-known={known || undefined} data-fresh={fresh.includes(index) || undefined}
                                style={{ '--i': index } as React.CSSProperties}>
                                <span className="sumi-numeral" aria-hidden="true">{NUMERALS[index]}</span>
                                {known ? <p>{words.fragments[index]}</p> : (
                                    <p className="sumi-faded"><span className="sr-only">{words.locked}</span><span aria-hidden="true" /></p>
                                )}
                            </li>
                        );
                    })}
                </ol>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2" aria-label={words.sealOf}>
                    {DEFIS.map(defi => {
                        const best = progress.seals[defi];
                        return (
                            <div key={defi} className="flex items-center gap-3">
                                <span className="sumi-seal shrink-0" data-won={best !== undefined || undefined} aria-hidden="true">{CHALLENGES[defi].seal}</span>
                                <span className="text-sm">
                                    <span className="font-semibold text-ink">{words.defis[defi]}</span><br />
                                    <span className="text-ink/55">{best !== undefined ? score(defi, best) : '—'}</span>
                                </span>
                            </div>
                        );
                    })}
                </div>

                <h3 className="mt-6 font-display text-base font-bold text-ink">{words.ledgerTitle}</h3>
                {progress.ledger.length === 0
                    ? <p className="mt-2 text-sm italic text-ink/55">{words.ledgerEmpty}</p>
                    : (
                        <ul className="sumi-ledger mt-2">
                            {progress.ledger.map(entry => (
                                <li key={entry.at}>
                                    <code>{entry.path}</code> · {words.lost} {words.at} {when(entry.at)} · {words.returned} ({words.defis[entry.defi]}, {score(entry.defi, entry.score)})
                                </li>
                            ))}
                        </ul>
                    )}

                <button type="button" onClick={onClose} className="ink-game-button brush-action mt-6"><BrushFill />{words.close}</button>
            </div>
            <div className="sumi-scroll-rod" aria-hidden="true" />
        </dialog>
    );
}
