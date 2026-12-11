import { useId, type CSSProperties } from 'react';
import { polygon, seeded, type Point } from './ink-brush';

/**
 * Sceau vermillon « WKH », comme le cachet d'un peintre au coin d'une estampe.
 * Rectangle vertical aux bords un peu mangés, lettres réservées dans le papier (style « baiwen »),
 * et des manques d'encre là où le tampon n'a pas bien touché. Dessin fixe, calculé une fois.
 */
const random = seeded(20261212);
const WIDTH = 34;
const HEIGHT = 80;

// Bord : quatre côtés tirés à la main, chacun en une douzaine de points légèrement décalés.
const edge: Point[] = [];
const corners: Point[] = [[2, 2], [WIDTH - 2, 2], [WIDTH - 2, HEIGHT - 2], [2, HEIGHT - 2]];
corners.forEach((corner, index) => {
    const next = corners[(index + 1) % 4];
    for (let step = 0; step < 12; step++) {
        const t = step / 12;
        edge.push([corner[0] + (next[0] - corner[0]) * t + (random() - 0.5) * 1.1, corner[1] + (next[1] - corner[1]) * t + (random() - 0.5) * 1.1]);
    }
});
const outline = polygon(edge);

// Manques du tampon : petites réserves irrégulières, plus nombreuses près des bords.
const gaps = Array.from({ length: 46 }, () => {
    const nearEdge = random() < 0.6;
    const x = nearEdge ? (random() < 0.5 ? 2 + random() * 5 : WIDTH - 7 + random() * 5) : 4 + random() * (WIDTH - 8);
    const y = 3 + random() * (HEIGHT - 6);
    const size = 0.3 + random() * (nearEdge ? 0.9 : 0.6);
    return polygon(Array.from({ length: 5 }, (_, step) => {
        const angle = step * Math.PI * 2 / 5;
        const radius = size * (0.6 + random() * 0.7);
        return [x + Math.cos(angle) * radius * 1.4, y + Math.sin(angle) * radius] as Point;
    }));
}).join('');

export default function InkSeal({ className, style }: { className?: string; style?: CSSProperties }) {
    const maskId = useId();
    return (
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={className} style={style} aria-hidden="true" focusable="false">
            <defs>
                <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={WIDTH} height={HEIGHT}>
                    <path d={outline} fill="white" />
                    <g fill="black" fontFamily="var(--font-display), serif" fontWeight="700" fontSize="21" textAnchor="middle">
                        <text x={WIDTH / 2} y="25">W</text>
                        <text x={WIDTH / 2} y="49">K</text>
                        <text x={WIDTH / 2} y="73">H</text>
                    </g>
                    <path d={gaps} fill="black" />
                </mask>
            </defs>
            <rect width={WIDTH} height={HEIGHT} fill="currentColor" mask={`url(#${maskId})`} />
        </svg>
    );
}

/**
 * Le logo de la barre : un sceau carré aux coins adoucis, à la manière des cachets gravés chinois.
 * Lettres réservées en blanc (« baiwen »), traits d'égale épaisseur aux coudes arrondis, qui remplissent la pierre.
 * Lecture traditionnelle, colonne de droite d'abord, de haut en bas : W puis K, puis le H en pleine hauteur à gauche.
 */
const LOGO = 40;
const logoRandom = seeded(20261244);
const logoCorner = 5;
const logoCorners: [number, number, number][] = [
    [1.5 + logoCorner, 1.5 + logoCorner, Math.PI], [LOGO - 1.5 - logoCorner, 1.5 + logoCorner, -Math.PI / 2],
    [LOGO - 1.5 - logoCorner, LOGO - 1.5 - logoCorner, 0], [1.5 + logoCorner, LOGO - 1.5 - logoCorner, Math.PI / 2],
];
const logoRim: Point[] = [];
logoCorners.forEach(([x, y, start]) => {
    for (let step = 0; step <= 6; step++) {
        const angle = start + step / 6 * Math.PI / 2;
        const radius = logoCorner + (logoRandom() - 0.5) * 0.5;
        logoRim.push([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]);
    }
});
// Côtés tirés à la main : un point tous les 3 environ, à peine décalé.
const logoEdge: Point[] = logoRim.flatMap((point, index) => {
    const next = logoRim[(index + 1) % logoRim.length];
    const count = Math.floor(Math.hypot(next[0] - point[0], next[1] - point[1]) / 3);
    return [point, ...Array.from({ length: Math.max(0, count - 1) }, (_, step): Point => {
        const t = (step + 1) / count;
        return [point[0] + (next[0] - point[0]) * t + (logoRandom() - 0.5) * 0.55, point[1] + (next[1] - point[1]) * t + (logoRandom() - 0.5) * 0.55];
    })];
});
const logoOutline = polygon(logoEdge);
// Éclats de la pierre, surtout sur le pourtour.
const logoGaps = Array.from({ length: 26 }, () => {
    const nearEdge = logoRandom() < 0.65;
    let x = 2 + logoRandom() * (LOGO - 4);
    let y = 2 + logoRandom() * (LOGO - 4);
    if (nearEdge) {
        const side = Math.floor(logoRandom() * 4);
        if (side === 0) x = 1.5 + logoRandom() * 3;
        if (side === 1) x = LOGO - 4.5 + logoRandom() * 3;
        if (side === 2) y = 1.5 + logoRandom() * 3;
        if (side === 3) y = LOGO - 4.5 + logoRandom() * 3;
    }
    const size = 0.3 + logoRandom() * (nearEdge ? 0.9 : 0.5);
    return polygon(Array.from({ length: 5 }, (_, step) => {
        const angle = step * Math.PI * 2 / 5;
        const radius = size * (0.6 + logoRandom() * 0.7);
        return [x + Math.cos(angle) * radius * 1.4, y + Math.sin(angle) * radius] as Point;
    }));
}).join('');
// Les trois lettres, en traits de gravure d'égale épaisseur.
const glyphs = [
    // Colonne de droite, en haut : W.
    'M22 8H23V16Q23 18 25 18H30Q32 18 32 16V8H33', 'M27.5 18V10.8',
    // Colonne de droite, en bas : K, la branche haute qui s'enroule vers le fût, la jambe qui s'ouvre.
    'M23 22.5V32', 'M32 22.5Q32 26.25 24.5 27.25', 'M26.5 27.25Q32 27.25 32 32',
    // Colonne de gauche : H en pleine hauteur, les pieds tournés vers l'extérieur.
    'M8 8V30.5Q8 32 6.5 32', 'M17.5 8V30.5Q17.5 32 19 32', 'M8 20H17.5',
];

export function LogoSeal({ className, style }: { className?: string; style?: CSSProperties }) {
    const maskId = useId();
    return (
        <svg viewBox={`0 0 ${LOGO} ${LOGO}`} className={className} style={style} aria-hidden="true" focusable="false">
            <defs>
                <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={LOGO} height={LOGO}>
                    <path d={logoOutline} fill="white" />
                    <g fill="none" stroke="black" strokeWidth="2.4" strokeLinecap="square" strokeLinejoin="round">
                        {glyphs.map(d => <path key={d} d={d} />)}
                    </g>
                    <path d={logoGaps} fill="black" />
                </mask>
            </defs>
            <rect width={LOGO} height={LOGO} fill="currentColor" mask={`url(#${maskId})`} />
        </svg>
    );
}
