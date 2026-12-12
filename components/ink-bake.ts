/**
 * Encre « cuite » : les lavis les plus lourds (brume en turbulence, fondus très flous) sont rendus une seule fois
 * comme images SVG, au lieu d'être des filtres vivants dans la page.
 *
 * Pourquoi : Safari et Firefox recalculent un filtre SVG (turbulence, déplacement, gros flou) à chaque fois
 * que son dessin est repeint, et un défilement ou un mouvement de souris pouvait le repeindre à chaque image.
 * Une image, elle, est rastérisée une fois puis réutilisée telle quelle. Le rendu est le même : ces images
 * contiennent exactement les mêmes tracés et les mêmes filtres, seulement calculés à part.
 *
 * Les images sont en blanc sur fond transparent : elles servent de masque alpha (mask-type: alpha) à un
 * rectangle peint en currentColor, si bien que la couleur suit toujours le thème (jour / nuit).
 */

export type Box = { x: number; y: number; width: number; height: number };
export type Blob = [number, number, number, number, number];

const svgUri = (box: Box, body: string) => {
    const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" `
        + `width="${box.width}" height="${box.height}">${body}</svg>`;
    return `data:image/svg+xml,${encodeURIComponent(markup)}`;
};

/** Zone d'un filtre SVG (x, y, width, height en fractions de la boîte du dessin), comme filterUnits par défaut. */
const region = (shape: Box, [fx, fy, fw, fh]: [number, number, number, number]): Box => ({
    x: Math.floor(shape.x + fx * shape.width),
    y: Math.floor(shape.y + fy * shape.height),
    width: Math.ceil(shape.width * fw) + 1,
    height: Math.ceil(shape.height * fh) + 1,
});

/** Boîte des points d'un tracé en coordonnées absolues (ses points de contrôle compris). */
const pathBox = (d: string): Box => {
    const numbers = (d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number);
    const xs = numbers.filter((_, index) => index % 2 === 0);
    const ys = numbers.filter((_, index) => index % 2 === 1);
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    return { x: left, y: top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
};

const blobsBox = (blobs: Blob[]): Box => {
    const left = Math.min(...blobs.map(([x, , rx]) => x - rx));
    const top = Math.min(...blobs.map(([, y, , ry]) => y - ry));
    const right = Math.max(...blobs.map(([x, , rx]) => x + rx));
    const bottom = Math.max(...blobs.map(([, y, , ry]) => y + ry));
    return { x: left, y: top, width: right - left, height: bottom - top };
};

/**
 * Brume de la forêt (ancien filtre #ink-forest-mist) : taches de lavis déformées par une turbulence puis floutées.
 * Le filtre garde ses unités par défaut (objectBoundingBox) : sa zone est la même que dans la page.
 */
export function bakeMist(blobs: Blob[]): Box & { href: string } {
    const shape = blobsBox(blobs);
    const box = region(shape, [-0.5, -0.8, 2, 2.6]);
    const body = '<filter id="m" x="-50%" y="-80%" width="200%" height="260%">'
        + '<feTurbulence type="fractalNoise" baseFrequency=".018 .045" numOctaves="3" seed="12" result="noise"/>'
        + '<feDisplacementMap in="SourceGraphic" in2="noise" scale="46" result="moved"/>'
        + '<feGaussianBlur in="moved" stdDeviation="14"/></filter>'
        + `<g fill="#fff" filter="url(#m)">${blobs.map(([x, y, rx, ry, ink]) =>
            `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill-opacity="${ink}"/>`).join('')}</g>`;
    return { ...box, href: svgUri(box, body) };
}

/** Fondu ondulé d'un plan de tiges (ancien filtre #ink-forest-fade, flou de 30) dans la zone de son masque. */
export function bakeFade(d: string, box: Box): string {
    const body = '<filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="30"/></filter>'
        + `<path d="${d}" fill="#fff" filter="url(#f)"/>`;
    return svgUri(box, body);
}

/**
 * Lavis de la tanière (ancien filtre #ink-trail-wash) : plusieurs tracés, chacun avec son opacité, chacun filtré
 * à part comme dans la page. Tracés en coordonnées absolues (M, L, Q, C…) : leur boîte est prise sur leurs points,
 * un peu plus large que le tracé lui-même, donc l'image contient toujours toute la zone du filtre.
 */
export function bakeWash(paths: { d: string; opacity: number }[]): Box & { href: string } {
    const boxes = paths.map(path => region(pathBox(path.d), [-0.4, -0.8, 1.8, 2.6]));
    const left = Math.min(...boxes.map(b => b.x));
    const top = Math.min(...boxes.map(b => b.y));
    const box = {
        x: left, y: top,
        width: Math.max(...boxes.map(b => b.x + b.width)) - left,
        height: Math.max(...boxes.map(b => b.y + b.height)) - top,
    };
    const body = '<filter id="w" x="-40%" y="-80%" width="180%" height="260%">'
        + '<feTurbulence type="fractalNoise" baseFrequency=".02 .06" numOctaves="3" seed="21" result="noise"/>'
        + '<feDisplacementMap in="SourceGraphic" in2="noise" scale="34" result="moved"/>'
        + '<feGaussianBlur in="moved" stdDeviation="8"/></filter>'
        + paths.map(path => `<path d="${path.d}" fill="#fff" fill-opacity="${path.opacity}" filter="url(#w)"/>`).join('');
    return { ...box, href: svgUri(box, body) };
}
