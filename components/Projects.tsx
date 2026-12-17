'use client';

import { Download, Globe, Github, LockKeyhole } from 'lucide-react';
import BrushFill from './BrushFill';

import { Fragment, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import BatmanSprite from './BatmanSprite';
import { projects, currentProjects, projectPath } from '@/lib/projects';
import { motion } from 'framer-motion';
import { FaCss3Alt } from 'react-icons/fa';
import type { IconType } from 'react-icons';
import {
    SiJavascript, SiPhp, SiHtml5, SiNextdotjs, SiPrisma,
    SiDocker, SiTailwindcss, SiReact, SiThreedotjs, SiNodedotjs, SiNestjs,
    SiPostgresql, SiMysql, SiSwagger, SiSpring, SiMariadb,
    SiTypescript, SiLeaflet,
    SiOpenjdk, SiPython,
    SiAngular, SiRabbitmq, SiNx, SiKeycloak, SiGithubactions,
} from 'react-icons/si';
import ProjectModal from './ProjectModal';
import ProjectCover, { ProjectPreview } from './ProjectCover';
import SectionTitle from './SectionTitle';
import LanternHeading from './LanternHeading';
import type { Project } from '@/lib/types';
import { useLanguage, fr, en } from '@/lib/i18n';
import BatmanSpeechBubble from './BatmanSpeechBubble';
import './batman-visitor.css';
import { cardLines, cardPose, cardTopic, tellPip, type CardTopic } from './batman-lines';
import { batmanFrameDelay, batmanFrames } from './batman-sprites';
import { phoneSprites } from '@/lib/sprite-root';
import './tilt-card.css';

type TechIconMap = Record<string, IconType | null>;

const techIcons: TechIconMap = {
    'Javascript': SiJavascript,
    'PHP': SiPhp,
    'HTML': SiHtml5,
    'CSS': FaCss3Alt,
    'Next.js': SiNextdotjs,
    'Prisma': SiPrisma,
    'Docker': SiDocker,
    'Tailwind CSS': SiTailwindcss,
    'React': SiReact,
    'Three.js': SiThreedotjs,
    'React Native': SiReact,
    'Node.js': SiNodedotjs,
    'NestJS': SiNestjs,
    'PostgreSQL': SiPostgresql,
    'Prisma ORM': SiPrisma,
    'MySQL': SiMysql,
    'Swagger': SiSwagger,
    'API REST': null,
    'shadcn/ui': null,
    'Spring Boot': SiSpring,
    'Java': SiOpenjdk,
    'Python': SiPython,
    'Angular': SiAngular,
    'RabbitMQ': SiRabbitmq,
    'Nx': SiNx,
    'Keycloak': SiKeycloak,
    'GitHub Actions': SiGithubactions,
    'OR-Tools CP-SAT': null,
    'Playwright': null,
    'WebSocket': null,
    'MariaDB': SiMariadb,
    'TypeScript': SiTypescript,
    'Leaflet': SiLeaflet,
    'Phaser': null,
    'CI/CD': null,
    'Architecture hexagonale': null,
    'OSRM': null,
    'VRPTW': null,
    'Drizzle ORM': null,
    'Zod': null,
    'n8n': null,
    'Nextcloud': null,
    'Odoo': null,
    'OpenAI': null,
    'Anthropic': null,
    'React PDF': null,
    'Vitest': null,
    'XML-RPC': null,
};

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

/** Inclinaison maximale d'une carte (degrés) : moins en hauteur, les cartes sont hautes. */
const TILT_X = 3;
const TILT_Y = 6;
/** Après ce délai sans mouvement, la carte se remet à plat pour qu'on lise un texte net. */
const SETTLE_DELAY = 650;
const TILT_VARIABLES = ['--tilt-rx', '--tilt-ry', '--tilt-gx', '--tilt-gy', '--tilt-sx', '--tilt-sy'];
const settleTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

function setTilt(card: HTMLElement, x: number, y: number, strength: number) {
    card.style.setProperty('--tilt-rx', `${((y - .5) * 2 * TILT_X * strength).toFixed(2)}deg`);
    card.style.setProperty('--tilt-ry', `${((.5 - x) * 2 * TILT_Y * strength).toFixed(2)}deg`);
    card.style.setProperty('--tilt-sx', `${((.5 - x) * 28 * strength).toFixed(1)}px`);
    card.style.setProperty('--tilt-sy', `${((.5 - y) * 20 * strength).toFixed(1)}px`);
}

/**
 * La carte se tourne vers le curseur : le coin survolé vient vers l'avant, le reflet le suit
 * et l'ombre glisse à l'opposé ; quand le curseur s'arrête, elle se remet à plat (toujours soulevée).
 * Variables CSS seulement (tilt-card.css), souris uniquement.
 */
function onTiltMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return;
    const card = event.currentTarget;
    const box = card.getBoundingClientRect();
    const x = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1);
    const y = Math.min(Math.max((event.clientY - box.top) / box.height, 0), 1);
    card.dataset.tilt = 'live';
    setTilt(card, x, y, 1);
    card.style.setProperty('--tilt-gx', `${(x * 100).toFixed(1)}%`);
    card.style.setProperty('--tilt-gy', `${(y * 100).toFixed(1)}%`);
    clearTimeout(settleTimers.get(card));
    settleTimers.set(card, setTimeout(() => {
        card.dataset.tilt = 'settled';
        setTilt(card, x, y, 0);
    }, SETTLE_DELAY));
}

function onTiltLeave(event: PointerEvent<HTMLElement>) {
    const card = event.currentTarget;
    clearTimeout(settleTimers.get(card));
    delete card.dataset.tilt;
    TILT_VARIABLES.forEach(name => card.style.removeProperty(name));
}

export default function Projects() {
    const { lang } = useLanguage();
    const t = lang === 'fr' ? fr : en;
    const [initialShot, setInitialShot] = useState(0);
    const [selectedProject, setSelectedProject] = useState<Project | null>(null);
    const [activeFilter, setActiveFilter] = useState('all');
    // Mobile : les autres réalisations restent repliées derrière un bouton, sauf quand un filtre est actif.
    const [showOthers, setShowOthers] = useState(false);
    const [batmanCameo, setBatmanCameo] = useState<{ projectId: number; topic: CardTopic; line: number } | null>(null);
    const [batmanLaptopFrame, setBatmanLaptopFrame] = useState(0);
    // Les images des cartes se chargent dès que la section est à un écran et demi (voir ProjectCover).
    const sectionRef = useRef<HTMLElement>(null);
    const [coversNear, setCoversNear] = useState(false);
    useEffect(() => {
        const section = sectionRef.current;
        if (!section || coversNear) return;
        const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setCoversNear(true); }, { rootMargin: '150% 0px' });
        observer.observe(section);
        return () => observer.disconnect();
    }, [coversNear]);
    const batmanNextCameoAt = useRef(0);
    const batmanHoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const batmanLeaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => {
        if (batmanHoverTimer.current) clearTimeout(batmanHoverTimer.current);
        if (batmanLeaveTimer.current) clearTimeout(batmanLeaveTimer.current);
    }, []);
    useEffect(() => {
        if (!batmanCameo || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const sequence = batmanFrames[cardPose[batmanCameo.topic]];
        const interval = setInterval(() => setBatmanLaptopFrame(index => (index + 1) % sequence.length), batmanFrameDelay[cardPose[batmanCameo.topic]]);
        return () => clearInterval(interval);
    }, [batmanCameo]);
    // Batman passe sur la carte survolée et réagit à sa techno (il adore PHP et le backend, déteste Java et JavaScript).
    const showBatmanOnJava = (project: Project, eventTime: number) => {
        const topic = cardTopic(project.tech);
        if (!topic || selectedProject || batmanCameo || document.hidden || eventTime < batmanNextCameoAt.current) return;
        if (batmanHoverTimer.current) clearTimeout(batmanHoverTimer.current);
        batmanHoverTimer.current = setTimeout(() => {
            if (document.hidden) return;
            const line = Math.floor(Math.random() * cardLines[topic].length);
            setBatmanLaptopFrame(0);
            setBatmanCameo({ projectId: project.id, topic, line });
            const tone = cardLines[topic][line].tone;
            if (tone) setTimeout(() => tellPip(tone), 900);
            batmanNextCameoAt.current = performance.now() + 90_000 + Math.random() * 60_000;
            batmanLeaveTimer.current = setTimeout(() => setBatmanCameo(null), 6_500);
        }, 1_200);
    };
    const cancelBatmanHover = () => {
        if (batmanHoverTimer.current) clearTimeout(batmanHoverTimer.current);
    };
    const openProject = (event: MouseEvent<HTMLAnchorElement>, project: Project) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        cancelBatmanHover();
        setBatmanCameo(null);
        // Si le visiteur a choisi une capture visible, elle ouvre le carrousel.
        const preview = event.currentTarget.querySelector<HTMLElement>('.project-preview[data-ready]');
        setInitialShot(preview && Number(getComputedStyle(preview).opacity) > .5 ? Number(preview.dataset.index) : 0);
        setSelectedProject(project);
    };

    const featuredIds = [10, 9, 8];
    const matchesFilter = (project: Project) => activeFilter === 'all'
        || project.tech.some(tech => tech.includes(activeFilter));
    const featured = featuredIds.flatMap(id => currentProjects.filter(project => project.id === id && matchesFilter(project)));
    const others = currentProjects.filter(project => !featuredIds.includes(project.id) && matchesFilter(project));
    const groups = [
        { title: t.projects.featured, items: featured },
        { title: t.projects.moreProjects, items: others },
    ].filter(group => group.items.length > 0);
    const othersFolded = activeFilter === 'all' && !showOthers;
    /** Grille de 6 colonnes (4 sur tablette), deux par carte : une dernière rangée incomplète se centre. */
    const centering = (index: number, count: number) => {
        const md = count % 2 === 1 && index === count - 1 ? 'md:col-start-2' : '';
        const lgStart = count % 3 === 2 && index === count - 2 ? 'lg:col-start-2'
            : count % 3 === 1 && index === count - 1 ? 'lg:col-start-3' : md ? 'lg:col-start-auto' : '';
        return `${md} ${lgStart}`;
    };
    const relatedProject = selectedProject
        ? projects.find(project => selectedProject.previousVersionId === project.id
            || project.previousVersionId === selectedProject.id)
        : undefined;

    return (
        <>
            <section ref={sectionRef} id="projects" className="max-w-6xl mx-auto px-4 pt-10 pb-16">
                <SectionTitle>{t.projects.title}</SectionTitle>

                {/* Filtres */}
                <div className="flex flex-wrap gap-2 justify-center mb-10">
                    {FILTERS.map((f) => (
                        <button
                            key={f.value}
                            onClick={() => setActiveFilter(f.value)}
                            aria-pressed={activeFilter === f.value}
                            className="project-filter relative isolate px-4 text-sm font-semibold"
                        >
                            {activeFilter === f.value && <BrushFill />}
                            {f.value === 'all' ? t.projects.filterAll : f.value === 'OpenAI' && lang === 'en' ? 'AI' : f.label}
                        </button>
                    ))}
                </div>

                <div className="grid md:grid-cols-4 lg:grid-cols-6 gap-8 items-stretch">
                    {groups.map(group => (
                        <Fragment key={group.title}>
                            {group.items === others && othersFolded && (
                                <button type="button" onClick={() => setShowOthers(true)}
                                    className="md:hidden col-span-full justify-self-center inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-gold/50 bg-white dark:bg-washi-dark text-sm font-semibold text-ink hover:border-vermillon hover:text-vermillon dark:hover:text-[#e98c70] transition-colors">
                                    {t.projects.showOthers.replace('{count}', String(others.length))}
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                </button>
                            )}
                            <LanternHeading featured={group.title === t.projects.featured}
                                className={group.items === others && othersFolded ? 'max-md:hidden' : ''}>{group.title}</LanternHeading>
                    {group.items.map((project, index) => {
                        const visibleTech = group.title === t.projects.featured ? 6 : 4;
                        const folded = group.items === others && othersFolded;
                        return (
                        <motion.article
                            key={project.id}
                            data-pip-project
                            data-project-card={project.id}
                            onPointerMove={onTiltMove}
                            onPointerLeave={onTiltLeave}
                            // Les cartes se posent sur la table : elles basculent depuis l'arrière en apparaissant.
                            initial={{ opacity: 0, y: 36, rotateX: 14 }}
                            whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.65, delay: index * 0.1, ease: [0.2, 0.8, 0.2, 1] }}
                            style={{ transformPerspective: 900, originY: 1 }}
                            className={`tilt-card group row-span-6 grid grid-rows-subgrid gap-y-0 md:col-span-2 ${centering(index, group.items.length)} ${folded ? 'max-md:hidden' : ''}`}
                        >
                            {/* Le cadre visible tourne en 3D ; l'article garde l'apparition au défilement (framer-motion).
                                Sous-grilles : image, badge, titre, texte, technos et liens s'alignent d'une carte à l'autre. */}
                            <div className="tilt-card-inner relative row-span-6 grid grid-rows-subgrid gap-y-0 paper-panel group-hover:border-vermillon">
                                <a
                                    href={projectPath(project)}
                                    onClick={event => openProject(event, project)}
                                    aria-label={`${t.projects.details} : ${project.title}`}
                                    className="project-cover relative block h-48 w-full overflow-hidden rounded-t-[6px] focus-visible:outline-2 focus-visible:outline-vermillon focus-visible:outline-offset-[-4px]"
                                >
                                    <ProjectCover project={project} eager={coversNear && !folded} />
                                    <ProjectPreview project={project} />
                                    {batmanCameo?.projectId === project.id && !selectedProject && (
                                        <span data-batman-project className="batman-project-cameo pointer-events-none absolute inset-0 z-10 block" aria-hidden="true">
                                            <BatmanSpeechBubble text={cardLines[batmanCameo.topic][batmanCameo.line][lang]}
                                                className="absolute bottom-[5.4rem] right-2 z-10" />
                                            <BatmanSprite pose={cardPose[batmanCameo.topic]} phone={phoneSprites()}
                                                frame={batmanFrames[cardPose[batmanCameo.topic]][batmanLaptopFrame % batmanFrames[cardPose[batmanCameo.topic]].length]}
                                                className="absolute bottom-[-0.25rem] right-3 h-24 w-24 drop-shadow-md" />
                                        </span>
                                    )}
                                </a>

                                {/* Batman commente les technos quand on lit la carte, en laissant la capture libre. */}
                                <div className="tilt-card-body row-span-5 grid grid-rows-subgrid gap-y-0 px-6 pt-6 pb-6"
                                    onMouseEnter={event => showBatmanOnJava(project, event.timeStamp)}
                                    onMouseLeave={cancelBatmanHover}
                                    onFocusCapture={event => showBatmanOnJava(project, event.timeStamp)}
                                    onBlurCapture={event => {
                                        if (!event.currentTarget.contains(event.relatedTarget)) cancelBatmanHover();
                                    }}
                                >
                                    {project.award && (
                                        <span className="row-start-1 mb-3 justify-self-start self-start rounded-sm border border-vermillon/40 bg-vermillon/10 px-2.5 py-1 text-meta font-semibold text-vermillon dark:border-[#e98c70]/50 dark:text-[#e98c70]">
                                            {project.award[lang]}
                                        </span>
                                    )}
                                    {project.status === 'development' && (
                                        <span className="tilt-pop tilt-pop-badge row-start-1 self-start justify-self-start mb-3 inline-flex items-center gap-2 text-meta font-semibold text-ink/75">
                                            {t.projects.inDevelopment}
                                        </span>
                                    )}
                                    <h4 className="tilt-pop tilt-pop-title row-start-2 font-display text-2xl font-bold mb-3 text-ink group-hover:text-vermillon dark:group-hover:text-[#e98c70]">
                                        {project.title}
                                    </h4>
                                    <p className="row-start-3 text-ink reading-copy mb-5">
                                        {lang === 'en' && project.shortDescriptionEn ? project.shortDescriptionEn : project.shortDescription}
                                    </p>
                                    <div className="tilt-pop tilt-pop-tags row-start-4 self-start flex flex-wrap gap-2 mb-5">
                                        {project.tech.slice(0, visibleTech).map((tech) => {
                                            const Icon = techIcons[tech];
                                            return (
                                                <span
                                                    key={tech}
                                                    className="paper-tag text-meta font-medium flex items-center gap-1.5"
                                                >
                                                    {Icon && <Icon className="text-sm" aria-hidden="true" />}
                                                    {tech}
                                                </span>
                                            );
                                        })}
                                        {project.tech.length > visibleTech && (
                                            <span className="paper-tag text-meta font-semibold">
                                                +{project.tech.length - visibleTech}
                                            </span>
                                        )}
                                    </div>
                                    {/* Pied de carte : liens en haut de la rangée, « Découvrir » toujours en bas, aligné d'une carte à l'autre */}
                                    <div className="tilt-pop tilt-pop-actions row-start-5 flex flex-col items-start gap-4">
                                        {(project.links?.demo || project.links?.github || project.links?.apk) && (
                                        <div className="flex flex-wrap gap-2">
                                        {project.links?.demo && (
                                            <a
                                                href={project.links.demo}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="paper-project-action text-meta font-semibold"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                {project.demoRequiresAccount ? <LockKeyhole aria-hidden="true" /> : <Globe aria-hidden="true" />}
                                                {(project.demoRequiresAccount ? t.projects.demoOnAccount : t.projects.visitSite).replace(/^[🔐🌐] /u, '')}
                                            </a>
                                        )}
                                        {project.links?.github && (
                                            <a
                                                href={project.links.github}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="paper-project-action text-meta font-semibold"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <Github aria-hidden="true" /> {t.projects.viewCode}
                                            </a>
                                        )}
                                        {project.links?.apk && (
                                            <a
                                                href={project.links.apk}
                                                download
                                                className="paper-project-action text-meta font-semibold"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <Download aria-hidden="true" /> {t.projects.downloadApk.replace('📱 ', '')}
                                            </a>
                                        )}
                                        {project.accessNote && <p className="basis-full text-meta text-ink/75">{lang === 'en' ? project.accessNoteEn ?? project.accessNote : project.accessNote}</p>}
                                        </div>
                                        )}
                                        <a
                                            href={projectPath(project)}
                                            onClick={event => openProject(event, project)}
                                            className="brush-action paper-project-link mt-auto min-h-11 min-w-40 px-6 text-sm"
                                            aria-label={`${t.projects.details} : ${project.title}`}
                                        >
                                            <BrushFill />
                                            {t.projects.discover}
                                            <svg aria-hidden="true" viewBox="0 0 32 12" className="w-5" fill="currentColor">
                                                <path d="M0 6L27 5L21 0Q28 3 32 6Q26 8 21 12L27 7L5 7ZM2 8L17 7L12 8Z" />
                                            </svg>
                                        </a>
                                    </div>
                                </div>
                                <span className="tilt-glare" aria-hidden="true" />
                            </div>
                        </motion.article>
                        );
                    })}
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

            <ProjectModal
                project={selectedProject}
                initialShot={initialShot}
                relatedProject={relatedProject}
                onSelectProject={next => { setInitialShot(0); setSelectedProject(next); }}
                onClose={() => setSelectedProject(null)}
            />
        </>
    );
}
