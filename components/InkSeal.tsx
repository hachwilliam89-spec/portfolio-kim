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
 * Le logo de la barre : un sceau aux coins adoucis, à la manière des cachets gravés chinois.
 * Lettres réservées en blanc (« baiwen »), traits d'égale épaisseur aux coudes arrondis, qui remplissent la pierre.
 * Deux tirages : couché (H, K, W côte à côte) pour l'ordinateur, carré pour le mobile
 * (H en pleine hauteur à gauche, K puis W dans la colonne de droite).
 */
type Box = [x0: number, y0: number, x1: number, y1: number];
const letter = {
    // H : deux fûts aux pieds tournés vers l'extérieur, la barre au milieu.
    H: ([a, b, c, d]: Box) => {
        const m = (b + d) / 2;
        return [`M${a} ${b}V${d - 1.5}Q${a} ${d} ${a - 1.5} ${d}`, `M${c} ${b}V${d - 1.5}Q${c} ${d} ${c + 1.5} ${d}`, `M${a} ${m}H${c}`];
    },
    // K : la branche haute qui s'enroule vers le fût, la jambe qui s'ouvre.
    K: ([a, b, c, d]: Box) => {
        const m = (b + d) / 2;
        return [`M${a} ${b}V${d}`, `M${c} ${b}Q${c} ${m - 1} ${a + 1.5} ${m}`, `M${a + 3.5} ${m}Q${c} ${m} ${c} ${d}`];
    },
    // W : deux montants à petits becs, fond arrondi, trait médian qui remonte haut.
    W: ([a, b, c, d]: Box) => {
        const m = (a + c) / 2;
        return [`M${a - 1} ${b}H${a}V${d - 2}Q${a} ${d} ${a + 2} ${d}H${c - 2}Q${c} ${d} ${c} ${d - 2}V${b}H${c + 1}`, `M${m} ${d}V${b + (d - b) * 0.28}`];
    },
};

function stone(seed: number, width: number, height: number, glyphs: string[]) {
    const random = seeded(seed);
    const corner = 5;
    const rim: Point[] = [];
    ([[1.5 + corner, 1.5 + corner, Math.PI], [width - 1.5 - corner, 1.5 + corner, -Math.PI / 2],
        [width - 1.5 - corner, height - 1.5 - corner, 0], [1.5 + corner, height - 1.5 - corner, Math.PI / 2]] as const)
        .forEach(([x, y, start]) => {
            for (let step = 0; step <= 6; step++) {
                const angle = start + step / 6 * Math.PI / 2;
                const radius = corner + (random() - 0.5) * 0.5;
                rim.push([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]);
            }
        });
    // Côtés tirés à la main : un point tous les 3 environ, à peine décalé.
    const edge: Point[] = rim.flatMap((point, index) => {
        const next = rim[(index + 1) % rim.length];
        const count = Math.floor(Math.hypot(next[0] - point[0], next[1] - point[1]) / 3);
        return [point, ...Array.from({ length: Math.max(0, count - 1) }, (_, step): Point => {
            const t = (step + 1) / count;
            return [point[0] + (next[0] - point[0]) * t + (random() - 0.5) * 0.55, point[1] + (next[1] - point[1]) * t + (random() - 0.5) * 0.55];
        })];
    });
    // Éclats de la pierre, surtout sur le pourtour.
    const chips = Array.from({ length: Math.round((width + height) / 3) }, () => {
        const nearEdge = random() < 0.65;
        let x = 2 + random() * (width - 4);
        let y = 2 + random() * (height - 4);
        if (nearEdge) {
            const side = Math.floor(random() * 4);
            if (side === 0) x = 1.5 + random() * 3;
            if (side === 1) x = width - 4.5 + random() * 3;
            if (side === 2) y = 1.5 + random() * 3;
            if (side === 3) y = height - 4.5 + random() * 3;
        }
        const size = 0.3 + random() * (nearEdge ? 0.9 : 0.5);
        return polygon(Array.from({ length: 5 }, (_, step) => {
            const angle = step * Math.PI * 2 / 5;
            const radius = size * (0.6 + random() * 0.7);
            return [x + Math.cos(angle) * radius * 1.4, y + Math.sin(angle) * radius] as Point;
        }));
    }).join('');
    return { width, height, outline: polygon(edge), chips, glyphs };
}

const SEALS = {
    wide: stone(20261251, 66, 36, [...letter.H([8, 8, 20, 28]), ...letter.K([27, 8, 38.5, 28]), ...letter.W([46, 8, 58, 28])]),
    square: stone(20261244, 40, 40, [...letter.H([8, 8, 17.5, 32]), ...letter.K([23, 8, 32, 17.5]), ...letter.W([23, 22.5, 32, 32])]),
};

export function LogoSeal({ shape = 'wide', className, style }: { shape?: keyof typeof SEALS; className?: string; style?: CSSProperties }) {
    const maskId = useId();
    const { width, height, outline: rim, chips, glyphs } = SEALS[shape];
    return (
        <svg viewBox={`0 0 ${width} ${height}`} className={className} style={style} aria-hidden="true" focusable="false">
            <defs>
                <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
                    <path d={rim} fill="white" />
                    <g fill="none" stroke="black" strokeWidth="2.4" strokeLinecap="square" strokeLinejoin="round">
                        {glyphs.map(d => <path key={d} d={d} />)}
                    </g>
                    <path d={chips} fill="black" />
                </mask>
            </defs>
            <rect width={width} height={height} fill="currentColor" mask={`url(#${maskId})`} />
        </svg>
    );
}
