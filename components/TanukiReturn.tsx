'use client';

import { createPortal } from 'react-dom';
import type { CSSProperties, ReactNode } from 'react';
import { spriteRoot } from '@/lib/sprite-root';
import { ToriiBurst, ToriiWash } from './ToriiThreshold';

const PIP_CROSSING_KEY = 'ink:pip-crossing';
export const PIP_CROSSING_MS = 2280;
export const PIP_ARRIVAL_MS = 2480;

export function pipCrossingStill() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function notePipCrossing(path: string) {
    try {
        sessionStorage.setItem(PIP_CROSSING_KEY, `${path}|${Date.now()}`);
    } catch { /* Le passage fonctionne aussi sans stockage. */ }
}

export function takePipCrossing() {
    try {
        const [path, time] = (sessionStorage.getItem(PIP_CROSSING_KEY) ?? '').split('|');
        if (path !== location.pathname) return false;
        sessionStorage.removeItem(PIP_CROSSING_KEY);
        return Date.now() - Number(time) < 15_000 && !pipCrossingStill();
    } catch { return false; }
}
const STEPS = [0, 2, 4, 6];
export const pipStartledSprite = () => `${spriteRoot()}/kim-expr3/09.webp`;
const PULL_FRAMES = [0, 1, 2];

export type CrossingPath = { x: number; y: number; fromX: number; fromY: number; size: number };

export function tanukiReturnPath(): CrossingPath | null {
    const gate = Array.from(document.querySelectorAll('[data-tanuki-exit]'))
        .find(node => node.getBoundingClientRect().width > 0);
    if (!gate) return null;
    // Une manche peut faire défiler la page jusqu'aux marches : on remet la faille dans le champ.
    if (scrollY > 0 && gate.getBoundingClientRect().top < 120) window.scrollTo({ top: 0, behavior: 'instant' });
    const gateTop = gate.getBoundingClientRect().top;
    if (gateTop > innerHeight - 80) window.scrollBy({ top: gateTop - innerHeight * .65, behavior: 'instant' });
    const exit = gate.getBoundingClientRect();
    const x = exit.left + exit.width / 2;
    const y = exit.top + exit.height / 2;
    if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) return null;

    return pipCrossingPath(x, y);
}

export function pipCrossingPath(x: number, y: number): CrossingPath {
    const pip = document.querySelector('[data-pip-pose]')?.getBoundingClientRect();
    const width = pip?.width || 78;
    return { x, y, fromX: (pip?.left ?? 24) + width / 2, fromY: (pip?.top ?? innerHeight - 100) + width / 2, size: Math.max(84, width) };
}

export default function PipToriiCrossing({ path, zoom }: { path: CrossingPath; zoom?: ReactNode }) {
    const { x, y, fromX, fromY, size } = path;
    const direction = x < fromX ? 'left' : 'right';
    return createPortal(
        <div className="ink-secret-dive ink-tanuki-return" aria-hidden="true" style={{
            '--secret-x': `${x}px`, '--secret-y': `${y}px`, '--secret-ms': `${PIP_CROSSING_MS}ms`,
            '--pip-x': `${fromX}px`, '--pip-y': `${fromY}px`, '--pip-size': `${size}px`,
            '--pip-dx': `${x - fromX}px`, '--pip-dy': `${y - fromY}px`,
        } as CSSProperties}>
            <ToriiBurst className="ink-secret-burst" />
            <ToriiWash />
            {zoom}
            <div className="ink-tanuki-return-pip">
                <span className="ink-pip-cross-emote" style={{ backgroundImage: `url(${pipStartledSprite()})` }} />
                <div className="ink-pip-cross-run">
                    {STEPS.map((frame, i) => <span key={frame} style={{
                        backgroundImage: `url(/pip-ink/run-${direction}/0${frame}.png)`, animationDelay: `${i * 80}ms`,
                    }} />)}
                </div>
                <div className="ink-pip-cross-pull" data-left={direction === 'left' || undefined}>
                    {PULL_FRAMES.map(frame => <span key={frame} style={{ backgroundImage: `url(${spriteRoot()}/kim-torii/0${frame}.webp)` }} />)}
                    <svg className="ink-pip-cross-wake" viewBox="0 0 192 208" fill="none">
                        <path d="M6 80Q28 76 48 67M0 114Q23 111 40 104M16 143Q37 139 54 130" />
                    </svg>
                </div>
            </div>
        </div>, document.body,
    );
}
