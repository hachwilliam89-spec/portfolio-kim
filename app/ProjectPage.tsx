import { alternates, localizedPath, type Lang } from '@/lib/i18n/routes';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { currentProjects, publicProjects, projectVersions, projectPath, projectShareImage } from '@/features/projects/data/catalog';
import { SITE_NAME, SITE_URL, person } from '@/lib/seo';
import ProjectDetail from '@/features/projects/ProjectDetail';
import StructuredData from '@/components/ui/StructuredData';

export type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
    return publicProjects.map(project => ({ slug: project.slug }));
}

export async function projectMetadata({ params }: Props, lang: Lang): Promise<Metadata> {
    const { slug } = await params;
    const project = publicProjects.find(item => item.slug === slug);
    if (!project) return {};
    const path = projectPath(project);
    const shareImage = projectShareImage(project);
    const title = lang === 'en' ? project.title : project.searchPreview?.title ?? project.title;
    const description = lang === 'en' ? project.shortDescriptionEn ?? project.shortDescription
        : project.searchPreview?.description ?? project.shortDescription;
    return {
        title,
        description,
        alternates: alternates(path, lang),
        openGraph: {
            type: 'article', locale: lang === 'fr' ? 'fr_FR' : 'en_US', siteName: SITE_NAME,
            url: localizedPath(path, lang), title: `${title} | ${SITE_NAME}`,
            description,
            images: [{ url: shareImage, width: 1200, height: 630, alt: `${project.title} — ${SITE_NAME}` }],
        },
        twitter: { card: 'summary_large_image', title: `${title} | ${SITE_NAME}`, description, images: [shareImage] },
    };
}

export default async function ProjectPage({ params, lang }: Props & { lang: Lang }) {
    const { slug } = await params;
    const project = publicProjects.find(item => item.slug === slug);
    if (!project) notFound();
    const current = currentProjects.find(item => projectVersions(item).includes(project)) ?? project;
    const versions = projectVersions(current).filter(item => publicProjects.includes(item));
    const url = `${SITE_URL}${localizedPath(projectPath(project), lang)}`;
    return <>
        <StructuredData data={{
            '@context': 'https://schema.org',
            '@graph': [person, {
                '@type': 'CreativeWork', '@id': `${url}#project`,
                name: project.title, url, description: lang === 'en' ? project.shortDescriptionEn ?? project.shortDescription : project.shortDescription,
                image: `${SITE_URL}${project.image}`, inLanguage: lang,
                contributor: { '@id': person['@id'] },
            }, {
                '@type': 'BreadcrumbList', itemListElement: [
                    { '@type': 'ListItem', position: 1, name: lang === 'fr' ? 'Accueil' : 'Home', item: SITE_URL + localizedPath('/', lang) },
                    { '@type': 'ListItem', position: 2, name: project.title, item: url },
                ],
            }],
        }} />
        <ProjectDetail lang={lang} project={project} versions={versions} others={currentProjects.filter(item => item.id !== current.id).map(item => ({ title: item.title, href: localizedPath(projectPath(item), lang) }))} />
    </>;
}
