'use client';

import BrushFill from '@/components/ui/BrushFill';
import { Fragment, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useProjectModal } from './useProjectModal';
import type { ProjectCard as Card } from './data/presentation';
import dynamic from 'next/dynamic';
import ProjectCard from './ProjectCard';
import LanternHeading from './LanternHeading';
import { useLanguage } from '@/lib/i18n';
import '@/features/batman/batman-visitor.css';
import { cardLines, cardTopic, type CardTopic } from '@/features/batman/batman-lines';
import './tilt-card.css';

const ProjectModal = dynamic(() => import('./modal/ProjectModal'));

const FILTERS = [
    { label: 'Tous', value: 'all' },
    { label: 'Angular', value: 'Angular' },
    { label: 'Mobile', value: 'React Native' },
    { label: 'Next.js', value: 'Next.js' },
    { label: 'TypeScript', value: 'TypeScript' },
    { label: 'Spring Boot', value: 'Spring Boot' },
    { label: 'NestJS', value: 'NestJS' },
    { label: 'IA', value: 'OpenAI' },
    { label: 'Docker', value: 'Docker' },
];

function ProjectFilters({ active, onChange }: { active: string; onChange: (value: string) => void }) {
    const { lang, t } = useLanguage();
    return (
        <div className="flex flex-wrap gap-2 justify-center mb-10">
            {FILTERS.map((f) => (
                <button
                    key={f.value}
                    onClick={() => onChange(f.value)}
                    aria-pressed={active === f.value}
                    className="project-filter relative isolate px-4 text-sm font-semibold"
                >
                    {active === f.value && <BrushFill />}
                    {f.value === 'all' ? t.projects.filterAll : f.value === 'OpenAI' && lang === 'en' ? 'AI' : f.label}
                </button>
            ))}
        </div>
    );
}

export default function ProjectGrid({ currentProjects, children }: { currentProjects: Card[]; children: ReactNode }) {
    const { t } = useLanguage();
    const modal = useProjectModal();
    const [activeFilter, setActiveFilter] = useState('all');
    // Mobile : les autres réalisations restent repliées derrière un bouton, sauf quand un filtre est actif.
    const [showOthers, setShowOthers] = useState(false);
    const [batmanCameo, setBatmanCameo] = useState<{ projectId: number; topic: CardTopic; line: number } | null>(null);
    // Les images des cartes se chargent dès que la section est à un écran et demi (voir ProjectCover).
    const sectionRef = useRef<HTMLElement>(null);
    const [coversNear, setCoversNear] = useState(false);
    useEffect(() => {
        const section = sectionRef.current;
        if (!section) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            setCoversNear(true);
        }, { rootMargin: '150% 0px' });
        observer.observe(section);
        return () => observer.disconnect();
    }, []);
    const batmanNextCameoAt = useRef(0);
    const batmanHoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const batmanLeaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => {
        if (batmanHoverTimer.current) clearTimeout(batmanHoverTimer.current);
        if (batmanLeaveTimer.current) clearTimeout(batmanLeaveTimer.current);
    }, []);
    // Batman passe sur la carte survolée et réagit à sa techno (il adore PHP et le backend, déteste Java et JavaScript).
    const showBatman = (project: Card, eventTime: number) => {
        const topic = cardTopic(project.tech);
        if (!topic || modal.selection || batmanCameo || document.hidden || eventTime < batmanNextCameoAt.current) return;
        if (batmanHoverTimer.current) clearTimeout(batmanHoverTimer.current);
        batmanHoverTimer.current = setTimeout(() => {
            if (document.hidden) return;
            const line = Math.floor(Math.random() * cardLines[topic].length);
            setBatmanCameo({ projectId: project.id, topic, line });
            batmanNextCameoAt.current = performance.now() + 90_000 + Math.random() * 60_000;
            batmanLeaveTimer.current = setTimeout(() => setBatmanCameo(null), 6_500);
        }, 1_200);
    };
    const cancelBatmanHover = () => {
        if (batmanHoverTimer.current) clearTimeout(batmanHoverTimer.current);
    };
    const openProject = (event: MouseEvent<HTMLAnchorElement>, project: Card) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        cancelBatmanHover();
        setBatmanCameo(null);
        void modal.open(event, project);
    };

    const featuredIds = [10, 9, 8];
    const matchesFilter = (project: Card) => activeFilter === 'all'
        || project.tech.some(tech => tech.includes(activeFilter));
    const featured = featuredIds.flatMap(id => currentProjects.filter(project => project.id === id && matchesFilter(project)));
    const others = currentProjects.filter(project => !featuredIds.includes(project.id) && matchesFilter(project));
    const groups = [
        { title: t.projects.featured, items: featured, featured: true },
        { title: t.projects.moreProjects, items: others, featured: false },
    ].filter(group => group.items.length > 0);
    const othersFolded = activeFilter === 'all' && !showOthers;
    /** Grille de 6 colonnes (4 sur tablette), deux par carte : une dernière rangée incomplète se centre. */
    const centering = (index: number, count: number) => {
        const md = count % 2 === 1 && index === count - 1 ? 'md:col-start-2' : '';
        const lgStart = count % 3 === 2 && index === count - 2 ? 'lg:col-start-2'
            : count % 3 === 1 && index === count - 1 ? 'lg:col-start-3' : md ? 'lg:col-start-auto' : '';
        return `${md} ${lgStart}`;
    };
    return (
        <>
            <section ref={sectionRef} id="projects" className="max-w-6xl mx-auto px-4 pt-10 pb-16">
                {children}

                <ProjectFilters active={activeFilter} onChange={setActiveFilter} />

                <div className="grid md:grid-cols-4 lg:grid-cols-6 gap-8 items-stretch">
                    {groups.map(group => (
                        <Fragment key={group.title}>
                            {!group.featured && othersFolded && (
                                <button type="button" onClick={() => setShowOthers(true)}
                                    className="md:hidden col-span-full justify-self-center inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-gold/50 bg-white dark:bg-washi-dark text-sm font-semibold text-ink hover:border-vermillon hover:text-vermillon dark:hover:text-[#e98c70] transition-colors">
                                    {t.projects.showOthers.replace('{count}', String(others.length))}
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                </button>
                            )}
                            <LanternHeading featured={group.featured}
                                className={!group.featured && othersFolded ? 'max-md:hidden' : ''}>{group.title}</LanternHeading>
                            {group.items.map((project, index) => (
                                <ProjectCard key={project.id} project={project} index={index}
                                    center={centering(index, group.items.length)} featured={group.featured}
                                    folded={!group.featured && othersFolded} coversNear={coversNear}
                                    onPrepare={modal.prepare} onCancelPreparation={modal.cancelPreparation}
                                    onOpen={openProject} onRead={showBatman} onLeave={cancelBatmanHover}
                                    cameo={batmanCameo?.projectId === project.id && !modal.selection ? batmanCameo : null} />
                            ))}
                        </Fragment>
                    ))}
                    {others.length > 0 && (
                        <a href="https://github.com/hachwilliam89-spec?tab=repositories" target="_blank" rel="noopener noreferrer"
                            className={`col-span-full justify-self-center -mt-2 inline-flex items-center gap-2 text-sm text-ink/70 underline decoration-gold/60 underline-offset-4 hover:text-vermillon dark:hover:text-[#e98c70] transition-colors ${othersFolded ? 'max-md:hidden' : ''}`}>
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.5.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03A9.56 9.56 0 0 1 12 6.84c.85 0 1.71.11 2.5.34 1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.94.36.31.68.92.68 1.86v2.75c0 .27.18.58.69.48A10 10 0 0 0 22 12c0-5.52-4.48-10-10-10z"/></svg>
                            {t.projects.githubRepos}
                        </a>
                    )}
                </div>
            </section>

            {modal.selection && (
                <ProjectModal {...modal.selection} onSelectProject={modal.switchVersion} onClose={modal.close} />
            )}
        </>
    );
}
