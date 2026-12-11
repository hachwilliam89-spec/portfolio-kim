'use client';

import { createContext, useCallback, useContext, useSyncExternalStore } from 'react';

type Theme = 'light' | 'dark';

const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void }>({
    theme: 'light',
    toggleTheme: () => {},
});

// Le thème vit dans la classe .dark de <html> (posée avant l'hydratation par le script anti-flash) :
// on s'y abonne au lieu de le recopier dans un état React.
function readTheme(): Theme {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function subscribeTheme(onChange: () => void) {
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
}

function serverTheme(): Theme { return 'light'; }

// Dernier point touché : origine de la goutte d'encre quand le bouton n'a pas le focus.
const lastPointer: { x?: number; y?: number } = {};
if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', event => {
        lastPointer.x = event.clientX;
        lastPointer.y = event.clientY;
    }, { passive: true, capture: true });
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const theme = useSyncExternalStore(subscribeTheme, readTheme, serverTheme);

    const toggleTheme = useCallback(() => {
        const next: Theme = readTheme() === 'light' ? 'dark' : 'light';
        const root = document.documentElement;
        const apply = () => {
            root.classList.toggle('dark', next === 'dark');
            try { localStorage.setItem('theme', next); } catch { /* stockage indisponible : le thème reste actif pour la session */ }
            // Signale un changement volontaire (clic), pour animer le lever/coucher du soleil et de la lune
            window.dispatchEvent(new CustomEvent('theme-switch', { detail: next }));
        };
        // Goutte d'encre : la nuit se répand depuis le bouton comme une encre qui bave dans le papier ;
        // au retour du jour, l'eau lave l'encre depuis le même point. Sans View Transitions ou en
        // mouvement réduit, on garde le changement direct.
        const transition = (document as Document & { startViewTransition?: (update: () => Promise<void>) => unknown }).startViewTransition;
        if (!transition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            apply();
            return;
        }
        const button = document.activeElement instanceof HTMLElement && document.activeElement.closest('button')
            ? document.activeElement.getBoundingClientRect() : null;
        const x = button ? button.left + button.width / 2 : lastPointer.x ?? window.innerWidth - 80;
        const y = button ? button.top + button.height / 2 : lastPointer.y ?? 40;
        root.style.setProperty('--ink-drop-x', `${x.toFixed(0)}px`);
        root.style.setProperty('--ink-drop-y', `${y.toFixed(0)}px`);
        root.style.setProperty('--ink-drop-mask', next === 'dark' ? "url('/ink-blot.svg')" : "url('/ink-wash.svg')");
        root.style.setProperty('--ink-drop-duration', next === 'dark' ? '1.15s' : '1.3s');
        // Pip sursaute quand l'encre l'atteint : on lui dit d'où part la goutte et combien de temps elle s'étend.
        window.dispatchEvent(new CustomEvent('ink:drop', { detail: { x, y, duration: next === 'dark' ? 1150 : 1300 } }));
        root.style.setProperty('--ink-drop-ease', next === 'dark' ? 'cubic-bezier(.6, 0, .3, 1)' : 'cubic-bezier(.45, 0, .25, 1)');
        const done = transition.call(document, async () => {
            apply();
            // Laisse React peindre le nouveau thème avant la capture du nouvel état.
            await new Promise(resolve => setTimeout(resolve, 0));
        }) as { finished: Promise<void> };
        done.finished.finally(() => {
            for (const name of ['--ink-drop-mask', '--ink-drop-duration', '--ink-drop-ease']) root.style.removeProperty(name);
        });
    }, []);

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export const useTheme = () => useContext(ThemeContext);
