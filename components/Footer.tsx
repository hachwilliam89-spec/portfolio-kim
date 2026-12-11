'use client';

import { useId } from 'react';
import { useLanguage, fr, en } from '@/lib/i18n';
import { dryStroke, seeded } from './ink-brush';
import InkSeal from './InkSeal';

/**
 * Pied de page : le papier se fond dans un lavis très léger, sans bande sombre. Sous la branche de prunier,
 * un filet d'eau en trois traits horizontaux, tirés au pinceau presque sec, qui s'effacent dans le papier.
 * Le sceau signe la page.
 */
const waterRandom = seeded(20261225);
const water = [
    dryStroke(waterRandom, [40, 14], [300, 12.5], 2.6, 1.6),
    dryStroke(waterRandom, [110, 24], [340, 23], 2, 1.8),
    dryStroke(waterRandom, [70, 33], [230, 32.5], 1.6, 2),
];

export default function Footer() {
    const { lang } = useLanguage();
    const t = lang === 'fr' ? fr : en;
    const id = useId().replace(/:/g, '');

    return (
        <footer className="ink-footer relative overflow-hidden pt-14 pb-7 text-center text-sm text-ink/75">
            <svg aria-hidden="true" focusable="false" viewBox="0 0 1200 200" preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full">
                <defs>
                    <linearGradient id={`${id}-wash`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="currentColor" stopOpacity="0" />
                        <stop offset=".55" stopColor="currentColor" stopOpacity=".045" />
                        <stop offset="1" stopColor="currentColor" stopOpacity=".1" />
                    </linearGradient>
                    {/* Bord du lavis : l'eau a bu le papier de façon inégale. */}
                    <filter id={`${id}-bleed`} x="-5%" y="-20%" width="110%" height="140%">
                        <feTurbulence type="fractalNoise" baseFrequency=".012 .05" numOctaves="3" seed="11" result="noise" />
                        <feDisplacementMap in="SourceGraphic" in2="noise" scale="26" result="moved" />
                        <feGaussianBlur in="moved" stdDeviation="5" />
                    </filter>
                </defs>
                <g className="ink-footer-wash" filter={`url(#${id}-bleed)`}>
                    <path d="M-40 80C180 58 360 92 560 74S900 52 1240 84V240H-40Z" fill={`url(#${id}-wash)`} />
                    <path d="M-40 140C240 122 520 150 780 132S1080 118 1240 136V240H-40Z" fill="currentColor" fillOpacity=".035" />
                </g>
            </svg>

            {/* Filet d'eau, sous la branche fleurie : les traits s'effacent aux deux bouts. */}
            <svg aria-hidden="true" focusable="false" viewBox="0 0 380 44"
                className="ink-footer-water pointer-events-none absolute right-[4%] top-2 w-[min(24rem,52%)]">
                <defs>
                    <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stopColor="white" stopOpacity="0" />
                        <stop offset=".25" stopColor="white" stopOpacity="1" />
                        <stop offset=".7" stopColor="white" stopOpacity=".85" />
                        <stop offset="1" stopColor="white" stopOpacity="0" />
                    </linearGradient>
                    <mask id={`${id}-water`} maskUnits="userSpaceOnUse" x="0" y="0" width="380" height="44">
                        <rect width="380" height="44" fill={`url(#${id}-fade)`} />
                    </mask>
                </defs>
                <g mask={`url(#${id}-water)`} fill="currentColor">
                    {water.map((stroke, index) => (
                        <g key={index} opacity={[0.55, 0.4, 0.28][index]}>
                            <path d={stroke.dense} />
                            <path d={stroke.light} fillOpacity=".45" />
                        </g>
                    ))}
                </g>
            </svg>

            <div className="relative z-10 px-10 sm:px-16">
                <p className="mb-1.5">{t.footer.copyright}</p>
                <div className="flex justify-center gap-6 font-medium text-vermillon dark:text-[#e98c70]">
                    <a
                        href="https://www.linkedin.com/in/william-hach-31117b407/"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="LinkedIn profile"
                        className="underline-offset-4 hover:underline"
                    >
                        LinkedIn
                    </a>
                    <span className="text-ink/30" aria-hidden="true">·</span>
                    <a
                        href="https://github.com/hachwilliam89-spec"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="GitHub profile"
                        className="underline-offset-4 hover:underline"
                    >
                        GitHub
                    </a>
                </div>
            </div>
            <InkSeal className="ink-footer-seal pointer-events-none absolute text-vermillon" />
        </footer>
    );
}
