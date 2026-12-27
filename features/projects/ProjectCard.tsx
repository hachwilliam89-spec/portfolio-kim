import { useRef, type MouseEvent, type PointerEvent } from 'react';
import { localizedPath } from '@/lib/i18n/routes';
import type { CardTopic } from '@/features/batman/batman-lines';
import type { ProjectCard as Card } from './data/presentation';
import { Download, Globe, Github } from 'lucide-react';
import BrushFill from '@/components/ui/BrushFill';
import BatmanCameo from './BatmanCameo';
import { useInView } from 'framer-motion';
import { techIcons } from './tech-icons';
import ProjectPreview from './ProjectPreview';
import ProjectCover from './ProjectCover';
import { useLanguage } from '@/lib/i18n';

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
    if (event.pointerType !== 'mouse' || document.documentElement.hasAttribute('data-safari-mac')) return;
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

type CardProps = {
    project: Card;
    matching?: string[];
    index: number;
    center: string;
    featured: boolean;
    folded: boolean;
    coversNear: boolean;
    cameo: { topic: CardTopic; line: number } | null;
    onPrepare: (project: Card) => void;
    onCancelPreparation: () => void;
    onOpen: (event: MouseEvent<HTMLAnchorElement>, project: Card) => void;
    onRead: (project: Card, eventTime: number) => void;
    onLeave: () => void;
};

export default function ProjectCard({ project, matching, index, center, featured, folded, coversNear, cameo, onPrepare, onCancelPreparation, onOpen, onRead, onLeave }: CardProps) {
    const { lang, t } = useLanguage();
    const card = useRef<HTMLElement>(null);
    const entered = useInView(card, { once: true });
    const visibleTech = featured ? 6 : 4;
    // Montrer pourquoi la carte apparaît, même si la techno était derrière le « + ».
    const tags = matching
        ? [...project.tech.filter(tag => matching.includes(tag)), ...project.tech.filter(tag => !matching.includes(tag))]
        : project.tech;
    const href = localizedPath('/projets/' + project.slug, lang);
    return (
        <article
            data-pip-project
            data-project-card={project.id}
            onPointerMove={onTiltMove}
            onPointerEnter={event => { if (event.pointerType === 'mouse') onPrepare(project); }}
            onPointerLeave={event => { onTiltLeave(event); onCancelPreparation(); }}
            onFocus={event => { if (event.target.matches(':focus-visible')) onPrepare(project); }}
            onBlur={onCancelPreparation}
            ref={card}
            data-entered={entered}
            style={{ animationDelay: `${index * 100}ms` }}
            className={`tilt-card group row-span-6 grid grid-rows-subgrid gap-y-0 md:col-span-2 ${center} ${folded ? 'max-md:hidden' : ''}`}
        >
            {/* Le cadre visible tourne en 3D ; l'article garde l'apparition au défilement.
                Sous-grilles : image, badge, titre, texte, technos et liens s'alignent d'une carte à l'autre. */}
            <div className="tilt-card-inner relative row-span-6 grid grid-rows-subgrid gap-y-0 paper-panel group-hover:border-vermillon">
                <a
                    href={href}
                    onClick={event => onOpen(event, project)}
                    aria-label={`${t.projects.details} : ${project.title}`}
                    className="project-cover relative block h-48 w-full overflow-hidden rounded-t-[6px] focus-visible:outline-2 focus-visible:outline-vermillon focus-visible:outline-offset-[-4px]"
                >
                    <ProjectCover project={project} eager={coversNear && !folded} />
                    <ProjectPreview project={project} />
                    {cameo && (
                        <BatmanCameo {...cameo} />
                    )}
                </a>

                {/* Batman commente les technos quand on lit la carte, en laissant la capture libre. */}
                <div className="tilt-card-body row-span-5 grid grid-rows-subgrid gap-y-0 px-6 pt-6 pb-6"
                    onMouseEnter={event => onRead(project, event.timeStamp)}
                    onMouseLeave={onLeave}
                    onFocusCapture={event => onRead(project, event.timeStamp)}
                    onBlurCapture={event => {
                        if (!event.currentTarget.contains(event.relatedTarget)) onLeave();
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
                        {project.shortDescription}
                    </p>
                    <div className="tilt-pop tilt-pop-tags row-start-4 self-start flex flex-wrap gap-2 mb-5">
                        {tags.slice(0, visibleTech).map((tech) => {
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
                                <Globe aria-hidden="true" />
                                {(project.visitorDemo ? t.projects.tryDemo : t.projects.visitSite).replace('🌐 ', '')}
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
                        {project.accessNote && <p className="basis-full text-meta text-ink/75">{project.accessNote}</p>}
                        </div>
                        )}
                        <a
                            href={href}
                            onClick={event => onOpen(event, project)}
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
        </article>
    );
}
