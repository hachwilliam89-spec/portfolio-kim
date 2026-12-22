'use client';

import { useEffect, type RefObject } from 'react';
import { svgUri } from './ink-bake';

const SVG_NS = 'http://www.w3.org/2000/svg';
const PAINT_PROPERTIES = ['fill', 'fill-opacity', 'fill-rule', 'opacity', 'stroke', 'stroke-width', 'stroke-opacity'];

function prepareImage(source: SVGGraphicsElement) {
    const filterId = source.getAttribute('filter')?.match(/^url\(#([^)]+)\)$/)?.[1];
    const filter = filterId && document.getElementById(filterId);
    if (!filter) return;
    const bounds = source.getBBox();
    if (!bounds.width || !bounds.height) return;

    // Les filtres de ces lavis utilisent des pourcentages de la boîte du tracé.
    const percent = (name: string, fallback: number) => Number.parseFloat(filter.getAttribute(name) ?? String(fallback)) / 100;
    const left = Math.floor(bounds.x + bounds.width * percent('x', -10));
    const top = Math.floor(bounds.y + bounds.height * percent('y', -10));
    const right = Math.ceil(bounds.x + bounds.width * (percent('x', -10) + percent('width', 120)));
    const bottom = Math.ceil(bounds.y + bounds.height * (percent('y', -10) + percent('height', 120)));
    const box = { x: left, y: top, width: right - left, height: bottom - top };

    const copy = source.cloneNode(true) as SVGGraphicsElement;
    const originals = [source, ...source.querySelectorAll<SVGElement>('*')];
    [copy, ...copy.querySelectorAll<SVGElement>('*')].forEach((node, index) => {
        const paint = getComputedStyle(originals[index]);
        for (const property of PAINT_PROPERTIES) node.style.setProperty(property, paint.getPropertyValue(property));
    });
    const serialize = new XMLSerializer();
    const href = svgUri(box, '<defs>' + serialize.serializeToString(filter) + '</defs>' + serialize.serializeToString(copy));
    const image = document.createElementNS(SVG_NS, 'image');
    for (const [attribute, value] of Object.entries(box)) image.setAttribute(attribute, String(value));
    image.setAttribute('href', href);
    image.setAttribute('pointer-events', 'none');
    return { image, href, box };
}

/** Isole les seuls lavis statiques en images et laisse les groupes interactifs du dessin en place. */
export function useBakedInk(ref: RefObject<HTMLElement | SVGSVGElement | null>, revision: unknown = true) {
    useEffect(() => {
        const root = document.documentElement;
        const drawing = ref.current;
        if (!drawing || !revision || !root.hasAttribute('data-ink-lite')) return;

        let near = false;
        let theme = root.classList.contains('dark');
        let generation = 0;
        const restore = new Map<SVGGraphicsElement, () => void>();
        const reset = () => {
            generation++;
            restore.forEach(cleanup => cleanup());
            restore.clear();
        };

        const bake = async () => {
            const id = generation;
            for (const source of drawing.querySelectorAll<SVGGraphicsElement>('[data-bake-ink]')) {
                if (id !== generation) return;
                try {
                    const snapshot = prepareImage(source);
                    if (!snapshot) continue;
                    const probe = new window.Image();
                    probe.src = snapshot.href;
                    await probe.decode();
                    if (id !== generation || !source.isConnected) return;
                    // Une image SVG peut encore rejouer ses filtres à chaque repeinte.
                    // On borne la surface des longs bambous et garde le détail des fleurs.
                    const { width, height } = snapshot.box;
                    const scale = Math.min(1.5, 3072 / Math.max(width, height), Math.sqrt(900000 / (width * height)));
                    const canvas = document.createElement('canvas');
                    canvas.width = Math.ceil(width * scale);
                    canvas.height = Math.ceil(height * scale);
                    const ctx = canvas.getContext('2d');
                    if (!ctx) continue;
                    ctx.drawImage(probe, 0, 0, canvas.width, canvas.height);
                    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
                    canvas.width = canvas.height = 0;
                    if (!blob || id !== generation || !source.isConnected) continue;
                    const url = URL.createObjectURL(blob);
                    snapshot.image.setAttribute('href', url);
                    const { filter, visibility } = source.style;
                    source.after(snapshot.image);
                    source.style.filter = 'none';
                    source.style.visibility = 'hidden';
                    restore.set(source, () => {
                        snapshot.image.remove();
                        URL.revokeObjectURL(url);
                        source.style.filter = filter;
                        source.style.visibility = visibility;
                    });
                } catch {
                    // En cas d'échec de décodage, le tracé d'origine reste visible.
                }
            }
        };

        const proximity = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            near = true;
            proximity.disconnect();
            void bake();
        }, { rootMargin: '320px 0px' });
        proximity.observe(drawing);

        const palette = new MutationObserver(() => {
            const dark = root.classList.contains('dark');
            if (dark === theme) return;
            theme = dark;
            reset();
            if (near) void bake();
        });
        palette.observe(root, { attributes: true, attributeFilter: ['class'] });
        return () => {
            proximity.disconnect();
            palette.disconnect();
            reset();
        };
    }, [ref, revision]);
}
