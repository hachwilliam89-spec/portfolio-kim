'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import TanukiPassage, { TANUKI_HOME, TANUKI_SUMMIT } from '@/components/TanukiPassage';
import TanukiHud from '@/components/TanukiHud';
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
    const playing = game.phase !== 'idle';
    return (
        <section className="ink-404-page" data-phase={game.phase} aria-labelledby="tanuki-page-title">
            <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
                <filter id="ink-404-brush" x="-5%" y="-10%" width="110%" height="120%">
                    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="grain" />
                    <feDisplacementMap in="SourceGraphic" in2="grain" scale="3.5" result="edge" />
                    <feTurbulence type="fractalNoise" baseFrequency=".06 .35" numOctaves="2" seed="11" result="streak" />
                    <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.62" result="dry" />
                    <feComposite in="edge" in2="dry" operator="in" />
                </filter>
            </svg>
            <TanukiPassage game={game} names={t.game.names} clues={t.game.clues} />
            <div className="ink-404-panel">
                <header className="ink-404-heading">
                    {playing ? (
                        <p className="ink-404-code">404</p>
                    ) : (
                        <p className="ink-404-error"><span aria-hidden="true">404</span><span>{t.title}</span></p>
                    )}
                    <h1 id="tanuki-page-title">{t.game.title}</h1>
                    {!playing && <p className="ink-404-intro">{t.trick}</p>}
                </header>
                <TanukiHud game={game} words={t.game} lang={lang} back={(
                    <Link href="/" className="ink-404-back">
                        <ArrowLeft size={16} aria-hidden="true" />
                        {t.back}
                    </Link>
                )} />
            </div>
        </section>
    );
}
