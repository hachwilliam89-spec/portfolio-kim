import { dryStroke, seeded } from '@/lib/ink/ink-brush';

/**
 * Le trait de pinceau des titres de l'accueil, en plus court, sous les titres des fiches projet :
 * un seul geste à demi sec, légèrement montant.
 */
const stroke = dryStroke(seeded(20261215), [6, 9], [214, 5], 7, 1.3);

export default function BrushRule({ className = '' }: { className?: string }) {
    return (
        <svg aria-hidden="true" focusable="false" viewBox="0 0 220 14"
            className={`pointer-events-none block h-2.5 w-32 overflow-visible text-ink ${className}`}>
            <g fill="currentColor" opacity=".75">
                <path d={stroke.dense} />
                <path d={stroke.light} fillOpacity=".55" />
            </g>
        </svg>
    );
}
