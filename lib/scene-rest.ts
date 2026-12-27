import { useSyncExternalStore } from 'react';

/**
 * Un jeu en plein écran cache toute la page. Elle s'endort alors : le décor ne se repeint plus (voir data-scene-rest
 * dans les styles) et les personnages quittent la scène. Sans cela, Pip change d'image sous le jeu, et Safari
 * fige l'affichage à chaque relecture.
 */
let resting = false;
const listeners = new Set<() => void>();

export function restScene(on: boolean) {
    if (resting === on) return;
    resting = on;
    document.documentElement.toggleAttribute('data-scene-rest', on);
    listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export const useSceneRest = () => useSyncExternalStore(subscribe, () => resting, () => false);
