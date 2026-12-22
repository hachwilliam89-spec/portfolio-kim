import { useEffect, useRef } from 'react';
import Image from 'next/image';
import type { ProjectCard } from './data/presentation';

/** Le logo reste en place sous la capture, même si celle-ci ne charge pas. */
export default function ProjectPreview({ project }: { project: ProjectCard }) {
    const layer = useRef<HTMLDivElement>(null);
    const shot = project.preview;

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

    if (!shot) return null;
    return (
        <div ref={layer} className="project-preview absolute inset-0 pointer-events-none" aria-hidden="true"
            data-index={shot.index} data-gesture={shot.gesture}>
            <Image src={shot.url} alt="" fill sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 360px"
                className={shot.gesture === 'dry' ? 'object-cover' : 'object-cover object-top'}
                unoptimized={project.imageKind === 'brand' || project.imageKind === 'logo'}
                onLoad={() => { if (layer.current) layer.current.dataset.ready = ''; }} />
        </div>
    );
}
