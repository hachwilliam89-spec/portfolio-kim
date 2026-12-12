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
    stars: '.ink-star,.ink-kira,.ink-kira *{animation:none!important}',
    fireflies: '.ink-fireflies{display:none!important}',
    lantern: '.ink-lantern{display:none!important}',
    swayhero: '.ink-bamboo{animation:none!important}',
};

const SEQUENCE = ['', 'landscape', 'trail', 'branches', 'pip', 'stars', 'fireflies', 'clouds', 'birds,dragon', 'swayhero', 'lantern', 'anim',
    'landscape,trail,branches,pip', ''];

export default function PerfProbe() {
    const [text, setText] = useState('');
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (!params.get('bench')) return;
        // ?bench=all : enchaîne toutes les variantes (une page rechargée par variante), puis affiche le tableau.
        const all = params.get('bench') === 'all';
        const store = all ? JSON.parse(sessionStorage.getItem('perfprobe') ?? '{"i":0,"rows":[]}') as { i: number; rows: string[] } : null;
        if (store && store.i >= SEQUENCE.length) {
            setText(`FINI — ${navigator.userAgent.match(/(Firefox|Version)\/[\d.]+/)?.[0] ?? ''} ${innerWidth}×${innerHeight}\n${store.rows.join('\n')}\n(?bench=all&reset=1 pour recommencer)`);
            if (params.get('reset')) { sessionStorage.removeItem('perfprobe'); window.location.reload(); }
            return;
        }
        const off = (store ? SEQUENCE[store.i] : params.get('off') ?? '').split(',').filter(Boolean);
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
        setText(`${store ? `variante ${store.i + 1}/${SEQUENCE.length} — ` : ''}mesure en cours, ne touche à rien… off=${off.join(',') || 'rien'}`);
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
            const row = `${(off.join(',') || 'rien').padEnd(28)} repos ${idle} · souris ${mouse} · hero ${hero} · page ${rest}`;
            if (store && !cancelled) {
                store.rows.push(row);
                store.i++;
                sessionStorage.setItem('perfprobe', JSON.stringify(store));
                window.scrollTo(0, 0);
                window.location.reload();
                return;
            }
            if (!cancelled) setText(`${navigator.userAgent.match(/(Firefox|Version)\/[\d.]+/)?.[0] ?? ''} ${innerWidth}×${innerHeight} off=${off.join(',') || 'rien'} | repos ${idle} · souris ${mouse} · hero ${hero} · page ${rest} img/s`);
        }, 4000);
        return () => { cancelled = true; };
    }, []);
    if (!text) return null;
    return (
        <div style={{ position: 'fixed', left: 8, bottom: 8, zIndex: 9999, background: '#111', color: '#7f7', font: '15px/1.35 monospace', padding: '8px 12px', borderRadius: 6, maxWidth: '96vw', whiteSpace: 'pre' }}>
            {text}
        </div>
    );
}
