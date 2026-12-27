import { DifficultyArt } from './DifficultyArt';
import type { World } from './MenuArt';

type Props<T extends string> = {
    world: World; legend: string; name: string; value: T; hint: string;
    options: readonly (readonly [T, string])[];
    onChange: (value: T) => void;
};

/** Un réglage à quelques valeurs, côte à côte : de vrais boutons radio, donc les flèches et la manette suffisent. */
export function Choices<T extends string>({ world, legend, name, value, hint, options, onChange }: Props<T>) {
    return <fieldset className="game-menu-choices">
        <legend>{legend}</legend>
        {options.map(([option, label], rank) => <label key={option}>
            <DifficultyArt world={world} rank={rank} />
            <input type="radio" name={name} value={option} checked={option === value} onChange={() => onChange(option)} />{label}
        </label>)}
        <p role="status">{hint}</p>
    </fieldset>;
}
