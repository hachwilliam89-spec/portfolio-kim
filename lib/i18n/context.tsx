'use client';

import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { localizedPath, translatedPath, type Lang } from './routes';
import type { Dictionary } from './dictionary';

interface LanguageContextType {
    lang: Lang;
    t: Dictionary;
    home: string;
    toggle: () => void;
}

export const LanguageContext = createContext<LanguageContextType | null>(null);
export const languageEvent = 'portfolio-language-change';

// La langue d'une page indexable est celle de son URL, y compris au premier rendu.
export function LanguageProvider({ children, lang, t }: { children: ReactNode; lang: Lang; t: Dictionary }) {
    useEffect(() => {
        try {
            localStorage.setItem('lang', lang);
            const restore = sessionStorage.getItem('ink:language');
            sessionStorage.removeItem('ink:language');
            if (!restore) return;
            const { path, y } = JSON.parse(restore);
            if (path === location.pathname) {
                window.scrollTo({ top: y, behavior: 'instant' });
                window.dispatchEvent(new Event(languageEvent));
            }
        } catch { /* Stockage privé indisponible. */ }
    }, [lang]);

    const toggle = () => {
        const path = translatedPath(location.pathname, lang === 'fr' ? 'en' : 'fr');
        try {
            sessionStorage.setItem('ink:language', JSON.stringify({ path, y: window.scrollY }));
        } catch { /* La navigation reste disponible. */ }
        location.assign(path + location.search + location.hash);
    };

    return <LanguageContext.Provider value={{ lang, t, home: localizedPath('/', lang), toggle }}>
        {children}
    </LanguageContext.Provider>;
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (!context) throw new Error('LanguageProvider manquant');
    return context;
}
