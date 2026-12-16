'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { decorStill } from '@/lib/decor-motion';
import BrushRule from '@/components/BrushRule';
import TanukiPassage, { TANUKI_HOME, TANUKI_SUMMIT } from '@/components/TanukiPassage';
import TanukiHud from '@/components/TanukiHud';
import TanukiReturn, { TANUKI_RETURN_KEY, TANUKI_RETURN_MS, tanukiReturnPath, type ReturnPath } from '@/components/TanukiReturn';
import { useTanukiGame } from '@/components/useTanukiGame';
import { useLanguage, fr, en } from '@/lib/i18n';

/**
 * Page 404 : un passage mystique. Un escalier de pierre monte dans la brume jusqu'à un torii vermillon,
 * des montagnes sans fin derrière ; le tanuki farceur, assis sur les marches, est celui qui a égaré la page.
 * On peut jouer à cache-cache avec lui (useTanukiGame) : il se métamorphose en objet du passage.
 */
export default function NotFound() {
    const { lang } = useLanguage();
    const t = (lang === 'fr' ? fr : en).notFound;
    const game = useTanukiGame(TANUKI_HOME, TANUKI_SUMMIT);
    const { start } = game;
    const startedFromPassage = useRef(false);
    const [arriving, setArriving] = useState(false);
    const [returnPath, setReturnPath] = useState<ReturnPath | null>(null);
    const returnTimer = useRef<number | undefined>(undefined);

    useEffect(() => {
        const reset = () => {
            window.clearTimeout(returnTimer.current);
            returnTimer.current = undefined;
            setReturnPath(null);
        };
        window.addEventListener('pageshow', reset);
        return () => {
            window.clearTimeout(returnTimer.current);
            window.removeEventListener('pageshow', reset);
        };
    }, []);

    const returnHome = (event: MouseEvent<HTMLAnchorElement>) => {
        if (game.phase !== 'won' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || decorStill().matches) return;
        const path = tanukiReturnPath();
        if (!path) return;
        event.preventDefault();
        if (returnTimer.current !== undefined) return;
        setReturnPath(path);
        returnTimer.current = window.setTimeout(() => {
            try {
                sessionStorage.setItem(TANUKI_RETURN_KEY, String(Date.now()));
            } catch { /* La traversée reste possible si le stockage est bloqué. */ }
            window.location.assign('/');
        }, TANUKI_RETURN_MS);
    };

    useEffect(() => {
        if (decorStill().matches || new URLSearchParams(location.search).get('jeu') !== '1') return;
        const frame = requestAnimationFrame(() => setArriving(true));
        const end = window.setTimeout(() => setArriving(false), 1420);
        return () => {
            cancelAnimationFrame(frame);
            window.clearTimeout(end);
        };
    }, []);

    useEffect(() => {
        if (startedFromPassage.current || new URLSearchParams(window.location.search).get('jeu') !== '1') return;
        const arrival = window.setTimeout(() => {
            startedFromPassage.current = true;
            start();
        }, 400);
        return () => window.clearTimeout(arrival);
    }, [start]);

    const playing = game.phase !== 'idle';
    return (
        <main data-threshold-arrival={arriving || undefined} data-threshold-victory={game.phase === 'won' || undefined} data-threshold-departing={!!returnPath || undefined} className="relative isolate flex min-h-svh overflow-hidden px-6 pt-24 pb-10 lg:items-center lg:px-[6vw]">
            <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
                <filter id="ink-404-brush" x="-5%" y="-10%" width="110%" height="120%">
                    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="grain" />
                    <feDisplacementMap in="SourceGraphic" in2="grain" scale="3.5" result="edge" />
                    <feTurbulence type="fractalNoise" baseFrequency=".06 .35" numOctaves="2" seed="11" result="streak" />
                    <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.62" result="dry" />
                    <feComposite in="edge" in2="dry" operator="in" />
                </filter>
            </svg>
            <TanukiPassage game={game} names={t.game.names} />
            {returnPath && <TanukiReturn path={returnPath} />}
            {arriving && createPortal(<div className="ink-threshold-arrival" aria-hidden="true" />, document.body)}
            {/* self-start : sur téléphone, la colonne ne s’étire pas jusqu’en bas (elle couvrait le tanuki et les objets). */}
            <div className="relative z-10 max-w-md self-start lg:self-center">
                <div className="ink-404-veil" aria-hidden="true" />
                <p className="ink-404-title font-display text-[5.5rem] leading-none font-bold text-ink md:text-[10rem]" aria-hidden="true">404</p>
                <h1 className="mt-2 font-display md:mt-4 text-2xl font-bold text-ink md:text-3xl">{t.title}</h1>
                <BrushRule className="mt-3" />
                {/* Sur téléphone, pendant la partie, la phrase laisse sa place au jeu. */}
                <p className={`mt-4 text-ink/75 md:mt-5 ${playing ? 'max-lg:hidden' : ''}`}>{t.text}</p>
                <TanukiHud game={game} words={t.game} trick={t.trick} lang={lang} locked={!!returnPath} back={(
                    <Link href="/" onClick={returnHome} className="ink-404-back inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-vermillon transition-colors hover:text-vermillon-dark dark:text-[#e98c70] dark:hover:text-[#f2a58e]">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        {game.phase === 'won' ? t.game.returnWithPip : t.back}
                    </Link>
                )} />
            </div>
        </main>
    );
}
