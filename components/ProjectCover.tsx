import { useEffect, useRef } from 'react';
import Image from 'next/image';
import type { Project } from '@/lib/types';

/**
 * eager : les images des cartes partent dès que la section des projets approche (Projects.tsx). En « lazy » seul,
 * Safari n'attend que l'image soit presque à l'écran pour la télécharger : on voyait les cartes se remplir.
 */
export default function ProjectCover({ project, eager = false }: { project: Project; eager?: boolean }) {
    const loading = eager ? 'eager' as const : undefined;
    if (project.imageKind === 'brand') {
        // Fond « encre » de la charte du projet, sur lequel son logo clair a été dessiné.
        return (
            <div className="flex h-full w-full items-center justify-center bg-[#181d31] p-8">
                <Image src={project.image} alt={project.title} width={423} height={120} loading={loading}
                    className="h-auto w-full max-w-xs" />
            </div>
        );
    }
    if (project.imageKind === 'logo') {
        return (
            <div className="flex h-full w-full items-center justify-center bg-[#ecfdf5] p-8">
                <div className="relative aspect-[690/280] w-full max-w-sm overflow-hidden">
                    <Image
                        src={project.image}
                        alt={project.title}
                        loading={loading}
                        width={1160}
                        height={280}
                        className="h-full w-[168.12%] max-w-none"
                    />
                </div>
            </div>
        );
    }

    return project.image ? (
        <Image
            src={project.image}
            alt={project.title}
            loading={loading}
            fill
            sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
            className={`object-cover ${project.imageKind === 'screenshot' ? 'object-top' : ''}`}
        />
    ) : (
        <div className="flex h-full items-center justify-center bg-gold/10 font-display text-4xl text-ink/50">
            {project.title}
        </div>
    );
}

// Les trois couvertures principales ont chacune leur geste de pinceau.
const previews: Record<string, { file: string; gesture: string }> = {
    trame: { file: 'trame-planning-semaine.webp', gesture: 'brush' },
    equilibre: { file: 'equilibre-journal.jpg', gesture: 'drop' },
    'kcd-formes': { file: 'war-seasons-printemps.jpg', gesture: 'dry' },
};

/** Le logo reste en place sous la capture, même si celle-ci ne charge pas. */
export function ProjectPreview({ project }: { project: Project }) {
    const layer = useRef<HTMLDivElement>(null);
    const choice = previews[project.slug];
    const index = project.screenshots.findIndex(({ url }) => choice
        ? url.split('?')[0] === '/images/' + choice.file
        : url !== project.image);

    // Sur écran tactile, un seul aperçu après l'entrée de la couverture dans l'écran.
    // Le premier appui reste réservé à l'ouverture de la fiche.
    useEffect(() => {
        const node = layer.current;
        if (!node || !window.matchMedia('(hover: none) and (prefers-reduced-motion: no-preference)').matches) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.intersectionRatio < .65) return;
            node.dataset.seen = '';
            observer.disconnect();
        }, { threshold: .65 });
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    const shot = project.screenshots[index];
    if (!shot) return null;
    return (
        <div ref={layer} className="project-preview absolute inset-0 pointer-events-none" aria-hidden="true"
            data-index={index} data-gesture={choice?.gesture ?? 'brush'}>
            <Image src={shot.url} alt="" fill sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 360px"
                className={choice?.gesture === 'dry' ? 'object-cover' : 'object-cover object-top'}
                unoptimized={project.imageKind === 'brand' || project.imageKind === 'logo'}
                onLoad={() => { if (layer.current) layer.current.dataset.ready = ''; }} />
        </div>
    );
}
