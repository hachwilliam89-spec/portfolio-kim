'use client';

import { Fragment, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import Image from 'next/image';
import { projects, currentProjects, projectPath } from '@/lib/projects';
import { motion } from 'framer-motion';
import type { IconType } from 'react-icons';
import {
    SiJavascript, SiPhp, SiHtml5, SiCss3, SiNextdotjs, SiPrisma,
    SiDocker, SiTailwindcss, SiReact, SiNodedotjs, SiNestjs,
    SiPostgresql, SiMysql, SiSwagger, SiSpring, SiMariadb,
    SiTypescript, SiLeaflet,
    SiOpenjdk, SiPython,
    SiAngular, SiRabbitmq, SiNx, SiKeycloak, SiGithubactions,
} from 'react-icons/si';
import ProjectModal from './ProjectModal';
import ProjectCover from './ProjectCover';
import SectionTitle from './SectionTitle';
import InkSeal from './InkSeal';
import LanternHeading from './LanternHeading';
import type { Project } from '@/lib/types';
import { useLanguage, fr, en } from '@/lib/i18n';
import BatmanSpeechBubble from './BatmanSpeechBubble';
import './batman-visitor.css';
import './tilt-card.css';

type TechIconMap = Record<string, IconType | null>;

const techIcons: TechIconMap = {
    'Javascript': SiJavascript,
    'PHP': SiPhp,
    'HTML': SiHtml5,
    'CSS': SiCss3,
    'Next.js': SiNextdotjs,
    'Prisma': SiPrisma,
    'Docker': SiDocker,
    'Tailwind CSS': SiTailwindcss,
    'React': SiReact,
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
/**
 * Bordure au pinceau, dans un repère 0–100 étiré à la taille de la carte : un tour du cadre à main levée
 * (bords un peu ondulés, coins arrondis), et un second passage plus court et décalé, comme un pinceau repris.
 */
const BRUSH_BORDER = (() => {
    let seed = 7;
    const wobble = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280 - .5;
    };
    const side = (from: [number, number], to: [number, number], steps: number) => Array.from({ length: steps }, (_, step) => {
        const t = (step + 1) / steps;
        return `${(from[0] + (to[0] - from[0]) * t + wobble() * .5).toFixed(2)} ${(from[1] + (to[1] - from[1]) * t + wobble() * .35).toFixed(2)}`;
    });
    const loop = (inset: number) => [
        `M${inset} ${inset + 1.2}`, `Q${inset} ${inset} ${inset + 1.2} ${inset}`, 'L', side([inset + 1.2, inset], [100 - inset - 1.2, inset], 6).join(' '),
        `Q${100 - inset} ${inset} ${100 - inset} ${inset + 1.2}`, 'L', side([100 - inset, inset + 1.2], [100 - inset, 100 - inset - 1.2], 9).join(' '),
        `Q${100 - inset} ${100 - inset} ${100 - inset - 1.2} ${100 - inset}`, 'L', side([100 - inset - 1.2, 100 - inset], [inset + 1.2, 100 - inset], 6).join(' '),
        `Q${inset} ${100 - inset} ${inset} ${100 - inset - 1.2}`, 'L', side([inset, 100 - inset - 1.2], [inset, inset + 1.2], 9).join(' '),
    ].join(' ');
    return [loop(.4), loop(.9)];
})();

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
    const [selectedProject, setSelectedProject] = useState<Project | null>(null);
    // Tampon vermillon posé au clic, juste avant l'ouverture de la modale.
    const [stamp, setStamp] = useState<{ id: number; projectId: number; x: number; y: number } | null>(null);
    const stampTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => { if (stampTimer.current) clearTimeout(stampTimer.current); }, []);
    const [activeFilter, setActiveFilter] = useState('all');
    const [batmanCameo, setBatmanCameo] = useState<{ projectId: number; line: number } | null>(null);
    const [batmanLaptopFrame, setBatmanLaptopFrame] = useState(0);
    const batmanNextCameoAt = useRef(0);
    const batmanHoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const batmanLeaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => {
        if (batmanHoverTimer.current) clearTimeout(batmanHoverTimer.current);
        if (batmanLeaveTimer.current) clearTimeout(batmanLeaveTimer.current);
    }, []);
    useEffect(() => {
        if (!batmanCameo || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const interval = setInterval(() => setBatmanLaptopFrame(frame => 1 - frame), 650);
        return () => clearInterval(interval);
    }, [batmanCameo]);
    const showBatmanOnJava = (project: Project, eventTime: number) => {
        if (!project.tech.includes('Java') || selectedProject || batmanCameo || document.hidden || eventTime < batmanNextCameoAt.current) return;
        if (batmanHoverTimer.current) clearTimeout(batmanHoverTimer.current);
        batmanHoverTimer.current = setTimeout(() => {
            if (document.hidden) return;
            setBatmanLaptopFrame(0);
            setBatmanCameo({ projectId: project.id, line: Math.floor(Math.random() * 2) });
            batmanNextCameoAt.current = performance.now() + 120_000 + Math.random() * 120_000;
            batmanLeaveTimer.current = setTimeout(() => setBatmanCameo(null), 6_500);
        }, 1_200);
    };
    const cancelBatmanHover = () => {
        if (batmanHoverTimer.current) clearTimeout(batmanHoverTimer.current);
    };
    const javaLines = lang === 'fr'
        ? ['Java et du front ?\nTu aimes souffrir.', 'Bon... ce Java-là\nse défend. Un peu.']
        : ['Java and front-end?\nYou like pain.', 'Fine... this Java\nis decent. A little.'];
    const openProject = (event: MouseEvent<HTMLAnchorElement>, project: Project) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        cancelBatmanHover();
        setBatmanCameo(null);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setSelectedProject(project);
            return;
        }
        // Le sceau s'imprime là où l'on a cliqué (au centre de la carte au clavier), puis la modale s'ouvre.
        const card = event.currentTarget.closest('.tilt-card-inner')?.getBoundingClientRect();
        if (card) {
            const fromPointer = event.detail > 0;
            setStamp({ id: event.timeStamp, projectId: project.id,
                x: fromPointer ? event.clientX - card.left : card.width / 2, y: fromPointer ? event.clientY - card.top : card.height / 3 });
        }
        if (stampTimer.current) clearTimeout(stampTimer.current);
        stampTimer.current = setTimeout(() => {
            setSelectedProject(project);
            stampTimer.current = setTimeout(() => setStamp(null), 600);
        }, 320);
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
    const relatedProject = selectedProject
        ? projects.find(project => selectedProject.previousVersionId === project.id
            || project.previousVersionId === selectedProject.id)
        : undefined;

    return (
        <>
            <section id="projects" className="max-w-6xl mx-auto px-4 pt-10 pb-16">
                <SectionTitle>{t.projects.title}</SectionTitle>

                {/* Filtres */}
                <div className="flex flex-wrap gap-2 justify-center mb-10">
                    {FILTERS.map((f) => (
                        <button
                            key={f.value}
                            onClick={() => setActiveFilter(f.value)}
                            aria-pressed={activeFilter === f.value}
                            className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition-all duration-200 ${
                                activeFilter === f.value
                                    ? 'bg-vermillon text-white border-vermillon shadow-md'
                                    : 'bg-white dark:bg-washi-dark text-ink border-gold/40 hover:border-vermillon hover:text-vermillon dark:hover:text-[#e98c70]'
                            }`}
                        >
                            {f.value === 'all' ? t.projects.filterAll : f.value === 'OpenAI' && lang === 'en' ? 'AI' : f.label}
                        </button>
                    ))}
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 items-stretch">
                    {groups.map(group => (
                        <Fragment key={group.title}>
                            <LanternHeading featured={group.title === t.projects.featured}>{group.title}</LanternHeading>
                    {group.items.map((project, index) => {
                        const visibleTech = group.title === t.projects.featured ? 6 : 4;
                        return (
                        <motion.article
                            key={project.id}
                            data-pip-project
                            data-project-card={project.id}
                            onMouseEnter={event => showBatmanOnJava(project, event.timeStamp)}
                            onMouseLeave={cancelBatmanHover}
                            onFocusCapture={event => showBatmanOnJava(project, event.timeStamp)}
                            onBlurCapture={event => {
                                if (!event.currentTarget.contains(event.relatedTarget)) cancelBatmanHover();
                            }}
                            onPointerMove={onTiltMove}
                            onPointerLeave={onTiltLeave}
                            // Les cartes se posent sur la table : elles basculent depuis l'arrière en apparaissant.
                            initial={{ opacity: 0, y: 36, rotateX: 14 }}
                            whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.65, delay: index * 0.1, ease: [0.2, 0.8, 0.2, 1] }}
                            style={{ transformPerspective: 900, originY: 1 }}
                            className="tilt-card group row-span-6 grid grid-rows-subgrid gap-y-0"
                        >
                            {/* Le cadre visible tourne en 3D ; l'article garde l'apparition au défilement (framer-motion).
                                Sous-grilles : image, badge, titre, texte, technos et liens s'alignent d'une carte à l'autre. */}
                            <div className="tilt-card-inner relative row-span-6 grid grid-rows-subgrid gap-y-0 rounded-lg border-2 border-gold/40 bg-white dark:bg-washi-dark">
                                <a
                                    href={projectPath(project)}
                                    onClick={event => openProject(event, project)}
                                    aria-label={`${t.projects.details} : ${project.title}`}
                                    className="relative block h-48 w-full overflow-hidden rounded-t-[6px] focus-visible:outline-2 focus-visible:outline-vermillon focus-visible:outline-offset-[-4px]"
                                >
                                    <ProjectCover project={project} />
                                    {batmanCameo?.projectId === project.id && !selectedProject && (
                                        <span data-batman-project className="batman-project-cameo pointer-events-none absolute inset-0 z-10 block" aria-hidden="true">
                                            <BatmanSpeechBubble text={javaLines[batmanCameo.line]}
                                                className="absolute bottom-[66px] right-1 z-10" />
                                            <Image src={`/pip/batman-v2/laptop/0${batmanLaptopFrame}.webp`} unoptimized alt=""
                                                width={384} height={384}
                                                className="batman-sprite absolute bottom-[-4px] right-3 h-[96px] w-[96px] object-contain drop-shadow-md"
                                                data-batman-pose="laptop" data-batman-frame={batmanLaptopFrame} />
                                        </span>
                                    )}
                                </a>

                                <div className="tilt-card-body row-span-5 grid grid-rows-subgrid gap-y-0 px-6 pt-6 pb-6">
                                    {project.status === 'development' && (
                                        <span className="tilt-pop tilt-pop-badge row-start-1 self-start justify-self-start mb-3 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-semibold text-ink">
                                            {t.projects.inDevelopment}
                                        </span>
                                    )}
                                    <h4 className="tilt-pop tilt-pop-title row-start-2 font-display text-2xl font-bold mb-3 text-ink group-hover:text-vermillon dark:group-hover:text-[#e98c70]">
                                        {project.title}
                                    </h4>
                                    <p className="row-start-3 text-ink text-sm mb-5 leading-relaxed font-medium">
                                        {lang === 'en' && project.shortDescriptionEn ? project.shortDescriptionEn : project.shortDescription}
                                    </p>
                                    <div className="tilt-pop tilt-pop-tags row-start-4 self-start flex flex-wrap gap-2 mb-5">
                                        {project.tech.slice(0, visibleTech).map((tech) => {
                                            const Icon = techIcons[tech];
                                            return (
                                                <span
                                                    key={tech}
                                                    className="text-xs bg-gold/15 text-ink border border-gold/30 px-3 py-1.5 rounded-full font-medium flex items-center gap-1.5"
                                                >
                                                    {Icon && <Icon className="text-sm" aria-hidden="true" />}
                                                    {tech}
                                                </span>
                                            );
                                        })}
                                        {project.tech.length > visibleTech && (
                                            <span className="text-xs bg-gold/30 text-ink px-3 py-1.5 rounded-full font-semibold">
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
                                                className="inline-flex items-center gap-2 px-4 py-2 bg-vermillon text-white text-xs font-semibold rounded-full hover:bg-vermillon-dark hover:shadow-lg hover:shadow-vermillon/30 hover:-translate-y-0.5 transition-all duration-300"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                {project.demoRequiresAccount ? t.projects.demoOnAccount : t.projects.visitSite}
                                            </a>
                                        )}
                                        {project.links?.github && (
                                            <a
                                                href={project.links.github}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-2 px-4 py-2 border border-vermillon text-vermillon dark:border-[#e98c70] dark:text-[#e98c70] text-xs font-semibold rounded-full hover:bg-vermillon/10 transition-colors duration-300"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                {t.projects.viewCode}
                                            </a>
                                        )}
                                        {project.links?.apk && (
                                            <a
                                                href={project.links.apk}
                                                download
                                                className="inline-flex items-center gap-2 px-4 py-2 bg-vermillon text-white text-xs font-semibold rounded-full hover:bg-vermillon-dark hover:shadow-lg hover:shadow-vermillon/30 hover:-translate-y-0.5 transition-all duration-300"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                {t.projects.downloadApk}
                                            </a>
                                        )}
                                        {project.accessNote && <p className="basis-full text-xs text-ink/75">{lang === 'en' ? project.accessNoteEn ?? project.accessNote : project.accessNote}</p>}
                                        </div>
                                        )}
                                        <a
                                            href={projectPath(project)}
                                            onClick={event => openProject(event, project)}
                                            className="mt-auto text-sm font-semibold text-vermillon dark:text-[#e98c70] underline underline-offset-4 hover:text-vermillon-dark dark:hover:text-[#f3b39f]"
                                            aria-label={`${t.projects.details} : ${project.title}`}
                                        >
                                            {t.projects.details}
                                        </a>
                                    </div>
                                </div>
                                <span className="tilt-glare" aria-hidden="true" />
                                {/* Bordure au pinceau : deux passages d'encre qui se tracent autour de la carte au survol. */}
                                <svg className="tilt-brush" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                                    <path pathLength={1} d={BRUSH_BORDER[0]} />
                                    <path pathLength={1} d={BRUSH_BORDER[1]} />
                                </svg>
                                {stamp?.projectId === project.id && (
                                    <InkSeal key={stamp.id} className="tilt-stamp text-vermillon" style={{ left: stamp.x, top: stamp.y }} />
                                )}
                            </div>
                        </motion.article>
                        );
                    })}
                        </Fragment>
                    ))}
                </div>
            </section>

            <ProjectModal
                project={selectedProject}
                relatedProject={relatedProject}
                onSelectProject={setSelectedProject}
                onClose={() => setSelectedProject(null)}
            />
        </>
    );
}
