'use client';

import { useEffect, useState } from 'react';

/**
 * TEMPORAIRE (diagnostic Safari / Firefox, à retirer avant main) : ?bench=1 mesure la fluidité de la page dans
 * le navigateur lui-même, et &off=a,b coupe des postes du décor pour voir ce qu'ils coûtent.
 */
const OFF: Record<string, string> = {
    landscape: '.ink-landscape{display:none!important}',
    trail: '.ink-trail{display:none!important}',
    branches: '.ink-branch,.ink-plum-perch,.ink-butterfly{display:none!important}',
    branchanim: '.ink-branch *,.ink-branch{animation:none!important}.ink-relief{transform:none!important}',
    pip: '[class*=pip-],[class*=batman]{display:none!important}',
    anim: '*{animation-play-state:paused!important}',
    blur: '*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
    grain: 'body{background-image:none!important}',
    clouds: '.ink-cloud,.ink-mist{animation:none!important}',
    birds: '.ink-birds,.ink-birds-far{display:none!important}',
    dragon: '.ink-dragon{display:none!important}',
    nav: 'nav,header{display:none!important}',
    footer: 'footer{display:none!important}',
};

export default function PerfProbe() {
    const [text, setText] = useState('');
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (!params.get('bench')) return;
        const off = (params.get('off') ?? '').split(',').filter(Boolean);
        const style = document.createElement('style');
        style.textContent = off.map(key => OFF[key] ?? '').join('');
        document.head.append(style);
        if (off.includes('filters')) document.querySelectorAll('[filter]').forEach(e => e.removeAttribute('filter'));
        const measure = (ms: number, step?: () => void) => new Promise<number>(resolve => {
            const times: number[] = [];
            const start = performance.now();
            let previous = start;
            const frame = (now: number) => {
                times.push(now - previous);
                previous = now;
                step?.();
                if (now - start < ms) requestAnimationFrame(frame);
                else {
                    const t = times.slice(2);
                    resolve(Math.round(1000 / (t.reduce((a, b) => a + b, 0) / t.length)));
                }
            };
            requestAnimationFrame(frame);
        });
        let cancelled = false;
        setText(`mesure dans 4 s… off=${off.join(',') || 'rien'}`);
        window.setTimeout(async () => {
            window.scrollTo(0, 0);
            await measure(300);
            const idle = await measure(3000);
            let k = 0;
            const mouse = await measure(3000, () => {
                k++;
                window.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: innerWidth / 2 + 300 * Math.sin(k / 9), clientY: innerHeight / 2 + 150 * Math.cos(k / 11), bubbles: true }));
            });
            let y = 0;
            const hero = await measure(3000, () => { y += 6; window.scrollTo(0, y); });
            const max = document.documentElement.scrollHeight - innerHeight;
            const rest = await measure(5000, () => { y = Math.min(max, y + (max - 540) / 300); window.scrollTo(0, y); });
            if (!cancelled) setText(`${navigator.userAgent.match(/(Firefox|Version)\/[\d.]+/)?.[0] ?? ''} ${innerWidth}×${innerHeight} off=${off.join(',') || 'rien'} | repos ${idle} · souris ${mouse} · hero ${hero} · page ${rest} img/s`);
        }, 4000);
        return () => { cancelled = true; };
    }, []);
    if (!text) return null;
    return (
        <div style={{ position: 'fixed', left: 8, bottom: 8, zIndex: 9999, background: '#111', color: '#7f7', font: '16px/1.3 monospace', padding: '8px 12px', borderRadius: 6, maxWidth: '90vw' }}>
            {text}
        </div>
    );
}
