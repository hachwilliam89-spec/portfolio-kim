'use client';

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';

/**
 * Le tigre de Kim (marche, demi-tour, assoupissement et réveil), dans sa tanière
 * au pied du dernier bosquet (BambooTrail). Au repos, deux yeux jaunes brillent par moments au fond de l'entrée.
 * Au clic sur la tanière, le tigre sort en deux pas vers la gauche, à demi caché par les tiges, se dresse
 * en grondant (Pip prend peur et remonte tout en haut de la page), puis se couche, la tête levée, et finit
 * par s'endormir si on interrompt la montée. Hors champ, il rentre dans sa grotte. Il se tourne vers Pip
 * (le jour assis à gauche du bosquet, la nuit endormi en bas à droite), et le suit du regard tant qu'il est couché. Mouvement réduit : retour direct.
 * Dessiné dans le SVG de la forêt, en unités du bambou : `base` est le pied de l'entrée de la tanière.
 */
const STRIP = '/tiger/tigre-v2.webp';
const FILL = '/tiger/tigre-fond-v2.webp';
const FRAME = [380, 230] as const;
const POSES = 19;
const STANDING_TURN = [7, 8, 9] as const;
const RESTING_TURN = [10, 11, 12] as const;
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

export default function TigerDen({ base, ref }: { base: [number, number]; ref: Ref<() => void> }) {
    const group = useRef<SVGGElement>(null);
    const poseA = useRef<SVGSVGElement>(null);
    const poseB = useRef<SVGSVGElement>(null);
    const [stage, setStageState] = useState<Stage>('hidden');
    const stageRef = useRef<Stage>('hidden');
    const setStage = (next: Stage) => { stageRef.current = next; setStageState(next); };
    const busy = useRef(false);
    const timers = useRef<number[]>([]);
    const frame = useRef(0);
    const den = useRef<SVGGElement>(null);
    const entrance = useRef<SVGRectElement>(null);
    // Au fond de la tanière ; une fois sorti, il se couche sur le seuil, au milieu de l'entrée (base).
    const home: [number, number] = [base[0] + OUT, base[1]];

    useEffect(() => () => {
        timers.current.forEach(clearTimeout);
        cancelAnimationFrame(frame.current);
    }, []);

    /** Pose `a` mêlée à la pose `b` (0 → 1), tigre centré en `x`, tourné vers la gauche ou la droite. */
    const draw = (a: number, b: number, mix: number, x: number, facing: number, opacity: number, dy = 0) => {
        const node = group.current;
        if (!node || !poseA.current || !poseB.current) return;
        node.setAttribute('transform', `translate(${x.toFixed(1)} ${(home[1] - FEET + dy).toFixed(1)}) scale(${facing} 1) translate(${-WIDTH / 2} 0)`);
        node.style.opacity = opacity.toFixed(3);
        poseA.current.setAttribute('viewBox', `${a * FRAME[0]} 0 ${FRAME[0]} ${FRAME[1]}`);
        poseB.current.setAttribute('viewBox', `${b * FRAME[0]} 0 ${FRAME[0]} ${FRAME[1]}`);
        // Un passage bref évite de dédoubler les pattes pendant le pas.
        const fade = Math.max(0, Math.min(1, (mix - .36) / .28));
        poseA.current.style.opacity = (1 - fade).toFixed(3);
        poseB.current.style.opacity = fade.toFixed(3);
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

    /**
     * Côté de Pip vu du tigre (1 : à gauche, -1 : à droite), d'après la position de Pip à l'écran ramenée dans
     * les unités de la forêt. `null` si Pip n'est pas visible (dans le hero, en train de fuir hors champ…).
     */
    const pipSide = (x: number): 1 | -1 | null => {
        const pip = document.querySelector<HTMLElement>('[data-pip-pose]')?.getBoundingClientRect();
        const matrix = den.current?.getScreenCTM();
        if (!pip || !matrix || pip.width === 0 || pip.bottom < 0 || pip.top > window.innerHeight) return null;
        const point = new DOMPoint(pip.left + pip.width / 2, pip.top + pip.height / 2).matrixTransform(matrix.inverse());
        return point.x < x ? 1 : -1;
    };

    /** Où il s'est couché (pour rentrer de là), et de quel côté il regarde. */
    const restX = useRef(base[0]);
    const facingRef = useRef<1 | -1>(1);
    const pose = useRef(1);
    const beat = useRef(0);
    const settle = (x: number, facing: 1 | -1) => {
        beat.current = 0;
        restX.current = x;
        facingRef.current = facing;
        pose.current = 1;
        setStage('rest');
        draw(1, 1, 0, x, facing, 1);
        const fallAsleep = () => {
            if (stageRef.current !== 'rest') return;
            if (busy.current) { later(250, fallAsleep); return; }
            pose.current = 13;
            setStage('asleep');
            draw(13, 13, 0, x, facingRef.current, 1);
        };
        later(9000, fallAsleep);
    };
    /** Tête, épaules, puis pose de face. La seconde moitié reprend les trois-quarts à l'envers. */
    const turn = (x: number, from: 1 | -1, p: number, ms = 520) => {
        const [start, threeQuarters, front] = p === 5 ? STANDING_TURN : RESTING_TURN;
        const sequence = [p, start, threeQuarters, front, threeQuarters, start, p];
        return play(ms, t => {
            const index = Math.min(Math.floor(t * sequence.length), sequence.length - 1);
            const sprite = sequence[index];
            draw(sprite, sprite, 0, x, index > 3 ? -from : from, 1);
        });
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

    // Sans Pip disponible pour mener la remontée, la tanière reste un raccourci.
    const roar = () => {
        if (window.dispatchEvent(new Event('ink:tiger-roar', { cancelable: true }))) {
            window.scrollTo({ top: 0, behavior: 'instant' });
        }
    };
    const wake = async () => {
        if (busy.current) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        timers.current.forEach(clearTimeout);
        timers.current = [];
        if (reduced) {
            setStage('hidden');
            draw(1, 1, 0, home[0], 1, 0);
            window.scrollTo({ top: 0, behavior: 'instant' });
            return;
        }
        if (stageRef.current === 'hidden') {
            busy.current = true;
            setStage('out');
            // Pip est-il à gauche (le jour, assis au pied du bosquet) ou à droite (la nuit, endormi en bas à droite) ?
            const facing = pipSide(base[0]) ?? 1;
            // Il sort de l'ombre à pas lents jusqu'au seuil ; si Pip est à droite, il avance un peu plus loin
            // pour avoir la place de se retourner et de bondir vers lui sans retomber sur le texte du pied de page.
            const threshold = facing === 1 ? base[0] + 12 : base[0] - 40;
            await walk(home[0], threshold, 1);
            if (facing === -1) await turn(threshold, 1, 5);
            // …se ramasse, prêt à bondir…
            await play(380, t => draw(5, 5, 0, threshold, facing, 1, 5 * Math.sin(Math.PI * Math.min(1, t * 1.4) / 2)));
            // …et bondit vers lui en grondant : Pip prend peur. Vers la droite, il ne bondit que d'un saut court,
            // pour ne pas retomber dans sa tanière.
            // Si le visiteur est déjà reparti, ne pas lancer le défilement automatique.
            const box = entrance.current?.getBoundingClientRect();
            if (box && box.bottom > 0 && box.top < window.innerHeight) {
                roar();
            }
            const landing = facing === 1 ? base[0] - 34 : base[0] - 14;
            await play(460, t => draw(LEAP, LEAP, 0, threshold + (landing - threshold) * t, facing, 1, -34 * Math.sin(Math.PI * t)));
            // Il retombe dressé, gronde encore, puis se couche devant sa tanière, toujours tourné vers Pip.
            draw(2, 2, 0, landing, facing, 1);
            later(1000, () => { busy.current = false; settle(landing, facing); });
            return;
        }
        roar();
        busy.current = true;
        const sleepy = stageRef.current === 'asleep';
        const x = restX.current;
        const facing = facingRef.current;
        setStage('in');
        // Une oreille se dresse avant le bâillement. Il pousse ensuite sur ses pattes avant.
        const stretch = sleepy ? [14, 15, 15, 16, 17, 17, 17, 18, 5] : [16, 17, 17, 18, 5];
        await play(stretch.length * 135, t => {
            const sprite = stretch[Math.min(stretch.length - 1, Math.floor(t * stretch.length))];
            draw(sprite, sprite, 0, x, facing, 1);
        });
        if (facing === 1) await turn(x, facing, 5);
        await walk(x, home[0] + 6, -1);
        busy.current = false;
        setStage('hidden');
    };

    // On observe le seuil fixe, jamais la boîte du tigre qui bouge.
    // Dès qu'il quitte l'écran, la prochaine visite commence dans la grotte.
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const node = entrance.current;
        if (!node) return;
        const observer = new IntersectionObserver(([entry]) => {
            setInView(entry.isIntersecting);
            if (entry.isIntersecting || stageRef.current === 'hidden') return;
            timers.current.forEach(clearTimeout);
            cancelAnimationFrame(frame.current);
            busy.current = false;
            if (group.current) group.current.style.opacity = '0';
            setStage('hidden');
        });
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    // Couché ou endormi, il garde la tête tournée vers Pip : si Pip change de côté (passage jour/nuit,
    // Pip qui revient s'asseoir), il se retourne. Sans mouvement réduit, en douceur ; sinon d'un coup.
    useEffect(() => {
        if (!inView || (stage !== 'rest' && stage !== 'asleep')) return;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const id = window.setInterval(() => {
            if (busy.current || (stageRef.current !== 'rest' && stageRef.current !== 'asleep')) return;
            const reduced = motion.matches;
            const side = pipSide(restX.current);
            if (!side || side === facingRef.current) {
                if (reduced || document.hidden) return;
                const tick = ++beat.current;
                const sprite = stage === 'asleep' ? (tick % 8 === 3 ? 14 : 13) : (tick % 5 === 3 ? 16 : 1);
                if (pose.current !== sprite) {
                    pose.current = sprite;
                    draw(sprite, sprite, 0, restX.current, facingRef.current, 1);
                }
                return;
            }
            const from = facingRef.current;
            facingRef.current = side;
            if (reduced) { draw(pose.current, pose.current, 0, restX.current, side, 1); return; }
            busy.current = true;
            void turn(restX.current, from, pose.current, 520).then(() => {
                busy.current = false;
                draw(pose.current, pose.current, 0, restX.current, facingRef.current, 1);
            });
        }, 700);
        return () => clearInterval(id);
    });

    // Le clic arrive du bouton posé sur la tanière, au-dessus des sections (BambooTrail).
    useImperativeHandle(ref, () => wake);

    const initialViewBox = `0 0 ${FRAME[0]} ${FRAME[1]}`;
    const inkLayers = (
        <>
            <rect width={FRAME[0] * POSES} height={FRAME[1]} mask="url(#ink-tiger-fill)" className="ink-tiger-fill" />
            <rect width={FRAME[0] * POSES} height={FRAME[1]} mask="url(#ink-tiger-ink)" fill="currentColor" />
        </>
    );

    return (
        <g ref={den} className="ink-tiger-den">
            <defs>
                <mask id="ink-tiger-ink" maskUnits="userSpaceOnUse" x="0" y="0" width={FRAME[0] * POSES} height={FRAME[1]} style={{ maskType: 'alpha' }}>
                    <image href={STRIP} width={FRAME[0] * POSES} height={FRAME[1]} />
                </mask>
                <mask id="ink-tiger-fill" maskUnits="userSpaceOnUse" x="0" y="0" width={FRAME[0] * POSES} height={FRAME[1]} style={{ maskType: 'alpha' }}>
                    <image href={FILL} width={FRAME[0] * POSES} height={FRAME[1]} />
                </mask>
                <radialGradient id="ink-tiger-glow">
                    <stop stopColor="#ffb332" stopOpacity=".62" />
                    <stop offset="1" stopColor="#e57815" stopOpacity="0" />
                </radialGradient>
            </defs>
            <rect ref={entrance} {...tigerHitArea(base)} fill="none" />
            {/* Yeux en amande : la lumière reste dans le creux de la roche. */}
            <g transform={`translate(${base[0]} ${base[1] - 33}) rotate(-4)`}>
                <g className="ink-tiger-eyes" data-hidden={stage !== 'hidden' || undefined}>
                    {[-1, 1].map(side => (
                        <g key={side} transform={`scale(${side} 1)`}>
                            <ellipse cx="10" rx="14" ry="9" fill="url(#ink-tiger-glow)" />
                            <path d="M4 1Q8 -2 16 -2Q12 4 4 1" fill="#ffce59" />
                            <path d="M9 -1Q10 4 11 -1.5Z" fill="#2a180c" />
                            <circle cx="11.7" cy="-.6" r=".78" fill="#fff9cd" />
                        </g>
                    ))}
                </g>
            </g>
            <g ref={group} className="ink-tiger" data-stage={inView ? stage : undefined} style={{ opacity: 0 }}>
                <svg ref={poseA} width={WIDTH} height={HEIGHT} viewBox={initialViewBox} overflow="hidden">{inkLayers}</svg>
                <svg ref={poseB} width={WIDTH} height={HEIGHT} viewBox={initialViewBox} overflow="hidden">{inkLayers}</svg>
            </g>
        </g>
    );
}

/** Zone cliquable de la tanière (unités du bambou), pour le bouton posé au-dessus des sections. */
export const tigerHitArea = (base: [number, number]) => ({ x: base[0] - WIDTH * 0.5, y: base[1] - 130, width: WIDTH, height: 140 });
