import { seeded } from './ink-brush';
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

// Les éclats se plient vers le seuil, puis partent dans la direction du trait.
const shards = (() => {
    const random = seeded(1746513);
    return Array.from({ length: 28 }, (_, index) => {
        const angle = index * (360 / 28) + (random() - .5) * 9;
        const radius = 30 + random() * 28;
        const length = 11 + random() * 26;
        const width = .35 + random() * 1.15;
        return { angle, radius, length, width, index };
    });
})();

export function ToriiBurst({ className }: { className: string }) {
    return (
        <svg className={className} viewBox="-110 -110 220 220" aria-hidden="true" focusable="false">
            <g className="ink-threshold-current">
                <path d="M-70-34C-55-64-13-83 26-75 63-67 81-40 83-17M70 45C52 72 8 85-24 75-54 66-77 45-83 13" />
                <path d="M-73 16C-84-33-46-76-10-79M80-12C85 37 45 76 9 80" />
                <path d="M-55-24C-41-55 0-66 37-52M48 30C27 56-3 65-42 45" />
            </g>
            <g className="ink-threshold-shards">
                {shards.map(({ angle, radius, length, width, index }) => (
                    <path key={index} transform={`rotate(${angle}) translate(${radius} 0)`}
                        d={`M0 0L${length * .7} ${-width}L${length} 0L${length * .6} ${width * .75}Z`}
                        opacity={index % 3 ? .85 : .42} />
                ))}
            </g>
        </svg>
    );
}
