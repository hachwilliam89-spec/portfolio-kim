'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { decorStill } from '@/lib/decor-motion';
import BrushRule from '@/components/BrushRule';
import TanukiPassage, { TANUKI_HOME, TANUKI_SUMMIT } from '@/components/TanukiPassage';
import TanukiHud from '@/components/TanukiHud';
import PipToriiCrossing, { PIP_CROSSING_MS, notePipCrossing, pipCrossingStill, tanukiReturnPath, type CrossingPath } from '@/components/TanukiReturn';
import { useTanukiGame, type TanukiGame } from '@/components/useTanukiGame';
import { useBonneteau } from '@/components/useBonneteau';
import { useGrimaces } from '@/components/useGrimaces';
import { PAS_SUMMIT, usePas } from '@/components/usePas';
import SumiScroll from '@/components/SumiScroll';
import { BonneteauHud, DragonPanel, GrimacesHud, PaperCrane, PasHud, SumiMenu } from '@/components/SumiHud';
import CelestialDragon, { useDragon } from '@/components/CelestialDragon';
import { CHALLENGES, FRAGMENTS, recordVictory, useSumi, type Defi } from '@/lib/sumi';
import { setMusicScene, sfx } from '@/lib/sound';
import { useLanguage, fr, en } from '@/lib/i18n';

/**
 * Page 404 : un passage mystique. Un escalier de pierre monte dans la brume jusqu'à un torii vermillon,
 * des montagnes sans fin derrière ; le tanuki farceur, assis sur les marches, est celui qui a égaré la page.
 * C'est Sumi, le gardien des pages perdues (sa légende : lib/i18n, notFound.sumi) : il ne rend la page qu'en
 * échange d'un défi au choix : cache-cache (useTanukiGame), bonneteau des bouilloires (useBonneteau),
 * miroir des grimaces (useGrimaces), « un, deux, trois… tanuki ! » (usePas) ou le Dragon céleste, un jeu d'arcade
 * où l'on prend les commandes du dragon gardien (CelestialDragon).
 * Chaque victoire appose un sceau, dévoile des fragments de sa légende et s'inscrit dans son carnet (lib/sumi).
 */
/** Pour le miroir des grimaces, Sumi s'avance et grandit : ses mimiques doivent se lire. */
const GRIMACE_PLACE = { ...TANUKI_HOME, height: TANUKI_HOME.height * 1.45 };

// Repères en millisecondes : gestes rapides, petite hésitation avant la chute.
const PREVIEWS: Record<Defi | 'record' | 'seal', [number, number][]> = {
    cache: [[0, 12], [180, 13], [415, 28], [790, 13]],
    bonneteau: [[0, 14], [285, 15], [665, 30]],
    grimaces: [[0, 42], [170, 44], [390, 46], [710, 43]],
    pas: [[0, 48], [250, 49], [420, 48], [725, 50]],
    dragon: [[0, 20], [155, 21], [300, 22], [480, 23], [740, 24]],
    record: [[0, 38], [290, 26], [685, 14], [940, 15], [1250, 17], [1960, 30]],
    seal: [[0, 29], [310, 17], [815, 15], [1220, 30], [1840, 0]],
};

function usePreview(name: keyof typeof PREVIEWS | null, inMenu: boolean) {
    const [frame, setFrame] = useState<number>();
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        // On garde la pose pendant la traversée de l’espace entre deux boutons.
        const timers = name ? PREVIEWS[name].map(([at, face]) =>
            window.setTimeout(() => setFrame(face), at + (inMenu ? 90 : 0)))
            : [window.setTimeout(() => setFrame(undefined), inMenu ? 110 : 0)];
        return () => timers.forEach(clearTimeout);
    }, [name, inMenu]);
    return inMenu || name ? frame : undefined;
}

export default function NotFound() {
    const { lang } = useLanguage();
    const t = (lang === 'fr' ? fr : en).notFound;
    const [defi, setDefi] = useState<Defi>('cache');
    const [fresh, setFresh] = useState<number[]>([]);
    const [crane, setCrane] = useState(0);
    const [scrollOpen, setScrollOpen] = useState(false);
    const progress = useSumi();
    const [preview, setPreview] = useState<Defi | null>(null);
    const [award, setAward] = useState<'seal' | 'record' | null>(null);
    const win = useCallback((name: Defi, score: number) => {
        const { fresh: found, firstSeal, record } = recordVictory(name, score, window.location.pathname);
        // Victoire : gong, puis la grue de papier s'envole sur deux notes de shakuhachi.
        sfx('victory');
        setAward(firstSeal ? 'seal' : record ? 'record' : null);
        setFresh(found);
        setCrane(run => run + 1);
    }, []);
    const onCacheWin = useCallback((time: number) => win('cache', time), [win]);
    const onBonneteauWin = useCallback((misses: number) => win('bonneteau', misses), [win]);
    const onGrimacesWin = useCallback((misses: number) => win('grimaces', misses), [win]);
    const onPasWin = useCallback((time: number) => win('pas', time), [win]);
    const onDragonWin = useCallback((time: number) => win('dragon', time), [win]);
    const cache = useTanukiGame(TANUKI_HOME, TANUKI_SUMMIT, onCacheWin);
    const bonneteau = useBonneteau(TANUKI_HOME, onBonneteauWin);
    const grimaces = useGrimaces(GRIMACE_PLACE, onGrimacesWin);
    const pas = usePas(PAS_SUMMIT, onPasWin);
    const dragon = useDragon(onDragonWin);
    useEffect(() => {
        setMusicScene(dragon.open ? 'dragon' : 'sumi');
    }, [dragon.open]);
    useEffect(() => () => setMusicScene('garden'), []);

    const games = { cache, bonneteau, grimaces, pas, dragon };
    const game = games[defi];
    // Pendant le Dragon céleste, Sumi reste au repos sur ses marches (il regarde la partie depuis sa crête).
    const passageGame = defi === 'dragon' ? cache : game as TanukiGame;
    const inMenu = game.phase === 'idle' && !scrollOpen;
    const face = usePreview(inMenu ? preview : game.phase === 'won' ? award : null, inMenu);
    const pick = (name: Defi) => {
        setPreview(null);
        setFresh([]);
        setDefi(name);
        games[name].start();
        if (name !== 'dragon') requestAnimationFrame(() => document.querySelector<HTMLElement>('.sumi-panel h2')?.focus({ preventScroll: true }));
    };
    const toMenu = () => {
        setFresh([]);
        game.reset();
        setDefi('cache');
        setCrane(0);
        requestAnimationFrame(() => document.querySelector<HTMLElement>(`.sumi-defi[data-defi=${defi}]`)?.focus({ preventScroll: true }));
    };
    const score = (name: Defi, value: number) => CHALLENGES[name].score === 'time'
        ? `${(value / 1000).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${t.game.seconds}`
        : t.sumi.errors(value);
    const startedFromPassage = useRef(false);
    const [arriving, setArriving] = useState(false);
    const [returnPath, setReturnPath] = useState<CrossingPath | null>(null);
    const returnTimer = useRef<number | undefined>(undefined);

    useEffect(() => {
        const reset = () => {
            window.clearTimeout(returnTimer.current);
            returnTimer.current = undefined;
            setReturnPath(null);
        };
        window.addEventListener('pageshow', reset);
        return () => {
            window.clearTimeout(returnTimer.current);
            window.removeEventListener('pageshow', reset);
        };
    }, []);

    const returnHome = (event: MouseEvent<HTMLAnchorElement>) => {
        if (game.phase !== 'won' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || pipCrossingStill()) return;
        const path = tanukiReturnPath();
        if (!path) return;
        event.preventDefault();
        if (returnTimer.current !== undefined) return;
        setReturnPath(path);
        returnTimer.current = window.setTimeout(() => {
            notePipCrossing('/');
            window.location.assign('/');
        }, PIP_CROSSING_MS);
    };

    useEffect(() => {
        if (decorStill().matches || new URLSearchParams(location.search).get('jeu') !== '1') return;
        const frame = requestAnimationFrame(() => setArriving(true));
        const end = window.setTimeout(() => setArriving(false), 1420);
        return () => {
            cancelAnimationFrame(frame);
            window.clearTimeout(end);
        };
    }, []);

    // Arrivée par le torii secret (?jeu=1) ou clic sur Sumi au repos : on ne lance aucun défi d'office,
    // on désigne le rouleau « Choisis ton défi » (le visiteur choisit).
    const showMenu = useCallback(() => {
        const first = [...document.querySelectorAll<HTMLElement>('.sumi-defi')].find(node => node.getBoundingClientRect().width > 0);
        if (!first) return;
        first.focus({ preventScroll: true });
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        first.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        first.parentElement?.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 360, easing: 'ease-in-out' });
    }, []);
    useEffect(() => {
        if (startedFromPassage.current || new URLSearchParams(window.location.search).get('jeu') !== '1') return;
        const arrival = window.setTimeout(() => {
            startedFromPassage.current = true;
            showMenu();
        }, 400);
        return () => window.clearTimeout(arrival);
    }, [showMenu]);

    const playing = game.phase !== 'idle';
    const active = playing && game.phase !== 'won' && game.phase !== 'lost';
    // Les objets du décor précèdent les commandes dans le DOM. Au clavier, on évite un tour de page.
    const selecting = defi === 'cache' ? cache.phase === 'hunt' : defi === 'bonneteau' && bonneteau.stage === 'guess';
    useEffect(() => {
        if (!selecting || (document.activeElement !== document.body && !document.activeElement?.matches('.sumi-panel h2'))) return;
        const choices = document.querySelectorAll<SVGElement>('.ink-hide[role="button"]');
        [...choices].find(item => item.getBoundingClientRect().width)?.focus({ preventScroll: true });
    }, [selecting]);
    const backLink = active ? (
        <button type="button" className="sumi-legend-link" onClick={toMenu}>← {t.sumi.menu}</button>
    ) : (
        <Link href="/" onClick={returnHome} className="ink-404-back inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-vermillon transition-colors hover:text-vermillon-dark dark:text-[#e98c70] dark:hover:text-[#f2a58e]">
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                                {game.phase === 'won' ? t.game.returnWithPip : t.back}
                            </Link>
    );
    const endExtra = <>
        <button type="button" onClick={() => setScrollOpen(true)} className="sumi-legend-link" data-fresh={fresh.length > 0 || undefined}>
            {fresh.length > 0 ? t.sumi.newFragments : `${t.sumi.legend} ${progress.fragments.length}/${FRAGMENTS}`}
        </button>
        <button type="button" onClick={toMenu} className="sumi-legend-link">{t.sumi.choose}</button>
    </>;

    function renderPanel() {
        if (game.phase === 'idle') {
            return <SumiMenu words={t} trick={t.trick} progress={progress} onPick={pick}
                onPreview={setPreview} onLegend={() => setScrollOpen(true)} back={backLink} />;
        }
        const controls = { back: backLink, extra: endExtra };
        switch (defi) {
            case 'cache':
                return <TanukiHud game={cache} words={t.game} trick={t.trick} lang={lang} locked={!!returnPath} {...controls} />;
            case 'bonneteau':
                return <BonneteauHud game={bonneteau} words={t} {...controls} />;
            case 'grimaces':
                return <GrimacesHud game={grimaces} words={t} {...controls} />;
            case 'dragon':
                return <DragonPanel game={dragon} words={t} score={score(defi, dragon.time)} {...controls} />;
            case 'pas':
                return <PasHud game={pas} words={t} score={score(defi, pas.time)} {...controls} />;
        }
    }

    return (
        <main data-threshold-arrival={arriving || undefined} data-threshold-victory={game.phase === 'won' || undefined} data-threshold-departing={!!returnPath || undefined} className="relative isolate flex min-h-svh overflow-hidden px-6 pt-24 pb-10 lg:items-center lg:px-[6vw]">
            <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
                <filter id="ink-404-brush" x="-5%" y="-10%" width="110%" height="120%">
                    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="grain" />
                    <feDisplacementMap in="SourceGraphic" in2="grain" scale="3.5" result="edge" />
                    <feTurbulence type="fractalNoise" baseFrequency=".06 .35" numOctaves="2" seed="11" result="streak" />
                    <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.62" result="dry" />
                    <feComposite in="edge" in2="dry" operator="in" />
                </filter>
            </svg>
            <TanukiPassage game={{ ...passageGame, face: face ?? passageGame.face, start: passageGame.phase === 'idle' ? showMenu : passageGame.start }} names={playing ? { ...t.game.names, tanuki: t.game.replay } : t.game.names} kettles={defi === 'bonneteau' ? { game: bonneteau, label: t.bonneteau.kettle } : undefined}
                climb={defi === 'pas' && game.phase !== 'idle' ? { progress: pas.progress, moving: pas.moving } : undefined}
                exit={game.phase === 'won' ? { label: t.game.returnWithPip, onClick: returnHome } : undefined} />
            {returnPath && <PipToriiCrossing path={returnPath} />}
            {arriving && createPortal(<div className="ink-threshold-arrival" aria-hidden="true" />, document.body)}
            {/* self-start : sur téléphone, la colonne ne s’étire pas jusqu’en bas (elle couvrait le tanuki et les objets). */}
            <div className="relative z-10 w-full max-w-md self-start lg:self-center sumi-panel" data-playing={playing || undefined}>
                <div className="ink-404-veil" aria-hidden="true" />
                <p className="ink-404-title font-display text-[5.5rem] leading-none font-bold text-ink md:text-[10rem]" aria-hidden="true">404</p>
                <h1 className="mt-2 font-display md:mt-4 text-2xl font-bold text-ink md:text-3xl">{t.title}</h1>
                <BrushRule className="mt-3" />
                {playing
                    ? <h2 tabIndex={-1} className="mt-3 font-display text-xl font-bold text-ink outline-none">{t.sumi.defis[defi]}</h2>
                    : <p className="mt-4 text-ink/75 md:mt-5 max-sm:hidden">{t.text}</p>}
                {/* À la fin d'une partie : la légende (avec ses nouveaux fragments) et le retour au choix des défis. */}
                {game.phase === 'won' && award && (
                    <div className="sumi-honour" role="status">
                        {award === 'seal' && <span className="sumi-seal" data-won aria-hidden="true">{CHALLENGES[defi].seal}</span>}
                        {award === 'seal' ? t.sumi.newSeal : t.sumi.newRecord}
                    </div>
                )}
                {renderPanel()}
            </div>
            <SumiScroll open={scrollOpen} onClose={() => setScrollOpen(false)} progress={progress} fresh={fresh} words={t.sumi} lang={lang} score={score} />
            <PaperCrane run={crane} />
            <CelestialDragon game={dragon} words={t} onQuit={toMenu} />
        </main>
    );
}
