/** Les motifs sont communs au pinceau (Canvas) et aux compagnons du site (SVG). */
export const companions = ['pip','cat'] as const;
export type Companion = typeof companions[number];
export const displays = ['off','pin','wear'] as const;
export type Display = typeof displays[number];
export const positions = ['side','face','off'] as const;
export type Mask = typeof positions[number];
export type Outfit = { game: boolean; mask: Mask; display: Display };
export type Wardrobe = Record<Companion,Outfit> & { wins: number[]; earned: boolean };
export const initialWardrobe: Wardrobe = {
    pip: {game:true,mask:'side',display:'off'}, cat: {game:true,mask:'side',display:'off'}, wins: [], earned:false,
};

export function readWardrobe(raw: string | null): Wardrobe {
    try {
        const saved = JSON.parse(raw ?? 'null');
        if (!saved || typeof saved !== 'object') return initialWardrobe;
        const earned = saved.earned === true;
        const outfit = (name: Companion): Outfit => {
            const item = saved[name];
            return { game:item?.game !== false, mask:positions.includes(item?.mask) ? item.mask : initialWardrobe[name].mask,
                display:earned && displays.includes(item?.display) ? item.display : 'off' };
        };
        return {
            pip:outfit('pip'), cat:outfit('cat'), earned,
            wins:Array.from({length:7},(_,i)=>i).filter(i=>Array.isArray(saved.wins) && saved.wins.includes(i)),
        };
    } catch { return initialWardrobe; }
}

/** Une victoire compte même après un voyage rapide qui ne donne pas de chrono. */
export function award(w: Wardrobe, routes: number[], nine: boolean): Wardrobe {
    const wins = Array.from({length:7},(_,i)=>i).filter(i=>w.wins.includes(i) || routes.includes(i));
    const earned = w.earned || (nine && wins.length === 7);
    return wins.length === w.wins.length && earned === w.earned ? w : { ...w, wins, earned };
}

export const cloth = {
    pip: ['#b32332','#661329','#ff7861'],
    cat: ['#714698','#321d52','#c697ed'],
};
export const train = [
    'M-19 0 Q28 -23 62 4 C90 28 110 6 136 13 Q115 20 112 39 Q89 32 71 52 L73 37 Q44 67 5 66 Q30 44 -19 0Z',
    'M0 5 Q42 -6 67 19 Q91 37 121 20 Q101 40 77 30 L50 49 L55 28 Q27 57 8 58Z',
    'M28 0 Q45 -4 73 13 Q53 5 28 7Z',
];
export const collar = [
    'M-42 -7 Q-16 5 39 -10 L45 6 Q-9 30 -39 7Z',
    'M-38 4 Q-10 15 43 -2 Q7 18 -33 10Z',
    'M-40 -5 Q-11 5 38 -8 Q3 8 -40 -2Z',
];
export const medal = 'M0 -14 L13 -7 L12 8 L0 15 L-12 8 L-13 -7Z';
export const crescent = 'M3 -9 A9 9 0 1 0 9 4 A9 9 0 0 1 3 -9 M5 -6 L6 -3 L9 -2 L6 -1 L5 2 L4 -1 L1 -2 L4 -3Z';
export const thread = 'M29 12 Q56 5 88 23 Q105 30 126 16';
