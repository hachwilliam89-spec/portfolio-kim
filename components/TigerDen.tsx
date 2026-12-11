'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Le tigre de Kim (planche de six poses générée par Kim, détourée par scripts/tigre-kim.py), dans sa tanière
 * au pied du dernier bosquet (BambooTrail). Au repos, deux yeux jaunes brillent par moments au fond de l'entrée.
 * Au clic sur la tanière, le tigre sort en deux pas vers la gauche, à demi caché par les tiges, se dresse
 * en grondant (Pip prend peur et remonte tout en haut de la page), puis se couche, la tête levée, et finit
 * par s'endormir. Un nouveau clic le fait rentrer. Mouvement réduit : il apparaît couché, sans mise en scène.
 * Dessiné dans le SVG de la forêt, en unités du bambou : `base` est le pied de l'entrée de la tanière.
 */
const STRIP = '/tiger/tigre.webp';
const FILL = '/tiger/tigre-fond.webp';
const FRAME = [380, 230] as const;
const POSES = 7;
/** Pose du bond (pattes avant levées), ajoutée d'après la première planche de Kim. */
const LEAP = 6;
const GROUND = 214;
/** Taille du tigre dans la forêt (unités) et pas de marche. */
const WIDTH = 172;
const HEIGHT = WIDTH * FRAME[1] / FRAME[0];
const FEET = HEIGHT * GROUND / FRAME[1];
const WALK = [3, 4, 5, 4];
const STEP_MS = 340;
const OUT = 64;

type Stage = 'hidden' | 'out' | 'rest' | 'asleep' | 'in';

export default function TigerDen({ base, pokes }: { base: [number, number]; pokes: number }) {
    const group = useRef<SVGGElement>(null);
    const poseA = useRef<SVGSVGElement>(null);
    const poseB = useRef<SVGSVGElement>(null);
    const [stage, setStageState] = useState<Stage>('hidden');
    const stageRef = useRef<Stage>('hidden');
    const setStage = (next: Stage) => { stageRef.current = next; setStageState(next); };
    const busy = useRef(false);
    const timers = useRef<number[]>([]);
    const frame = useRef(0);
    // Au fond de la tanière ; une fois sorti, il se couche sur le seuil, au milieu de l'entrée (base).
    const home: [number, number] = [base[0] + OUT, base[1]];

    useEffect(() => () => {
        timers.current.forEach(clearTimeout);
        cancelAnimationFrame(frame.current);
    }, []);

    /** Pose `a` mêlée à la pose `b` (0 → 1), tigre centré en `x`, tourné vers la gauche ou la droite. */
    const draw = (a: number, b: number, mix: number, x: number, facing: 1 | -1, opacity: number, dy = 0) => {
        const node = group.current;
        if (!node || !poseA.current || !poseB.current) return;
        node.setAttribute('transform', `translate(${x.toFixed(1)} ${(home[1] - FEET + dy).toFixed(1)}) scale(${facing} 1) translate(${-WIDTH / 2} 0)`);
        node.style.opacity = opacity.toFixed(3);
        poseA.current.setAttribute('viewBox', `${a * FRAME[0]} 0 ${FRAME[0]} ${FRAME[1]}`);
        poseB.current.setAttribute('viewBox', `${b * FRAME[0]} 0 ${FRAME[0]} ${FRAME[1]}`);
        // La pose suivante se pose par-dessus en fondu : la première reste pleine, le tigre ne devient jamais fantôme.
        poseA.current.style.opacity = '1';
        poseB.current.style.opacity = mix.toFixed(3);
    };
    const later = (ms: number, run: () => void) => { timers.current.push(window.setTimeout(run, ms)); };

    /** Marche de `from` à `to` (x), en fondu de pose en pose ; `fade` : apparition (1) ou disparition (-1) dans l'ombre. */
    const walk = (from: number, to: number, fade: 1 | -1) => new Promise<void>(resolve => {
        const facing: 1 | -1 = to < from ? 1 : -1;
        const duration = STEP_MS * WALK.length * 1.5;
        let start = 0;
        const tick = (time: number) => {
            start ||= time;
            const t = Math.min((time - start) / duration, 1);
            const cycle = t * WALK.length * 1.5;
            const index = Math.floor(cycle) % WALK.length;
            const mix = cycle - Math.floor(cycle);
            const eased = t * t * (3 - 2 * t);
            const shown = fade === 1 ? Math.min(1, t / 0.35) : Math.min(1, (1 - t) / 0.35);
            draw(WALK[index], WALK[(index + 1) % WALK.length], mix, from + (to - from) * eased, facing, shown);
            if (t < 1) frame.current = requestAnimationFrame(tick);
            else resolve();
        };
        frame.current = requestAnimationFrame(tick);
    });

    /** Où il s'est couché (pour rentrer de là). */
    const restX = useRef(base[0]);
    const settle = (x: number) => {
        restX.current = x;
        setStage('rest');
        draw(1, 1, 0, x, 1, 1);
        later(9000, () => { setStage('asleep'); draw(0, 0, 0, x, 1, 1); });
    };
    /** Un geste sur `ms` : `step(t)` reçoit t de 0 à 1. */
    const play = (ms: number, step: (t: number) => void) => new Promise<void>(resolve => {
        let start = 0;
        const tick = (time: number) => {
            start ||= time;
            const t = Math.min((time - start) / ms, 1);
            step(t);
            if (t < 1) frame.current = requestAnimationFrame(tick);
            else resolve();
        };
        frame.current = requestAnimationFrame(tick);
    });

    const wake = async () => {
        if (busy.current) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        timers.current.forEach(clearTimeout);
        timers.current = [];
        if (stageRef.current === 'hidden') {
            if (reduced) { settle(base[0]); return; }
            busy.current = true;
            setStage('out');
            // Il sort de l'ombre à pas lents jusqu'au seuil…
            const threshold = base[0] + 12;
            await walk(home[0], threshold, 1);
            // …se ramasse, prêt à bondir…
            await play(380, t => draw(5, 5, 0, threshold, 1, 1, 5 * Math.sin(Math.PI * Math.min(1, t * 1.4) / 2)));
            // …et bondit en grondant : Pip, quelque part sur la page, prend peur.
            window.dispatchEvent(new CustomEvent('ink:tiger-roar'));
            const landing = base[0] - 34;
            await play(460, t => draw(LEAP, LEAP, 0, threshold + (landing - threshold) * t, 1, 1, -34 * Math.sin(Math.PI * t)));
            // Il retombe dressé, gronde encore, puis se couche devant sa tanière.
            draw(2, 2, 0, landing, 1, 1);
            later(1000, () => { busy.current = false; settle(landing); });
            return;
        }
        if (reduced) { setStage('hidden'); draw(1, 1, 0, home[0], 1, 0); return; }
        busy.current = true;
        setStage('in');
        await walk(restX.current, home[0] + 6, -1);
        busy.current = false;
        setStage('hidden');
    };

    // Quand on remonte et que la tanière sort de l'écran, le tigre rentre : à la prochaine visite,
    // il n'y a de nouveau que ses yeux jaunes qui brillent au fond de l'entrée.
    const den = useRef<SVGGElement>(null);
    useEffect(() => {
        let pending = 0;
        const check = () => {
            pending = 0;
            const box = den.current?.getBoundingClientRect();
            if (!box || stageRef.current === 'hidden' || box.top < window.innerHeight + 40) return;
            timers.current.forEach(clearTimeout);
            timers.current = [];
            cancelAnimationFrame(frame.current);
            busy.current = false;
            setStage('hidden');
            draw(1, 1, 0, home[0], 1, 0);
        };
        const onScroll = () => { if (!pending) pending = requestAnimationFrame(check); };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => { cancelAnimationFrame(pending); window.removeEventListener('scroll', onScroll); };
    });

    // Le clic arrive du bouton posé sur la tanière, au-dessus des sections (BambooTrail).
    const wakeRef = useRef(wake);
    wakeRef.current = wake;
    useEffect(() => { if (pokes > 0) void wakeRef.current(); }, [pokes]);

    return (
        <g ref={den} className="ink-tiger-den">
            <defs>
                <mask id="ink-tiger-ink" maskUnits="userSpaceOnUse" x="0" y="0" width={FRAME[0] * POSES} height={FRAME[1]} style={{ maskType: 'alpha' }}>
                    <image href={STRIP} width={FRAME[0] * POSES} height={FRAME[1]} />
                </mask>
                <mask id="ink-tiger-fill" maskUnits="userSpaceOnUse" x="0" y="0" width={FRAME[0] * POSES} height={FRAME[1]} style={{ maskType: 'alpha' }}>
                    <image href={FILL} width={FRAME[0] * POSES} height={FRAME[1]} />
                </mask>
                <filter id="ink-tiger-glow" x="-200%" y="-200%" width="500%" height="500%">
                    <feGaussianBlur stdDeviation="2.2" result="halo" />
                    <feMerge><feMergeNode in="halo" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
            </defs>
            {/* Deux yeux au fond de l'entrée, tant que le tigre est dedans. */}
            <g className="ink-tiger-eyes" data-hidden={stage !== 'hidden' || undefined} filter="url(#ink-tiger-glow)">
                <ellipse cx={base[0] - 9} cy={base[1] - 30} rx="3.4" ry="2" />
                <ellipse cx={base[0] + 9} cy={base[1] - 31} rx="3.4" ry="2" />
            </g>
            <g ref={group} className="ink-tiger" style={{ opacity: 0 }}>
                {[poseA, poseB].map((ref, index) => (
                    <svg key={index} ref={ref} width={WIDTH} height={HEIGHT} viewBox={`0 0 ${FRAME[0]} ${FRAME[1]}`} overflow="hidden">
                        <rect width={FRAME[0] * POSES} height={FRAME[1]} mask="url(#ink-tiger-fill)" className="ink-tiger-fill" />
                        <rect width={FRAME[0] * POSES} height={FRAME[1]} mask="url(#ink-tiger-ink)" fill="currentColor" />
                    </svg>
                ))}
            </g>
        </g>
    );
}

/** Zone cliquable de la tanière (unités du bambou), pour le bouton posé au-dessus des sections. */
export const tigerHitArea = (base: [number, number]) => ({ x: base[0] - WIDTH * 0.5, y: base[1] - 130, width: WIDTH, height: 140 });
