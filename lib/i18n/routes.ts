export type Lang = 'fr' | 'en';

export function localizedPath(path: string, lang: Lang) {
    if (lang === 'fr') return path;
    return path === '/' ? '/en' : '/en' + path;
}

export function translatedPath(path: string, lang: Lang) {
    return localizedPath(path.replace(/^\/en(?=\/|$)/, '') || '/', lang);
}

export function alternates(path: string, lang: Lang) {
    return {
        canonical: localizedPath(path, lang),
        languages: { fr: path, en: localizedPath(path, 'en'), 'x-default': path },
    };
}
