/** L'encre qui couvre l'écran, puis se retire : des taches qui s'étalent depuis un point, au bord déchiré. */
export function inkSplash(canvas: HTMLCanvasElement, from: { x: number; y: number }, mode: 'cover' | 'reveal', duration: number, color: string) {
    const p = canvas.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    const W = window.innerWidth, H = window.innerHeight;
    const far = Math.hypot(Math.max(from.x, W - from.x), Math.max(from.y, H - from.y)) * 1.15;
    const blots = Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
        return { angle, reach: 0.25 + Math.random() * 0.5, size: 0.3 + Math.random() * 0.35, delay: Math.random() * 0.35 };
    });
    const drops = Array.from({ length: 50 }, () => ({ angle: Math.random() * Math.PI * 2, reach: 0.2 + Math.random() * 0.9, r: 2 + Math.random() * 9, delay: Math.random() * 0.5 }));
    const wobble = Array.from({ length: 48 }, () => 0.86 + Math.random() * 0.22);
    const ragged = (x: number, y: number, r: number) => {
        p.beginPath();
        for (let k = 0; k <= wobble.length; k++) {
            const t = (k / wobble.length) * Math.PI * 2;
            const rr = r * wobble[k % wobble.length];
            if (k === 0) p.moveTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr);
            else p.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr);
        }
        p.closePath();
    };
    return new Promise<void>(resolve => {
        const begin = performance.now();
        const step = (now: number) => {
            const t = Math.min(1, (now - begin) / duration);
            p.setTransform(dpr, 0, 0, dpr, 0, 0);
            p.clearRect(0, 0, W, H);
            p.fillStyle = color;
            if (mode === 'cover') {
                const grow = (k: number) => Math.min(1, Math.max(0, k)) ** 1.6;
                ragged(from.x, from.y, far * grow(t * 1.15));
                p.fill();
                for (const b of blots) {
                    const k = grow((t - b.delay) / (1 - b.delay));
                    if (k <= 0) continue;
                    ragged(from.x + Math.cos(b.angle) * far * b.reach * k, from.y + Math.sin(b.angle) * far * b.reach * k, far * b.size * k);
                    p.fill();
                }
                for (const d of drops) {
                    const k = Math.min(1, Math.max(0, (t - d.delay) / 0.3));
                    if (k <= 0) continue;
                    p.beginPath();
                    p.arc(from.x + Math.cos(d.angle) * far * d.reach * k, from.y + Math.sin(d.angle) * far * d.reach * k, d.r * (0.5 + k), 0, Math.PI * 2);
                    p.fill();
                }
            } else {
                // L'encre se retire : un trou au bord déchiré s'ouvre depuis le dragon, et l'encre pâlit.
                p.fillRect(0, 0, W, H);
                p.globalCompositeOperation = 'destination-out';
                ragged(from.x, from.y, far * (t ** 1.3) * 1.05);
                p.fill();
                for (const b of blots) {
                    const k = Math.min(1, Math.max(0, (t - b.delay * 0.6) / 0.8)) ** 1.4;
                    if (k <= 0) continue;
                    ragged(from.x + Math.cos(b.angle) * far * b.reach * k, from.y + Math.sin(b.angle) * far * b.reach * k, far * b.size * k);
                    p.fill();
                }
                p.globalCompositeOperation = 'source-over';
            }
            if (t < 1 && canvas.isConnected) requestAnimationFrame(step);
            else resolve();
        };
        requestAnimationFrame(step);
    });
}

/** L'encre du voile suit le thème du site. */
export const veilInk = () => document.documentElement.classList.contains('dark') ? '#0b0a09' : '#14110e';
