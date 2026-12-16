import { dryStroke, polygon, seeded, type Point } from './ink-brush';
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

export default function ToriiThreshold() {
    return (
        <g className="ink-threshold" aria-hidden="true">
            <g className="ink-threshold-open">
                <path className="ink-threshold-wash" d="M1-189C-33-167-37-117-25-91S-45-23-23-6Q1 8 25-7C44-32 26-61 37-99S23-169 1-189Z" />
                <path className="ink-threshold-seam" d="M2-184L-4-156 4-135-7-104 1-77-7-53 4-29-2-2 9-27 4-53 9-77 0-104 12-135 1-157Z" />
                <path className="ink-threshold-edge" d="M-5-176Q-22-145-14-115T-18-62Q-28-30-10-10M8-175Q26-141 16-116T19-61Q27-34 11-11" />
                <path className="ink-threshold-floor" d="M-63-7Q-32-3 0-11Q31-3 63-7Q34 5 0 0Q-34 5-63-7Z" />
            </g>
            <g className="ink-threshold-flecks">
                {flecks.map(({ index, x, y, size }) => (
                    <circle key={index} cx={x} cy={y} r={size} style={{ opacity: index % 2 ? .56 : .82 }} />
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
