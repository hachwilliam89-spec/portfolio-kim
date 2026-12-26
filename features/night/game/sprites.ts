import { masks, maskFit, odori } from '@/lib/masks';
import type { Companion, Mask } from '@/lib/threads';

/**
 * Les dessins déjà présents sur le site, préparés pour la nuit : chaque pose reçoit une fois un halo de papier,
 * sinon l'encre noire de Pip et du tigre se perd dans le fond. Les poses regardent vers la gauche, sauf la roulade, l'étourdissement et l'escalade.
 */
type Sheet = { src: string; fill?: string; tint?: string; paper?: string; w: number; h: number; col?: number; row?: number };
export type Placing = { scale: number; foot: number };
export type Sprite = { image: HTMLCanvasElement; w: number; h: number };

const PAD = 28;
const pip = (name: string): Sheet => ({ src: `/pip-ink/${name}.webp`, w: 384, h: 416 });
const cat = (name: string): Sheet => ({ src: `/pip-ink/batman-encre/${name}.webp`, w: 384, h: 384 });
const sumi = (sheet: string, col: number, row = 0): Sheet => ({ src: `/yokai/${sheet}.webp`, w: 340, h: 360, col, row });
const crane = (col: number, row: number): Sheet =>
    ({ src: '/birds/grue-gestes.webp', fill: '/birds/grue-gestes-fond.webp', w: 360, h: 320, col, row });
const tiger = (pose: number): Sheet =>
    ({ src: '/tiger/bond.webp', fill: '/tiger/bond-fond.webp', w: 380, h: 230, col: pose % 6, row: Math.floor(pose / 6) });
const tigerCalm = (col: number): Sheet => ({ src: '/tiger/tigre-v2.webp', fill: '/tiger/tigre-fond-v2.webp', w: 380, h: 230, col, row: 0 });

const SHEETS = {
    stand: pip('kim-depart/06'), leap: pip('kim-elan/02'), up: pip('kim-elan/10'), 
    drop: pip('kim-depart/05'), scared: pip('kim-expr3/09'), proud: pip('kim-grimace-libre/00'),
    ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`run${i}`, pip(`kim-foulee/${String(i).padStart(2, '0')}`)])),
    ...Object.fromEntries([0, 1, 2, 3].map(i => [`roll${i}`, pip(`kim-roulade-miroir/0${i}`)])),
    ...Object.fromEntries([12, 14, 16, 19, 20, 21].map(i => [`eat${i}`, pip(`kim-ventre/${i}`)])),
    ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(i => [`elan${i}`, pip(`kim-elan/0${i}`)])),
    ...Object.fromEntries([5, 6, 7, 8].map(i => [`dizzy${i}`, pip(`kim-roulade-miroir/0${i}`)])),
    ...Object.fromEntries([2, 4, 8, 9, 10, 12, 14].map(i => [`climb${i}`, pip(`kim-escalade-miroir/${String(i).padStart(2, '0')}`)])),
    ...Object.fromEntries([0, 1, 2].map(i => [`sit${i}`, pip(`kim/0${i}`)])),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [`catWalk${i}`, cat(`walk/0${i}`)])),
    catHide: cat('box/02'), catStare: cat('idle/00'), catGrump: cat('idle/03'), catStartle: cat('startle/00'), catSulk: cat('sulk/00'),
    catType: cat('laptop/01'), catType2: cat('laptop/02'), catSend: cat('laptop/03'), catCheese: cat('cheese/00'), catBite: cat('cheese/01'),
    catYum: cat('cheese/02'), catWink: cat('wink/00'), catStretch: cat('stretch/00'), catYawn: cat('yawn/01'), catRub: cat('yawn/02'),
    box: cat('box/00'), boxUp: cat('box/03'), nap: cat('nap/01'), batLaugh: cat('laugh/00'),
    sumiInnocent: sumi('tanuki-tour', 5, 1), sumiSnicker: sumi('tanuki-malices', 2), sumiBack: sumi('sumi-dos', 0), sumiBackWag: sumi('sumi-dos', 1),
    sumiGlance: sumi('sumi-dos', 2), sumiGasp: sumi('sumi-dos', 3), sumiGrump: sumi('sumi-dos', 4), sumiPoint: sumi('sumi-dos', 5),
    sumiPlot: sumi('tanuki-tour', 0), sumiBag: sumi('tanuki-tour', 1), sumiLeaf: sumi('tanuki-tour', 2), sumiLeafUp: sumi('tanuki-tour', 4),
    sumiToss: sumi('tanuki-tour', 5), sumiLeafHat: sumi('tanuki-tour', 0, 1), sumiSpell: sumi('tanuki-tour', 1, 1), sumiDizzy: sumi('tanuki-tour', 2, 1),
    sumiHatOff: sumi('tanuki-tour', 3, 1), sumiHat: sumi('tanuki-tour', 4, 1), sumiHold: sumi('tanuki-final', 2), sumiRoll: sumi('tanuki-final', 5),
    sumiRoll2: sumi('tanuki-final', 0, 1), sumiSulk: sumi('tanuki-final', 3, 1), sumiSit: sumi('tanuki-final', 4),
    sumi: sumi('tanuki-expressions', 0), sumiWave: sumi('tanuki-malices', 5), sumiLaugh: sumi('tanuki-expressions', 2),
    fly0: crane(4, 0), fly1: crane(5, 0), fly2: crane(0, 1), fly3: crane(1, 1),
    ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`tiger${i}`, tiger(i)])),
    ...Object.fromEntries([3, 4, 5].map(i => [`tigerWalk${i}`, tigerCalm(i)])),
    tigerSleep: tigerCalm(13), tiger18: tigerCalm(18),
} as Record<string, Sheet>;

const loadImage = async (src: string) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
};

function bake(sheet: Sheet, line: HTMLImageElement, fill?: HTMLImageElement): Sprite {
    const { w, h, col = 0, row = 0 } = sheet;
    const ink = document.createElement('canvas');
    ink.width = w;
    ink.height = h;
    const p = ink.getContext('2d')!;
    // Certaines planches de Pip existent en demi-taille : on les ramène toutes au même cadre.
    const single = sheet.col === undefined;
    const cut = (image: HTMLImageElement) => single
        ? p.drawImage(image, 0, 0, w, h)
        : p.drawImage(image, col * w, row * h, w, h, 0, 0, w, h);
    if (fill) {
        cut(fill);
        p.globalCompositeOperation = 'source-in';
        p.fillStyle = '#efe6d2';
        p.fillRect(0, 0, w, h);
        p.globalCompositeOperation = 'source-over';
    }
    cut(line);
    const image = document.createElement('canvas');
    image.width = w + PAD * 2;
    image.height = h + PAD * 2;
    const q = image.getContext('2d')!;
    q.shadowColor = 'rgba(236,226,200,.55)';
    q.shadowBlur = 16;
    q.drawImage(ink, PAD, PAD);
    q.shadowColor = 'transparent';
    q.drawImage(ink, PAD, PAD);
    return { image, w, h };
}

/** Un liseré de lumière autour d'une bande : sans lui, l'encre se perd dans la nuit. */
function halo(source: HTMLImageElement | HTMLCanvasElement, color: string) {
    const image = document.createElement('canvas');
    image.width = source.width + PAD * 2;
    image.height = source.height + PAD * 2;
    const p = image.getContext('2d')!;
    p.shadowColor = color;
    p.shadowBlur = 9;
    for (let i = 0; i < 3; i++) p.drawImage(source, PAD, PAD);
    return image;
}

export type Sprites = { get: (name: string, mask?: Mask) => Sprite | undefined; dragon: HTMLCanvasElement | null; /** Le dragon de l'arène : encré, puis lavé de son encre. */ serpent: Serpent | null };
export type Serpent = { ink: HTMLCanvasElement; pale: HTMLCanvasElement; pad: number };

export async function loadSprites(root: string): Promise<Sprites> {
    const images = new Map<string, Promise<HTMLImageElement>>();
    const image = (src: string) => {
        if (!images.has(src)) images.set(src, loadImage(root + src));
        return images.get(src)!;
    };
    const baked = new Map<string, Sprite>();
    const loadMasks = async (paths: typeof masks) => ({
        pip: await image(paths.pip).catch(() => null),
        cat: await image(paths.cat).catch(() => null),
    });
    const loadingMasks = Promise.all([loadMasks(masks),loadMasks(odori)]);
    // Une planche manquante ne bloque pas la partie : le personnage n'est simplement pas dessiné.
    await Promise.all(Object.entries(SHEETS).map(async ([name, sheet]) => {
        try {
            baked.set(name, bake(sheet, await image(sheet.src), sheet.fill ? await image(sheet.fill) : undefined));
        } catch { /* pose absente */ }
    }));
    let dragon: HTMLCanvasElement | null = null, serpent: Serpent | null = null;
    try {
        const strip = await image('/yokai/dragon-vol.webp');
        dragon = document.createElement('canvas');
        dragon.width = strip.naturalWidth;
        dragon.height = strip.naturalHeight;
        const p = dragon.getContext('2d')!;
        p.drawImage(strip, 0, 0);
        p.globalCompositeOperation = 'source-atop';
        p.fillStyle = 'rgba(222,214,192,.72)';
        p.fillRect(0, 0, dragon.width, dragon.height);
        serpent = { ink: halo(strip, 'rgba(236,226,200,.95)'), pale: halo(dragon, 'rgba(255,226,150,.9)'), pad: PAD };
    } catch { /* le ciel reste vide */ }
    const [front, festival] = await loadingMasks;
    // Seule la pose demandée est habillée. Une nouvelle position invalide le calque précédent.
    const layers = new Map<string, { mode: Mask; sprite: Sprite }>();
    function get(name: string, mode: Mask = 'off') {
        const base = baked.get(name);
        if (!base || mode === 'off') return base;
        const cached = layers.get(name);
        if (cached?.mode === mode) return cached.sprite;
        const [,folder,file] = SHEETS[name].src.match(/([^/]+)\/(\d+)\.webp$/) ?? [];
        if (!folder) return base;
        const companion: Companion = folder.startsWith('kim') ? 'pip' : 'cat';
        const fit = maskFit(companion,folder,Number(file),mode);
        if (!fit) return base;
        const paint = (fit.side ? festival : front)[companion];
        if (!paint) return base;
        const image = document.createElement('canvas');
        image.width = base.image.width;
        image.height = base.image.height;
        const pen = image.getContext('2d')!;
        pen.drawImage(base.image,0,0);
        const ratio = base.w / 128;
        pen.translate(PAD+ratio*fit.x,PAD+ratio*fit.y);
        pen.rotate(fit.angle*Math.PI/180);
        pen.scale(ratio*fit.scale,ratio*fit.scale);
        if (fit.side) {
            pen.scale(fit.side,1);
            pen.drawImage(paint,-80,-80,208,208);
        } else pen.drawImage(paint,-80,-80,160,128);
        const sprite = { ...base,image };
        layers.set(name,{mode,sprite});
        return sprite;
    }
    return { get, dragon, serpent };
}

/** Pose un dessin : (x, y) est le point d'appui, `foot` la ligne des pattes dans la planche. */
export function put(c: CanvasRenderingContext2D, sprite: Sprite | undefined, x: number, y: number, placing: Placing, facing: 1 | -1 = -1,
    tilt = 0, squash = 1) {
    if (!sprite) return;
    const { scale, foot } = placing;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(-facing * scale * (2 - squash), scale * squash);
    c.drawImage(sprite.image, -sprite.w / 2 - PAD, -foot - PAD);
    c.restore();
}
