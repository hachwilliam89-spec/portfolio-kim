import { useEffect, useEffectEvent, type RefObject } from 'react';
import { sfx } from '@/lib/sound';
import { neighbour, type Way } from './navigation';

const KEYS: Record<string, Way> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
/** Croix directionnelle d'une manette standard. */
const PAD: [number, Way][] = [[12, 'up'], [13, 'down'], [14, 'left'], [15, 'right']];
const REPEAT = { first: 380, next: 130 };

/** Le groupe de difficulté compte pour un seul choix : gauche et droite changent sa valeur. */
const choices = (panel: HTMLElement) =>
    [...panel.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], summary, input:not([type=radio]), input:checked')]
        .filter(el => el.getClientRects().length > 0);

function turn(radio: HTMLInputElement, way: Way) {
    const group = [...document.querySelectorAll<HTMLInputElement>(`input[name="${radio.name}"]`)];
    const next = group[group.indexOf(radio) + (way === 'right' ? 1 : -1)];
    if (!next) return;
    next.focus();
    next.click();
}

function move(panel: HTMLElement, way: Way, wrap: boolean) {
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && active.type === 'radio' && (way === 'left' || way === 'right')) return turn(active, way);
    const list = choices(panel);
    const from = list.findIndex(el => el === active);
    const spots = list.map(el => {
        const { x, y, width: w, height: h } = el.getBoundingClientRect();
        return { x, y, w, h };
    });
    const to = from < 0 ? 0 : neighbour(spots, from, way, wrap);
    if (to !== null && list[to]) {
        list[to].focus();
        sfx('leaves');
        return;
    }
    // Au bout des choix, les flèches font défiler un texte plus long que l'écran.
    if (way === 'up' || way === 'down') panel.scrollBy({ top: way === 'down' ? 120 : -120 });
}

/** Flèches et manette pilotent le menu. Entrée, Espace et Tab gardent leur rôle habituel dans le navigateur. */
export function useMenuInput(panel: RefObject<HTMLElement | null>, { wrap, back, start, scoped = false }: { scoped?: boolean; wrap: boolean; back: () => void; start: () => void }) {
    // Le passage partage son clavier avec la navigation du site et le rouleau de Sumi.
    const listening = useEffectEvent(() => !scoped || panel.current?.contains(document.activeElement));
    const go = useEffectEvent((way: Way) => { if (panel.current) move(panel.current, way, wrap); });
    const onBack = useEffectEvent(back);
    const onStart = useEffectEvent(start);

    useEffect(() => {
        const press = (event: KeyboardEvent) => {
            if (!listening() || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
            const way = KEYS[event.key];
            if (way) {
                event.preventDefault();
                go(way);
            } else if (event.key === 'Escape' && !event.repeat) onBack();
        };
        window.addEventListener('keydown', press);
        return () => window.removeEventListener('keydown', press);
    }, []);

    useEffect(() => {
        // Un bouton encore enfoncé en quittant la partie ne valide rien : il faut d'abord le relâcher.
        let before: Set<number> | null = null;
        let held: Way | null = null, due = 0;
        const id = window.setInterval(() => {
            if (document.hidden || !listening()) { before = null; return; }
            let pad: Gamepad | null | undefined;
            try { pad = Array.from(navigator.getGamepads?.() ?? []).find(p => p?.mapping === 'standard'); } catch { window.clearInterval(id); }
            if (!pad) return;
            const down = new Set(pad.buttons.flatMap((button, i) => button.pressed ? [i] : []));
            const fresh = (button: number) => before !== null && down.has(button) && !before.has(button);
            const [x = 0, y = 0] = pad.axes;
            const stick: Way | null = Math.abs(y) > 0.55 ? (y > 0 ? 'down' : 'up') : Math.abs(x) > 0.55 ? (x > 0 ? 'right' : 'left') : null;
            const way = PAD.find(([button]) => down.has(button))?.[1] ?? stick;
            const now = performance.now();
            if (before === null) {
                held = way;
                due = now + REPEAT.first;
            } else if (way && (way !== held || now >= due)) {
                go(way);
                due = now + (way === held ? REPEAT.next : REPEAT.first);
            }
            held = way;
            const [confirm, cancel, resume] = [fresh(0), fresh(1), fresh(9)];
            before = down;
            if (confirm && document.activeElement instanceof HTMLElement && panel.current?.contains(document.activeElement)) document.activeElement.click();
            else if (cancel) onBack();
            else if (resume) onStart();
        }, 50);
        return () => window.clearInterval(id);
    }, [panel]);
}
