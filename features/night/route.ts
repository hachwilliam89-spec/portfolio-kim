import type { Metadata } from 'next';
import { alternates, type Lang } from '../../lib/i18n/routes.ts';

export const NIGHT_PATH = '/nuit-du-pinceau';
/** Quitter le jeu ramène au menu de Sumi, qui suit la langue enregistrée. */
export const NIGHT_EXIT = '/passage-du-tanuki?jeu=1';

/** Un secret du passage : la page est publique, mais absente du sitemap et des moteurs de recherche. */
export const nightMetadata = (lang: Lang): Metadata => ({
    title: lang === 'fr' ? 'La nuit du pinceau' : 'The Night of the Brush',
    alternates: alternates(NIGHT_PATH, lang),
    robots: { index: false, follow: true },
});
