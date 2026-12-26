import { FestivalMask, Silk, dress, useWardrobe } from '@/features/pip/Outfit';
import { companions, displays, positions } from '@/lib/threads';
import { NAMES } from './game/journey';

const labels = {
    fr: {
        title: 'Les soies de minuit', reward: 'Tenues débloquées !',
        items: ['Pip · Fil de lune','Batman · Maître du C#'],
        masks: ['Renard des lanternes','Veilleur du carton'],
        stories: [
            'Au premier coup de tambour, Sumi noue le masque de Pip. « Si on se perd dans la ronde, secoue ton grelot ! »',
            '« Qui a mis un grelot sur mon masque ? » Papi râle. Sous les lanternes, sa queue bat la mesure.',
        ],
        position: ['De côté','Visage','Sans masque'],
        game: 'Porter en jeu', site: 'Sur le portfolio', modes: ['Ranger','Broche','Porter'],
        goal: 'Gagne dans les sept régions et réunis les neuf perles principales pour garder les tenues sur le portfolio.',
        missing: 'À terminer', mystery: 'Région secrète', pearls: 'perles', victories: 'victoires',
        note: 'Les choix sont enregistrés sur cet appareil. Les tenues ne changent pas les combats.',
    },
    en: {
        title: 'Midnight silks', reward: 'Outfits unlocked!',
        items: ['Pip · Moon thread','Batman · Master of C#'],
        masks: ['Lantern fox','Keeper of the box'],
        stories: [
            'At the first drumbeat, Sumi ties Pip’s mask. “If we lose each other in the dance, ring your bell!”',
            '“Who put a bell on my mask?” Grandpa grumbles. Under the lanterns, his tail keeps time.',
        ],
        position: ['Tilted','Face','No mask'],
        game: 'Wear in game', site: 'On the portfolio', modes: ['Store','Pin','Wear'],
        goal: 'Win in all seven regions and gather the nine main pearls to keep these outfits on the portfolio.',
        missing: 'Still to finish', mystery: 'Secret region', pearls: 'pearls', victories: 'wins',
        note: 'Choices are saved on this device. Outfits have no effect on combat.',
    },
};

export function DressingRoom({ lang, count, root, victory }: {
    lang: 'fr' | 'en'; count: number; root: string; victory: boolean;
}) {
    const w = useWardrobe();
    const l = labels[lang];
    const missing = NAMES[lang].flatMap((name,i)=>w.wins.includes(i) ? [] : [i === 3 && count < 9 ? l.mystery : name]);
    return <details className="night-guide night-silks" open={victory && w.earned || undefined}>
        <summary>{w.earned ? '✦ '+l.reward : l.title+' · '+w.wins.length+'/7'}</summary>
        {!w.earned && <>
            <p>{l.goal}</p>
            <p>{w.wins.length}/7 {l.victories} · {count}/9 {l.pearls}</p>
            {missing.length > 0 && <p>{l.missing} · {missing.join(', ')}</p>}
        </>}
        {companions.map((name,i)=>{
            const item = w[name];
            if (i && count < 9 && !w.earned) return null;
            const preview = { name, display: 'wear' as const, x:96,y:i ? 119 : 124 };
            return <fieldset key={name}>
                <legend>{l.items[i]}</legend>
                <span className="night-fitting" style={{aspectRatio:i ? '1' : '192/208'}}>
                    <Silk {...preview} back/>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt="" loading="lazy" src={root+'/pip-ink/'+(i ? 'batman-encre/idle/00' : 'kim-depart/06')+'.webp'}/>
                    <Silk {...preview}/>
                    <FestivalMask name={name} mode={item.mask} sheet={i ? 'idle' : 'kim-depart'} frame={i ? 0 : 6} root={root}/>
                </span>
                <strong>{l.masks[i]}</strong>
                <p>{l.stories[i]}</p>
                <div role="group" aria-label={l.masks[i]}>
                    {positions.map((mask,j)=><button type="button" key={mask} aria-pressed={item.mask === mask}
                        onClick={()=>dress(name,{mask})}>{l.position[j]}</button>)}
                </div>
                <label><input type="checkbox" checked={item.game} onChange={()=>dress(name,{game:!item.game})}/> {l.game}</label>
                {w.earned && <div role="group" aria-label={l.site}>
                    <p>{l.site}</p>
                    {displays.map((display,j)=><button type="button" key={display} aria-pressed={item.display === display}
                        onClick={()=>dress(name,{display})}>{l.modes[j]}</button>)}
                </div>}
            </fieldset>;
        })}
        <p>{l.note}</p>
    </details>;
}
