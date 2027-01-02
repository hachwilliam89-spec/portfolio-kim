import type { Project } from './types';
import { currentProjects, projectVersions } from './catalog.ts';

const previews: Record<string, { file: string; gesture: string }> = {
    trame: { file: 'trame-planning-semaine.webp', gesture: 'brush' },
    equilibre: { file: 'equilibre-journal.jpg', gesture: 'drop' },
    'kcd-formes': { file: 'war-seasons-v3-duches.webp', gesture: 'dry' },
};

// Liste explicite : ajouter une rubrique au catalogue ne doit pas alourdir l'accueil.
export function projectCard(project: Project, lang: 'fr' | 'en') {
    const { id, slug, title, tech, image, imageKind, links, award, status, visitorDemo } = project;
    const choice = previews[slug];
    const index = project.screenshots.findIndex(({ url }) => choice
        ? url.split('?')[0] === '/images/' + choice.file
        : url !== image);
    const shot = project.screenshots[index];
    return {
        id, slug, title, tech, image, imageKind, links, award, status, visitorDemo,
        preview: shot && { index, url: shot.url, gesture: choice?.gesture ?? 'brush' },
        shortDescription: lang === 'en' ? project.shortDescriptionEn ?? project.shortDescription : project.shortDescription,
        accessNote: lang === 'en' ? project.accessNoteEn ?? project.accessNote : project.accessNote,
    };
}

export type ProjectCard = ReturnType<typeof projectCard>;

export function projectPair(slug: string) {
    const project = currentProjects.find(item => item.slug === slug);
    if (!project) return;
    const [, relatedProject, ...archives] = projectVersions(project);
    return { project, relatedProject, archives };
}
