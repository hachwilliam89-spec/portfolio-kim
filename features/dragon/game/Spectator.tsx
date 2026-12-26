import { useCallback, useEffect, useRef, useState } from 'react';
import type { Translations } from '@/lib/i18n/fr';
import type { DragonEvent } from './flight';

type Lines = Translations['notFound']['dragon']['sumi'];
export type Line = keyof Lines;

/** Les mines de Sumi sur ses planches (6 colonnes de 340 × 360) : planche, colonne, rangée. */
const MOODS: Record<string, [string, number, number]> = {
    watch: ['tanuki-expressions', 0, 0],
    start: ['tanuki-malices', 5, 0],
    cheer: ['tanuki-malices', 5, 0],
    wow: ['tanuki-tour', 2, 1],
    fright: ['tanuki-tour', 2, 1],
    shock: ['tanuki-final', 2, 1],
    laugh: ['tanuki-final', 3, 0],
    smug: ['tanuki-final', 3, 1],
    calm: ['tanuki-expressions', 3, 0],
};
const MOOD_OF: Record<Line, keyof typeof MOODS> = {
    start: 'start', pearl: 'cheer', goldenPearl: 'wow', gold: 'wow', spiritEnd: 'fright', close: 'fright',
    crash: 'shock', tail: 'laugh', reform: 'calm', night: 'calm', dawn: 'calm', won: 'cheer', lost: 'smug', omen: 'fright',
};
export const LINE_OF: Partial<Record<DragonEvent, Line>> = {
    pearl: 'pearl', 'golden-pearl': 'goldenPearl', gold: 'gold', 'spirit-end': 'spiritEnd', 'close-call': 'close',
    crash: 'crash', tail: 'tail', reform: 'reform', won: 'won', lost: 'lost', omen: 'omen',
};

type Remark = { text: string; mood: keyof typeof MOODS; at: number };

/** Les répliques de Sumi, sans le laisser parler par-dessus lui-même. */
export function useSpectator(lines: Lines) {
    const [remark, setRemark] = useState<Remark>({ text: '', mood: 'watch', at: 0 });
    const last = useRef(0);
    const spoken = useRef(lines);
    useEffect(() => { spoken.current = lines; });
    const speak = useCallback((line: Line, force = false) => {
        const now = performance.now();
        if (!force && now - last.current < 1600) return;
        last.current = now;
        const choices = spoken.current[line];
        setRemark({ text: choices[Math.floor(Math.random() * choices.length)], mood: MOOD_OF[line], at: now });
    }, []);
    return { remark, speak };
}

/** Sumi, sur sa crête, regarde la partie. */
export function Spectator({ remark }: { remark: Remark }) {
    const [sheet, col, row] = MOODS[remark.mood];
    const rows = sheet === 'tanuki-tour' || sheet === 'tanuki-final' ? 2 : 1;
    return (
        <div className="dragon-sumi" aria-hidden="true">
            {remark.text && <p key={remark.at} className="dragon-bubble">{remark.text}</p>}
            <svg className="dragon-sumi-face" viewBox={`${340 * col} ${360 * row} 340 360`} overflow="hidden">
                <image href={`/yokai/${sheet}.webp`} width="2040" height={360 * rows} />
            </svg>
            <svg className="dragon-ridge" viewBox="0 0 300 90" preserveAspectRatio="none">
                <path d="M0 90L0 62Q30 50 55 40Q80 22 110 30Q140 8 165 18Q190 30 215 22Q250 12 300 46L300 90Z" />
                <path className="dragon-ridge-line" d="M8 60Q34 48 56 40Q82 24 110 31Q140 10 165 19Q192 32 216 23Q252 14 294 46" />
            </svg>
        </div>
    );
}
