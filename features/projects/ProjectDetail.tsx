import Link from 'next/link';
import Image from 'next/image';
import type { ReactNode } from 'react';
import type { AnnotatedShot, Project } from './data/types';
import { dictionary } from '@/lib/i18n/dictionary';
import { localizedPath, type Lang } from '@/lib/i18n/routes';
import RichText, { renderInline } from '@/components/ui/RichText';
import ProjectCover from './ProjectCover';
import ProjectTrailer from './ProjectTrailer';
import ScreenshotGallery from './ScreenshotGallery';
import BrushRule from '@/components/ui/BrushRule';

/** Titre de section des fiches : police d'affichage et trait de pinceau de l'accueil dessous. */
function Heading({ children, accent = false }: { children: ReactNode; accent?: boolean }) {
    return (
        <div className="mb-4">
            <h2 className={`font-display text-2xl ${accent ? 'text-vermillon dark:text-[#e98c70]' : ''}`}>{children}</h2>
            <BrushRule className="mt-2" />
        </div>
    );
}

/**
 * Détails techniques repliables : le premier paragraphe reste ouvert ; chaque bloc qui commence par un intitulé
 * en gras (« **Architecture :** … ») devient une section qu'on déplie.
 */
function TechnicalDetails({ text }: { text: string }) {
    const blocks = text.split('\n\n');
    const [intro, ...rest] = blocks;
    return (
        <div>
            <RichText text={intro} />
            <div className="divide-y divide-gold/25 border-y border-gold/25">
                {rest.map((block, index) => {
                    const match = block.match(/^\*\*([^*]+?)\s*[:.]?\*\*\s*([\s\S]*)$/);
                    if (!match) return <div key={index} className="py-3"><RichText text={block} /></div>;
                    const [, title, body] = match;
                    return (
                        <details key={index} className="project-fold group py-1">
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-2.5 text-[0.9375rem] font-semibold text-ink hover:text-vermillon dark:hover:text-[#e98c70]">
                                {renderInline(title)}
                                <svg className="h-4 w-4 shrink-0 text-ink/50 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </summary>
                            <div className="pb-2 pt-1"><RichText text={body.replace(/^\n/, '')} /></div>
                        </details>
                    );
                })}
            </div>
        </div>
    );
}

/** Capture annotée : des pastilles numérotées sur l'image, la légende dessous. */
function AnnotatedFigure({ shot }: { shot: AnnotatedShot }) {
    return (
        <figure className="my-2">
            <div className="relative overflow-hidden rounded-lg border border-gold/30">
                {/* Sur téléphone, la capture s'ouvre en grand pour qu'on puisse zoomer. */}
                <a href={shot.url} target="_blank" rel="noopener noreferrer" className="block">
                    <Image src={shot.url} alt={shot.alt} width={shot.width} height={shot.height} unoptimized={shot.url.includes('?')} sizes="(min-width: 1024px) 60rem, 100vw" className="block h-auto w-full" />
                </a>
                {shot.marks.map((mark, index) => (
                    <span key={index} aria-hidden="true" style={{ left: `${mark.x}%`, top: `${mark.y}%` }}
                        className="pointer-events-none absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-vermillon text-xs font-bold text-white shadow-md sm:h-8 sm:w-8 sm:text-sm">
                        {index + 1}
                    </span>
                ))}
            </div>
            <figcaption className="mt-3 text-sm text-ink/80">
                <ol className="space-y-1.5">
                    {shot.marks.map((mark, index) => (
                        <li key={index} className="flex gap-2.5">
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-vermillon text-[0.6875rem] font-bold text-white">{index + 1}</span>
                            <span>{mark.label}</span>
                        </li>
                    ))}
                </ol>
                <p className="mt-2 text-xs text-ink/65">{shot.caption}</p>
            </figcaption>
        </figure>
    );
}

export default function ProjectDetail({ project, versions, others, lang }: {
    lang: Lang;
    project: Project;
    versions: Project[];
    others: { title: string; href: string }[];
}) {
    const home = localizedPath('/', lang);
    const english = lang === 'en';
    const t = dictionary(lang);
    const study = english ? project.caseStudyEn ?? project.caseStudy : project.caseStudy;
    const accessNote = english ? project.accessNoteEn ?? project.accessNote : project.accessNote;
    const highlight = english ? project.highlightEn ?? project.highlight : project.highlight;
    const shot = english ? project.annotatedShotEn ?? project.annotatedShot : project.annotatedShot;
    const coverSize = { screenshot: 'aspect-[1440/1000]', widescreen: 'aspect-video', logo: '', brand: '' };
    const section = (label: string, text: string) => (
        <section key={label}>
            <Heading accent>{label}</Heading>
            <RichText text={text} />
        </section>
    );
    return (
        <article className="mx-auto max-w-5xl px-6 pb-20 pt-32 text-ink">
            <nav aria-label={english ? 'Breadcrumb' : 'Fil d’Ariane'} className="mb-8 text-sm text-ink/70">
                <Link href={home} className="underline underline-offset-4">{english ? 'Home' : 'Accueil'}</Link>
                <span aria-hidden="true"> / </span>
                <Link href={home + '#projects'} className="underline underline-offset-4">{t.projects.title}</Link>
                <span aria-hidden="true"> / </span><span aria-current="page">{project.title}</span>
            </nav>
            <header className="mb-10">
                <h1 className="font-display text-4xl font-bold sm:text-5xl">{project.title}</h1>
                <BrushRule className="mt-3 w-44" />
                <p className="mt-5 max-w-3xl font-reading text-[max(16px,1.125rem)] leading-relaxed">{english ? project.shortDescriptionEn ?? project.shortDescription : project.shortDescription}</p>
                {project.status === 'development' && <p className="mt-4 text-sm text-vermillon dark:text-[#e98c70]">{t.projects.inDevelopment}</p>}
                {versions.length > 1 && (
                    <nav aria-label={english ? 'Project history' : 'Évolution du projet'} className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-sm font-semibold">
                        {versions.toReversed().map(item => item === project
                            ? <span key={item.id} aria-current="page">{item.title}</span>
                            : <Link key={item.id} className="text-vermillon underline underline-offset-4 dark:text-[#e98c70]"
                                href={localizedPath('/projets/' + item.slug, lang)}>{item.title}</Link>)}
                    </nav>
                )}
                <ul aria-label={t.projects.technologies} className="mt-6 flex flex-wrap gap-2">
                    {project.tech.map(tech => <li key={tech} className="rounded-full border border-gold/30 bg-gold/15 px-3 py-1.5 text-xs">{tech}</li>)}
                </ul>
                {(project.links?.demo || project.links?.github || project.links?.apk || project.video || project.links?.event) && <div className="mt-6 flex flex-wrap items-center gap-3">
                    {project.links?.demo && <a href={project.links.demo} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full bg-vermillon px-5 py-3 text-sm font-semibold text-white">{project.visitorDemo ? t.projects.tryDemo : t.projects.visitSite}</a>}
                    {project.links?.github && <a href={project.links.github} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full border border-vermillon px-5 py-3 text-sm font-semibold text-vermillon dark:border-[#e98c70] dark:text-[#e98c70]">{t.projects.viewCode}</a>}
                    {project.video && <a href="#demo-video" className="inline-block rounded-full border border-vermillon px-5 py-3 text-sm font-semibold text-vermillon dark:border-[#e98c70] dark:text-[#e98c70]">{english ? 'Watch the demo' : 'Voir la vidéo de démo'}</a>}
                    {project.links?.event && <a href={project.links.event} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-vermillon underline underline-offset-4 dark:text-[#e98c70]">{english ? 'Official team page' : 'Fiche officielle de l’équipe'}</a>}
                    {project.links?.apk && <a href={project.links.apk} download className="inline-block rounded-full border border-vermillon px-5 py-3 text-sm font-semibold text-vermillon dark:border-[#e98c70] dark:text-[#e98c70]">{t.projects.downloadApk}</a>}
                </div>}
                {accessNote && <p className="mt-3 max-w-xl text-meta text-ink/75">{accessNote}</p>}
                {project.links?.apk && <p className="mt-3 max-w-xl text-meta opacity-80">{t.projects.apkHint}</p>}
            </header>
            {project.trailer
                ? <ProjectTrailer trailer={project.trailer} english={english} />
                : <div className={`relative mb-12 overflow-hidden rounded-lg border border-gold/30 ${coverSize[project.imageKind ?? 'logo'] || 'h-52 sm:h-80'}`}><ProjectCover project={project} detail /></div>}
            {study && <div className="mb-10 space-y-10">
                <div className="grid gap-x-10 gap-y-5 md:grid-cols-2">
                    {section(t.projects.caseNeed, study.need)}
                    {section(t.projects.caseRole, study.role)}
                </div>
                <section>
                    <Heading accent>{t.projects.caseResult}</Heading>
                    <div className={`grid items-start gap-x-10 gap-y-5 ${highlight ? 'md:grid-cols-[minmax(0,1fr)_15rem]' : ''}`}>
                        <RichText text={study.result} />
                        {highlight && <p className="project-highlight rounded-lg border border-gold/40 bg-white/70 px-5 py-4 dark:bg-washi-dark">
                            <span className="block font-display text-4xl font-bold text-vermillon dark:text-[#e98c70]">{highlight.value}</span>
                            <span className="block text-sm font-semibold uppercase tracking-wider text-ink">{highlight.label}</span>
                            <span className="mt-2 block text-xs leading-5 text-ink/75">{highlight.note}</span>
                        </p>}
                    </div>
                    {shot && <AnnotatedFigure shot={shot} />}
                </section>
                {section(t.projects.caseChallenge, study.challenge)}
            </div>}
            <section className="border-t border-gold/30 pt-8">
                <Heading>{t.projects.technicalDetails}</Heading>
                <TechnicalDetails text={english ? project.descriptionEn ?? project.description : project.description} />
            </section>
            {project.video && <section id="demo-video" className="mt-10 scroll-mt-28" aria-labelledby="demo-video-title">
                <div id="demo-video-title"><Heading>{english ? 'Team demo' : 'Démo de l’équipe'}</Heading></div>
                <p className="mb-4 reading-copy text-ink/80">{english
                    ? 'A short tour from the interactive globe to the Louvre.'
                    : 'Un court aperçu du parcours, du globe interactif à la visite du Louvre.'}</p>
                <video controls playsInline preload="none" poster={project.image}
                    aria-labelledby="demo-video-title" className="aspect-video w-full rounded-lg bg-black object-contain">
                    <source src={project.video} type="video/webm" />
                </video>
                <a href={project.video} download className="mt-2 inline-block text-sm text-ink/75 underline underline-offset-4">
                    {english ? 'Download the video' : 'Télécharger la vidéo'}
                </a>
            </section>}
            {project.screenshots.length > 0 && <section className="mt-10">
                <Heading>{english ? 'Screenshots' : 'Aperçu du projet'}</Heading>
                <ScreenshotGallery screenshots={project.screenshots.map(shot => ({
                    url: shot.url,
                    title: english ? shot.titleEn ?? shot.title : shot.title,
                    description: english ? shot.descriptionEn ?? shot.description : shot.description,
                }))} english={english} enlarged={project.slug === 'equilibre' || project.slug === 'trame'} />
            </section>}
            <nav aria-label={t.projects.moreProjects} className="mt-12 border-t border-gold/30 pt-8">
                <Heading>{t.projects.moreProjects}</Heading>
                <ul className="flex flex-wrap gap-x-6 gap-y-3">{others.map(other => <li key={other.href}><span data-nosnippet><Link prefetch={false} href={other.href} className="text-vermillon underline underline-offset-4 dark:text-[#e98c70]">{other.title}</Link></span></li>)}</ul>
            </nav>
            <Link href={home + '#contact'} className="mt-10 inline-block rounded-lg border border-gold px-5 py-3 text-sm font-medium">{t.nav.contact}</Link>
        </article>
    );
}
