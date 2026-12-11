'use client';

import { useId } from 'react';
import { useLanguage, fr, en } from '@/lib/i18n';
import { polygon, seeded, type Point } from './ink-brush';
import InkSeal from './InkSeal';
import { OrchidSprig } from './InkBranch';

/**
 * Pied de page : le papier se fond dans un lavis très léger, sans bande sombre. À gauche, une petite orchidée
 * sort d'une pierre ; à droite, sous la branche de prunier, quelques pétales tombés. Le sol : deux touches de
 * lavis irrégulières, l'une au pied de l'orchidée, l'autre sous les pétales ; le papier réapparaît au centre.
 */
const poolRandom = seeded(20261228);
/** Touche de lavis posée à plat : quelques flaques allongées qui se chevauchent, de tons inégaux. */
const pool = (count: number, spread: number) => Array.from({ length: count }, (_, index) => {
    const cx = 30 + spread * (index / Math.max(1, count - 1)) + (poolRandom() - 0.5) * 14;
    const cy = 22 + (poolRandom() - 0.5) * 6;
    const rx = 22 + poolRandom() * 26;
    const ry = 4 + poolRandom() * 4;
    const points: Point[] = Array.from({ length: 18 }, (_, k) => {
        const a = k / 18 * Math.PI * 2;
        const wobble = 0.8 + poolRandom() * 0.35;
        return [cx + Math.cos(a) * rx * wobble, cy + Math.sin(a) * ry * wobble];
    });
    return { d: polygon(points), tone: 0.35 + poolRandom() * 0.65 };
});
const leftPool = pool(3, 90);
const rightPool = pool(4, 150);

const petalRandom = seeded(20261225);
/** Pétale tombé : ovale un peu irrégulier, avec l'encoche du bout, posé à plat dans un sens quelconque. */
// Positions choisies à la main : un petit tas sous le tronc, quelques pétales que le vent a portés plus loin.
const spots: [number, number, number][] = [
    [64, 16, 7], [74, 22, 6.4], [58, 27, 5.6], [86, 14, 5], [96, 28, 6.8], [118, 20, 5.2],
    [40, 34, 4.6], [150, 31, 4.8], [196, 18, 4.2], [262, 30, 3.8], [318, 22, 3.4],
];
const fallen = spots.map(([cx, cy, size], index) => {
    const turn = petalRandom() * Math.PI * 2;
    const points: Point[] = Array.from({ length: 16 }, (_, k) => {
        const a = k / 16 * Math.PI * 2;
        const notch = 1 - 0.28 * Math.exp(-Math.pow((a - Math.PI) / 0.32, 2));
        const r = size * notch * (0.92 + petalRandom() * 0.14);
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r * 0.78;
        return [cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)];
    });
    const blush: Point[] = Array.from({ length: 10 }, (_, k) => {
        const a = k / 10 * Math.PI * 2;
        const x = Math.cos(a) * size * 0.32 - size * 0.45;
        const y = Math.sin(a) * size * 0.26;
        return [cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)];
    });
    return { petal: polygon(points), blush: polygon(blush), far: index >= 7 };
});

export default function Footer() {
    const { lang } = useLanguage();
    const t = lang === 'fr' ? fr : en;
    const id = useId().replace(/:/g, '');

    return (
        <footer className="ink-footer relative overflow-x-clip pt-14 pb-7 text-center text-sm text-ink/75">
            <svg aria-hidden="true" focusable="false" viewBox="0 0 1200 200" preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full">
                <defs>
                    <linearGradient id={`${id}-wash`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="currentColor" stopOpacity="0" />
                        <stop offset=".55" stopColor="currentColor" stopOpacity=".02" />
                        <stop offset="1" stopColor="currentColor" stopOpacity=".05" />
                    </linearGradient>
                    {/* Bord du lavis : l'eau a bu le papier de façon inégale. */}
                    <filter id={`${id}-bleed-pool`} x="-20%" y="-80%" width="140%" height="260%">
                        <feTurbulence type="fractalNoise" baseFrequency=".05 .2" numOctaves="3" seed="13" result="noise" />
                        <feDisplacementMap in="SourceGraphic" in2="noise" scale="9" result="moved" />
                        <feGaussianBlur in="moved" stdDeviation="1.6" />
                    </filter>
                    <filter id={`${id}-bleed`} x="-5%" y="-20%" width="110%" height="140%">
                        <feTurbulence type="fractalNoise" baseFrequency=".012 .05" numOctaves="3" seed="11" result="noise" />
                        <feDisplacementMap in="SourceGraphic" in2="noise" scale="26" result="moved" />
                        <feGaussianBlur in="moved" stdDeviation="5" />
                    </filter>
                </defs>
                <g className="ink-footer-wash" filter={`url(#${id}-bleed)`}>
                    <path d="M-40 80C180 58 360 92 560 74S900 52 1240 84V240H-40Z" fill={`url(#${id}-wash)`} />
                    <path d="M-40 140C240 122 520 150 780 132S1080 118 1240 136V240H-40Z" fill="currentColor" fillOpacity=".02" />
                </g>
            </svg>

            {/* Le sol : une touche de lavis au pied de l'orchidée, une autre sous les pétales ; rien au centre. */}
            {[['ink-footer-pool-left', leftPool], ['ink-footer-pool-right', rightPool]].map(([name, blobs]) => (
                <svg key={name as string} aria-hidden="true" focusable="false" viewBox="0 0 240 44"
                    className={`ink-footer-pool ${name as string} pointer-events-none absolute`}>
                    <g filter={`url(#${id}-bleed-pool)`}>
                        {(blobs as typeof leftPool).map((blob, index) => (
                            <path key={index} d={blob.d} fill="currentColor" fillOpacity={0.16 * blob.tone} />
                        ))}
                    </g>
                </svg>
            ))}

            {/* Orchidée sur sa pierre, en bas à gauche, à côté de la place de Pip. */}
            <OrchidSprig rock className="ink-branch ink-footer-orchid" />

            {/* Pétales tombés du prunier, sous la branche ; les plus lointains, plus pâles. */}
            <svg aria-hidden="true" focusable="false" viewBox="0 0 380 44"
                className="ink-footer-petals pointer-events-none absolute right-[3%] top-1 w-[min(24rem,52%)]">
                {fallen.map((item, index) => (
                    <g key={index} opacity={item.far ? 0.55 : 0.9}>
                        <path d={item.petal} className="ink-plum-petals ink-footer-petal" />
                        <path d={item.blush} className="ink-plum-blush" />
                    </g>
                ))}
            </svg>

            <div className="relative z-10 px-10 sm:px-16">
                <p>{t.footer.copyright}</p>
            </div>
            <InkSeal className="ink-footer-seal pointer-events-none absolute text-vermillon" />
        </footer>
    );
}
