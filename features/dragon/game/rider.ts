import { css } from './landscape';
import { smooth } from './simulation';
import { BASE_SCALE, type DragonEvent, type Flight } from './flight';

/** Pip à cheval sur le dragon : ses planches (384 × 416), selon ce qui arrive. */
const PIP_POSES = {
    ride: '/pip-ink/kim-grimace-libre/05.webp',
    grip: '/pip-ink/kim-grimace-libre/01.webp',
    cheer: '/pip-ink/kim-grimace-libre/02.webp',
    gold: '/pip-ink/kim-grimace-libre/00.webp',
    fright: '/pip-ink/kim-grimace-libre/04.webp',
    dizzy: '/pip-ink/kim-grimace-libre/03.webp',
} as const;
type PipPose = keyof typeof PIP_POSES;

/** Sa vertèbre (juste derrière la crinière) et sa taille dans le monde, au départ. */
const PIP_VERTEBRA = 13;
const PIP_HEIGHT = 33;

/** Deux pans de soie qui suivent le tangage du cou. Le nœud reste derrière Pip. */
function scarf(c: CanvasRenderingContext2D, angle: number, size: number, t: number) {
    c.save();
    c.translate(0,-size*.27);
    c.rotate(angle);
    c.scale(size/33,size/33);
    for (const side of [-1,1]) {
        c.save();
        c.rotate(side*.18);
        const sway = 4*Math.sin(t*.008+side);
        const lift = 5*Math.sin(t*.009-1+side);
        c.beginPath();
        c.moveTo(0,-3);
        c.bezierCurveTo(15,-5+sway,21,5-sway,35,lift);
        c.lineTo(32,lift+3);
        c.lineTo(37,lift+5);
        c.bezierCurveTo(24,12-sway,15,sway,0,3);
        c.closePath();
        c.fillStyle = side>0 ? '#cd3e29' : '#932136';
        c.strokeStyle = '#671922';
        c.lineWidth = .9;
        c.fill();
        c.stroke();
        c.strokeStyle = '#ffcb79';
        c.beginPath();
        c.moveTo(4,-1);
        c.bezierCurveTo(14,-3+sway,22,7-sway,31,lift+3);
        c.stroke();
        c.restore();
    }
    c.restore();
}
const REACTIONS: Partial<Record<DragonEvent, [PipPose, number]>> = {
    pearl: ['cheer', 900], gold: ['gold', 1800], 'spirit-end': ['fright', 900], 'close-call': ['fright', 900],
    reform: ['dizzy', 2600], won: ['gold', 3600],
};

export function rider() {
    const sprites: Partial<Record<PipPose, HTMLImageElement>> = {};
    let mood: PipPose = 'ride';
    let until = 0;

    return {
        /** Les poses arrivent à leur rythme : il monte en selle dès que la sienne est là. */
        load() {
            for (const [pose, src] of Object.entries(PIP_POSES)) {
                const sprite = new Image();
                sprite.src = src;
                sprite.decode().then(() => { sprites[pose as PipPose] = sprite; }).catch(() => {});
            }
        },
        settle() { until = 0; },
        /** Pip réagit un moment, puis se remet en selle. */
        react(event: DragonEvent, clock: number) {
            const reaction = REACTIONS[event];
            if (!reaction) return;
            mood = reaction[0];
            until = clock + reaction[1];
        },
        /** Juste derrière la crinière : il reste droit, se balance avec le corps. */
        paint(a: CanvasRenderingContext2D, flight: Flight, look: { bank: number; born: number; tint: readonly number[]; still: boolean }) {
            const { clock, spin, spineX, spineY } = flight;
            const { bank, born, tint, still } = look;
            const pose = flight.gripping && bank > 0 ? 'grip' : clock < until ? mood : 'ride';
            const sprite = sprites[pose] ?? sprites.ride;
            if (!sprite) return;
            const i = PIP_VERTEBRA;
            const along = Math.atan2(spineY[i + 1] - spineY[i], spineX[i + 1] - spineX[i]);
            const height = PIP_HEIGHT * flight.scale() / BASE_SCALE;
            const width = height * sprite.width / sprite.height;
            const jump = pose === 'fright' ? 6 * Math.sin(Math.PI * smooth((until - clock) / 900))
                : pose === 'cheer' || pose === 'gold' ? 3 * Math.abs(Math.sin(clock / 120)) : 0;
            const bob = still ? 0 : (Math.sin(clock / 170) * 1.4 - jump) * (1 - bank);
            a.save();
            a.globalAlpha = born;
            a.translate(spineX[i], spineY[i] + bob + bank * height * .16);
            scarf(a,along,height,still ? 0 : clock);
            a.rotate(-Math.sign(spin) * bank * .38);
            a.rotate(Math.max(-0.3, Math.min(0.3, Math.sin(along) * Math.cos(along) * 0.6)) + (!still && pose === 'dizzy' ? Math.sin(clock / 140) * 0.15 : 0));
            // Ombre douce sous lui, sur le dos du dragon.
            a.fillStyle = 'rgba(0,0,0,.18)';
            a.beginPath();
            a.ellipse(0, 0, width * 0.34, height * 0.08, 0, 0, Math.PI * 2);
            a.fill();
            a.drawImage(sprite, -width / 2, -height * 0.86, width, height);
            if (bank > 0) {
                // Les mèches passent entre les pattes, qui se referment devant la crinière.
                a.scale(width, height);
                a.globalAlpha = born * bank;
                a.fillStyle = css(tint);
                a.beginPath();
                a.moveTo(-.32, .03);
                a.quadraticCurveTo(-.19, -.04, -.32, -.21);
                a.lineTo(-.08, -.11);
                a.lineTo(-.15, -.27);
                a.quadraticCurveTo(.12, -.11, .26, -.21);
                a.lineTo(.32, .03);
                a.fill();
                a.fillStyle = '#271f1a';
                for (const side of [-1, 1]) {
                    a.beginPath();
                    a.ellipse(side * .18, -.16, .084, .063, side * .56, 0, 2 * Math.PI);
                    a.fill();
                }
            }
            a.restore();
        },
    };
}
