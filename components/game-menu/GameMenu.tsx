import { useEffect, useRef, useState, type FocusEvent, type PointerEvent, type ReactNode } from 'react';
import { sfx } from '@/lib/sound';
import { useMenuInput } from './useMenuInput';
import { Frontispiece, MenuMark, type World } from './MenuArt';
import './game-menu.css';

/** Un choix qui agit tout de suite. `on` en fait un interrupteur, `href` un lien. */
export type Action = { label: string; icon?: 'home' | 'again'; note?: string; disabled?: boolean; on?: boolean; run?: () => void; href?: string };
/** Un choix qui ouvre son propre écran. */
export type Page = { name: string; label: string; note?: string; content: ReactNode };
export type MenuWords = { name: string; back: string; legend: readonly (readonly [string, string])[] };

type Props = {
    world: World;
    captions?: Record<string, string>;
    words: MenuWords;
    /** Titre, histoire et score : ce que l'accueil montre avant les choix. */
    children: ReactNode;
    /** Le premier choix, sélectionné d'office. */
    main: Action;
    pages: Page[];
    /** Les choix discrets du bas : recommencer, revenir en arrière. */
    more?: Action[];
    /** Échap et le bouton rond de la manette, depuis l'accueil du menu. */
    leave?: () => void;
    /** En pause, Start reprend la partie, même depuis un écran ouvert. */
    paused?: boolean;
};

/** Menu commun aux jeux : un accueil court, puis un écran par sujet. */
export function GameMenu({ world, captions, words, children, main, pages, more = [], leave, paused = false }: Props) {
    const [choice, setChoice] = useState('main');
    const [screen, setScreen] = useState<string | null>(null);
    const panel = useRef<HTMLElement>(null);
    const first = useRef<HTMLButtonElement>(null);
    const opened = useRef<string | null>(null);

    const show = (next: string | null) => {
        sfx('wood');
        if (next) opened.current = next;
        setScreen(next);
    };
    useMenuInput(panel, {
        wrap: screen === null,
        back: () => { if (screen) show(null); else leave?.(); },
        start: () => {
            if (paused) main.run?.();
            else if (screen) show(null);
            else first.current?.click();
        },
    });

    // Un écran s'ouvre sur son choix en cours ; au retour, la sélection reprend où elle était.
    useEffect(() => {
        const el = panel.current;
        if (!el) return;
        el.scrollTop = 0;
        const target = screen
            ? el.querySelector<HTMLElement>('[data-start]:not(:disabled), .game-menu-screen :is(button:not(:disabled), input:checked, summary)') ?? el.querySelector<HTMLElement>('button')
            : el.querySelector<HTMLElement>(`[data-screen-of="${opened.current}"]`);
        target?.focus({ preventScroll: screen !== null && !target.matches('[data-start]') });
    }, [screen]);
    // Entrée suffit pour jouer. On ne reprend pas la main à qui consulte déjà un écran pendant le chargement.
    useEffect(() => {
        if (!main.disabled && !panel.current?.contains(document.activeElement)) first.current?.focus({ preventScroll: true });
    }, [main.disabled]);

    /** La souris déplace la même sélection que les flèches : un seul choix allumé à la fois. */
    const hover = (event: PointerEvent<HTMLElement>) => {
        // Un menu qui s'ouvre sous une souris immobile ne change pas la sélection.
        const moved = event.movementX !== 0 || event.movementY !== 0;
        if (event.pointerType === 'mouse' && moved && document.activeElement !== event.currentTarget) {
            event.currentTarget.focus({ preventScroll: true });
            sfx('leaves');
        }
    };
    const reveal = (event: FocusEvent<HTMLElement>) => event.target.scrollIntoView({ block: 'nearest' });
    const select = (event: FocusEvent<HTMLElement>) => {
        reveal(event);
        if (captions) setChoice(event.target.dataset.screenOf ?? event.target.dataset.action ?? 'main');
    };
    const page = pages.find(({ name }) => name === screen);

    return <section className="game-menu" data-world={world} ref={panel} data-screen={page?.name ?? 'home'} aria-label={page?.label ?? words.name}>
        {page ? <>
            <header className="game-menu-bar">
                <button type="button" onClick={() => show(null)}><span aria-hidden="true">‹ </span>{words.back}</button>
                <h1><MenuMark name={page.name} />{page.label}</h1>
            </header>
            <div className="game-menu-screen" data-of={page.name} onFocus={reveal}>{page.content}</div>
        </> : <>
            <header className="game-menu-title">{children}</header>
            <Frontispiece world={world} />
            <nav className="game-menu-list" aria-label={words.name} onFocus={select}>
                <button ref={first} type="button" className="game-menu-main" disabled={main.disabled} aria-live="polite" onPointerMove={hover} onClick={main.run}>
                    <MenuMark name={world === 'night' ? 'brush' : 'fly'} /><span>{main.label}</span>{main.note && <small>{main.note}</small>}
                </button>
                {pages.map(({ name, label, note }) => <button type="button" key={name} data-screen-of={name} onPointerMove={hover} onClick={() => show(name)}>
                    <MenuMark name={name} /><span>{label}</span>{note && <small>{note}</small>}
                </button>)}
                {more.map(action => <MoreChoice key={action.label} {...action} hover={hover} />)}
            </nav>
            {captions && <p className="game-menu-pitch" key={choice}>{captions[choice] ?? captions.main}</p>}
        </>}
        <p className="game-menu-legend" aria-hidden="true">{words.legend.map(([key, what]) => <span key={key}><kbd>{key}</kbd> {what}</span>)}</p>
    </section>;
}

function MoreChoice({ label, icon, note, on, run, href, disabled, hover }: Action & { hover: (event: PointerEvent<HTMLElement>) => void }) {
    if (href) return <a data-action="home" href={href} className="game-menu-quiet" onPointerMove={hover}><MenuMark name="home" /><span>{label}</span></a>;
    if (on !== undefined) return <button type="button" data-action="sound" role="switch" aria-checked={on} aria-label={label} onPointerMove={hover} onClick={run}>
        <MenuMark name="sound" /><span>{label}</span><small aria-hidden="true">{note}</small>
    </button>;
    return <button type="button" data-action={icon} className="game-menu-quiet" disabled={disabled} onPointerMove={hover} onClick={run}>
        <MenuMark name={icon ?? 'again'} /><span>{label}</span></button>;
}
