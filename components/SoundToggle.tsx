'use client';

import { useSyncExternalStore } from 'react';
import { cycleSoundMode, getServerSoundMode, getSoundMode, subscribeSound } from '@/lib/sound';
import { useLanguage, fr, en } from '@/lib/i18n';

/**
 * Le sceau 音 (« son ») : coupé, il n'est qu'un contour pâle ; en ambiance zen, il s'encre de vermillon ;
 * en lo-fi, trois petites ondes battent à côté. Un clic passe au mode suivant (coupé → zen → lo-fi).
 */
export default function SoundToggle({ className = '' }: { className?: string }) {
    const mode = useSyncExternalStore(subscribeSound, getSoundMode, getServerSoundMode);
    const { lang } = useLanguage();
    const t = (lang === 'fr' ? fr : en).nav;
    const label = mode === 'off' ? t.soundOff : mode === 'zen' ? t.soundZen : t.soundLofi;
    const on = mode !== 'off';
    return (
        <button
            type="button"
            onClick={cycleSoundMode}
            className={`ink-nav-control ink-sound-toggle relative grid h-11 w-11 place-items-center ${className}`}
            aria-label={label}
            title={label}
            data-mode={mode}
        >
            <svg viewBox="0 0 24 24" className="h-6 w-6 -rotate-3" aria-hidden="true">
                <rect x="2.5" y="2.5" width="19" height="19" rx="2.5"
                    className={on ? 'fill-vermillon dark:fill-[#d8573a]' : 'fill-none'}
                    stroke="currentColor" strokeWidth={on ? 0 : 1.4} strokeOpacity={on ? 0 : 0.55} />
                <text x="12" y="17" textAnchor="middle" fontSize="13" fontWeight="700"
                    className={on ? 'fill-[#fbf6ec]' : 'fill-current opacity-60'}
                    style={{ fontFamily: '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Songti SC", serif' }}>音</text>
                {!on && <path d="M4 20 L20 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.45" />}
            </svg>
            {mode === 'lofi' && (
                <span className="ink-sound-waves absolute -right-0.5 bottom-2 flex items-end gap-[2px]" aria-hidden="true">
                    <i /><i /><i />
                </span>
            )}
        </button>
    );
}
