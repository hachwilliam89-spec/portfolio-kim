'use client';

import { createPortal } from 'react-dom';
import type { CSSProperties } from 'react';
import { ToriiBurst, ToriiWash } from './ToriiThreshold';

export const TANUKI_RETURN_KEY = 'ink:tanuki-return';
export const TANUKI_RETURN_MS = 1060;
const STEPS = [0, 2, 4, 6];

export type ReturnPath = { x: number; y: number; fromX: number; fromY: number; size: number };

export function tanukiReturnPath(): ReturnPath | null {
    const gate = Array.from(document.querySelectorAll('[data-tanuki-exit]'))
        .find(node => node.getBoundingClientRect().width > 0);
    if (!gate) return null;
    // Une manche peut faire défiler la page jusqu'aux marches : on remet la faille dans le champ.
    if (scrollY > 0 && gate.getBoundingClientRect().top < 120) window.scrollTo({ top: 0, behavior: 'instant' });
    const exit = gate.getBoundingClientRect();
    const x = exit.left + exit.width / 2;
    const y = exit.top + exit.height / 2;
    if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) return null;

    const pip = document.querySelector('[data-pip-pose]')?.getBoundingClientRect();
    const size = pip?.width || 78;
    return { x, y, fromX: (pip?.left ?? 24) + size / 2, fromY: (pip?.top ?? innerHeight - 100) + size / 2, size };
}

export default function TanukiReturn({ path }: { path: ReturnPath }) {
    const { x, y, fromX, fromY, size } = path;
    const direction = x < fromX ? 'left' : 'right';
    return createPortal(
        <div className="ink-secret-dive ink-tanuki-return" aria-hidden="true" style={{
            '--secret-x': `${x}px`, '--secret-y': `${y}px`, '--secret-ms': `${TANUKI_RETURN_MS}ms`,
            '--pip-x': `${fromX}px`, '--pip-y': `${fromY}px`, '--pip-size': `${size}px`,
            '--pip-dx': `${x - fromX}px`, '--pip-dy': `${y - fromY}px`,
        } as CSSProperties}>
            <ToriiBurst className="ink-secret-burst" />
            <ToriiWash />
            <div className="ink-tanuki-return-pip">
                {STEPS.map((frame, i) => <span key={frame} style={{
                    backgroundImage: `url(/pip-ink/run-${direction}/0${frame}.png)`, animationDelay: `${i * 80}ms`,
                }} />)}
            </div>
        </div>, document.body,
    );
}
