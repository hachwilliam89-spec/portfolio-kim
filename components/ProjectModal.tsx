"use client";

import { Project } from "@/lib/types";
import { projectPath } from '@/lib/projects';
import ProjectCover from "./ProjectCover";
import RichText, { renderInline } from "./RichText";
import { AnimatePresence, animate, motion, type Variants } from "framer-motion";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import Image from "next/image";
import { useEffect, useEffectEvent, useState, useCallback, useRef, useId } from "react";
import { FaCss3Alt } from 'react-icons/fa';
import type { IconType } from "react-icons";
import {
    SiJavascript, SiPhp, SiHtml5, SiNextdotjs, SiPrisma,
    SiDocker, SiTailwindcss, SiReact, SiThreedotjs, SiNodedotjs, SiNestjs,
    SiPostgresql, SiMysql, SiSwagger, SiSpring, SiMariadb,
    SiTypescript, SiLeaflet,
    SiOpenjdk, SiPython,
    SiAngular, SiRabbitmq, SiNx, SiKeycloak, SiGithubactions,
} from 'react-icons/si';
import { useLanguage, fr, en } from '@/lib/i18n';
import './project-modal.css';

const techIcons: Record<string, IconType | null> = {
    'Javascript': SiJavascript,
    'PHP': SiPhp,
    'HTML': SiHtml5,
    'CSS': FaCss3Alt,
    'Next.js': SiNextdotjs,
    'Prisma': SiPrisma,
    'Prisma ORM': SiPrisma,
    'Docker': SiDocker,
    'Tailwind CSS': SiTailwindcss,
    'React': SiReact,
    'Three.js': SiThreedotjs,
    'Node.js': SiNodedotjs,
    'NestJS': SiNestjs,
    'PostgreSQL': SiPostgresql,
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
    'OSRM': null,
};

type Box = { left: number; top: number; width: number; height: number };
type Controls = { stop: () => void };

const EASE = [0.2, 0.8, 0.2, 1] as const;
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Cadre visible de la carte d'un projet dans la grille (voir Projects.tsx). */
const cardSurface = (id: number) => document.querySelector<HTMLElement>(`[data-project-card="${id}"] .tilt-card-inner`);
const onScreen = (box: Box) => box.top + box.height > 0 && box.top < window.innerHeight
    && box.left + box.width > 0 && box.left < window.innerWidth;
/** Canaux r, g, b, a d'une couleur calculée (rgb() ou rgba()). */
const channels = (color: string) => {
    const [r = 0, g = 0, b = 0, a = 1] = (color.match(/[\d.]+/g) ?? []).map(Number);
    return [r, g, b, a];
};
const toBox = ({ left, top, width, height }: DOMRect): Box => ({ left, top, width, height });

/** La capture passe du recadrage de la carte au cadre entier de la galerie.
 * Seule l'image voyage, sans le lien, le masque ni Batman. */
function liftCover(card: HTMLElement, stage: HTMLElement, panel: HTMLElement, index: number): Controls | null {
    const preview = card.querySelector<HTMLElement>('.project-preview');
    const image = preview?.querySelector('img');
    if (!preview || !image?.naturalWidth || !panel.parentElement ||
        Number(preview.dataset.index) !== index || Number(getComputedStyle(preview).opacity) <= .5) return null;
    const rect = image.getBoundingClientRect();
    if (!onScreen(rect)) return null;

    // Même échelle sur les deux axes. On dévoile les bords coupés par object-fit: cover.
    const aspect = image.naturalWidth / image.naturalHeight;
    const end = fittedImage(stage.getBoundingClientRect(), aspect);
    if (!end.width) return null;
    const scale = Math.max(rect.width / end.width, rect.height / end.height);
    const x = (end.width - rect.width / scale) / 2;
    const y = end.height - rect.height / scale;
    const top = image.classList.contains('object-top') ? 0 : y / 2;
    const dx = rect.left - end.left - x * scale;
    const dy = rect.top - end.top - top * scale;

    const copy = new window.Image();
    copy.src = image.currentSrc;
    copy.alt = '';
    Object.assign(copy.style, {
        position: 'absolute', pointerEvents: 'none', transformOrigin: '0 0',
        left: end.left + 'px', top: end.top + 'px', width: end.width + 'px', height: end.height + 'px',
    });
    panel.parentElement.append(copy);
    const lift = copy.animate([
        { transform: `translate(${dx}px,${dy}px) scale(${scale})`,
            clipPath: `inset(${top}px ${x}px ${y - top}px ${x}px round 6px)`, opacity: 1 },
        { transform: 'translate(0,0) scale(1)', clipPath: 'inset(0 round 0)', opacity: 1, offset: .86 },
        { opacity: 0 },
    ], { duration: 540, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
    lift.onfinish = () => copy.remove();
    return { stop: () => { lift.cancel(); copy.remove(); } };
}

/** Apparence de la carte au départ (fond et liseré), pour que le panneau en prenne le relais sans saut. */
type CardLook = { background: string; border: string };
const lookOf = (card: HTMLElement): CardLook => {
    const style = getComputedStyle(card);
    return { background: style.backgroundColor, border: style.borderTopColor };
};

/**
 * La modale naît de la carte : seule la boîte du panneau se transforme (position, taille, arrondi,
 * fond, liseré), le contenu masqué apparaît une fois la modale en place. Le panneau est mesuré
 * à sa place finale ; progress 0 = cadre de la carte, 1 = panneau en place.
 */
function morphPanel(panel: HTMLElement, card: Box, look: CardLook, from: number, to: number, onNearlyOpen?: () => void) {
    releasePanel(panel);
    const final = panel.getBoundingClientRect();
    const cardColor = channels(look.background);
    const panelColor = channels(getComputedStyle(panel).backgroundColor);
    const [br, bg, bb, ba] = channels(look.border);
    const dx = card.left - final.left;
    const dy = card.top - final.top;
    const sx = card.width / final.width;
    const sy = card.height / final.height;
    let nearlyOpen = false;
    const paint = (progress: number) => {
        // Le contenu commence à apparaître quand la boîte a presque sa taille : pas de temps mort.
        if (!nearlyOpen && onNearlyOpen && to > from && progress >= 0.86) {
            nearlyOpen = true;
            onNearlyOpen();
        }
        const scaleX = sx + (1 - sx) * progress;
        const scaleY = sy + (1 - sy) * progress;
        // L'arrondi est compensé par axe pour rester rond malgré l'étirement.
        const radius = 8 + 4 * progress;
        panel.style.transform = `translate(${dx * (1 - progress)}px, ${dy * (1 - progress)}px) scale(${scaleX}, ${scaleY})`;
        panel.style.borderRadius = `${radius / scaleX}px / ${radius / scaleY}px`;
        panel.style.backgroundColor = `rgb(${cardColor.slice(0, 3).map((value, index) => Math.round(value + (panelColor[index] - value) * progress)).join(' ')})`;
        // Liseré de 2 px de la carte (épaisseur compensée par axe), qui s'efface en arrivant :
        // c'est lui qui rend la boîte lisible sur le voile sombre.
        const edge = `rgb(${br} ${bg} ${bb} / ${(ba * (1 - progress)).toFixed(3)})`;
        const ex = (2 / scaleX).toFixed(2);
        const ey = (2 / scaleY).toFixed(2);
        panel.style.boxShadow = `inset ${ex}px 0 0 0 ${edge}, inset -${ex}px 0 0 0 ${edge}, inset 0 ${ey}px 0 0 ${edge}, inset 0 -${ey}px 0 0 ${edge}, 0 25px 50px -12px rgb(0 0 0 / ${(0.25 * progress).toFixed(3)})`;
    };
    panel.style.transformOrigin = '0 0';
    paint(from);
    return animate(from, to, { duration: to > from ? 0.55 : 0.42, ease: EASE, onUpdate: paint });
}

function releasePanel(panel: HTMLElement) {
    panel.style.transform = '';
    panel.style.transformOrigin = '';
    panel.style.borderRadius = '';
    panel.style.backgroundColor = '';
    panel.style.boxShadow = '';
}

/** Rectangle occupé par une image « contain » (ou « scale-down » si sa taille réelle est connue) dans sa boîte. */
function fittedImage(box: Box, aspect: number, natural?: { width: number; height: number }) {
    let width = Math.min(box.width, box.height * aspect);
    if (natural && natural.width > 0) width = Math.min(width, natural.width);
    const height = width / aspect;
    return { left: box.left + (box.width - width) / 2, top: box.top + (box.height - height) / 2, width, height };
}

/** Décalage et échelle qui posent l'image plein écran exactement sur la capture de la modale. */
function zoomFlip(source: HTMLElement, stage: HTMLElement) {
    const thumbnail = source.querySelector('img');
    if (!thumbnail || !thumbnail.naturalWidth) return null;
    const aspect = thumbnail.naturalWidth / thumbnail.naturalHeight;
    const full = stage.querySelector('img');
    const from = fittedImage(toBox(source.getBoundingClientRect()), aspect);
    const box = toBox(stage.getBoundingClientRect());
    const to = fittedImage(box, aspect, full?.naturalWidth ? { width: full.naturalWidth, height: full.naturalHeight } : undefined);
    return {
        x: from.left - to.left,
        y: from.top - to.top,
        scale: from.width / to.width,
        origin: `${to.left - box.left}px ${to.top - box.top}px`,
    };
}

/** Les captures tournent comme les faces d'un rouleau : axe vertical placé derrière l'écran. */
const pageTurn: Variants = {
    enter: (direction: number) => ({ opacity: 0, rotateY: direction * 38, x: direction * 24 }),
    center: { opacity: 1, rotateY: 0, x: 0 },
    exit: (direction: number) => ({ opacity: 0, rotateY: direction * -38, x: direction * -24 }),
};

interface ProjectModalProps {
    project: Project | null;
    initialShot: number;
    onClose: () => void;
    relatedProject?: Project;
    onSelectProject?: (project: Project) => void;
}

export default function ProjectModal({ project, initialShot, onClose, relatedProject, onSelectProject }: ProjectModalProps) {
    const { lang } = useLanguage();
    const t = lang === 'fr' ? fr : en;
    const [currentIndex, setCurrentIndex] = useState(0);
    const [zoomed, setZoomed] = useState(false);
    const [lastProjectId, setLastProjectId] = useState<number | null>(null);
    const [direction, setDirection] = useState(1);
    const dialogRef = useRef<HTMLDialogElement>(null);
    const zoomDialogRef = useRef<HTMLDialogElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const zoomStageRef = useRef<HTMLDivElement>(null);
    const zoomBackdropRef = useRef<HTMLDivElement>(null);
    const zoomHeaderRef = useRef<HTMLDivElement>(null);
    const zoomLinkRef = useRef<HTMLAnchorElement>(null);
    const runningRef = useRef<Controls[]>([]);
    const runRef = useRef(0);
    const closingRef = useRef(false);
    const zoomClosingRef = useRef(false);
    const hiddenCardRef = useRef<HTMLElement | null>(null);
    const originRef = useRef<{ id: number; box: Box } | null>(null);
    const titleId = useId();
    const isOpen = project !== null;
    const zoomUrl = project?.screenshots[currentIndex]?.url;

    const track = <T extends Controls>(controls: T) => {
        runningRef.current.push(controls);
        return controls;
    };
    const stopAll = () => {
        runningRef.current.forEach(controls => controls.stop());
        runningRef.current = [];
    };
    // La carte s'efface pendant que la modale est ouverte (opacité : instantanée pour tout son contenu).
    const showCard = () => {
        if (hiddenCardRef.current) hiddenCardRef.current.style.opacity = '';
        hiddenCardRef.current = null;
    };

    // La modale naît de la carte cliquée et la page recule derrière elle, floutée.
    const playOpen = useEffectEvent(() => {
        const overlay = overlayRef.current;
        const panel = panelRef.current;
        const content = contentRef.current;
        if (!overlay || !panel || !content || !project) return;
        const run = ++runRef.current;
        closingRef.current = false;
        const card = cardSurface(project.id);
        const origin = card ? toBox(card.getBoundingClientRect()) : null;
        const root = document.documentElement;
        root.style.setProperty('--modal-focus-y', `${window.scrollY + window.innerHeight / 2}px`);
        root.classList.add('modal-open');
        if (prefersReducedMotion()) {
            overlay.style.opacity = '1';
            content.style.opacity = '1';
            return;
        }
        track(animate(overlay, { opacity: [0, 1] }, { duration: 0.4, ease: 'easeOut' }));
        if (card && origin && onScreen(origin)) {
            originRef.current = { id: project.id, box: origin };
            const look = lookOf(card);
            const stage = stageRef.current;
            const cover = stage && liftCover(card, stage, panel, currentIndex);
            if (cover) track(cover);
            else if (stage) {
                // Le lien sous la description fonctionne même si la couverture est hors écran.
                track(animate(stage, { scale: [.94, 1] }, { delay: .16, duration: .38, ease: EASE }));
            }
            hiddenCardRef.current = card;
            card.style.opacity = '0';
            const revealContent = () => {
                if (run === runRef.current) track(animate(content, { opacity: [0, 1], y: [8, 0] }, { duration: 0.26, ease: 'easeOut' }));
            };
            track(morphPanel(panel, origin, look, 0, 1, revealContent)).then(() => {
                if (run === runRef.current) releasePanel(panel);
            });
        } else {
            originRef.current = null;
            content.style.opacity = '1';
            track(animate(panel, { opacity: [0, 1], scale: [0.95, 1] }, { type: 'spring', damping: 25, stiffness: 300 }));
        }
    });

    // Native modal dialogs make the background inert and contain keyboard focus.
    useEffect(() => {
        if (!isOpen || !dialogRef.current) return;
        const dialog = dialogRef.current;
        const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const previousOverflow = document.body.style.overflow;
        dialog.showModal();
        document.body.style.overflow = 'hidden';
        playOpen();
        return () => {
            runningRef.current.forEach(controls => controls.stop());
            runningRef.current = [];
            if (hiddenCardRef.current) hiddenCardRef.current.style.opacity = '';
            hiddenCardRef.current = null;
            document.documentElement.classList.remove('modal-open');
            // En se fermant, le dialogue natif rend le focus au lien d'origine et le fait défiler
            // jusqu'au centre de l'écran : on garde la page exactement où la modale l'a laissée.
            const { scrollX, scrollY } = window;
            dialog.close();
            document.body.style.overflow = previousOverflow;
            if (trigger?.isConnected) trigger.focus({ preventScroll: true });
            window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
        };
    }, [isOpen]);

    // Fermeture : le contenu s'efface, le panneau rentre dans sa carte, la page revient au premier plan.
    const requestClose = () => {
        if (!project || closingRef.current) return;
        closingRef.current = true;
        const run = ++runRef.current;
        stopAll();
        document.documentElement.classList.remove('modal-open');
        const overlay = overlayRef.current;
        const panel = panelRef.current;
        const content = contentRef.current;
        const finish = () => {
            if (run !== runRef.current) return;
            showCard();
            onClose();
        };
        if (!overlay || !panel || !content || prefersReducedMotion()) {
            finish();
            return;
        }
        // Même projet qu'à l'ouverture : on rentre dans le cadre mesuré avant que la page ne recule.
        const card = cardSurface(project.id);
        const target = originRef.current?.id === project.id ? originRef.current.box : null;
        releasePanel(panel);
        track(animate(overlay, { opacity: 0 }, { duration: 0.4, ease: 'easeOut' }));
        track(animate(content, { opacity: 0 }, { duration: 0.12 })).then(() => {
            if (run !== runRef.current) return;
            if (card && target && onScreen(target)) {
                if (hiddenCardRef.current !== card) {
                    showCard();
                    hiddenCardRef.current = card;
                    card.style.opacity = '0';
                }
                track(morphPanel(panel, target, lookOf(card), 1, 0)).then(finish);
            } else {
                track(animate(panel, { opacity: 0, scale: 0.96 }, { duration: 0.2, ease: 'easeIn' })).then(finish);
            }
        });
    };

    // Plein écran : l'image grandit depuis sa place dans la modale, puis le titre et le lien apparaissent.
    const playZoomOpen = useEffectEvent(() => {
        const stage = zoomStageRef.current;
        const backdrop = zoomBackdropRef.current;
        const chrome = [zoomHeaderRef.current, zoomLinkRef.current];
        const source = stageRef.current;
        zoomClosingRef.current = false;
        if (!stage || !backdrop) return;
        stage.style.transform = '';
        stage.style.opacity = '';
        const showChrome = (duration: number) => chrome.forEach(element => {
            if (element) track(animate(element, { opacity: [0, 1] }, { duration }));
        });
        if (prefersReducedMotion() || !source) {
            backdrop.style.opacity = '1';
            showChrome(0);
            return;
        }
        chrome.forEach(element => { if (element) element.style.opacity = '0'; });
        track(animate(backdrop, { opacity: [0, 1] }, { duration: 0.35, ease: 'easeOut' }));
        const flip = zoomFlip(source, stage);
        if (flip) {
            stage.style.transformOrigin = flip.origin;
            track(animate(stage, { x: [flip.x, 0], y: [flip.y, 0], scale: [flip.scale, 1] }, { duration: 0.48, ease: EASE }))
                .then(() => showChrome(0.2));
        } else {
            track(animate(stage, { opacity: [0, 1], scale: [0.96, 1] }, { duration: 0.3, ease: 'easeOut' }));
            showChrome(0.2);
        }
    });

    const requestZoomClose = () => {
        if (zoomClosingRef.current) return;
        zoomClosingRef.current = true;
        const stage = zoomStageRef.current;
        const backdrop = zoomBackdropRef.current;
        const source = stageRef.current;
        const finish = () => {
            if (stage) {
                stage.style.transform = '';
                stage.style.transformOrigin = '';
            }
            setZoomed(false);
        };
        if (!stage || !backdrop || prefersReducedMotion()) {
            finish();
            return;
        }
        [zoomHeaderRef.current, zoomLinkRef.current].forEach(element => {
            if (element) track(animate(element, { opacity: 0 }, { duration: 0.12 }));
        });
        track(animate(backdrop, { opacity: 0 }, { duration: 0.35, ease: 'easeOut' }));
        stage.style.transform = '';
        const flip = source ? zoomFlip(source, stage) : null;
        if (flip) {
            stage.style.transformOrigin = flip.origin;
            track(animate(stage, { x: [0, flip.x], y: [0, flip.y], scale: [1, flip.scale] }, { duration: 0.38, ease: EASE })).then(finish);
        } else {
            track(animate(stage, { opacity: 0 }, { duration: 0.2 })).then(finish);
        }
    };

    // Image plein écran chargée d'avance : à l'agrandissement, elle est déjà là.
    useEffect(() => {
        if (!zoomUrl) return;
        const image = new window.Image();
        image.src = zoomUrl;
    }, [zoomUrl]);

    useEffect(() => {
        if (project?.id !== undefined) closeRef.current?.focus({ preventScroll: true });
    }, [project?.id]);

    useEffect(() => {
        const dialog = zoomDialogRef.current;
        if (!dialog) return;
        if (zoomed && !dialog.open) {
            dialog.showModal();
            playZoomOpen();
        }
        if (!zoomed && dialog.open) dialog.close();
    }, [zoomed]);

    const projectId = project?.id ?? null;
    if (projectId !== lastProjectId) {
        setLastProjectId(projectId);
        setCurrentIndex(project ? initialShot : 0);
        if (zoomed) setZoomed(false);
    }

    const hasScreenshots = project && project.screenshots.length > 0;

    const handleNext = useCallback(() => {
        if (!project || !hasScreenshots) return;
        setDirection(1);
        setCurrentIndex((prev) =>
            prev === project.screenshots.length - 1 ? 0 : prev + 1
        );
    }, [project, hasScreenshots]);

    const handlePrevious = useCallback(() => {
        if (!project || !hasScreenshots) return;
        setDirection(-1);
        setCurrentIndex((prev) =>
            prev === 0 ? project.screenshots.length - 1 : prev - 1
        );
    }, [project, hasScreenshots]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!project) return;
            if (e.key === 'Tab') {
                if (zoomed) return;
                const controls = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
                    'a[href], button:not([disabled]), summary, input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                ) ?? []).filter(element => element.getClientRects().length > 0);
                const first = controls[0];
                const last = controls[controls.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last?.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first?.focus();
                }
                return;
            }
            if (e.key === "ArrowLeft") { e.preventDefault(); handlePrevious(); }
            else if (e.key === "ArrowRight") { e.preventDefault(); handleNext(); }
        };
        const dialog = dialogRef.current;
        dialog?.addEventListener("keydown", handleKeyDown);
        return () => dialog?.removeEventListener("keydown", handleKeyDown);
    }, [project, handleNext, handlePrevious, zoomed]);

    if (!project) return null;

    const caseStudy = lang === 'en' ? (project.caseStudyEn ?? project.caseStudy) : project.caseStudy;
    const description = lang === 'en' && project.descriptionEn ? project.descriptionEn : project.description;
    const accessNote = lang === 'en' ? project.accessNoteEn ?? project.accessNote : project.accessNote;

    const currentScreenshot = hasScreenshots ? project.screenshots[currentIndex] : null;
    // Captures d’interface servies telles quelles : une recompression rendrait le texte flou.
    const servesOriginalImages = project.slug === 'equilibre' || project.slug === 'trame';

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-modal="true"
            onCancel={(event) => { event.preventDefault(); if (zoomed) requestZoomClose(); else requestClose(); }}
            className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none border-0 bg-transparent p-0 text-ink backdrop:bg-transparent"
        >
            {/* Voile éclairci et flou : la page reste devinable derrière, au second plan. Animations : playOpen / requestClose. */}
            <div
                ref={overlayRef}
                style={{ opacity: 0 }}
                aria-hidden="true"
                className="fixed inset-0 z-50 bg-ink/60 dark:bg-[#090807]/75 backdrop-blur-[6px]"
                onClick={requestClose}
            />
            {/* Le panneau n'est pas dans le voile : il reste opaque dès la première image, posé sur la carte. */}
            <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
                <div
                    ref={panelRef}
                    className="pointer-events-auto relative w-full max-w-6xl max-h-[90dvh] bg-washi rounded-xl shadow-2xl overflow-hidden flex flex-col"
                >
                    <div ref={contentRef} style={{ opacity: 0 }} className="flex min-h-0 flex-1 flex-col">
                    {/* HEADER */}
                    <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-gold/20">
                        <h3 id={titleId} className="font-display text-xl md:text-2xl text-ink font-semibold">
                            {project.title}
                        </h3>
                        <button
                            ref={closeRef}
                            onClick={requestClose}
                            className="ml-auto p-2 hover:bg-gold/10 rounded-full transition-all duration-300"
                            aria-label={t.projects.close}
                        >
                            <X className="w-5 h-5 text-ink" />
                        </button>
                    </div>

                    {/* BODY - deux colonnes */}
                    <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">

                        {/* COLONNE GAUCHE - Description + Techs */}
                        <div key={project.id}
                            className="order-2 md:order-1 md:w-[36%] shrink-0 flex flex-col md:overflow-y-auto p-6 md:border-r border-gold/20">
                            {project.status === 'development' && (
                                <span className="self-start mb-4 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-semibold text-ink">
                                    {t.projects.inDevelopment}
                                </span>
                            )}
                            {(project.links?.demo || project.links?.github) && (
                                <div className="mb-5 flex flex-wrap items-center gap-2">
                                    {project.links?.demo && (
                                        <a
                                            href={project.links.demo}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 px-4 py-2 bg-vermillon text-white text-sm font-semibold rounded-full hover:bg-vermillon-dark transition-colors"
                                        >
                                            {project.demoRequiresAccount ? t.projects.demoOnAccount : t.projects.visitSite}
                                        </a>
                                    )}
                                    {project.links?.github && (
                                        <a
                                            href={project.links.github}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 px-4 py-2 border border-vermillon text-vermillon dark:border-[#e98c70] dark:text-[#e98c70] text-sm font-semibold rounded-full hover:bg-vermillon/10 transition-colors"
                                        >
                                            {t.projects.viewCode}
                                        </a>
                                    )}
                                    {accessNote && <p className="basis-full text-meta text-ink/75">{accessNote}</p>}
                                </div>
                            )}
                            {project.links?.apk && (
                                <div className="self-start mb-5">
                                    <a
                                        href={project.links.apk}
                                        download
                                        className="inline-flex items-center gap-2 px-4 py-2 border border-vermillon text-vermillon text-sm font-semibold rounded-full hover:bg-vermillon hover:text-white transition-colors"
                                    >
                                        {t.projects.downloadApk}
                                    </a>
                                    <p className="mt-2 text-xs text-ink/70">{t.projects.apkHint}</p>
                                </div>
                            )}
                            {caseStudy ? (
                                <>
                                    <dl className="space-y-4 mb-6">
                                        {([
                                            [t.projects.caseNeed, caseStudy.need],
                                            [t.projects.caseRole, caseStudy.role],
                                            [t.projects.caseResult, caseStudy.result],
                                            [t.projects.caseChallenge, caseStudy.challenge],
                                        ] as const).map(([label, text]) => (
                                            <div key={label} className="border-l-2 border-vermillon/60 pl-3">
                                                <dt className="text-xs uppercase tracking-wider font-bold text-vermillon dark:text-[#e98c70] mb-1">{label}</dt>
                                                <dd className="reading-copy text-ink/85">{renderInline(text)}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                    <details className="group/details mb-6">
                                        <summary className="cursor-pointer select-none text-sm font-semibold text-ink/70 hover:text-vermillon dark:hover:text-[#e98c70] transition-colors list-none flex items-center gap-2">
                                            <span className="inline-block transition-transform group-open/details:rotate-90" aria-hidden="true">›</span>
                                            {t.projects.technicalDetails}
                                        </summary>
                                        <div className="mt-4">
                                            <RichText text={description} />
                                        </div>
                                    </details>
                                </>
                            ) : (
                                <RichText text={description} />
                            )}


                            {relatedProject && onSelectProject && (
                                <button
                                    type="button"
                                    onClick={() => onSelectProject(relatedProject)}
                                    className="self-start mb-6 text-sm font-semibold text-vermillon dark:text-[#e98c70] underline underline-offset-4"
                                >
                                    {project.previousVersionId ? t.projects.previousVersion : t.projects.currentVersion}
                                </button>
                            )}

                            {project.video && (
                                <a href={`${projectPath(project)}#demo-video`} className="self-start mb-6 text-sm font-semibold text-vermillon dark:text-[#e98c70] underline underline-offset-4">
                                    {lang === 'en' ? 'Watch the demo' : 'Voir la vidéo de démo'}
                                </a>
                            )}

                            {/* Techs */}
                            <div className="mt-auto">
                                <p className="text-xs uppercase tracking-wider text-ink/70 font-bold mb-3">
                                    {t.projects.technologies}
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {project.tech.map((tech) => {
                                        const Icon = techIcons[tech];
                                        return (
                                            <span
                                                key={tech}
                                                className="paper-tag project-tech text-meta font-medium flex items-center gap-1.5"
                                            >
                                                {Icon && <Icon className="text-sm" aria-hidden="true" />}
                                                {tech}
                                            </span>
                                        );
                                    })}
                                </div>

                            </div>
                        </div>

                        {/* COLONNE DROITE - Carrousel ou placeholder */}
                        <div className="order-1 md:order-2 shrink-0 md:flex-1 flex flex-col h-[26rem] md:h-auto min-h-0 overflow-hidden">
                            {hasScreenshots && currentScreenshot ? (
                                <>
                                    {/* Image */}
                                    <div className="flex-1 min-h-0 relative bg-ink/5 p-4">
                                        {/* Perspective portée par le cadre : au repos la capture n'a aucun transform (pas d'agrandissement). */}
                                        <div ref={stageRef} className="relative w-full h-full rounded-lg overflow-hidden [perspective:1300px]">
                                            <AnimatePresence mode="wait" initial={false} custom={direction}>
                                                <motion.div
                                                    key={currentIndex}
                                                    custom={direction}
                                                    variants={pageTurn}
                                                    initial="enter"
                                                    animate="center"
                                                    exit="exit"
                                                    transition={{ duration: 0.32, ease: EASE }}
                                                    style={{ originZ: -420 }}
                                                    className="relative w-full h-full"
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => setZoomed(true)}
                                                        aria-label={`${lang === 'fr' ? 'Agrandir' : 'Enlarge'} : ${lang === 'en' && currentScreenshot.titleEn ? currentScreenshot.titleEn : currentScreenshot.title}`}
                                                        className="absolute inset-0 w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-vermillon"
                                                    >
                                                        <Image
                                                            src={currentScreenshot.url}
                                                            alt=""
                                                            fill
                                                            sizes="(max-width: 767px) 100vw, 60vw"
                                                            className="object-contain"
                                                            unoptimized={servesOriginalImages}
                                                            priority
                                                        />
                                                        <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-washi/95 px-3 py-2 text-xs font-semibold text-ink shadow-md">
                                                            <ZoomIn className="h-4 w-4" aria-hidden="true" />
                                                            {lang === 'fr' ? 'Agrandir' : 'Enlarge'}
                                                        </span>
                                                    </button>
                                                </motion.div>
                                            </AnimatePresence>

                                            {/* Boutons navigation */}
                                            {project.screenshots.length > 1 && (
                                                <>
                                                    <button
                                                        onClick={handlePrevious}
                                                        className="absolute left-2 top-1/2 -translate-y-1/2 p-2 bg-washi/90 hover:bg-washi rounded-full shadow-lg transition-all duration-300 hover:scale-110"
                                                        aria-label={t.projects.previousImage}
                                                    >
                                                        <ChevronLeft className="w-5 h-5 text-ink" />
                                                    </button>
                                                    <button
                                                        onClick={handleNext}
                                                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-washi/90 hover:bg-washi rounded-full shadow-lg transition-all duration-300 hover:scale-110"
                                                        aria-label={t.projects.nextImage}
                                                    >
                                                        <ChevronRight className="w-5 h-5 text-ink" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Description screenshot + thumbnails */}
                                    <div className="shrink-0 px-4 py-3 border-t border-gold/20 bg-washi">
                                        {/* Titre + description du screenshot courant */}
                                        <div className="mb-2">
                                            <span className="text-xs font-bold text-ink mr-2">
                                                {lang === 'en' && currentScreenshot.titleEn ? currentScreenshot.titleEn : currentScreenshot.title}
                                            </span>
                                            <span className="text-xs text-ink/70">
                                                {currentIndex + 1}/{project.screenshots.length}
                                            </span>
                                        </div>
                                        <p className="text-xs text-ink/80 mb-3 leading-relaxed">
                                            {lang === 'en' && currentScreenshot.descriptionEn ? currentScreenshot.descriptionEn : currentScreenshot.description}
                                        </p>

                                        {/* Miniatures des montages affichés. */}
                                        {project.screenshots.length > 1 && (
                                            <div className="flex gap-2 overflow-x-auto px-1 pt-1.5 pb-2">
                                                {project.screenshots.map((screenshot, idx) => (
                                                    <button
                                                        key={idx}
                                                        onClick={() => {
                                                            if (idx === currentIndex) return;
                                                            setDirection(idx > currentIndex ? 1 : -1);
                                                            setCurrentIndex(idx);
                                                        }}
                                                        className={`shrink-0 w-24 rounded-md p-1 text-left transition-all duration-300 ${
                                                            idx === currentIndex
                                                                ? "bg-vermillon/10 ring-2 ring-vermillon -translate-y-1 shadow-md shadow-vermillon/25"
                                                                : "ring-1 ring-gold/20 hover:ring-gold/50 hover:-translate-y-0.5"
                                                        }`}
                                                        aria-label={`${t.projects.viewImage} ${idx + 1} : ${lang === 'en' && screenshot.titleEn ? screenshot.titleEn : screenshot.title}`}
                                                        aria-current={idx === currentIndex ? 'true' : undefined}
                                                    >
                                                        <span className="relative block h-12 w-full overflow-hidden rounded-sm">
                                                            <Image src={screenshot.url} alt="" fill sizes="96px" className="object-contain" unoptimized={servesOriginalImages} />
                                                        </span>
                                                        <span className="mt-1 block truncate text-[0.6875rem] font-semibold text-ink">
                                                            {lang === 'en' ? (screenshot.shortTitleEn ?? screenshot.titleEn ?? screenshot.title) : (screenshot.shortTitle ?? screenshot.title)}
                                                        </span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex flex-col min-h-0">
                                    <div className="relative flex-1 min-h-0">
                                        <ProjectCover project={project} />
                                    </div>
                                    <p className="shrink-0 p-5 text-center text-sm text-ink/70 border-t border-gold/20">
                                        {t.projects.previewComing}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                    </div>
                </div>
            </div>
        <dialog
            ref={zoomDialogRef}
            aria-label={currentScreenshot ? (lang === 'en' && currentScreenshot.titleEn ? currentScreenshot.titleEn : currentScreenshot.title) : undefined}
            onCancel={(event) => { event.preventDefault(); requestZoomClose(); }}
            onClose={() => setZoomed(false)}
            className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none border-0 bg-transparent p-4 text-white backdrop:bg-transparent sm:p-6"
        >
            {/* Fond de visionneuse sombre dans les deux thèmes (bg-ink devient clair en mode sombre). */}
            <div ref={zoomBackdropRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-[#0c0b0a]/95" />
            {currentScreenshot && <div className="flex h-full min-h-0 flex-col gap-4">
                <div ref={zoomHeaderRef} className="flex shrink-0 items-center justify-between gap-4">
                    <strong className="min-w-0 truncate text-sm sm:text-base">
                        {lang === 'en' && currentScreenshot.titleEn ? currentScreenshot.titleEn : currentScreenshot.title}
                        <span className="ml-2 font-normal opacity-70">{currentIndex + 1}/{project.screenshots.length}</span>
                    </strong>
                    <button
                        type="button"
                        onClick={requestZoomClose}
                        aria-label={lang === 'fr' ? 'Fermer l’image agrandie' : 'Close enlarged image'}
                        className="shrink-0 rounded-full bg-washi p-2 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vermillon"
                    >
                        <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                </div>
                <div ref={zoomStageRef} className="relative min-h-0 flex-1">
                    <Image
                        src={currentScreenshot.url}
                        alt={lang === 'en' && currentScreenshot.titleEn ? currentScreenshot.titleEn : currentScreenshot.title}
                        fill
                        sizes="100vw"
                        className="object-scale-down"
                        unoptimized
                    />
                </div>
                <a ref={zoomLinkRef} href={currentScreenshot.url} target="_blank" rel="noopener noreferrer" className="shrink-0 self-start text-sm underline underline-offset-4">
                    {lang === 'fr' ? 'Ouvrir l’image en taille réelle' : 'Open full-size image'}
                </a>
            </div>}
        </dialog>
        </dialog>
    );
}
