// Le papier transparent varie entre planches. On cale la largeur du visage
// sur Pip assis et les appuis sur le bas du dessin, sans redresser les poses couchées.
// Le décalage vertical est en % de la hauteur du cadre, y compris sur mobile.
type Framing = readonly [scale: number, down?: number];

// Deux pas de six dessins. Les appuis 1–2 et 7–8 touchent le sol ;
// aux deux suspensions, les pattes remontent sans emporter tout le corps.
const strideY = [17, 15, 14.5, 17, 18, 21, 17, 14, 13, 14, 17, 23];

function framing(sheet: string, frame: number): Framing | undefined {
    switch (sheet) {
        case 'kim-foulee': return [1.25, strideY[frame]];
        case 'kim-escalade-miroir': return [1.15, 7];
        case 'kim-roulade-miroir': return frame < 5 ? [1.11] : undefined;
        case 'kim-expr3':
            if (frame >= 14) return [1.26, 7];
            if (frame === 1 || frame === 2 || frame === 6) return [1, 6];
            break;
        case 'kim-ordi': return [1.065];
        case 'kim-travail': return frame >= 12 ? [1.055] : undefined;
        case 'kim-etire': return frame < 2 ? [1.05] : undefined;
        case 'kim-nuit':
            if ((frame >= 2 && frame <= 4) || frame === 7 || frame === 8
                || (frame >= 11 && frame <= 22) || frame >= 26) return [1.08];
            break;
        case 'kim-torii': return [1.105, 5];
    }
}

export function pipFraming(sheet: string, frame: number) {
    const fit = framing(sheet, frame);
    if (!fit) return;
    const [scale, down = 0] = fit;
    return { transformOrigin: '50% 96%', transform: `translateY(${down}%) scale(${scale})` };
}
