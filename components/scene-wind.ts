import { decorStill } from '@/lib/decor-motion';

// Une même rafale traverse le paysage. Chaque dessin choisit son retard et son amplitude.
const listeners = new Set<() => void>();
let timer = 0;

function blow() {
    if (!document.hidden && !decorStill().matches) listeners.forEach(run => run());
    timer = window.setTimeout(blow, 7800 + Math.random() * 4900);
}

export function onBreeze(run: () => void) {
    listeners.add(run);
    if (listeners.size === 1) timer = window.setTimeout(blow, 3200);
    return () => {
        listeners.delete(run);
        if (!listeners.size) window.clearTimeout(timer);
    };
}
