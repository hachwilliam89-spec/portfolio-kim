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
