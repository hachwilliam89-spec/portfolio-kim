'use client';

import Link from 'next/link';
import BrushRule from '@/components/BrushRule';
import TanukiPassage from '@/components/TanukiPassage';
import { useLanguage, fr, en } from '@/lib/i18n';

/**
 * Page 404 : un passage mystique. Un escalier de pierre monte dans la brume jusqu'à un torii vermillon,
 * des montagnes sans fin derrière ; le tanuki farceur, assis sur les marches, est celui qui a égaré la page.
 */
export default function NotFound() {
    const { lang } = useLanguage();
    const t = (lang === 'fr' ? fr : en).notFound;
    return (
        <main className="relative isolate flex min-h-svh overflow-hidden px-6 pt-24 pb-10 lg:items-center lg:px-[6vw]">
            <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
                <filter id="ink-404-brush" x="-5%" y="-10%" width="110%" height="120%">
                    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="grain" />
                    <feDisplacementMap in="SourceGraphic" in2="grain" scale="3.5" result="edge" />
                    <feTurbulence type="fractalNoise" baseFrequency=".06 .35" numOctaves="2" seed="11" result="streak" />
                    <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.62" result="dry" />
                    <feComposite in="edge" in2="dry" operator="in" />
                </filter>
            </svg>
            <TanukiPassage />
            <div className="relative z-10 max-w-md">
                <div className="ink-404-veil" aria-hidden="true" />
                <p className="ink-404-title font-display text-[5.5rem] leading-none font-bold text-ink md:text-[10rem]" aria-hidden="true">404</p>
                <h1 className="mt-2 font-display md:mt-4 text-2xl font-bold text-ink md:text-3xl">{t.title}</h1>
                <BrushRule className="mt-3" />
                <p className="mt-4 text-ink/75 md:mt-5">{t.text}</p>
                <p className="mt-1 text-ink/60 text-sm italic">{t.trick}</p>
                <Link href="/" className="mt-4 inline-flex min-h-11 md:mt-8 items-center gap-2 text-sm font-semibold text-vermillon transition-colors hover:text-vermillon-dark dark:text-[#e98c70] dark:hover:text-[#f2a58e]">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    {t.back}
                </Link>
            </div>
        </main>
    );
}
