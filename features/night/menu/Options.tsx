import { useSyncExternalStore } from 'react';
import { cycleSoundMode, getServerSoundMode, getSoundMode, subscribeSound } from '@/lib/sound';
import { MODES, type Mode } from '../game/mode';
import { saveMode } from '../storage';
import type { NightWords } from '../words';

/** Changer de difficulté en pause s'applique tout de suite, sans perdre la partie. */
export function Options({ words, mode }: { words: NightWords; mode: Mode }) {
    const sound = useSyncExternalStore(subscribeSound, getSoundMode, getServerSoundMode) !== 'off';
    return <>
        <fieldset className="night-modes">
            <legend>{words.mode}</legend>
            {MODES.map(name => <label key={name}>
                <input type="radio" name="night-mode" value={name} checked={name === mode} onChange={() => saveMode(name)} />{words.modes[name][0]}
            </label>)}
            <p role="status">{words.modes[mode][1]}</p>
        </fieldset>
        <button type="button" className="night-switch" role="switch" aria-checked={sound} onClick={cycleSoundMode}>
            <span>{words.sound}</span><span aria-hidden="true">{sound ? words.on : words.off}</span>
        </button>
    </>;
}
