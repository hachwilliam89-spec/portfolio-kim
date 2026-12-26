import { cloth, collar, crescent, medal, thread, train, type Companion } from '@/lib/threads';

const tail = train.map(d=>new Path2D(d));
const neck = collar.map(d=>new Path2D(d));
const gilt = new Path2D(thread), clasp = new Path2D(medal), moon = new Path2D(crescent);

const blanket = new Path2D('M-42 -14 Q-9 -6 42 -11 L36 5 L26 15 Q-8 22 -39 10Z');
export function silk(c: CanvasRenderingContext2D, name: Companion, back: boolean, x: number, y: number,
    facing: number, scale: number, flow: number, pin = false) {
    if (pin && back) return;
    c.save();
    c.translate(x,y);
    c.scale(-facing*scale,scale);
    if (pin && name === 'cat') {
        c.fillStyle = cloth.cat[0];
        c.fill(blanket);
        c.strokeStyle = '#ffda91';
        c.lineWidth = 1.5;
        c.stroke(blanket);
    }
    if (!pin) {
        if (back) c.transform(1,flow,0,1,0,0);
        const shapes = back ? tail : neck;
        c.lineWidth = 2.4;
        c.strokeStyle = '#26122a';
        c.stroke(shapes[0]);
        shapes.forEach((shape,i)=>{ c.fillStyle = cloth[name][i]; c.fill(shape); });
        if (back) {
            c.strokeStyle = '#ffd88b';
            c.lineWidth = 1.8;
            c.stroke(gilt);
        }
    }
    if (!back) {
        c.translate(0,pin ? 0 : 8);
        c.scale(-facing,1);
        c.fillStyle = cloth[name][1];
        c.fill(clasp);
        c.lineWidth = 2;
        c.strokeStyle = '#ffda91';
        c.stroke(clasp);
        c.fillStyle = '#ffda91';
        if (name === 'cat') {
            c.font = 'bold 15px monospace';
            c.textAlign = 'center';
            c.fillText('C#',0,5);
        } else c.fill(moon);
    }
    c.restore();
}
