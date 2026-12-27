import { useState, useEffect } from 'react';
import type { Phase } from './games/useTanukiGame';
import type { Defi } from './progress';
import { useSceneRest } from '@/lib/scene-rest';

// Les gestes gardent leur numéro même quand le dessin change de planche (TanukiPassage).
// Il épie sous le chapeau, marque une pause, puis laisse échapper un rire.
const antics: Record<Phase, [number, number][]> = {
    idle: [[0, 1700], [5, 420], [12, 240], [13, 370], [7, 540], [13, 310], [8, 820], [0, 2100], [14, 380], [15, 280], [4, 195], [9, 650], [30, 530]],
    // La feuille fait partie du dessin, jusque sur le chapeau. La première transformation dure 750 ms.
    leaf: [[18, 90], [19, 110], [20, 85], [21, 80], [22, 100], [23, 80], [24, 80], [25, 300]],
    hunt: [],
    caught: [[26, 150], [27, 260], [28, 180], [29, 180], [30, 130]],
    // Bonneteau : on a soulevé la mauvaise bouilloire, il sort de la sienne en se moquant.
    peek: [[17, 320], [14, 270], [9, 650]],
    play: [],
    // Le score est celui du visiteur. Vaincu, le tanuki boude, puis finit par saluer.
    won: [[38, 440], [39, 920], [40, 440], [41, 1180], [40, 250], [29, 380], [17, 680], [11, 870], [0, 2450]],
    lost: [[30, 340], [31, 370], [32, 180], [33, 250], [34, 160], [35, 155], [36, 270], [37, 220],
        [36, 240], [37, 340], [35, 180], [34, 160], [33, 320], [32, 280], [15, 560], [8, 2050]],
};

// Un seul lecteur de séquence pour la partie visible. Un retour à la même
// étape après la chasse doit repartir de sa toute première image.
function useAntics(phase: Phase) {
    const [pose, setPose] = useState({ phase, index: 0 });
    if (pose.phase !== phase) setPose({ phase, index: 0 });
    const index = pose.phase === phase ? pose.index : 0;
    const sequence = antics[phase];
    const resting = useSceneRest();
    useEffect(() => {
        if (resting || !sequence.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const next = (index + 1) % sequence.length;
        if (!next && phase !== 'idle' && phase !== 'lost') return;
        const timer = window.setTimeout(() => setPose({ phase, index: next }), sequence[index][1]);
        return () => window.clearTimeout(timer);
    }, [phase, sequence, index, resting]);
    return sequence[index]?.[0] ?? 0;
}

// Repères en millisecondes : gestes rapides, petite hésitation avant la chute.
const PREVIEWS: Record<Defi | 'record' | 'seal', [number, number][]> = {
    cache: [[0, 12], [180, 13], [415, 28], [790, 13]],
    bonneteau: [[0, 14], [285, 15], [665, 30]],
    grimaces: [[0, 42], [170, 44], [390, 46], [710, 43]],
    pas: [[0, 48], [250, 49], [420, 48], [725, 50]],
    dragon: [[0, 20], [155, 21], [300, 22], [480, 23], [740, 24]],
    record: [[0, 38], [290, 26], [685, 14], [940, 15], [1250, 17], [1960, 30]],
    seal: [[0, 29], [310, 17], [815, 15], [1220, 30], [1840, 0]],
};

export type Preview = { name: keyof typeof PREVIEWS | null; inMenu: boolean };

function usePreview({ name, inMenu }: Preview) {
    const [frame, setFrame] = useState<number>();
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        // On garde la pose pendant la traversée de l’espace entre deux boutons.
        const timers = name ? PREVIEWS[name].map(([at, face]) =>
            window.setTimeout(() => setFrame(face), at + (inMenu ? 90 : 0)))
            : [window.setTimeout(() => setFrame(undefined), inMenu ? 110 : 0)];
        return () => timers.forEach(clearTimeout);
    }, [name, inMenu]);
    return inMenu || name ? frame : undefined;
}

export function useSumiFace(phase: Phase, preview: Preview, forced?: number) {
    const drawing = useAntics(phase);
    return usePreview(preview) ?? forced ?? drawing;
}
