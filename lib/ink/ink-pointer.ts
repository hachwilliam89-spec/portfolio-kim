/**
 * Curseur lissé du paysage (de -1 à 1), partagé avec les bambous du bas (BambooTrail).
 * Il n'est plus posé en variable CSS sur <html> ni sur un calque : une variable héritée oblige le navigateur
 * à recalculer le style de chaque tracé dessous (des milliers), à chaque image. Chaque calque lit la valeur
 * ici et pose lui-même la position de ses quelques plans.
 */
export const inkPointer = { x: 0 };
const listeners = new Set<() => void>();

export function setInkPointer(x: number) {
    inkPointer.x = x;
    listeners.forEach(listener => listener());
}

export function onInkPointer(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}
