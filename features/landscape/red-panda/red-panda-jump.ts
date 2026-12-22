// Une case par dessin, lue sans fondu. Le même chrono pilote les pattes et la feuille.
// Les temps sont relatifs au décollage. La réception tombe à 760 ms.
const KEYS: [ms: number, dessin: number][] = [
    [-165, 0], [0, 1], [92, 2], [196, 3], [339, 4], [444, 5], [548, 6], [678, 9],
    [760, 7], [838, 6], [931, 9], [1040, 13], [1140, 9],
    [1250, 10], [1375, 9], [1510, 13], [1610, 9], [1700, 10], [1780, 11],
    [1880, 12], [2150, 11], [2240, 10], [2330, 9], [2440, 13],
    [2630, 8], [2760, 14], [2910, 15], [3050, 16],
];

// Positions du centre de la feuille, mesurées depuis le milieu des appuis, dans le sens du bond.
// Sur le dos, la patte tendue est à (10, -41), les deux pattes jointes à (5, -34).
const LEAF: [ms: number, x: number, y: number, angle: number][] = [
    [-445, 18, -22, -75], [-235, 26, -32, -15], [-80, 31, -42, 30],
    [96, 42, -46, 80], [262, 48, -31, 145], [450, 35, -40, 235],
    [650, 18, -54, 300], [850, -2, -69, 345], [1030, 1, -60, 390],
    [1280, 10, -42, 456], [1490, 17, -63, 580], [1620, 16, -60, 630],
    [1750, 10, -49, 678], [1880, 5, -35, 715], [2090, 5, -35, 723],
    [2210, 7, -47, 756], [2480, -11, -68, 875], [2750, -32, -52, 986],
    [3030, -41, -31, 1095], [3260, -39, -8, 1180],
];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
function smooth(v: number) {
    const t = clamp(v);
    return t * t * (3 - 2 * t);
}

function leafAt(ms: number) {
    const end = LEAF.findIndex(key => key[0] > ms);
    if (end < 1) return null;
    const a = LEAF[end - 1], b = LEAF[end];
    const t = (ms - a[0]) / (b[0] - a[0]);
    // Tangentes communes entre deux clés, sauf au contact où la patte renvoie la feuille.
    const prev = LEAF[Math.max(0, end - 2)], next = LEAF[Math.min(LEAF.length - 1, end + 1)];
    const sample = (axis: 1 | 2 | 3) => {
        const d = b[axis] - a[axis];
        const va = (a[axis] - prev[axis]) * d > 0 ? (b[axis] - prev[axis]) / (b[0] - prev[0]) : 0;
        const vb = (next[axis] - b[axis]) * d > 0 ? (next[axis] - a[axis]) / (next[0] - a[0]) : 0;
        return a[axis] + d * smooth(t) + (b[0] - a[0]) * t * (1 - t) * (va * (1 - t) - vb * t);
    };
    return { x: sample(1), y: sample(2), angle: sample(3), opacity: smooth((ms + 445) / 140) * smooth((3260 - ms) / 240) };
}

/** Anticipation, extension, réception et jeu sur le dos. Un repère commun évite les sauts de taille. */
export function cabriole(ms: number, distance: number) {
    const flight = clamp(ms / 760);
    const air = Math.sin(Math.PI * flight);
    const impact = ms - 760;
    const bounce = clamp((impact - 64) / 202);
    const crouch = smooth((ms + 165) / 110) * (1 - smooth((ms + 55) / 95));
    const squash = smooth(impact / 48) * (1 - smooth((impact - 48) / 82));
    const play = smooth((ms - 996) / 180) * (1 - smooth((ms - 2480) / 210));
    const stretch = smooth((ms - 2840) / 215) * (1 - smooth((ms - 3055) / 180));
    const key = KEYS.findIndex(([time]) => time > ms);
    const pose = KEYS[(key < 0 ? KEYS.length : key) - 1]?.[1];
    return {
        pose,
        leaf: leafAt(ms),
        flight,
        air,
        lift: 4 * (39 + Math.min(20, distance * .15)) * flight * (1 - flight) + 32 * bounce * (1 - bounce),
        pitch: -4 * crouch + air * (flight * 22 - 10) + play * 3 * Math.sin((ms - 1020) / 86),
        press: 1 - .16 * crouch - .14 * squash + .055 * Math.sin(Math.PI * bounce)
            + .032 * play * Math.sin((ms - 1240) / 80) + .045 * stretch,
    };
}
