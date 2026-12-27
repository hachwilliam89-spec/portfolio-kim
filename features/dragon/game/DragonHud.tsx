import SoundToggle from '@/components/ui/SoundToggle';
import type { Translations } from '@/lib/i18n/fr';
import type { DragonHud as Hud } from './celestial-dragon';
import { WORDS } from './words';
import { DRAGON_GOAL } from './useDragon';

type Props = { hud: Hud; lang: 'fr' | 'en'; breaths: number; clock: string; title: string; words: Translations['notFound']['dragon']; onPause?: () => void };

/** Les compteurs du vol, et la pause sous le pouce. */
export function DragonHud({ hud, lang, breaths, clock, title, words, onPause }: Props) {
    const w = WORDS[lang];
    return (
        <div className="dragon-hud">
            <div className="dragon-title">
                <span className="sumi-seal sumi-seal-small dragon-seal" aria-hidden="true">龍</span>
                <span><strong className="font-display">{title}</strong><small>{hud.arcade ? words.arcade : w.challenge}</small></span>
            </div>
            {hud.arcade ? <div className="dragon-score">
                <strong>{hud.score.toLocaleString(lang)} pts</strong>
                <span data-active={hud.combo > 1 || undefined}>×{hud.combo || 1}</span>
                <i style={{ transform: `scaleX(${hud.comboLeft})` }} />
            </div> : <div className="dragon-pearls" role="img" aria-label={`${words.pearls} ${hud.pearls}/${DRAGON_GOAL}`}>
                {Array.from({ length: DRAGON_GOAL }, (_, i) => <span key={i} data-on={i < hud.pearls || undefined} />)}
            </div>}
            <div className="dragon-lives" role="img" aria-label={`${words.lives} ${hud.lives}/${breaths}`}>
                {Array.from({ length: breaths }, (_, i) => <span key={i} data-on={i < hud.lives || undefined} aria-hidden="true">息</span>)}
            </div>
            {hud.grazes > 0 && <div className="dragon-charge" role="img" aria-label={`${w.graze} ${hud.grazes}/3`}>
                {[1, 2, 3].map(n => <span key={n} data-on={n <= hud.grazes || undefined} />)}
                <i style={{ transform: `scaleX(${hud.grazeLeft})` }} />
            </div>}
            {hud.spirit > 0 && <div className="dragon-spirit" role="img" aria-label={words.spirit}><span style={{ transform: `scaleX(${hud.spirit})` }} /></div>}
            <span className="dragon-time" aria-hidden="true">{clock}</span>
            {onPause && <div className="dragon-tools">
                <SoundToggle />
                <button type="button" className="dragon-pause" onClick={onPause} aria-label={words.pause} title={words.pause}>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5 4H10V20H5ZM14 4H19V20H14Z" /></svg>
                </button>
            </div>}
        </div>
    );
}
