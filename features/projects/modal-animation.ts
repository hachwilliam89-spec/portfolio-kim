import { animate } from 'framer-motion';

export type Box = { left: number; top: number; width: number; height: number };
export type Controls = { stop: () => void };

export const EASE = [0.2, 0.8, 0.2, 1] as const;
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Cadre visible de la carte d'un projet dans la grille (voir Projects.tsx). */
export const cardSurface = (id: number) => document.querySelector<HTMLElement>(`[data-project-card="${id}"] .tilt-card-inner`);
export const onScreen = (box: Box) => box.top + box.height > 0 && box.top < window.innerHeight
    && box.left + box.width > 0 && box.left < window.innerWidth;
/** Canaux r, g, b, a d'une couleur calculée (rgb() ou rgba()). */
const channels = (color: string) => {
    const [r = 0, g = 0, b = 0, a = 1] = (color.match(/[\d.]+/g) ?? []).map(Number);
    return [r, g, b, a];
};
export const toBox = ({ left, top, width, height }: DOMRect): Box => ({ left, top, width, height });

/** La capture passe du recadrage de la carte au cadre entier de la galerie.
 * Seule l'image voyage, sans le lien, le masque ni Batman. */
export function liftCover(card: HTMLElement, stage: HTMLElement, panel: HTMLElement, index: number): Controls | null {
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
export const lookOf = (card: HTMLElement): CardLook => {
    const style = getComputedStyle(card);
    return { background: style.backgroundColor, border: style.borderTopColor };
};

/**
 * La modale naît de la carte : seule la boîte du panneau se transforme (position, taille, arrondi,
 * fond, liseré), le contenu masqué apparaît une fois la modale en place. Le panneau est mesuré
 * à sa place finale ; progress 0 = cadre de la carte, 1 = panneau en place.
 */
export function morphPanel(panel: HTMLElement, card: Box, look: CardLook, from: number, to: number, onNearlyOpen?: () => void) {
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

export function releasePanel(panel: HTMLElement) {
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
export function zoomFlip(source: HTMLElement, stage: HTMLElement) {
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
