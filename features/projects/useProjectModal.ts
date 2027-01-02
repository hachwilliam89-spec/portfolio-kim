import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { Project } from './data/types';
import type { ProjectCard } from './data/presentation';

type Selection = { project: Project; versions: Project[]; initialShot: number };

async function readProject(card: ProjectCard, signal: AbortSignal): Promise<Omit<Selection, 'initialShot'>> {
    const response = await fetch(`/api/projects/${card.slug}`, { signal });
    if (!response.ok) throw new Error('Fiche indisponible');
    const data = await response.json();
    if (data?.project?.id !== card.id) throw new Error('Fiche obsolète');
    const versions = [data.project];
    if (data.relatedProject) versions.push(data.relatedProject, ...(data.archives ?? []));
    return { project: data.project, versions };
}

function request(card: ProjectCard) {
    const controller = new AbortController();
    return { id: card.id, controller, data: readProject(card, controller.signal) };
}

// Laisser passer les survols brefs, puis attendre un creux sur le fil principal.
function whenIdle(start: () => void) {
    let idle: number | undefined;
    const timer = window.setTimeout(() => {
        if (window.requestIdleCallback) idle = window.requestIdleCallback(start, { timeout: 800 });
        else start();
    }, 220);
    return () => {
        window.clearTimeout(timer);
        if (idle !== undefined) window.cancelIdleCallback(idle);
    };
}

export function useProjectModal() {
    const [selection, select] = useState<Selection | null>(null);
    const pending = useRef<AbortController | null>(null);
    const prepared = useRef<ReturnType<typeof request> | null>(null);
    const cancelIdle = useRef<() => void>(null);

    useEffect(() => () => {
        cancelIdle.current?.();
        prepared.current?.controller.abort();
        pending.current?.abort();
    }, []);

    // Une seule fiche en réserve. Le code du dialogue reste différé jusqu'au clic.
    function prepare(card: ProjectCard) {
        cancelIdle.current?.();
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
        if (pending.current || prepared.current?.id === card.id || connection?.saveData ||
            connection?.effectiveType?.endsWith('2g')) return;
        cancelIdle.current = whenIdle(() => {
            if (document.hidden || !navigator.onLine) return;
            prepared.current?.controller.abort();
            const candidate = request(card);
            prepared.current = candidate;
            void candidate.data.catch(() => {
                if (prepared.current === candidate) prepared.current = null;
            });
        });
    }

    async function open(event: MouseEvent<HTMLAnchorElement>, card: ProjectCard) {
        const link = event.currentTarget;
        const preview = link.querySelector<HTMLElement>('.project-preview[data-ready]');
        const initialShot = preview && Number(getComputedStyle(preview).opacity) > .5 ? Number(preview.dataset.index) : 0;
        cancelIdle.current?.();
        pending.current?.abort();
        const ready = prepared.current;
        prepared.current = null;
        if (ready?.id !== card.id) ready?.controller.abort();
        const { controller, data } = ready?.id === card.id ? ready : request(card);
        pending.current = controller;
        const cancel = (event: KeyboardEvent) => {
            if (event.key === 'Escape') controller.abort();
        };
        window.addEventListener('keydown', cancel, { signal: controller.signal });
        link.setAttribute('aria-busy', 'true');
        controller.signal.addEventListener('abort', () => link.removeAttribute('aria-busy'), { once: true });
        try {
            const [pair] = await Promise.all([data, import('./modal/ProjectModal')]);
            if (!controller.signal.aborted && link.isConnected) select({ ...pair, initialShot });
        } catch {
            // Un lien ordinaire reste utilisable même après un changement de déploiement.
            if (!controller.signal.aborted && link.isConnected) window.location.assign(link.href);
        } finally {
            controller.abort();
            if (pending.current === controller) pending.current = null;
        }
    }

    return { selection, open, prepare, cancelPreparation: () => cancelIdle.current?.(),
        close: () => select(null), switchVersion: (project: Project) =>
        select(previous => previous && { ...previous, project, initialShot: 0 }) };
}
