'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { decorStill } from '@/lib/decor-motion';
import TanukiPassage, { TANUKI_HOME, TANUKI_SUMMIT } from './TanukiPassage';
import TanukiHud from './games/TanukiHud';
import PipToriiCrossing, { PIP_CROSSING_MS, notePipCrossing, pipCrossingStill, tanukiReturnPath, type CrossingPath } from '@/features/torii/TanukiReturn';
import { useTanukiGame, type TanukiGame } from './games/useTanukiGame';
import { useBonneteau } from './games/useBonneteau';
import { useGrimaces } from './games/useGrimaces';
import { PAS_SUMMIT, usePas } from './games/usePas';
import SumiScroll from './SumiScroll';
import { BonneteauHud, DragonPanel, GrimacesHud, PaperCrane, PasHud, SumiMenu } from './SumiHud';
import CelestialDragon from '@/features/dragon/game/CelestialDragon';
import { useDragon } from '@/features/dragon/game/useDragon';
import { CHALLENGES, FRAGMENTS, type Defi } from './progress';
import { recordVictory, useSumi } from './storage';
import { setMusicScene, sfx } from '@/lib/sound';
import { fr } from '@/lib/i18n/fr';
import { en } from '@/lib/i18n/en';
import { useLanguage } from '@/lib/i18n';

/**
 * Page 404 : un passage mystique. Un escalier de pierre monte dans la brume jusqu'à un paifang vermillon,
 * des montagnes sans fin derrière ; le tanuki farceur, assis sur les marches, est celui qui a égaré la page.
 * C'est Sumi, le gardien des pages perdues (sa légende : lib/i18n, notFound.sumi) : il ne rend la page qu'en
 * échange d'un défi au choix : cache-cache (useTanukiGame), bonneteau des bouilloires (useBonneteau),
 * miroir des grimaces (useGrimaces), « un, deux, trois… tanuki ! » (usePas) ou le Dragon céleste, un jeu d'arcade
 * où l'on prend les commandes du dragon gardien (CelestialDragon).
 * Chaque victoire appose un sceau, dévoile des fragments de sa légende et s'inscrit dans son carnet (features/sumi/storage.ts).
 */
/** Pour le miroir des grimaces, Sumi s'avance et grandit : ses mimiques doivent se lire. */
const GRIMACE_PLACE = { ...TANUKI_HOME, height: TANUKI_HOME.height * 1.45 };

const focusPanel = () => requestAnimationFrame(() => document.querySelector<HTMLElement>('.sumi-panel h2')?.focus({ preventScroll: true }));

export default function NotFound() {
    const { lang, home } = useLanguage();
    const t = (lang === 'fr' ? fr : en).notFound;
    const [defi, setDefi] = useState<Defi>('cache');
    const [fresh, setFresh] = useState<number[]>([]);
    const [crane, setCrane] = useState(0);
    const [scrollOpen, setScrollOpen] = useState(false);
    const progress = useSumi();
    const [preview, setPreview] = useState<Defi | null>(null);
    const [award, setAward] = useState<'seal' | 'record' | null>(null);
    /** Inscrit la victoire. `again` : une autre partie de la même visite, dont on garde déjà le sceau et les fragments. */
    const save = useCallback((name: Defi, score: number, again = false) => {
        const { fresh: found, firstSeal, record } = recordVictory(name, score, window.location.pathname);
        const honour = firstSeal ? 'seal' : record ? 'record' : null;
        setAward(before => again ? before ?? honour : honour);
        setFresh(before => again ? [...before, ...found] : found);
        return { firstSeal, record };
    }, []);
    const celebrate = useCallback(() => {
        // Victoire : gong, puis la grue de papier s'envole sur deux notes de shakuhachi.
        sfx('victory');
        setCrane(run => run + 1);
    }, []);
    const win = useCallback((name: Defi, score: number) => {
        save(name, score);
        celebrate();
    }, [save, celebrate]);
    const onCacheWin = useCallback((time: number) => win('cache', time), [win]);
    const onBonneteauWin = useCallback((misses: number) => win('bonneteau', misses), [win]);
    const onGrimacesWin = useCallback((misses: number) => win('grimaces', misses), [win]);
    const onPasWin = useCallback((time: number) => win('pas', time), [win]);
    const onDragonSave = useCallback((time: number, again: boolean) => save('dragon', time, again), [save]);
    const cache = useTanukiGame(TANUKI_HOME, TANUKI_SUMMIT, onCacheWin);
    const bonneteau = useBonneteau(TANUKI_HOME, onBonneteauWin);
    const grimaces = useGrimaces(GRIMACE_PLACE, onGrimacesWin);
    const pas = usePas(PAS_SUMMIT, onPasWin);
    const onDragonReturn = useCallback(() => {
        celebrate();
        focusPanel();
    }, [celebrate]);
    const dragon = useDragon(onDragonSave, onDragonReturn);
    useEffect(() => {
        setMusicScene(dragon.open ? 'dragon' : 'sumi');
    }, [dragon.open]);
    useEffect(() => () => setMusicScene('garden'), []);

    const games = { cache, bonneteau, grimaces, pas, dragon };
    const game = games[defi];
    // Pendant le Dragon céleste, Sumi reste au repos sur ses marches (il regarde la partie depuis sa crête).
    const passageGame = defi === 'dragon' ? cache : game as TanukiGame;
    const inMenu = game.phase === 'idle' && !scrollOpen;
    const expression = inMenu ? preview : game.phase === 'won' ? award : null;
    const pick = (name: Defi) => {
        setPreview(null);
        setFresh([]);
        setDefi(name);
        games[name].start();
        if (name !== 'dragon') focusPanel();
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
            notePipCrossing(home);
            window.location.assign(home);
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

    // Le paifang et Sumi indiquent le premier défi sans le lancer ni reprendre le focus au visiteur.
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
            if (document.activeElement === document.body) showMenu();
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
        <Link href={home} onClick={returnHome} className="ink-404-back inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-vermillon transition-colors hover:text-vermillon-dark dark:text-[#e98c70] dark:hover:text-[#f2a58e]">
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
            return <SumiMenu words={t} progress={progress} onPick={pick}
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
        <section data-threshold-arrival={arriving || undefined} data-threshold-victory={game.phase === 'won' || undefined} data-threshold-departing={!!returnPath || undefined} className="sumi-page relative isolate flex min-h-svh overflow-hidden px-6 pt-24 pb-10 lg:items-center lg:px-[6vw]">
            <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
                <filter id="ink-404-brush" x="-5%" y="-10%" width="110%" height="120%">
                    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="grain" />
                    <feDisplacementMap in="SourceGraphic" in2="grain" scale="3.5" result="edge" />
                    <feTurbulence type="fractalNoise" baseFrequency=".075 .52" numOctaves="2" seed="11" result="streak" />
                    <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.45 1.66" result="dry" />
                    <feComposite in="edge" in2="dry" operator="in" />
                </filter>
            </svg>
            <TanukiPassage preview={{ name: expression, inMenu }} game={{ ...passageGame, start: passageGame.phase === 'idle' ? showMenu : passageGame.start }} names={playing ? { ...t.game.names, tanuki: t.game.replay } : t.game.names} kettles={defi === 'bonneteau' ? { game: bonneteau, label: t.bonneteau.kettle } : undefined}
                climb={defi === 'pas' && game.phase !== 'idle' ? { progress: pas.progress, moving: pas.moving } : undefined}
                exit={game.phase === 'won' ? { label: t.game.returnWithPip, onClick: returnHome, home } : undefined} />
            {returnPath && <PipToriiCrossing path={returnPath} />}
            {arriving && createPortal(<div className="ink-threshold-arrival" aria-hidden="true" />, document.body)}
            {/* self-start : sur téléphone, la colonne ne s’étire pas jusqu’en bas (elle couvrait le tanuki et les objets). */}
            <div className="relative z-10 w-full max-w-md self-start lg:self-center sumi-panel" data-playing={playing || undefined}>
                <div className="ink-404-veil" aria-hidden="true" />
                <svg className="ink-404-title" viewBox="0 0 300 110" aria-hidden="true">
                    <defs>
                        <path id="sumi-four" d="M66 4 83 11 76 60 95 59 91 62 96 65 93 71 75 71 74 97 70 95 70 104 68 100 59 106 54 100 50 102 53 73 10 77 3 65 58 8 22 58ZM55 61 61 23 24 65ZM45 20 5 61 29 32ZM48 94 51 77 49 99ZM84 21 79 56 80 38Z" fillRule="evenodd"/>
                    </defs>
                    <g fill="currentColor">
                        <use href="#sumi-four" />
                        <use href="#sumi-four" transform="translate(207 1) rotate(-3 50 55)" />
                    </g>
                    <g fill="#cc3e20">
                        <path d="M164 14C117 4 107 93 145 93 182 93 188 23 150 17 200 18 201 95 151 102 85 115 83 8 143 5 172 2 194 19 196 48 191 23 174 14 164 14Z"/>
                        <path d="M178 26Q210 77 154 104C189 102 211 54 178 26M114 94Q89 66 109 26Q84 65 114 94M122 62Q122 23 150 17Q119 18 122 62"/>
                        <circle cx="192" cy="85" r="2.8"/><circle cx="199" cy="79" r="1.6"/>
                    </g>
                    <path fill="currentColor" d="M124 47 146 55 162 33 155 59 177 47 154 69 143 68ZM124 44 131 39 140 52 130 43ZM145 70 152 71 147 78Z"/>
                    <path fill="#d9a14a" d="M124 47 155 59 145 62ZM145 62 162 33 147 56Z"/>
                </svg>
                <h1 className="font-display font-bold text-ink"><span className="sr-only">404 · </span>{t.title}</h1>
                {playing
                    ? <h2 tabIndex={-1} className="mt-3 font-display text-xl font-bold text-ink outline-none">{t.sumi.defis[defi]}</h2>
                    : <p className="sumi-invite">{t.text}</p>}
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
            <CelestialDragon game={dragon} words={t} progress={progress} onQuit={toMenu} />
        </section>
    );
}
