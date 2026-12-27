import type { ReactNode } from 'react';
import { GameMenu, type Action, type Page } from '@/components/game-menu/GameMenu';
import { useWardrobe } from '@/features/pip/Outfit';
import type { Charm } from '../game/arts';
import { ALL_PEARLS, pearlCount } from '../progress';
import { charmNames, Charms } from './Charms';
import { DressingRoom } from './DressingRoom';
import { Notebook, type Heard } from './Notebook';
import { Options } from './Options';
import { RegionMap, type MapProps } from './RegionMap';

type Props = MapProps & {
    root: string; home?: string; charms: Charm[]; equip: (charms: Charm[]) => void; heard: Heard | null;
    children: ReactNode;
    main: Action; more?: Action[];
    leave?: () => void;
    /** Conseils à relire avec les commandes. */
    tips: string[];
};

/** Les écrans de « La nuit du pinceau », dans le menu commun aux jeux. */
export function Menu({ children, main, more = [], leave, tips, heard, home, root, charms, equip, ...map }: Props) {
    const { lang, words, mode, pearls } = map;
    const wardrobe = useWardrobe();
    const found = pearlCount(pearls);
    const pages: Page[] = [
        { name: 'map', label: words.menu.map, note: `${found}/${ALL_PEARLS} ${words.menu.pearls}`, content: <RegionMap {...map} /> },
        { name: 'charms', label: words.menu.charms, note: charmNames(lang, charms) || '—', content: <Charms lang={lang} charms={charms} equip={equip} /> },
        {
            name: 'silks', label: wardrobe.earned ? words.menu.earned : words.menu.silks, note: `${wardrobe.wins.length}/7 ${words.menu.wins}`,
            content: <DressingRoom lang={lang} count={found} root={root} />,
        },
        { name: 'notebook', label: words.notebook, content: <Notebook lang={lang} words={words} pearls={pearls} heard={heard} /> },
        { name: 'controls', label: words.controls, content: <Controls words={words} tips={tips} /> },
        { name: 'options', label: words.menu.options, note: words.modes[mode][0], content: <Options words={words} mode={mode} /> },
    ];
    // Seule la pause offre une sortie par Échap.
    return <GameMenu world="night" captions={!leave && !more.length ? words.captions : undefined} words={words.menu} main={main} pages={pages} leave={leave} paused={!!leave}
        more={home ? [...more, { label: words.quit, href: home }] : more}>{children}</GameMenu>;
}

function Controls({ words, tips }: Pick<Props, 'words' | 'tips'>) {
    return <>
        {tips.map(tip => <p key={tip} className="game-menu-tip">{tip}</p>)}
        <dl className="game-menu-keys">{words.keys.map(([key, what]) => <div key={key}><dt>{key}</dt><dd>{what}</dd></div>)}</dl>
        <p className="game-menu-thumbs">{words.touch}</p>
        <p>{words.pad}</p>
    </>;
}
