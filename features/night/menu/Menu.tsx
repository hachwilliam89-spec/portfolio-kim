import { useEffect, useRef, useState, type FocusEvent, type PointerEvent, type ReactNode } from 'react';
import { useWardrobe } from '@/features/pip/Outfit';
import { sfx } from '@/lib/sound';
import type { Charm } from '../game/arts';
import { ALL_PEARLS, pearlCount } from '../progress';
import { charmNames, Charms } from './Charms';
import { DressingRoom } from './DressingRoom';
import { Notebook, type Heard } from './Notebook';
import { Options } from './Options';
import { RegionMap, type MapProps } from './RegionMap';
import { useMenuInput } from './useMenuInput';

type Screen = 'map' | 'charms' | 'silks' | 'notebook' | 'controls' | 'options';
export type Action = { label: string; note?: string; run: () => void; disabled?: boolean };
type Props = MapProps & {
    root: string; home?: string; charms: Charm[]; equip: (charms: Charm[]) => void; heard: Heard | null;
    /** Titre, histoire et score : ce que l'écran d'accueil du menu montre avant les choix. */
    children: ReactNode;
    /** Le premier choix, sélectionné d'office, puis ceux qui recommencent ou reviennent en arrière. */
    main: Action; more?: Action[];
    /** Échap et le bouton rond de la manette, depuis l'accueil du menu. */
    leave?: () => void;
    /** Conseils à relire avec les commandes. */
    tips: string[];
};

/** Menu du jeu : un accueil court, puis un écran par sujet. */
export function Menu({ children, main, more = [], leave, tips, heard, home, root, charms, equip, ...map }: Props) {
    const { lang, words, mode, pearls } = map;
    const [screen, setScreen] = useState<Screen | null>(null);
    const panel = useRef<HTMLElement>(null);
    const first = useRef<HTMLButtonElement>(null);
    const opened = useRef<Screen | null>(null);
    const wardrobe = useWardrobe();

    const show = (next: Screen | null) => {
        sfx('wood');
        if (next) opened.current = next;
        setScreen(next);
    };
    useMenuInput(panel, {
        wrap: screen === null,
        back: () => { if (screen) show(null); else leave?.(); },
        start: () => { if (leave) leave(); else if (screen) show(null); else first.current?.click(); },
    });

    // Un écran s'ouvre sur son choix en cours ; au retour, la sélection reprend où elle était.
    useEffect(() => {
        const el = panel.current;
        if (!el) return;
        el.scrollTop = 0;
        const target = screen
            ? el.querySelector<HTMLElement>('[data-start]:not(:disabled), .night-screen :is(button:not(:disabled), input:checked, summary)') ?? el.querySelector<HTMLElement>('button')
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
        if (event.pointerType === 'mouse' && moved && document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true });
    };
    const reveal = (event: FocusEvent<HTMLElement>) => event.target.scrollIntoView({ block: 'nearest' });

    const entries: [Screen, string, string][] = [
        ['map', words.menu.map, `${pearlCount(pearls)}/${ALL_PEARLS} ${words.menu.pearls}`],
        ['charms', words.menu.charms, charmNames(lang, charms) || '—'],
        ['silks', wardrobe.earned ? words.menu.earned : words.menu.silks, `${wardrobe.wins.length}/7 ${words.menu.wins}`],
        ['notebook', words.notebook, ''],
        ['controls', words.controls, ''],
        ['options', words.menu.options, words.modes[mode][0]],
    ];
    const title = entries.find(([name]) => name === screen)?.[1];

    return <section className="night-panel" ref={panel} data-screen={screen ?? 'home'} aria-label={title ?? words.menu.name}>
        {screen === null ? <>
            <header className="night-title">{children}</header>
            <nav className="night-menu" aria-label={words.menu.name} onFocus={reveal}>
                <button ref={first} type="button" className="night-main" disabled={main.disabled} aria-live="polite" onPointerMove={hover} onClick={main.run}>
                    {main.label}{main.note && <small>{main.note}</small>}
                </button>
                {entries.map(([name, label, value]) => <button type="button" key={name} data-screen-of={name} onPointerMove={hover} onClick={() => show(name)}>
                    {label}{value && <small>{value}</small>}
                </button>)}
                {more.map(action => <button type="button" key={action.label} className="night-quiet" onPointerMove={hover} onClick={action.run}>{action.label}</button>)}
                {home && <a href={home} className="night-quiet" onPointerMove={hover}>{words.quit}</a>}
            </nav>
        </> : <>
            <header className="night-bar">
                <button type="button" onClick={() => show(null)}><span aria-hidden="true">‹ </span>{words.menu.back}</button>
                <h1>{title}</h1>
            </header>
            <div className="night-screen" data-of={screen} onFocus={reveal}>
                {screen === 'map' && <RegionMap {...map} />}
                {screen === 'charms' && <Charms lang={lang} charms={charms} equip={equip} />}
                {screen === 'silks' && <DressingRoom lang={lang} count={pearlCount(pearls)} root={root} />}
                {screen === 'notebook' && <Notebook lang={lang} words={words} pearls={pearls} heard={heard} />}
                {screen === 'controls' && <Controls words={words} tips={tips} />}
                {screen === 'options' && <Options words={words} mode={mode} />}
            </div>
        </>}
        <p className="night-legend" aria-hidden="true">{words.menu.legend.map(([key, what]) => <span key={key}><kbd>{key}</kbd> {what}</span>)}</p>
    </section>;
}

function Controls({ words, tips }: Pick<Props, 'words' | 'tips'>) {
    return <>
        {tips.map(tip => <p key={tip} className="night-tip">{tip}</p>)}
        <dl className="night-keys">{words.keys.map(([key, what]) => <div key={key}><dt>{key}</dt><dd>{what}</dd></div>)}</dl>
        <p className="night-thumbs">{words.touch}</p>
        <p>{words.pad}</p>
    </>;
}
