/** Contrat entre le décor et les personnages, indépendant des classes de présentation. */
export const FLIGHT_EVENT = 'ink:bird-flight';
export const MIRROR_EVENT = 'sumi:mirror';
export const DIVE_EVENT = 'sumi:dragon-dive';

export type FlightDetail = {
    source: 'dragon' | 'crane' | 'tanuki' | 'butterfly' | 'red-panda';
    bird: Element;
    duration: number;
    quiet?: boolean;
};

// Le gardien renseigne l'origine du lavis avant le retour de dispatchEvent.
export type DiveDetail = { origin?: { x: number; y: number } };

type Point = { x: number; y: number };
type SceneDetails = {
    'theme-switch': 'light' | 'dark';
    'batman:say': 'arrive' | 'jab' | 'nice' | 'dumbledore' | 'leave';
    'ink:drop': Point & { duration: number };
    'ink:leaf': { leaf: Element };
    'ink:rustle': Point;
    'ink:branch-gust': { kind: 'pine' | 'plum' | 'sakura'; from: Point };
    'pip:celebrate': 'message-sent' | null;
    [FLIGHT_EVENT]: FlightDetail;
    'sumi:mirror-start': null;
    [MIRROR_EVENT]: number;
    [DIVE_EVENT]: DiveDetail;
};

type SceneEvents = { [K in keyof SceneDetails]: CustomEvent<SceneDetails[K]> };

declare global {
    interface WindowEventMap extends SceneEvents {
        'ink:tiger-roar': Event;
        'pip:home': Event;
        'pip:typing': Event;
        'batman:visit': Event;
    }
}

export function emitScene<K extends keyof SceneDetails>(name: K, detail: SceneDetails[K]) {
    window.dispatchEvent(new CustomEvent(name, { detail }));
}

export function announceFlight(detail: FlightDetail) {
    emitScene(FLIGHT_EVENT, detail);
}
