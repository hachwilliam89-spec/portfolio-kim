import { paintDetails } from './landscape.ts';

const sheets = ['bamboo','lanterns','peaks','attic','shrine','lake','abyss'];
/** Le relief, les escaliers et les édifices sont peints sur un papier unique.
 * Aucun décalage indépendant, même au zoom de l'arène. */
export function panorama(root: string) {
    let current = -1;
    let painting: HTMLImageElement | undefined;
    function load(route: number) {
        current = route;
        painting = undefined;
        const image = new Image();
        image.src = root + '/night/' + sheets[route] + '.webp';
        return image.decode().then(() => {
            if (route === current) painting = image;
        }).catch(() => { /* Le ciel procédural reste jouable hors connexion. */ });
    }

    function draw(c: CanvasRenderingContext2D, w: number, h: number, progress: number, still: boolean, t: number) {
        if (!painting) return false;
        // Préserver le rapport du papier. En portrait, garder les silhouettes principales dans le cadre.
        const { naturalWidth: width, naturalHeight: height } = painting;
        const { x, y, dw, dh } = frame(current, w, h, width, height, progress, still);
        c.drawImage(painting,x,y,dw,dh);
        if (!still) {
            c.save();
            c.translate(x,y);
            c.scale(dw/510,dh/287);
            paintDetails(c,current,t);
            c.restore();
        }
        const edge = Math.min(h,dh+y);
        if (edge < h) {
            c.fillStyle = '#0c1620';
            c.fillRect(0,edge-1,w,h-edge+2);
        }
        const haze = c.createLinearGradient(0,0,0,edge);
        haze.addColorStop(0,'#0713238c');
        haze.addColorStop(.24,'#0b19221c');
        haze.addColorStop(.64,'#111f2a28');
        haze.addColorStop(.95,'#0c1620b5');
        haze.addColorStop(1,'#0c1620');
        c.fillStyle = haze;
        c.fillRect(0,0,w,edge);
        return true;
    }
    return { load, draw };
}


/** Chaque point focal est mesuré dans le panorama. La caméra ne sépare jamais un toit de son socle. */
export function frame(route: number, w: number, h: number, width: number, height: number, progress: number, still: boolean) {
    const visibleHeight = w < h ? h * 0.74 : h;
    const scale = Math.max(w / width, visibleHeight / height) * 1.04;
    const dw = width * scale, dh = height * scale;
    const focus = [0.52,0.19,0.54,0.38,0.83,0.51,0.5][route];
    const pan = still ? 0 : (Math.max(0, Math.min(1,progress)) - .5) * Math.min(dw-w,w*.24);
    const anchor = dw > w*1.35 ? focus : .5;
    const margin = Math.min(dw*.084, w*.46);
    const left = Math.max(w-dw, margin-dw*focus);
    const right = Math.min(0,w-margin-dw*focus);
    const x = Math.max(left, Math.min(right,w*.5 - dw*anchor - pan));
    const y = Math.max(-dh*.012, Math.min(0,(visibleHeight - dh)*.16));
    return { x, y, dw, dh };
}
