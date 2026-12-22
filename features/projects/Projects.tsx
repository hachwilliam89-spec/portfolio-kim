import SectionTitle from '@/components/ui/SectionTitle';
import { dictionary } from '@/lib/i18n/dictionary';
import type { Lang } from '@/lib/i18n/routes';
import { currentProjects } from './data/catalog';
import { projectCard } from './data/presentation';
import ProjectGrid from './ProjectGrid';

export default function Projects({ lang }: { lang: Lang }) {
    const cards = currentProjects.map(project => projectCard(project, lang));
    return (
        <ProjectGrid currentProjects={cards}>
            <SectionTitle>{dictionary(lang).projects.title}</SectionTitle>
        </ProjectGrid>
    );
}
