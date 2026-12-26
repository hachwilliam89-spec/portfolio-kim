import type { Companion, Mask } from './threads';

export const masks = { pip: '/pip-ink/fox-moon.svg', cat: '/pip-ink/cat-watch.svg' };

// Masques de fête entiers, avec le cordon, le grelot et le pompon dans le même dessin.
export const odori = { pip: '/pip-ink/odori-fox.svg', cat: '/pip-ink/odori-cat.svg' };

// Milieu des yeux, écart et inclinaison sur les planches ramenées à 128 px de large.
// Les mêmes repères servent au Canvas, au vestiaire et aux sprites du portfolio.
type Anchor = [number, number, number, number?];
type Eyes = readonly [number, number, number, number];

function catEyes(pose: string, frame: number): Anchor {
    switch (pose) {
        case 'idle': return frame === 5 ? [64,54,34,-13] : [64,53,34];
        case 'stretch': return [46,78,25,6];
        case 'walk': return [33, [57,60,56,55,57,56][frame], 26, 6];
        case 'box': return [64, frame === 2 ? 76 : frame === 3 ? 51 : 54, 34];
        case 'laptop': return [frame === 3 ? 56 : 61,54,33,-2];
        case 'cheese': return [frame === 1 ? 55 : 63,52,34];
        case 'nap': return [58,56,32,-14];
        case 'startle': return [58,45,30];
        case 'laugh': return [64,44,33];
        case 'yawn': return frame === 3 ? [59,56,33,5] : [64,frame === 1 ? 45 : 52,33];
        case 'beer': return frame === 2 ? [62,55,33,-8] : [60,53,33];
        default: return [64,53,34];
    }
}

function pipEyes(sheet: string, frame: number, eyes?: Eyes): Anchor {
    if (eyes) {
        const [x,y,u,v] = eyes;
        return [(x+u)/3,(y+v)/3,(u-x)*2/3,Math.atan2(v-y,u-x)*180/Math.PI];
    }
    switch (sheet) {
        case 'kim-depart': return [55,53,29,frame === 5 ? 10 : 4];
        case 'kim-elan':
            if (frame === 6) return [45,73,28,5];
            if (frame === 7) return [50,53,30,7];
            if (frame === 10) return [64,50,32,5];
            if (frame === 4) return [57,52,30,7];
            if (frame === 5) return [64,54,27,13];
            return [frame === 1 ? 41 : 45, frame === 1 ? 71 : frame === 2 ? 63 : 57,27,6];
        case 'kim-foulee': return [59,[44,47,49,45,42,41,44,48,49,45,41,40][frame],22,5];
        case 'kim-escalade-miroir': return [frame === 14 ? 70 : 61,45,21,-24];
        case 'kim-ventre': return [64,frame === 19 ? 56 : 51,31,5];
        case 'kim-roulade-miroir':
            return ([[91,65,26],[91,112,23,52],[46,104,23,141],[71,79,22,-110],[64,59,30],
                [66,55,29,-5],[68,54,30,-21],[56,58,29,16],[63,52,29]] as Anchor[])[frame] ?? [64,54,30];
        case 'kim-expr3': if (frame === 9) return [70,45,29,-12]; break;
    }
    return [62,53,31];
}

export function maskFit(name: Companion, sheet: string, frame: number, mode: Mask, eyes?: Eyes) {
    if (mode === 'off') return null;
    const [x,y,gap,angle = 0] = name === 'pip' ? pipEyes(sheet,frame,eyes) : catEyes(sheet,frame);
    // On relève le masque pour les lunettes et les mimiques. Papi le pose sur son carton.
    if (name === 'cat' && (sheet === 'nap' || (sheet === 'box' && frame === 2))) {
        return { x: 100, y: 90, scale: .21, angle: 18, side: 1 };
    }
    if (name === 'pip' && sheet === 'kim-nuit') return { x: 23, y: 112, scale: .22, angle: -22, side: -1 };
    const aside = mode === 'side' || eyes || (name === 'cat'
        ? ['sulk','laugh','startle','yawn','wink','cheese','beer'].includes(sheet)
        : ['kim-grimace','kim-grimace-libre','kim-etire','kim-expr3','kim-ventre','kim-escalade-miroir'].includes(sheet));
    if (aside) {
        const side = sheet === 'kim-escalade-miroir' || sheet === 'kim-roulade-miroir' ? -1 : 1;
        const rad = angle * Math.PI / 180;
        // La tempe suit la ligne des yeux, même quand la tête bascule.
        const dx = side * gap * (name === 'cat' ? 1.09 : 1.22);
        const dy = -gap * (name === 'cat' ? .86 : .93);
        const scale = gap / (name === 'cat' ? 106 : 95);
        // Les oreilles du masque doivent rester dans le cadre, même pendant une roulade.
        const margin = 105 * scale - 8;
        const height = name === 'cat' ? 128 : 138;
        return {
            x: Math.max(margin,Math.min(128-margin,x + dx*Math.cos(rad) - dy*Math.sin(rad))),
            y: Math.max(margin,Math.min(height-margin,y + dx*Math.sin(rad) + dy*Math.cos(rad))),
            scale,
            angle: angle + side * 36, side,
        };
    }
    return { x,y,scale: gap/60,angle };
}
