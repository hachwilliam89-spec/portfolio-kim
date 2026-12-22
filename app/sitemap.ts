import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';
import { localizedPath } from '@/lib/i18n/routes';
import { currentProjects, projectPath } from '@/features/projects/data/catalog';

export default function sitemap(): MetadataRoute.Sitemap {
    return ['/', ...currentProjects.map(projectPath)].flatMap(path => {
        const languages = { fr: SITE_URL + path, en: SITE_URL + localizedPath(path, 'en') };
        return Object.values(languages).map(url => ({ url, alternates: { languages } }));
    });
}
