'use client';

import { createPortal } from 'react-dom';
import type { CSSProperties, ReactNode } from 'react';
import { spriteRoot } from '@/lib/sprite-root';
import { pipFraming } from './pip-framing';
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

// Une même planche du premier sursaut jusqu'au moment où il serre le portable contre lui.
const PULL_FRAMES = [3, 0, 1, 2];

export type CrossingPath = { x: number; y: number; fromX: number; fromY: number; size: number; asleep: boolean };

export function tanukiReturnPath(): CrossingPath | null {
    const gate = Array.from(document.querySelectorAll('[data-tanuki-exit]'))
        .find(node => node.getBoundingClientRect().width > 0);
    if (!gate) return null;
    // Une manche peut faire défiler la page jusqu'aux marches : on remet la faille dans le champ.
    const narrow = window.matchMedia('(max-width: 1023px)').matches;
    const before = scrollY;
    if (before > 0 && (narrow || gate.getBoundingClientRect().top < 120)) window.scrollTo({ top: 0, behavior: 'instant' });
    const gateTop = gate.getBoundingClientRect().top;
    if (gateTop > innerHeight - 80) window.scrollBy({ top: gateTop - innerHeight * .65, behavior: 'instant' });
    const exit = gate.getBoundingClientRect();
    const x = exit.left + exit.width / 2;
    const y = exit.top + exit.height / 2;
    if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) return null;

    const path = pipCrossingPath(x, y);
    // Sur téléphone Pip accompagne le titre 404. Le scroll sera répercuté sur son bouton à la prochaine image.
    if (narrow) path.fromY = Math.max(122, path.fromY + before - scrollY);
    return path;
}

export function pipCrossingPath(x: number, y: number): CrossingPath {
    const companion = document.querySelector<HTMLElement>('[data-pip-pose]');
    const pip = companion?.getBoundingClientRect();
    const asleep = companion?.dataset.pipPose === 'sleep' || companion?.dataset.pipPose === 'doze';
    const width = pip?.width || 78;
    return {
        x, y, asleep, fromX: (pip?.left ?? 24) + width / 2,
        fromY: (pip?.top ?? innerHeight - 100) + (pip?.height ?? width) / 2,
        size: width,
    };
}

export default function PipToriiCrossing({ path, zoom }: { path: CrossingPath; zoom?: ReactNode }) {
    const { x, y, fromX, fromY } = path;
    const size = path.size;
    const left = x < fromX;
    const root = spriteRoot();
    return createPortal(
        <div className="ink-secret-dive ink-tanuki-return" aria-hidden="true" style={{
            '--secret-x': `${x}px`, '--secret-y': `${y}px`, '--secret-ms': `${PIP_CROSSING_MS}ms`,
            '--pip-side': left ? -1 : 1, '--pip-x': `${fromX}px`, '--pip-y': `${fromY}px`, '--pip-size': `${size}px`,
            '--pip-dx': `${x - fromX}px`, '--pip-dy': `${y - fromY}px`,
        } as CSSProperties}>
            <ToriiBurst className="ink-secret-intake" />
            <ToriiBurst className="ink-secret-burst" />
            <ToriiWash />
            {zoom}
            <div className="ink-tanuki-return-pip pip-body">
                {path.asleep && <div className="ink-pip-cross-wake-up">
                    <span style={{ ...pipFraming('kim-nuit', 8), backgroundImage: `url(${root}/kim-nuit/08.webp)` }} />
                    <span style={{ backgroundImage: `url(${root}/kim-nuit/09.webp)` }} />
                </div>}
                <div className="ink-pip-cross-pull" data-asleep={path.asleep || undefined}>
                    {PULL_FRAMES.map(frame => <span key={frame} style={{ ...pipFraming('kim-torii', frame), backgroundImage: `url(${root}/kim-torii/0${frame}.webp)` }} />)}
                    <svg className="ink-pip-cross-wake" viewBox="0 0 192 208" fill="none">
                        <path d="M6 80Q28 76 48 67M0 114Q23 111 40 104M16 143Q37 139 54 130" />
                    </svg>
                </div>
            </div>
        </div>, document.body,
    );
}
