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
 * Le même cachet, couché, pour le logo de la barre : W, K et H côte à côte, réservés dans le vermillon.
 * Tirage à part (bords et manques propres), pour qu'il ne soit pas la copie exacte de celui du paysage.
 */
const logoRandom = seeded(20261234);
const LOGO_WIDTH = 86;
const LOGO_HEIGHT = 36;
const logoEdge: Point[] = [];
const logoCorners: Point[] = [[1.5, 1.5], [LOGO_WIDTH - 1.5, 1.5], [LOGO_WIDTH - 1.5, LOGO_HEIGHT - 1.5], [1.5, LOGO_HEIGHT - 1.5]];
logoCorners.forEach((corner, index) => {
    const next = logoCorners[(index + 1) % 4];
    const steps = index % 2 ? 8 : 16;
    for (let step = 0; step < steps; step++) {
        const t = step / steps;
        logoEdge.push([corner[0] + (next[0] - corner[0]) * t + (logoRandom() - 0.5) * 1.2, corner[1] + (next[1] - corner[1]) * t + (logoRandom() - 0.5) * 1.2]);
    }
});
const logoOutline = polygon(logoEdge);
const logoGaps = Array.from({ length: 30 }, () => {
    const nearEdge = logoRandom() < 0.6;
    const x = nearEdge ? (logoRandom() < 0.5 ? 1.5 + logoRandom() * 4 : LOGO_WIDTH - 5.5 + logoRandom() * 4) : 3 + logoRandom() * (LOGO_WIDTH - 6);
    const y = nearEdge && logoRandom() < 0.5 ? (logoRandom() < 0.5 ? 1.5 + logoRandom() * 3 : LOGO_HEIGHT - 4.5 + logoRandom() * 3) : 2 + logoRandom() * (LOGO_HEIGHT - 4);
    const size = 0.3 + logoRandom() * (nearEdge ? 0.8 : 0.5);
    return polygon(Array.from({ length: 5 }, (_, step) => {
        const angle = step * Math.PI * 2 / 5;
        const radius = size * (0.6 + logoRandom() * 0.7);
        return [x + Math.cos(angle) * radius * 1.4, y + Math.sin(angle) * radius] as Point;
    }));
}).join('');

export function LogoSeal({ className, style }: { className?: string; style?: CSSProperties }) {
    const maskId = useId();
    return (
        <svg viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`} className={className} style={style} aria-hidden="true" focusable="false">
            <defs>
                <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={LOGO_WIDTH} height={LOGO_HEIGHT}>
                    <path d={logoOutline} fill="white" />
                    <g fill="black" fontFamily="var(--font-display), serif" fontWeight="700" fontSize="21" textAnchor="middle">
                        <text x="19" y="25.5">W</text>
                        <text x="44" y="25.5">K</text>
                        <text x="67.5" y="25.5">H</text>
                    </g>
                    <path d={logoGaps} fill="black" />
                </mask>
            </defs>
            <rect width={LOGO_WIDTH} height={LOGO_HEIGHT} fill="currentColor" mask={`url(#${maskId})`} />
        </svg>
    );
}
