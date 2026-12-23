'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import BatmanSprite from './BatmanSprite';
import BatmanSpeechBubble from './BatmanSpeechBubble';
import {
    activityWeights, againLines, dumbledoreLine, dumbledoreShout, fireflyLine, foodLines, leafLine, moodAt,
    pick, pickWeighted, tellPip, themeLines, visitLines, type Activity, type Lang, type Line,
} from './batman-lines';
import { batmanFrameDelay, batmanFrames, batmanSprite, type BatmanPose } from './batman-sprites';
import { phoneSprites, saveData } from '@/lib/sprite-root';
import './batman-visitor.css';

type Pose = BatmanPose;
type Phase = 'away' | 'entering' | 'visiting' | 'leaving';
type Visit = { phase: Phase; pose: Pose; line: Line | null; loud: boolean; lazy: boolean; walk: number };

// La taille des sprites reste fixe après hydratation, comme dans sprite-root.
const subscribeOnce = () => () => {};
const frames = batmanFrames;
const frameDelay = batmanFrameDelay;
const sprite = batmanSprite;
// Seule la marche est prévisible avant une visite. Ses autres gestes se préparent pendant le trajet.
function preparePoses(...poses: Pose[]) {
    if (saveData() || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const small = phoneSprites();
    for (const pose of poses) {
        for (const index of new Set(frames[pose])) {
            const image = new Image();
            image.fetchPriority = 'low';
            image.src = sprite(pose, index, small);
        }
    }
}

const away: Visit = { phase: 'away', pose: 'idle', line: null, loud: false, lazy: false, walk: 1.9 };
const laughDuration = 2600;
const leafPath = 'M2 12C6 5 14 2 22 3C17 8 9 12 2 12Z';

/** Le fou rire : larmes et « HA HA HA » autour du sprite (le sprite lui-même se tord en CSS). */
function LaughBurst() {
    const has = [{ left: '-52%', top: '4%', tilt: '-14deg', delay: '0s' }, { left: '96%', top: '-6%', tilt: '10deg', delay: '.35s' },
        { left: '-46%', top: '46%', tilt: '-6deg', delay: '.8s' }, { left: '100%', top: '38%', tilt: '16deg', delay: '1.15s' },
        { left: '-34%', top: '-22%', tilt: '-4deg', delay: '1.5s' }];
    return (
        <>
            <span className="batman-tear batman-tear-left" />
            <span className="batman-tear batman-tear-right" />
            {has.map((ha, index) => (
                <span key={index} className="batman-ha" style={{ left: ha.left, top: ha.top, animationDelay: ha.delay, '--tilt': ha.tilt } as CSSProperties}>
                    {index % 2 ? 'HA HA' : 'HA HA HA'}
                </span>
            ))}
        </>
    );
}

/**
 * Batman, le chat d'un ami : il passe à côté du titre quand Pip est chez lui.
 * Râleur le matin, à table le soir, paresseux, et il réagit à ce qui se passe dans le décor.
 */
export default function BatmanVisit({ theme, lang }: { theme: 'light' | 'dark'; lang: Lang }) {
    const ref = useRef<HTMLSpanElement>(null);
    const [visit, setVisit] = useState<Visit>(away);
    const [frame, setFrame] = useState({ pose: 'idle' as Pose, index: 0 });
    const [hop, setHop] = useState(0);
    const [laugh, setLaugh] = useState(0);
    const [firefly, setFirefly] = useState(0);
    const [leaf, setLeaf] = useState(0);
    const [corner, setCorner] = useState<{ id: number; x: number; y: number; size: number; left: boolean } | null>(null);
    const [cornerFrame, setCornerFrame] = useState(0);
    const visitRef = useRef(visit);
    useEffect(() => {
        if (!corner) return;
        const interval = setInterval(() => setCornerFrame(index => 1 - index), frameDelay.laugh);
        return () => clearInterval(interval);
    }, [corner]);
    useEffect(() => { visitRef.current = visit; }, [visit]);

    // Sur téléphone, sprites demi-taille ; choisis après l'hydratation (le serveur rend la grande taille).
    const phone = useSyncExternalStore(subscribeOnce, phoneSprites, () => false);
    useEffect(() => { preparePoses('walk'); }, []);

    // Image suivante de la pose en cours.
    useEffect(() => {
        const sequence = frames[visit.pose];
        if (visit.phase === 'away' || sequence.length === 1) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        let interval: ReturnType<typeof setInterval> | undefined;
        const sync = () => {
            clearInterval(interval);
            if (reduced.matches || document.hidden) return;
            interval = setInterval(() => setFrame(previous => ({
                pose: visit.pose,
                index: previous.pose === visit.pose ? (previous.index + 1) % sequence.length : 1 % sequence.length,
            })), frameDelay[visit.pose]);
        };
        sync();
        reduced.addEventListener('change', sync);
        document.addEventListener('visibilitychange', sync);
        return () => {
            clearInterval(interval);
            reduced.removeEventListener('change', sync);
            document.removeEventListener('visibilitychange', sync);
        };
    }, [visit.phase, visit.pose]);

    useEffect(() => {
        const section = ref.current?.closest('section');
        if (!section) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        let inView = false;
        let visiting = false;
        let run = 0;
        let lastEnd = -Infinity;
        let manualInviteUntil = 0;
        let pipHomeSince = 0;
        let leafDone = false;
        const timers = new Set<ReturnType<typeof setTimeout>>();
        const wait = (ms: number, id: number) => new Promise<boolean>(resolve => {
            const timer = setTimeout(() => { timers.delete(timer); resolve(id === run); }, ms);
            timers.add(timer);
        });
        const update = (patch: Partial<Visit>) => setVisit(current => ({ ...current, ...patch }));
        const say = (line: Line | null, loud = false) => {
            update({ line, loud });
            if (line?.tone) tellPip(line.tone);
        };
        const pipIsHome = () => {
            const home = section.querySelector('[data-pip-home]')?.getBoundingClientRect();
            const pip = document.querySelector('[data-pip-pose]')?.getBoundingClientRect();
            if (!home || !pip) return false;
            return Math.abs(pip.left - home.left) < home.width && Math.abs(pip.top - home.top) < home.height;
        };
        const hide = () => {
            run++;
            timers.forEach(clearTimeout);
            timers.clear();
            if (visiting) lastEnd = Date.now();
            visiting = false;
            setVisit(away);
        };
        const leave = async (id: number, walk: number) => {
            say(null);
            update({ phase: 'leaving', pose: 'walk' });
            tellPip('leave');
            if (!await wait(walk * 1000, id)) return;
            visiting = false;
            lastEnd = Date.now();
            setVisit(away);
        };
        const laughFit = async (id: number, shout: boolean) => {
            preparePoses('laugh');
            say(shout ? dumbledoreShout : dumbledoreLine, shout);
            tellPip('dumbledore');
            if (!await wait(shout ? 500 : 1300, id)) return false;
            update({ pose: 'laugh' });
            setLaugh(count => count + 1);
            if (!await wait(laughDuration, id)) return false;
            return true;
        };

        type Kind = 'visit' | 'again' | 'dumbledore';
        const start = (kind: Kind) => {
            if (!inView || document.hidden || visiting) return false;
            if (kind !== 'dumbledore' && !pipIsHome()) return false;
            manualInviteUntil = 0;
            visiting = true;
            leafDone = false;
            const id = ++run;
            const mood = moodAt(new Date());
            const walk = kind === 'dumbledore' ? 1.2 : mood === 'morning' ? 2.6 : 1.9;
            const lazy = kind === 'visit' && Math.random() < (mood === 'morning' ? .3 : .15);
            const activity: Activity = lazy ? 'box' : pickWeighted(activityWeights[mood]);
            if (kind === 'dumbledore') preparePoses('idle', 'wink');
            else if (kind === 'again') preparePoses('sulk');
            else if (lazy) preparePoses('nap', 'stretch');
            else preparePoses(mood === 'morning' ? 'yawn' : 'wink', activity);
            setVisit({ phase: 'entering', pose: 'walk', line: null, loud: false, lazy, walk });
            tellPip('arrive');
            void (async () => {
                if (!await wait(walk * 1000, id)) return;
                if (kind === 'dumbledore') {
                    update({ phase: 'visiting', pose: 'idle' });
                    if (!await laughFit(id, true)) return;
                    // Clin d'œil complice avant de repartir.
                    update({ pose: 'wink' });
                    if (!await wait(900, id)) return;
                    return leave(id, walk);
                }
                if (kind === 'again') {
                    // Rappelé trop vite : il boude, bras croisés.
                    update({ phase: 'visiting', pose: 'sulk' });
                    say(pick(againLines));
                    if (!await wait(3000, id)) return;
                    return leave(id, walk);
                }
                // Pip le suit du regard pendant la marche. Batman lui répond avant sa tirade.
                if (!lazy && !reduced.matches && mood !== 'morning') {
                    update({ phase: 'visiting', pose: 'wink' });
                    if (!await wait(820, id)) return;
                }
                // Le matin, il arrive en bâillant.
                if (mood === 'morning' && !lazy && !reduced.matches) {
                    update({ phase: 'visiting', pose: 'yawn' });
                    if (!await wait(1500, id)) return;
                }
                update({ phase: 'visiting', pose: lazy ? 'nap' : activity });
                // Paresse : il s'arrête à mi-chemin, fait la sieste dans son carton et repart sans un mot.
                if (lazy) {
                    if (!await wait(5200, id)) return;
                    update({ pose: 'stretch' });
                    if (!await wait(1000, id)) return;
                    return leave(id, walk);
                }
                const food = activity === 'beer' || activity === 'cheese';
                const pairs = food ? foodLines[activity] : visitLines[mood][activity] ?? visitLines.day[activity] ?? visitLines.day.laptop!;
                const [first, second] = pick(pairs);
                say(first);
                if (!await wait(3100, id)) return;
                // La nuit, une luciole passe : il la fixe, tente un bond sans conviction, abandonne.
                if (document.documentElement.classList.contains('dark') && !reduced.matches && Math.random() < .4) {
                    say(null);
                    setFirefly(count => count + 1);
                    if (!await wait(1700, id)) return;
                    setHop(count => count + 1);
                    if (!await wait(900, id)) return;
                    say(fireflyLine);
                    if (!await wait(2800, id)) return;
                }
                // Une fois sur quinze, sa lubie le reprend.
                if (Math.random() < 1 / 15 && !reduced.matches) {
                    if (!await laughFit(id, false)) return;
                    update({ pose: activity });
                    if (!await wait(600, id)) return;
                    return leave(id, walk);
                }
                say(second);
                if (!await wait(3400, id)) return;
                return leave(id, walk);
            })();
            return true;
        };

        const observer = new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            if (!inView) hide();
            else if (Date.now() < manualInviteUntil) start('visit');
        }, { threshold: 0.15 });
        const onVisibility = () => {
            if (document.hidden) hide();
            else if (Date.now() < manualInviteUntil) start('visit');
        };
        const onPipHome = () => {
            pipHomeSince = Date.now();
            if (Date.now() < manualInviteUntil) start('visit');
        };
        // Double-clic sur Pip. Rappelé trop vite, il râle.
        const onInvite = () => {
            if (visiting) return;
            const kind: Kind = Date.now() - lastEnd < 90_000 ? 'again' : 'visit';
            if (!start(kind)) manualInviteUntil = Date.now() + 15_000;
        };
        // Le passage jour/nuit le fait sursauter : il râle et file avant la fin de la goutte d'encre.
        const onDrop = (event: WindowEventMap['ink:drop']) => {
            if (!visiting) return;
            const { duration } = event.detail;
            const id = ++run;
            update({ pose: 'startle' });
            setHop(count => count + 1);
            say(document.documentElement.classList.contains('dark') ? themeLines.toLight : themeLines.toDark);
            void wait(Math.min(900, duration * .7), id).then(ok => { if (ok) hide(); });
        };
        // Une feuille de bambou peut tomber dans son carton.
        const onLeaf = () => {
            const current = visitRef.current;
            if (!visiting || leafDone || (current.pose !== 'box' && current.pose !== 'nap') || current.phase !== 'visiting' || Math.random() > .7) return;
            leafDone = true;
            setLeaf(count => count + 1);
            const id = run;
            void wait(1400, id).then(ok => { if (ok && !visitRef.current.lazy) say(leafLine); });
        };
        // « dumbledore » tapé au clavier : il débarque, le crie et part en fou rire.
        let typed = '';
        const onKey = (event: KeyboardEvent) => {
            if (event.key.length !== 1 || event.metaKey || event.ctrlKey || event.altKey) return;
            typed = (typed + event.key.toLowerCase()).slice(-10);
            if (typed !== 'dumbledore' || reduced.matches) return;
            typed = '';
            if (visiting) {
                const id = ++run;
                void (async () => {
                    update({ pose: 'idle' });
                    if (!await laughFit(id, true)) return;
                    return leave(id, visitRef.current.walk);
                })();
            } else if (!start('dumbledore')) {
                // Hors de l'accueil : il surgit à côté de Pip, où qu'il soit.
                const pip = document.querySelector('[data-pip-pose]')?.getBoundingClientRect();
                if (!pip || pip.width === 0) return;
                const left = pip.left + pip.width / 2 > window.innerWidth / 2;
                const size = pip.width * .95;
                tellPip('dumbledore');
                preparePoses('laugh');
                setCorner({ id: Date.now(), x: left ? pip.left - size * .9 : pip.right - size * .1, y: pip.bottom - size, size, left });
                const timer = setTimeout(() => setCorner(null), laughDuration + 1200);
                timers.add(timer);
            }
        };
        // Visite spontanée : une fois par passage sur le site, quand Pip est chez lui depuis un moment.
        let spontaneous = false;
        try {
            const mood = moodAt(new Date());
            spontaneous = !sessionStorage.getItem('batman-spontaneous') && Math.random() < (mood === 'day' ? .7 : .4);
        } catch { /* stockage indisponible : pas de visite spontanée */ }
        const patience = 25_000 + Math.random() * 20_000;
        const spontaneousTimer = setInterval(() => {
            if (!spontaneous || visiting || !inView || document.hidden) return;
            if (!pipIsHome()) { pipHomeSince = 0; return; }
            pipHomeSince ||= Date.now();
            if (Date.now() - pipHomeSince < patience) return;
            if (start('visit')) {
                spontaneous = false;
                try { sessionStorage.setItem('batman-spontaneous', '1'); } catch { /* rien */ }
            }
        }, 2500);

        observer.observe(section);
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('pip:home', onPipHome);
        window.addEventListener('batman:visit', onInvite);
        window.addEventListener('ink:drop', onDrop);
        window.addEventListener('ink:leaf', onLeaf);
        window.addEventListener('keydown', onKey);
        return () => {
            run++;
            observer.disconnect();
            clearInterval(spontaneousTimer);
            timers.forEach(clearTimeout);
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('pip:home', onPipHome);
            window.removeEventListener('batman:visit', onInvite);
            window.removeEventListener('ink:drop', onDrop);
            window.removeEventListener('ink:leaf', onLeaf);
            window.removeEventListener('keydown', onKey);
        };
    }, []);

    const dark = theme === 'dark';
    const shown = visit.phase === 'entering' || visit.phase === 'visiting';
    const offset = shown ? (visit.lazy ? 2.5 : 0) : 5;
    const currentFrame = frame.pose === visit.pose ? frames[visit.pose][frame.index % frames[visit.pose].length] : 0;
    return (
        <span ref={ref} aria-hidden="true" data-batman-phase={visit.phase}
            style={{ width: 'clamp(3rem, 5.3vw, 4.5rem)' }}
            className={`pointer-events-none absolute top-1/2 -translate-y-1/2 ${dark ? 'right-full mr-1 sm:mr-4' : 'left-full ml-1 sm:ml-4'}`}>
            {visit.line && (
                <BatmanSpeechBubble key={visit.line.fr} text={visit.line[lang]} loud={visit.loud}
                    className="absolute bottom-[96%] left-1/2 z-10 -translate-x-1/2 max-md:bottom-[190%] max-md:left-auto max-md:right-0 max-md:translate-x-0" />
            )}
            <span className={`batman-travel relative block ${shown ? 'opacity-100' : 'opacity-0'}`}
                style={{ transform: `translateX(${dark ? -offset : offset}rem)`, '--batman-walk': `${visit.walk}s` } as CSSProperties}>
                {firefly > 0 && visit.phase === 'visiting' && <span key={firefly} className="batman-firefly left-[44%] top-[30%]" />}
                {leaf > 0 && (visit.pose === 'box' || visit.pose === 'nap') && (
                    <svg key={leaf} viewBox="0 0 24 14" className="batman-leaf" aria-hidden="true"><path d={leafPath} fill="currentColor" /></svg>
                )}
                <span key={hop} className={`relative block ${hop ? 'batman-hop' : ''}`} style={{ '--hop-x': dark ? '8%' : '-8%' } as CSSProperties}>
                    <span className={`block ${dark && visit.pose === 'walk' ? '-scale-x-100' : ''}`}>
                        <BatmanSprite pose={visit.pose} frame={currentFrame} phone={phone} priority
                            className="relative block w-full drop-shadow-sm" />
                    </span>
                    {visit.pose === 'laugh' && <LaughBurst key={laugh} />}
                </span>
            </span>
            {corner && createPortal(
                <span key={corner.id} aria-hidden="true" data-batman-corner className="pointer-events-none fixed z-[32] block"
                    style={{ left: corner.x, top: corner.y, width: corner.size }}>
                    <BatmanSpeechBubble text={dumbledoreShout[lang]} loud className="absolute bottom-[96%] left-1/2 z-10 -translate-x-1/2" />
                    <span className="relative block">
                        <BatmanSprite pose="laugh" frame={cornerFrame} phone={phone} className="relative block w-full drop-shadow-sm" />
                        <LaughBurst />
                    </span>
                </span>, document.body)}
        </span>
    );
}
