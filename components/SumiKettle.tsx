'use client';

import { HIDEOUTS } from './ink-hideouts';
import { dryStroke, seeded, type Point } from './ink-brush';
import { useSumi } from '@/lib/sumi';

/**
 * Souvenir du bonneteau gagné à la 404 : une petite bouilloire de fonte qui fume dans le coin bambous de Pip
 * (Sumi a été bouilloire de temple, il en a laissé une). Même dessin que les bouilloires du défi, sans filtre ;
 * la vapeur monte en trois filets, immobile sur téléphone et en mouvement réduit (bloc final de ink-landscape.css).
 */
const KETTLE = HIDEOUTS.kettle[1];
/** Un rameau sort de la tige de bambou ; la bouilloire y pend au bout d'une cordelette, comme au crochet d'un âtre. */
const TWIG = dryStroke(seeded(4042), [-50, -150], [4, -142], 4.5, 1.4);

/** at : le pied de la bouilloire ; le rameau part 50 unités à gauche (la tige), 150 au-dessus. */
export default function SumiKettle({ at, scale }: { at: Point; scale: number }) {
    const { seals } = useSumi();
    if (seals.bonneteau === undefined) return null;
    return (
        <g className="sumi-kettle" transform={`translate(${at[0]} ${at[1]}) scale(${scale})`} aria-hidden="true">
            <g fill="currentColor" fillOpacity=".8">
                <path d={TWIG.dense} />
                <path d={TWIG.light} fillOpacity=".5" />
            </g>
            <path d="M0 -143Q1.5 -100 0 -52M-24 -34Q-14 -58 0 -52Q14 -58 24 -34" fill="none" stroke="currentColor" strokeOpacity=".7" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
            {KETTLE.parts.map((part, key) => (
                <path key={key} d={part.d} className={`sumi-kettle-${part.tone}`}
                    stroke={part.outline ? 'currentColor' : undefined} strokeOpacity={part.outline ? .75 : undefined}
                    strokeWidth={part.outline ? 1.3 : undefined} vectorEffect={part.outline ? 'non-scaling-stroke' : undefined} />
            ))}
            <g className="sumi-steam" fill="none" stroke="currentColor" strokeLinecap="round">
                {[-5, 1, 7].map((x, index) => (
                    <path key={x} d={`M${x} -56q-5 -8 0 -16t0 -16t0 -14`} strokeWidth={1.6 - index * .3} style={{ animationDelay: `${index * -1.1}s` }} />
                ))}
            </g>
        </g>
    );
}
