'use client';

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { decorStill } from '@/lib/decor-motion';
import { en, fr, useLanguage } from '@/lib/i18n';
import { dryStroke, seeded, type Point } from './ink-brush';
import { TORII, TORII_TOP } from './ink-torii';
import { TANUKI_RETURN_KEY } from './TanukiReturn';
import ToriiThreshold, { ToriiBurst, ToriiWash } from './ToriiThreshold';

const DESTINATION = '/passage-du-tanuki?jeu=1';
const DIVE_MS = 700;
// Sur le versant de la dernière crête, entre le col (1345, 736) et la montée à droite.
const FOOT: Point = [1351, 746];
const SCALE = 0.116;
const HEIGHT = (TORII.foot[1] - TORII_TOP + 10) * SCALE;

const steps = (() => {
    const random = seeded(1351746);
    return Array.from({ length: 10 }, (_, step) => {
        const y = FOOT[1] + 4 + step * 3.9;
        const x = FOOT[0] - step * 2.45 + Math.sin(step * .48) * 2.4;
        const half = 3.6 + step * .41;
        const { dense, light } = dryStroke(random, [x - half, y], [x + half, y - .8], 1.15, 1.35);
        return dense + light;
    }).join('');
})();

const petals = (() => {
    const random = seeded(1351747);
    return Array.from({ length: 5 }, (_, index) => ({
        index,
        x: (random() - .5) * 14,
        dx: 9 + random() * 15,
        dy: -12 - random() * 17,
        angle: random() * 90,
    }));
})();

function Paint({ id }: { id: string }) {
    return (
        <>
            <defs>
                <filter id={id} x="-5%" y="-8%" width="110%" height="116%">
                    <feTurbulence type="fractalNoise" baseFrequency=".12" numOctaves="2" seed="7" result="papier" />
                    <feDisplacementMap in="SourceGraphic" in2="papier" scale="4" />
                </filter>
            </defs>
            <g transform={`translate(${TORII.foot.join(' ')})`}><ToriiThreshold /></g>
            <g filter={`url(#${id})`}>
                <path className="ink-secret-vermilion" d={TORII.body} />
                <path fill="#672319" opacity=".4" d={TORII.streaks} />
                <path className="ink-secret-roof" d={TORII.roof + TORII.roofEdge + TORII.dark} />
                <path fill="#b9a489" opacity=".25" d={TORII.roofDry} />
            </g>
        </>
    );
}

export default function SecretTorii() {
    const { lang } = useLanguage();
    const label = (lang === 'fr' ? fr : en).hero.secretPassage;
    const marker = useRef<SVGRectElement>(null);
    const link = useRef<HTMLAnchorElement>(null);
    const diveTimer = useRef<number | undefined>(undefined);
    const [puff, setPuff] = useState(0);
    const [dive, setDive] = useState<Point | null>(null);
    const [host, setHost] = useState<HTMLElement | null>(null);

    useEffect(() => {
        const page = document.documentElement;
        let timer = 0;
        const frame = requestAnimationFrame(() => {
            try {
                const crossedAt = Number(sessionStorage.getItem(TANUKI_RETURN_KEY));
                sessionStorage.removeItem(TANUKI_RETURN_KEY);
                if (!crossedAt || Date.now() - crossedAt > 12_000 || decorStill().matches) return;
            } catch { return; }
            page.setAttribute('data-pip-returned', '');
            timer = window.setTimeout(() => page.removeAttribute('data-pip-returned'), 1050);
        });
        return () => {
            cancelAnimationFrame(frame);
            window.clearTimeout(timer);
            page.removeAttribute('data-pip-returned');
        };
    }, []);

    useEffect(() => {
        const node = marker.current;
        const section = node?.closest<HTMLElement>('.ink-hero');
        const plane = node?.ownerSVGElement;
        if (!node || !section || !plane) return;

        let frame = 0;
        const position = () => {
            frame = 0;
            const anchor = link.current;
            if (!anchor) return;
            const mark = node.getBoundingClientRect();
            const parent = section.getBoundingClientRect();
            anchor.hidden = !mark.width || !mark.height;
            if (anchor.hidden) return;
            anchor.style.left = (mark.left + mark.width / 2 - parent.left) + 'px';
            anchor.style.top = (mark.top + mark.height / 2 - parent.top) + 'px';
            anchor.style.visibility = 'visible';
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(position);
        };
        // Le repère et la crête partagent le même SVG. Le lien reste au-dessus du texte du hero.
        const transform = new MutationObserver(schedule);
        transform.observe(plane, { attributes: true, attributeFilter: ['style'] });
        const resize = new ResizeObserver(schedule);
        resize.observe(section);
        resize.observe(plane);
        const attach = requestAnimationFrame(() => { setHost(section); schedule(); });
        window.addEventListener('resize', schedule);

        const still = decorStill();
        const random = seeded(7481351);
        let next: number | undefined;
        let evaporate: number | undefined;
        let cycle = 0;
        const stop = () => {
            window.clearTimeout(next);
            window.clearTimeout(evaporate);
            setPuff(0);
        };
        const plan = () => {
            next = window.setTimeout(() => {
                if (section.dataset.running === 'true') {
                    setPuff(++cycle);
                    // La bouffée est retirée dès qu'elle s'est dissipée.
                    evaporate = window.setTimeout(() => setPuff(0), 1200);
                }
                plan();
            }, 8000 + random() * 2000);
        };
        const sync = () => {
            stop();
            if (!still.matches && !document.hidden) plan();
        };
        if (!still.matches && !document.hidden) plan();
        still.addEventListener('change', sync);
        document.addEventListener('visibilitychange', sync);

        const resetDive = () => {
            window.clearTimeout(diveTimer.current);
            diveTimer.current = undefined;
            setDive(null);
        };
        window.addEventListener('pageshow', resetDive);
        return () => {
            window.clearTimeout(next);
            window.clearTimeout(evaporate);
            window.clearTimeout(diveTimer.current);
            cancelAnimationFrame(attach);
            cancelAnimationFrame(frame);
            transform.disconnect();
            resize.disconnect();
            window.removeEventListener('resize', schedule);
            window.removeEventListener('pageshow', resetDive);
            still.removeEventListener('change', sync);
            document.removeEventListener('visibilitychange', sync);
        };
    }, []);

    const enter = (event: MouseEvent<HTMLAnchorElement>) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || decorStill().matches) return;
        event.preventDefault();
        if (diveTimer.current !== undefined) return;
        const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
        setDive([left + width / 2, top + height / 2]);
        diveTimer.current = window.setTimeout(() => window.location.assign(DESTINATION), DIVE_MS);
    };

    return (
        <>
            <path className="ink-secret-steps" d={steps} fill="currentColor" />
            <g className="ink-secret-ridge-paint" transform={`translate(${FOOT.join(' ')}) scale(${SCALE}) translate(${-TORII.foot[0]} ${-TORII.foot[1]})`}>
                <Paint id="ink-secret-paper" />
            </g>
            <defs>
                <radialGradient id="ink-secret-mist">
                    <stop stopColor="var(--color-washi)" stopOpacity=".84" />
                    <stop offset="1" stopColor="var(--color-washi)" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="ink-secret-puff">
                    <stop stopColor="currentColor" stopOpacity=".44" />
                    <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </radialGradient>
            </defs>
            <g className="ink-secret-mist" fill="url(#ink-secret-mist)">
                <ellipse cx={FOOT[0] - 3} cy={FOOT[1]} rx="22" ry="3.1" />
                <ellipse cx={FOOT[0] + 7} cy={FOOT[1] + 2.5} rx="19" ry="3" />
            </g>
            {puff > 0 && (
                <g key={puff} transform={`translate(${FOOT.join(' ')})`}>
                    <g className="ink-secret-puff" fill="url(#ink-secret-puff)">
                        <ellipse cy="-2" rx="9" ry="4" />
                        <ellipse cx="4" cy="-4" rx="6" ry="4" />
                        <ellipse cx="-5" cy="-3" rx="5" ry="3" />
                    </g>
                    {petals.map(({ index, x, dx, dy, angle }) => (
                        <g key={index} transform={`translate(${x} -2)`}>
                            <path className="ink-secret-petal" d="M-1 0Q0-3 2-1Q1 1-1 0Z" style={{
                                '--dx': dx + 'px', '--dy': dy + 'px', '--spin': angle + 'deg', animationDelay: index * 64 + 'ms',
                            } as CSSProperties} />
                        </g>
                    ))}
                </g>
            )}
            <rect ref={marker} x={FOOT[0] - 1} y={FOOT[1] - HEIGHT / 2 - 1} width="2" height="2" visibility="hidden" />
            {host && createPortal(
                <a ref={link} className="ink-secret-link" href={DESTINATION} aria-label={label} onClick={enter}
                    onKeyDown={event => {
                        if (event.key !== ' ') return;
                        event.preventDefault();
                        if (!event.repeat) event.currentTarget.click();
                    }}>
                    <svg className="ink-secret-mobile-paint" viewBox="845 265 310 280" aria-hidden="true" focusable="false">
                        <Paint id="ink-secret-paper-mobile" />
                    </svg>
                </a>,
                host,
            )}
            {dive && createPortal(
                <div className="ink-secret-dive" aria-hidden="true" style={{
                    '--secret-x': dive[0] + 'px', '--secret-y': dive[1] + 'px', '--secret-ms': DIVE_MS + 'ms',
                } as CSSProperties}>
                    <ToriiBurst className="ink-secret-burst" />
                    <ToriiWash />
                    <svg className="ink-secret-zoom" viewBox="845 265 310 280" focusable="false">
                        <Paint id="ink-secret-paper-zoom" />
                    </svg>
                </div>,
                document.body,
            )}
        </>
    );
}
