import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { Project } from './data/types';
import type { ProjectCard } from './data/presentation';

type Selection = { project: Project; relatedProject?: Project; initialShot: number };

export function useProjectModal() {
    const [selection, select] = useState<Selection | null>(null);
    const pending = useRef<AbortController | null>(null);

    useEffect(() => () => pending.current?.abort(), []);

    async function open(event: MouseEvent<HTMLAnchorElement>, card: ProjectCard) {
        const link = event.currentTarget;
        const preview = link.querySelector<HTMLElement>('.project-preview[data-ready]');
        const initialShot = preview && Number(getComputedStyle(preview).opacity) > .5 ? Number(preview.dataset.index) : 0;
        pending.current?.abort();
        const controller = new AbortController();
        pending.current = controller;
        const cancel = (event: KeyboardEvent) => {
            if (event.key === 'Escape') controller.abort();
        };
        window.addEventListener('keydown', cancel, { signal: controller.signal });
        link.setAttribute('aria-busy', 'true');
        try {
            // Le code du dialogue et les seules données demandées partent en parallèle.
            const [response] = await Promise.all([
                fetch(`/api/projects/${card.slug}`, { signal: controller.signal }),
                import('./modal/ProjectModal'),
            ]);
            if (!response.ok) throw new Error('Fiche indisponible');
            const data = await response.json();
            if (data?.project?.id !== card.id) throw new Error('Fiche obsolète');
            if (!controller.signal.aborted && link.isConnected) select({ ...data, initialShot });
        } catch {
            // Un lien ordinaire reste utilisable même après un changement de déploiement.
            if (!controller.signal.aborted && link.isConnected) window.location.assign(link.href);
        } finally {
            controller.abort();
            link.removeAttribute('aria-busy');
            if (pending.current === controller) pending.current = null;
        }
    }

    return { selection, open, close: () => select(null), switchVersion: (project: Project) =>
        select(previous => previous && { project, relatedProject: previous.project, initialShot: 0 }) };
}
