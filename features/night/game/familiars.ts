import { flight, species } from './bestiary';
import type { Blot } from './simulation';

type Pen = CanvasRenderingContext2D;
const faces = {
    frog: new Path2D('M-29 -6 Q-55 -41 -22 -23 C-24 -60 0 -60 6 -44 Q29 -66 29 -30 Q40 -4 23 -4 L39 1 Q8 6 -21 1 L-43 2Z'),
    mouse: new Path2D('M-28 0 Q-38 -32 -11 -38 C-29 -67 13 -67 9 -41 Q33 -56 25 -29 L40 -16 Q34 -2 9 -5 L21 1Z'),
    lantern: new Path2D('M-13 -53 C-36 -50 -35 -11 -13 -6 L12 -6 C37 -14 36 -46 13 -53Z'),
    kite: new Path2D('M-38 -46 L-7 -39 L19 -51 L39 -37 L26 -36 L0 -5 L-36 0 L-17 -20Z'),
    shade: new Path2D('M-39 1 Q-16 -5 -24 -54 L-7 -39 L6 -65 L12 -42 L33 -54 Q20 -9 40 1 Q5 8 -39 1'),
};
const trims = {
    frog: ['#9fd799',new Path2D('M-17 -16 Q6 -2 30 -21 Q17 1 -17 -16 M-36 -11 Q-43 -27 -22 -20Z')],
    mouse: ['#f49989',new Path2D('M-12 -43 C-21 -57 3 -63 4 -44Z M34 -18 L41 -17 L36 -13Z M14 -14 L46 -10 L14 -12 L42 -4Z')],
    lantern: ['#ffac58',new Path2D('M-14 -57 H14 V-51 H-14Z M-15 -10 H15 V-4 H-15Z M-2 -4 L-6 10 L5 10 L1 -4 M-12 -51 Q-34 -33 -14 -10 Q-25 -37 -12 -51 M-27 -39 Q0 -45 27 -39 Q0 -41 -27 -39 M-26 -21 Q0 -16 26 -21 Q0 -13 -26 -21')],
    kite: ['#abcfee',new Path2D('M-34 -43 L-6 -36 L-16 -21Z M-31 -2 L-5 -19 L21 -31 L0 -8Z M22 -46 L38 -37 L22 -40Z')],
    shade: ['#cf9aff',new Path2D('M-28 0 L-11 -7 L-16 -36 L-5 -21 L-4 -9 L15 -18 L7 -5Z')],
} as const;

export function warning(c: Pen, b: Blot) {
    c.save();
    c.strokeStyle = '#ff875e';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.shadowColor = '#521811';
    c.shadowBlur = 4;
    const complete = b.time / species[b.kind].warn;
    c.globalAlpha = .55 + .45 * complete;
    c.setLineDash([6,6]);
    c.beginPath();
    for (let i=0; i<=24; i++) {
        const {x,y} = flight(b,i/24);
        c.lineTo(x-b.x,y-b.y-14);
    }
    c.stroke();
    c.setLineDash([]);
    const tip = flight(b,b.kind === 'mouse' || b.kind === 'shade' ? .5 : 1);
    c.translate(tip.x-b.x,tip.y-b.y-14);
    c.beginPath();
    c.arc(0,0,13-5*complete,-Math.PI/2,Math.PI*(2*complete-.5));
    c.stroke();
    c.restore();
}

export function familiar(c: Pen, b: Blot, t: number) {
    if (b.kind === 'drop') return;
    const [accent, trim] = trims[b.kind];
    const attack = b.mood === 'windup' || b.mood === 'lunge';
    c.lineJoin = 'round';
    c.strokeStyle = accent;
    c.lineWidth = 1.6;
    if (b.kind === 'mouse') {
        c.beginPath();
        c.moveTo(-21,-10);
        c.bezierCurveTo(-55,0,-36,-42,-62,-27+Math.sin(7*t)*9);
        c.stroke();
    }
    c.shadowBlur = attack ? 15 : 8;
    c.shadowColor = attack ? '#ff502d' : accent;
    c.fillStyle = b.mood === 'stun' ? '#ce452c' : '#0c111b';
    c.fill(faces[b.kind]);
    c.shadowBlur = 0;
    c.stroke(faces[b.kind]);
    c.fillStyle = accent;
    c.fill(trim);
    if (b.kind === 'kite') {
        c.beginPath();
        c.moveTo(-2,-24);
        c.lineTo(-42,-53+Math.sin(t*13)*23);
        c.lineTo(-17,-18);
        c.fill();
    }
    c.fillStyle = attack ? '#ff7647' : '#fff3ce';
    for (const x of (b.kind === 'kite' ? [16] : b.kind === 'lantern' ? [-8,9] : [1,17])) {
        c.beginPath();
        c.ellipse(x,b.kind === 'frog' ? -37 : -30,3.8,attack ? 3 : 6,attack ? (x<8?.5:-.5) : 0,0,Math.PI*2);
        c.fill();
    }
}
