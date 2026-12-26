import { CHARMS, type Charm } from '../game/arts';

const labels = {
    fr: {
        names: ['Aile', 'Griffe', 'Bambou', 'Lune', 'Feuille', 'Fromage'],
        powers: ['Double saut', 'Coups renforcés au dernier souffle', 'Un souffle rendu toutes les six touches', 'Croissant plus puissant', 'Le trait d’or a un double', 'Encre pleine toutes les quatre touches'],
        two: 'Choisis jusqu’à deux talismans. Ils comptent au prochain départ.',
    },
    en: {
        names: ['Wing', 'Claw', 'Bamboo', 'Moon', 'Leaf', 'Cheese'],
        powers: ['Double jump', 'Stronger strikes on your last breath', 'One breath back every six hits', 'Stronger crescent', 'The gold stroke strikes twice', 'Full ink every four hits'],
        two: 'Choose up to two charms. They apply on your next start.',
    },
};
const SEALS = ['羽', '爪', '竹', '月', '葉', '酪'];

export const charmNames = (lang: 'fr' | 'en', charms: Charm[]) => charms.map(name => labels[lang].names[CHARMS.indexOf(name)]).join(', ');

export function Charms({ lang, charms, equip }: { lang: 'fr' | 'en'; charms: Charm[]; equip: (charms: Charm[]) => void }) {
    const l = labels[lang];
    return <>
        <p>{l.two}</p>
        <div className="night-charms">{CHARMS.map((name, i) => {
            const on = charms.includes(name);
            return <button type="button" key={name} aria-pressed={on} onClick={() => equip(on ? charms.filter(c => c !== name) : [...charms.slice(-1), name])}>
                <b aria-hidden="true">{SEALS[i]}</b>
                <span>{l.names[i]}<small>{l.powers[i]}</small></span>
            </button>;
        })}</div>
    </>;
}
