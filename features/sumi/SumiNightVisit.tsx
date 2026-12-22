'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { decorStill } from '@/lib/decor-motion';
import './sumi-visit.css';

/**
 * Récompense de tous les sceaux de Sumi (404) : la nuit, le gardien des pages perdues passe le torii et vient
 * dormir près de Pip (planche de nuit de Kim, public/yokai/sumi-nuit.webp : il trottine, s'assoit avec sa gourde,
 * bâille, s'assoupit, une bulle au nez, puis se roule en boule, le chapeau à côté).
 * Un seul fond d'image déplacé de case en case, sans filtre. Décor immobile (téléphone, mouvement réduit) :
 * il est déjà endormi en boule.
 */
const STEPS: [frame: number, ms: number][] = [[0, 1700], [1, 1100], [2, 1300], [3, 1600], [4, 3800], [5, 0]];

export default function SumiNightVisit({ side, height }: { side: 'left' | 'right'; height: number }) {
    const [step, setStep] = useState(0);
    // Rendu côté client seulement (Pip n'est placé qu'une fois la page montée).
    const [still, setStill] = useState(() => decorStill().matches);
    useEffect(() => {
        const query = decorStill();
        const update = () => setStill(query.matches);
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);
    useEffect(() => {
        if (still || step >= STEPS.length - 1) return;
        const timer = window.setTimeout(() => setStep(step + 1), STEPS[step][1]);
        return () => window.clearTimeout(timer);
    }, [still, step]);
    const frame = still ? 5 : STEPS[step][0];
    const width = height * 340 / 360;
    // Il arrive de l'extérieur, du côté opposé à Pip, et se pose contre lui ; le dessin trottine vers la gauche.
    return (
        <span aria-hidden="true" data-sumi-visit={frame} data-arriving={!still && step === 0 || undefined}
            className={`sumi-visit pointer-events-none absolute bottom-0 ${side === 'left' ? 'right-[78%]' : 'left-[78%]'}`}
            style={{ width, height, '--dir': side === 'left' ? -1 : 1 } as CSSProperties}>
            <span className="sumi-visit-sprite" style={{ backgroundPositionX: `${frame * 20}%`, transform: frame === 0 && side === 'left' ? 'scaleX(-1)' : undefined }} />
        </span>
    );
}
