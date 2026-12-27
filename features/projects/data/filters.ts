/** Raccourcis de la grille. Un projet ne compte qu'une fois par filtre,
 * même quand plusieurs de ses technologies correspondent. */
const categories = [
    // React web couvre aussi Next.js. React Native est rangé dans Mobile.
    { label: 'React', tags: ['React', 'Next.js'] },
    { label: 'Next.js', tags: ['Next.js'] },
    { label: 'Angular', tags: ['Angular'] },
    { label: 'TypeScript', tags: ['TypeScript'] },
    { label: 'NestJS', tags: ['NestJS'] },
    { label: 'Java / Spring', tags: ['Java', 'Spring Boot'] },
    { label: 'Python', tags: ['Python'] },
    { label: 'Mobile', tags: ['React Native', 'Expo'] },
    { label: 'IA', en: 'AI', tags: ['OpenAI', 'Anthropic', 'MCP'] },
    { label: 'Optimisation', en: 'Optimization', tags: ['OR-Tools CP-SAT', 'VROOM'] },
];

export function projectFilters<T extends { tech: readonly string[] }>(projects: T[]) {
    return categories.map(({ label, en, tags }) => ({
        id: label, en: en ?? label, tags,
        items: projects.filter(project => project.tech.some(tag => tags.includes(tag))),
    })).filter(filter => filter.items.length);
}
