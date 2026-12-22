'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { LanguageContext, languageEvent } from '@/lib/i18n/context';
import { localizedPath, type Lang } from '@/lib/i18n/routes';
import { fr } from '@/lib/i18n/fr';
import { en } from '@/lib/i18n/en';

let fallback: Lang = 'fr';

function readLanguage(): Lang {
    try {
        return localStorage.getItem('lang') === 'en' ? 'en' : 'fr';
    } catch {
        return fallback;
    }
}

function subscribe(onChange: () => void) {
    window.addEventListener('storage', onChange);
    window.addEventListener(languageEvent, onChange);
    return () => {
        window.removeEventListener('storage', onChange);
        window.removeEventListener(languageEvent, onChange);
    };
}

// Une adresse introuvable n'a pas d'équivalent traduit. On garde le jeu monté.
export default function PassageLanguage({ children }: { children: ReactNode }) {
    const lang = useSyncExternalStore(subscribe, readLanguage, (): Lang => 'fr');
    useEffect(() => { document.documentElement.lang = lang; }, [lang]);

    function toggle() {
        fallback = lang === 'fr' ? 'en' : 'fr';
        try { localStorage.setItem('lang', fallback); } catch { /* Choix en mémoire. */ }
        window.dispatchEvent(new Event(languageEvent));
    }
    const t = lang === 'fr' ? fr : en;
    return <LanguageContext.Provider value={{ lang, t, home: localizedPath('/', lang), toggle }}>
        {children}
    </LanguageContext.Provider>;
}
