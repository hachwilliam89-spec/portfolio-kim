'use client';

import { useSyncExternalStore } from 'react';
import { maskFit, masks, odori } from '@/lib/masks';
import { award, cloth, collar, crescent, initialWardrobe, medal, readWardrobe, thread, train,
    type Companion, type Mask, type Display, type Outfit, type Wardrobe } from '@/lib/threads';

const key = 'night-wardrobe';
let cached = initialWardrobe, raw: string | null = null, memoryOnly = false;
function snapshot() {
    if (!memoryOnly) try {
        const value = localStorage.getItem(key);
        if (value !== raw) { raw = value; cached = readWardrobe(value); }
    } catch { /* Navigation privée. */ }
    return cached;
}
function subscribe(fn: () => void) {
    window.addEventListener('storage',fn);
    window.addEventListener(key,fn);
    return () => { window.removeEventListener('storage',fn); window.removeEventListener(key,fn); };
}
export const useWardrobe = () => useSyncExternalStore(subscribe,snapshot,()=>initialWardrobe);
function save(next: Wardrobe) {
    if (cached === next) return;
    cached = next;
    raw = JSON.stringify(next);
    try { localStorage.setItem(key,raw); memoryOnly = false; } catch { memoryOnly = true; }
    window.dispatchEvent(new Event(key));
}
export function recordWins(routes: number[], nine: boolean) {
    save(award(snapshot(),routes,nine));
}
export function dress(name: Companion, choice: Partial<Outfit>) {
    const w = snapshot();
    if (choice.display && !w.earned) return;
    save({...w,[name]:{...w[name],...choice}});
}

export function Silk({ name, display, back, x, y, flip, folded, scale = 1 }: {
    name: Companion; display: Display; back?: boolean; x: number; y: number; flip?: boolean; folded?: boolean; scale?: number;
}) {
    const cat = name === 'cat';
    const pin = display === 'pin';
    if (display === 'off' || (back && pin)) return null;
    if (folded && !pin) {
        if (back) return null;
        return <svg viewBox={cat ? '0 0 192 192' : '0 0 192 208'} aria-hidden="true" data-silk={name} data-display={display}
            className="pointer-events-none absolute inset-0 h-full w-full">
            <g transform={cat ? 'translate(96 150)' : 'translate(146 141) rotate(12)'}>
                <path d={cat ? 'M-65 -16 Q-7 -4 57 -13 L50 4 L42 9 L45 21 Q0 32 -60 15Z' :
                    'M-29 -27 Q28 -43 34 8 L42 23 L19 18 L14 24 L-24 13 Q-9 -6 -29 -27Z'}
                    fill={cloth[name][0]} stroke="#301c2c" strokeWidth="2"/>
                <path d={cat ? 'M-57 8 Q0 24 43 14' : 'M-18 7 L13 16 L19 11 L30 14'}
                    stroke="#ffc771" fill="none" strokeWidth="2"/>
                <path d={medal} fill={cloth[name][1]} stroke="#ffda91" strokeWidth="2"/>
                {cat ? <text textAnchor="middle" y="5" fontFamily="monospace" fontWeight="bold" fontSize="14" fill="#ffda91">C#</text>
                    : <path d={crescent} fill="#ffda91"/>}
            </g>
        </svg>;
    }
    const dx = pin ? 166 : x;
    const dy = pin ? 38 : y;
    const size = pin ? 1.65 : scale;
    return <svg viewBox={cat ? '0 0 192 192' : '0 0 192 208'} aria-hidden="true" data-silk={name} data-display={display}
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <g transform={`translate(${dx} ${dy}) scale(${size})`}>
            {!pin && <g transform={flip ? 'scale(-1 1)' : undefined}>
                {(back ? train : collar).map((d,i)=><path key={d} d={d} fill={cloth[name][i]} stroke={i ? 'none' : '#231426'} strokeWidth="2"/>)}
                {back && <path d={thread} fill="none" stroke="#ffd88b" strokeWidth="2"/>}
            </g>}
            {!back && <g transform={pin ? undefined : 'translate(0 8)'}>
                {pin && <path d="M-9 3 L-12 29 L0 21 L12 29 L9 3Z" fill={cloth[name][0]} stroke="#ffda91"/>}
                <path d={medal} fill={cloth[name][1]} stroke="#ffda91" strokeWidth="2"/>
                {cat ? <text textAnchor="middle" y="5" fontFamily="monospace" fontWeight="bold" fontSize="14" fill="#ffda91">C#</text>
                    : <path d={crescent} fill="#ffda91"/>}
            </g>}
        </g>
    </svg>;
}

export function FestivalMask({ name, mode, sheet, frame, flip, eyes, root = '' }: {
    name: Companion; mode: Mask; sheet: string; frame: number; flip?: boolean;
    eyes?: readonly [number,number,number,number]; root?: string;
}) {
    const fit = maskFit(name,sheet,frame,mode,eyes);
    if (!fit) return null;
    return <svg viewBox={name === 'pip' ? '0 0 128 138.667' : '0 0 128 128'} aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" data-mask={name} data-position={mode}>
        <g transform={flip ? 'translate(128 0) scale(-1 1)' : undefined}>
            <g transform={`translate(${fit.x} ${fit.y}) rotate(${fit.angle}) scale(${fit.scale})`}>
                {fit.side
                    ? <image href={root+odori[name]} x="-80" y="-80" width="208" height="208" transform={`scale(${fit.side} 1)`}/>
                    : <image href={root+masks[name]} x="-80" y="-80" width="160" height="128"/>}
            </g>
        </g>
    </svg>;
}
