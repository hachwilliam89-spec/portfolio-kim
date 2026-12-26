import { useWardrobe } from '@/features/pip/Outfit';
import { NAMES } from '../game/journey';
import { PAGES, secretOpen, type NightProgress } from '../progress';
import type { NightWords } from '../words';

/** Ce que Pip vient d'entendre dans la région en cours, pendant la pause. */
export type Heard = { chapter: number; rested: boolean; notice: string };

export function Notebook({ lang, words, pearls, heard }: { lang: 'fr' | 'en'; words: NightWords; pearls: NightProgress; heard: Heard | null }) {
    const { wins, earned } = useWardrobe();
    const open = secretOpen(pearls);
    const pages = PAGES.flatMap((page, route) => {
        const here = heard?.chapter === route;
        if (route === 3 && !open && !here) return [];
        const found = pearls[page], won = wins.includes(route);
        return here || won || found.length ? [{ page, route, found, won, here }] : [];
    }).sort((a, b) => Number(b.here) - Number(a.here));
    return <>
        <p className="game-menu-story">{words.intro}</p>
        {pages.length === 0 && <p>{words.blank}</p>}
        {pages.map(({ page, route, found, won, here }) => {
            const scene = words.scenes[route];
            return <details key={page} className="night-notebook" open={here || undefined}>
                <summary data-start={here || undefined}>{NAMES[lang][route]} · {found.length}/3</summary>
                {here && heard && <blockquote>
                    <p>{scene.host}</p><p>{scene.reply}</p>
                    {heard.rested && <p>{scene.rest}</p>}
                    {heard.notice && !scene.echoes.includes(heard.notice) && <p>{heard.notice}</p>}
                </blockquote>}
                {scene.echoes.map((echo, i) => found.includes(i) ? <p key={i}>✧ {echo}</p> : here && <p key={i}>◇ · · ·</p>)}
                {won && <>
                    <h3>{scene.won}</h3>
                    <p className="game-menu-story">{scene.text}</p>
                </>}
            </details>;
        })}
        {earned && open && <details className="night-notebook">
            <summary>{words.afterword}</summary>
            <p className="game-menu-story">{words.lastPage}</p>
        </details>}
    </>;
}
