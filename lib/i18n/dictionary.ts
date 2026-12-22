import { fr, type Translations } from './fr';
import { en } from './en';
import type { Lang } from './routes';

export type Dictionary = Omit<Translations, 'notFound'>;

// Les jeux contiennent aussi des fonctions de formatage. Seul le passage les charge.
export function dictionary(lang: Lang): Dictionary {
    const { nav, hero, projects, filters, about, contact, footer } = lang === 'fr' ? fr : en;
    return { nav, hero, projects, filters, about, contact, footer };
}
