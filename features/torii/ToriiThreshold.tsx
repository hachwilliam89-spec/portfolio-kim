import { dryArc, dryStroke, polygon, seeded, type Point } from '@/lib/ink/ink-brush';
import './torii-threshold.css';

// Quelques éclats de papier, peints une seule fois pour les deux côtés du passage.
const flecks = (() => {
    const random = seeded(913746);
    return Array.from({ length: 10 }, (_, index) => {
        const x = (random() - .5) * 112;
        const y = -8 - random() * 145;
        const size = .8 + random() * 1.6;
        return { index, x, y, size };
    });
})();

// Les deux bords du papier se séparent, le paysage au fond garde ses proportions.
const lip = 'M0 -165C-6 -144 -36 -134 -39 -109L-37 -115Q-56 -90 -50 -54L-53 -62Q-53 -24 -34 -4L-44 0H44L34 -4Q54 -26 49 -68L53 -53C50 -103 32 -117 26 -125L31 -117Q20 -139 0 -165Z';
const slivers = 'M-42 -35Q-57 -89 -28 -126Q-53 -94 -42 -35M-38 -118Q-17 -151 -5 -151L-31 -128M51 -72Q44 -116 20 -133L37 -112ZM40 -9L55 -53Q54 -24 40 -9ZM-37 -12L-55 -41L-47 -20Z';

// De près, le fil d'or traverse un cercle de pinceau suspendu sous les papiers pliés.
const seal = dryArc(seeded(61437), [0, -82], -62, 263,
    t => 37 + Math.sin(6 * t) * 1.5, t => .6 + 4 * Math.sin(Math.PI * t) ** .65,
    { bristle: .75, dryness: t => .2 + t * .8, streaks: 1, steps: 42 });

function Shrine({ id }: { id: string }) {
    return (
        <>
            <g className="ink-threshold-seam">
                <circle cy="-82" r="44" fill={`url(#${id}-aura)`} opacity=".55" />
                <g className="ink-threshold-seal">
                    {seal.map(({ d, tone }, index) => <path key={index} d={d} opacity={tone} />)}
                    <path d="M-21 -114l-1 -4 -2 2ZM32 -106l5 -5 -1 4ZM-27 -52l4 4 -1 -4Z" />
                </g>
                <path d="M0 -101Q2 -84 15 -83Q2 -82 0 -66Q-2 -82 -15 -83Q-2 -84 0 -101" />
            </g>
            <path d="M-70 -163Q0 -133 70 -163" stroke="#674229" strokeWidth="3" />
            <path d="M-70 -163Q0 -133 70 -163" stroke="#f3c375" strokeWidth="1.6" strokeDasharray="2.4 1.6" />
            {[-49, -24, 24, 49].map(x => (
                <g key={x} transform={`translate(${x} ${-148 - 15 * (x / 70) ** 2}) rotate(${-x / 5})`}>
                    <path d="M-3 -1H3V5H6L4 13H1L0 22L-6 20L-4 10H-1L0 8H-4Z" fill="#fff3d4" stroke="#95653d" strokeWidth=".5" />
                    <path d="M-4 8L3 5H-3ZM-4 10L4 13H-4Z" fill="#bc9266" />
                </g>
            ))}
        </>
    );
}

export default function ToriiThreshold({ id, shrine = false }: { id: string; shrine?: boolean }) {
    return (
        <g className="ink-threshold" aria-hidden="true">
            <defs>
                <linearGradient id={id + '-sky'} x2="0" y2="1">
                    <stop stopColor="#111629" /><stop offset=".38" stopColor="#4c5369" />
                    <stop offset=".65" stopColor="#da7950" /><stop offset=".86" stopColor="#ffdc99" />
                </linearGradient>
                <radialGradient id={id + '-aura'}>
                    <stop stopColor="#fff5c3" /><stop offset=".32" stopColor="#ffb24c" stopOpacity=".64" />
                    <stop offset="1" stopColor="#da5420" stopOpacity="0" />
                </radialGradient>
                <clipPath id={id + '-cut'}><path className="ink-threshold-open" d={lip} /></clipPath>
            </defs>
            <ellipse className="ink-threshold-halo" cy="-69" rx="86" ry="115" fill={`url(#${id}-aura)`} />
            <g className="ink-threshold-horizon" clipPath={`url(#${id}-cut)`}>
                <rect x="-60" y="-170" width="120" height="174" fill={`url(#${id}-sky)`} />
                <circle cy="-85" r="44" fill={`url(#${id}-aura)`} />
                <circle cy="-85" r="15" fill="#fff5cf" />
                <path fill="#fff3cd" d="M-46 -94L-8 -93L-38 -91ZM6 -79L45 -82L39 -79ZM-24 -69L17 -71L12 -69ZM-9 -126L-7 -123L-10 -122ZM12 -112L14 -110L11 -109Z" />
                <path fill="#874131" opacity=".58" d="M-56 -52L-32 -86L-26 -80L-23 -82L-5 -54L20 -74L25 -71L55 -91V-31H-56Z" />
                <path fill="#502d36" d="M-53 -80L-36 -64L-30 -66L-7 -44L18 -55L21 -52L54 -76V-31H-53Z" />
                <path fill="#ffe1a0" d="M-52 -48L16 -42L-35 -43ZM-36 -39L54 -46V-36L0 -29Z" />
                <path fill="#211e2c" d="M-55 -57L-19 -34L-7 -32L1 -24L18 -35L32 -38L54 -62V4H-55Z" />
                <path fill="#ffc671" d="M-8 -37Q23 -34 0 -27T2 -18Q22 -14 10 -9L-4 0H-19Q13 -12 0 -15T-3 -28Q14 -34 -8 -37Z" />
            </g>
            <g className="ink-threshold-open ink-threshold-rim">
                <path d={lip} fill="none" stroke="#fff1bc" strokeWidth="2.4" />
                <path d={slivers} fill="#e5a041" />
            </g>
            <path className="ink-threshold-seam" d="M0 -163Q-4 -126 1 -89L4 -84L1 -79Q-6 -36 0 -2Q-2 -51 3 -78L7 -84L3 -90Z" />
            {shrine && <Shrine id={id} />}
            <g className="ink-threshold-floor">
                <ellipse cy="-2" rx="87" ry="15" fill={`url(#${id}-aura)`} />
                <path d="M-67 -2L-2 -6L58 -3L13 -1L35 2L-34 1L-14 -1ZM-31 6L23 4L12 7Z" />
            </g>
            <g className="ink-threshold-flecks">
                {flecks.map(({ index, x, y, size }) => (
                    <path key={index} transform={`translate(${x} ${y}) scale(${size})`} d="M0 -2L.5 -.4L1.7 0L.4 .3L0 2L-.4 .3L-1.6 0L-.4 -.4Z" />
                ))}
            </g>
        </g>
    );
}

// Le cercle se ferme presque, comme un seul geste qui s'assèche en fin de course.
const current = (() => {
    const random = seeded(1746513);
    return Array.from({ length: 14 }, (_, strand) => {
        const start = -.8 + random() * .65;
        const span = 2.8 + random() * 2.8;
        const radialOffset = (strand - 7) * .81;
        const edge = (side: number) => Array.from({ length: 33 }, (_, index): Point => {
            const t = index / 32;
            const angle = start + span * t;
            const taper = .12 + .88 * Math.sin(Math.PI * t) ** .65;
            const radius = 68 + radialOffset + 8 * Math.sin(angle + .4) + side * taper * (1.1 + random() * .64);
            return [Math.cos(angle) * radius - 7 * t, Math.sin(angle) * radius * .85 + 9 * t];
        });
        return { d: polygon([...edge(1), ...edge(-1).reverse()]), opacity: .14 + random() * .4 };
    });
})();

const splatters = (() => {
    const random = seeded(814563);
    return Array.from({ length: 18 }, (_, index) => {
        const angle = -.8 + (index / 18) * 5.9 + (random() - .5) * .7;
        const radius = 55 + random() * 29;
        const length = 3 + random() * 15;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * .85;
        return dryStroke(random, [x, y], [x + Math.cos(angle + .55) * length, y + Math.sin(angle + .55) * length], .7 + random() * 1.7, 1.6);
    });
})();

export function ToriiBurst({ className }: { className: string }) {
    return (
        <svg className={className} viewBox="-110 -110 220 220" aria-hidden="true" focusable="false">
            <g className="ink-threshold-current">
                {current.map(({ d, opacity }, index) => <path key={index} d={d} opacity={opacity} />)}
            </g>
            <g className="ink-threshold-shards">
                {splatters.map(({ dense, light }, index) => <path key={index} d={dense + light} opacity={index % 3 ? .85 : .42} />)}
            </g>
        </svg>
    );
}

const washStrokes = (() => {
    const random = seeded(5601440);
    return [
        dryStroke(random, [126, 118], [-133, -109], 39, 1.18),
        dryStroke(random, [152, 100], [-97, -129], 31, 1.52),
        dryStroke(random, [108, 146], [-160, -91], 25, 1.7),
        dryStroke(random, [102, 111], [-157, -115], 14, 1.95),
    ];
})();

/** Un lavis profond posé sous les traces du pinceau sec. Le SVG entier traverse l'écran. */
export function ToriiWash() {
    return (
        <svg className="ink-secret-brush" viewBox="-180 -170 360 340" aria-hidden="true" focusable="false">
            <path className="ink-secret-pigment" d="M170 156Q134 158 85 115L-126-73Q-159-103-155-133Q-122-147-80-116L141 79Q168 104 170 156Z" />
            <g className="ink-secret-bristles">
                {washStrokes.map(({ dense, light }, index) => (
                    <g key={index}>
                        <path d={dense} opacity={.88 - index * .12} />
                        <path d={light} opacity={.6 - index * .1} />
                    </g>
                ))}
            </g>
        </svg>
    );
}
