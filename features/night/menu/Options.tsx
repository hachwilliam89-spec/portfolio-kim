import { useSyncExternalStore } from 'react';
import { Choices } from '@/components/game-menu/Choices';
import { cycleSoundMode, getServerSoundMode, getSoundMode, subscribeSound } from '@/lib/sound';
import { MODES, type Mode } from '../game/mode';
import { saveMode } from '../storage';
import type { NightWords } from '../words';

/** Changer de difficulté en pause s'applique tout de suite, sans perdre la partie. */
export function Options({ words, mode }: { words: NightWords; mode: Mode }) {
    const sound = useSyncExternalStore(subscribeSound, getSoundMode, getServerSoundMode) !== 'off';
    return <>
        <Choices world="night" legend={words.mode} name="night-mode" value={mode} onChange={saveMode}
            options={MODES.map(name => [name, words.modes[name][0]] as const)} hint={words.modes[mode][1]} />
        <button type="button" className="night-switch" role="switch" aria-checked={sound} onClick={cycleSoundMode}>
            <span>{words.sound}</span><span aria-hidden="true">{sound ? words.on : words.off}</span>
        </button>
    </>;
}
