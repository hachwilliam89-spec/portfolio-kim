'use client';

import { useEffect, useState } from 'react';

/**
 * TEMPORAIRE (banc Safari du 2026-12-18, à retirer avant main) : ?bench=all enchaîne les variantes
 * (une page rechargée par variante), chacune coupant un poste du décor, puis affiche le tableau.
 * ?bench=1&off=a,b mesure une seule variante. Chiffres en images/s ; (n↯) = images de plus de 25 ms.
 */
const OFF: Record<string, string> = {
    paysage: '.ink-landscape{display:none!important}',
    foret: '.ink-trail{display:none!important}',
    branches: '.ink-branch,.ink-plum-perch,.ink-butterfly{display:none!important}',
    panda: '.ink-panda,.ink-plum-perch,.ink-panda-hit{display:none!important}',
    papillon: '.ink-butterfly,.ink-butterfly-hit{display:none!important}',
    torii: '[class*=ink-secret]{display:none!important}',
    tigre: '.ink-tiger-den,.ink-tiger{display:none!important}',
    pip: '[class*=pip-],[class*=batman],button:has(.pip-body){display:none!important}',
    oiseaux: '.ink-birds,.ink-birds-far,.ink-crane{display:none!important}',
    nuages: '.ink-cloud,.ink-mist{animation:none!important}',
    dragon: '.ink-dragon{display:none!important}',
    lucioles: '.ink-fireflies,.ink-panda-firefly,.batman-firefly{display:none!important}',
    lanternes: '.lantern{display:none!important}',
    cartes: '.tilt-card-inner{transform:none!important;transition:none!important}.project-preview{display:none!important}',
    nav: 'nav,header{display:none!important}',
    anim: '*,*::before,*::after{animation-play-state:paused!important}',
    decor: '.ink-landscape,.ink-trail,.ink-branch,[class*=pip-],button:has(.pip-body){display:none!important}',
};

const HOME = ['', 'tigre', 'paysage', 'foret', ''];
// Page 404 : le tanuki, les pétales, le torii, le dragon lové et le dragon en vol (canvas), poste par poste.
const OFF_404: Record<string, string> = {
    petales: '.ink-404-petals{display:none!important}',
    tanuki: '.ink-tanuki,.ink-hideouts{display:none!important}',
    torii: '.ink-404-torii{display:none!important}',
    erables: '.ink-404-momiji{display:none!important}',
    escalier: '.ink-404-stairs{display:none!important}',
    love: '.ink-404-dragon-rest{display:none!important}',
    vol: '.ink-404-dragon-flight{display:none!important}',
    ciel: '.ink-404-sky{display:none!important}',
    titre: '.ink-404-title{filter:none!important}',
    anim: '*,*::before,*::after{animation-play-state:paused!important}',
    decor: '.ink-404-passage,.ink-404-dragon-flight{display:none!important}',
};
Object.assign(OFF, OFF_404);
const PAGE_404 = ['', 'petales', 'tanuki', 'torii', 'erables', 'escalier', 'love', 'vol', 'ciel', 'titre', 'anim', 'decor', ''];
const SEQUENCE = typeof window !== 'undefined' && window.location.pathname !== '/' ? PAGE_404 : HOME;

type Store = { i: number; rows: string[] };

export default function PerfProbe() {
    const [text, setText] = useState('');
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (!params.get('bench')) return;
        const all = params.get('bench') === 'all';
        if (params.get('reset')) { sessionStorage.removeItem('perfprobe3'); window.location.replace(window.location.pathname + '?bench=all'); return; }
        const store = all ? JSON.parse(sessionStorage.getItem('perfprobe3') ?? '{"i":0,"rows":[]}') as Store : null;
        const who = `${navigator.userAgent.match(/(Firefox|Version|Chrome)\/[\d.]+/)?.[0] ?? ''} ${innerWidth}×${innerHeight} dpr ${devicePixelRatio}`;
        if (store && store.i >= SEQUENCE.length) {
            setText(`FINI — ${who}\n${store.rows.join('\n')}\n(?bench=all&reset=1 pour recommencer)`);
            return;
        }
        const off = (store ? SEQUENCE[store.i] : params.get('off') ?? '').split(',').filter(Boolean);
        const style = document.createElement('style');
        style.textContent = off.map(key => OFF[key] ?? '').join('');
        document.head.append(style);
        const measure = (ms: number, step?: () => void) => new Promise<string>(resolve => {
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
                    const fps = Math.round(1000 / (t.reduce((a, b) => a + b, 0) / t.length));
                    const slow = t.filter(d => d > 25).length;
                    resolve(slow ? `${fps}(${slow}↯)` : `${fps}`);
                }
            };
            requestAnimationFrame(frame);
        });
        if (params.get('bench') === 'tigre') {
            // Sortie du tigre : en bas de page, clic sur la tanière, images/s pendant les 2,2 s du pas et du bond.
            setText('tigre : mesure en cours, ne touche à rien…');
            const go = async () => {
                const rows: string[] = [];
                for (let run = 0; run < 3; run++) {
                    window.scrollTo(0, document.documentElement.scrollHeight);
                    await new Promise(r => setTimeout(r, 2500));
                    document.querySelector<HTMLButtonElement>('.ink-tiger-button')?.click();
                    rows.push(`sortie ${run + 1} : ${await measure(2200)} img/s`);
                    await new Promise(r => setTimeout(r, 1500));
                    window.scrollTo(0, 0);
                    await new Promise(r => setTimeout(r, 1500));
                }
                setText(`FINI tigre — ${who}\n${rows.join('\n')}`);
            };
            window.setTimeout(go, 3000);
            return;
        }
        let cancelled = false;
        setText(`${store ? `variante ${store.i + 1}/${SEQUENCE.length} — ` : ''}mesure en cours, ne touche à rien… off=${off.join(',') || 'rien'}`);
        window.setTimeout(async () => {
            window.scrollTo(0, 0);
            await measure(300);
            const idle = await measure(2500);
            let k = 0;
            const mouse = await measure(2500, () => {
                k++;
                window.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: innerWidth / 2 + 300 * Math.sin(k / 9), clientY: innerHeight / 2 + 150 * Math.cos(k / 11), bubbles: true }));
            });
            let y = 0;
            const hero = await measure(2500, () => { y += 6; window.scrollTo(0, y); });
            const max = document.documentElement.scrollHeight - innerHeight;
            const rest = await measure(5000, () => { y = Math.min(max, y + (max - 540) / 300); window.scrollTo(0, y); });
            const row = `${(off.join(',') || 'rien').padEnd(10)} repos ${idle} · souris ${mouse} · hero ${hero} · page ${rest}`;
            if (cancelled) return;
            if (store) {
                store.rows.push(row);
                store.i++;
                sessionStorage.setItem('perfprobe3', JSON.stringify(store));
                window.scrollTo(0, 0);
                window.location.reload();
                return;
            }
            setText(`${who} | ${row}`);
        }, 4000);
        return () => { cancelled = true; };
    }, []);
    if (!text) return null;
    return (
        <div style={{ position: 'fixed', left: 8, bottom: 8, zIndex: 9999, background: '#111', color: '#7f7', font: '14px/1.35 monospace', padding: '8px 12px', borderRadius: 6, maxWidth: '96vw', whiteSpace: 'pre' }}>
            {text}
        </div>
    );
}
