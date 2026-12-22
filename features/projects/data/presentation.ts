import type { Project } from './types';
import { currentProjects, projects } from './catalog.ts';

const previews: Record<string, { file: string; gesture: string }> = {
    trame: { file: 'trame-planning-semaine.webp', gesture: 'brush' },
    equilibre: { file: 'equilibre-journal.jpg', gesture: 'drop' },
    'kcd-formes': { file: 'war-seasons-printemps.jpg', gesture: 'dry' },
};

// Liste explicite : ajouter une rubrique au catalogue ne doit pas alourdir l'accueil.
export function projectCard(project: Project, lang: 'fr' | 'en') {
    const { id, slug, title, tech, image, imageKind, links, award, status, demoRequiresAccount } = project;
    const choice = previews[slug];
    const index = project.screenshots.findIndex(({ url }) => choice
        ? url.split('?')[0] === '/images/' + choice.file
        : url !== image);
    const shot = project.screenshots[index];
    return {
        id, slug, title, tech, image, imageKind, links, award, status, demoRequiresAccount,
        preview: shot && { index, url: shot.url, gesture: choice?.gesture ?? 'brush' },
        shortDescription: lang === 'en' ? project.shortDescriptionEn ?? project.shortDescription : project.shortDescription,
        accessNote: lang === 'en' ? project.accessNoteEn ?? project.accessNote : project.accessNote,
    };
}

export type ProjectCard = ReturnType<typeof projectCard>;

export function projectPair(slug: string) {
    const project = currentProjects.find(item => item.slug === slug);
    if (!project) return;
    return { project, relatedProject: projects.find(item => item.id === project.previousVersionId) };
}
